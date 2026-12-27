package main

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

type parcours struct {
	Version      string `json:"version"`
	Plateforme   string `json:"plateforme"`
	Precedente   string `json:"precedente"`
	Verification int64  `json:"verificationNs"`
	Installation int64  `json:"installationNs"`
	Premier      int64  `json:"premierProjetNs"`
	Construction int64  `json:"constructionNs"`
	Total        int64  `json:"totalNs"`
	Ligne        int    `json:"ligneCorrigee"`
	Tests        int    `json:"tests"`
	Droits       int    `json:"droits"`
	Recu         bool   `json:"recuRestaure"`
}

// Le service n'utilise que la boucle locale. Ne pas hériter des réglages de
// proxy ni suivre une redirection avec l'identité éphémère du test.
func controleHTTP(dir, app, url string, creation bool) ([]byte, error) {
	ctx, annuler := context.WithTimeout(context.Background(), 45*time.Second)
	defer annuler()
	var cle [32]byte
	if _, e := rand.Read(cle[:]); e != nil {
		return nil, e
	}
	jeton := fmt.Sprintf("%x", cle)
	compte, err := json.Marshal([]map[string]string{{"nom": "fictif", "role": "gestion", "jeton": jeton}})
	if err != nil {
		return nil, err
	}
	srv := exec.CommandContext(ctx, app, "--ecouter", url, "--base", "retours.db")
	srv.Dir = dir
	srv.Env = []string{"PATH=/sans-outils", "SIALORS_COMPTES=" + string(compte)}
	if err = srv.Start(); err != nil {
		return nil, err
	}
	sortie := make(chan error, 1)
	go func() { sortie <- srv.Wait() }()
	defer func() {
		_ = srv.Process.Signal(os.Interrupt)
		select {
		case <-sortie:
		case <-time.After(4 * time.Second):
			annuler()
			<-sortie
		}
	}()
	client := http.Client{Transport: &http.Transport{DisableKeepAlives: true}, Timeout: 5 * time.Second,
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	lire := func(methode, chemin, corps string, auth bool) (int, []byte, error) {
		r, e := http.NewRequestWithContext(ctx, methode, url+chemin, strings.NewReader(corps))
		if e != nil {
			return 0, nil, e
		}
		if auth {
			r.Header.Set("Authorization", "Bearer "+jeton)
		}
		if corps != "" {
			r.Header.Set("Content-Type", "application/json")
			r.Header.Set("Idempotency-Key", "cas-fictif")
		}
		rep, e := client.Do(r)
		if e != nil {
			return 0, nil, e
		}
		defer rep.Body.Close()
		data, e := io.ReadAll(io.LimitReader(rep.Body, 65536))
		return rep.StatusCode, data, e
	}
	for {
		code, _, e := lire("GET", "/total", "", false)
		if e == nil {
			if code != 401 && code != 403 {
				return nil, fmt.Errorf("refus sans accord attendu, reçu %d", code)
			}
			break
		}
		select {
		case <-ctx.Done():
			return nil, errors.New("démarrage du service trop long")
		case e := <-sortie:
			sortie <- e
			return nil, errors.New("le service de test a refusé le démarrage")
		case <-time.After(30 * time.Millisecond):
		}
	}
	if creation {
		const dossier = `{"code":"R1","montant":100.000001,"jours":30}`
		code, _, e := lire("POST", "/retours", dossier, true)
		if e != nil || code != 200 {
			return nil, errors.New("dépôt fictif impossible")
		}
	}
	code, brut, e := lire("GET", "/retours/R1", "", true)
	var recu struct {
		Code    string
		Montant json.Number
		Ligne   int
		Action  string
	}
	if e != nil || code != 200 || json.Unmarshal(brut, &recu) != nil || recu.Code != "R1" || recu.Montant.String() != "100.000001" || recu.Action != "vérifier" || recu.Ligne != 5 {
		return nil, errors.New("reçu ou précision non conforme")
	}
	code, total, e := lire("GET", "/total", "", true)
	if e != nil || code != 200 || strings.TrimSpace(string(total)) != "1" {
		return nil, errors.New("un seul dépôt attendu")
	}
	return brut, nil
}

func essayer(dir string, d distribution, debut time.Time) error {
	bilan := parcours{Version: d.Version, Plateforme: d.Plateforme, Precedente: d.Retour, Verification: time.Since(debut).Nanoseconds()}
	temp, err := os.MkdirTemp("", "essai-sialors-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(temp)
	outils := filepath.Join(temp, "outils")
	siac := filepath.Join(outils, "courant", "siac")
	actif := time.Now()
	if err := activer(dir, outils, d, false); err != nil {
		return err
	}
	bilan.Installation = time.Since(actif).Nanoseconds()
	ecoute, e := net.Listen("tcp4", "127.0.0.1:0")
	if e != nil {
		return e
	}
	adr := ecoute.Addr().String()
	ecoute.Close()
	url := "http://" + adr
	commande := func(refus bool, args ...string) (string, error) {
		ctx, annuler := context.WithTimeout(context.Background(), 60*time.Second)
		defer annuler()
		c := exec.CommandContext(ctx, siac, args...)
		c.Env = []string{"PATH=/sans-outils"}
		c.Dir = temp
		r, err := c.CombinedOutput()
		if (err == nil) == refus || c.ProcessState == nil || refus && c.ProcessState.ExitCode() != 2 {
			return "", fmt.Errorf("commande %s non conforme (%v)", args[0], err)
		}
		return string(r), nil
	}
	src := filepath.Join(temp, "principal.sialors")
	for _, f := range []string{"principal.sialors", "garantie.sialors"} {
		nom := "retours/" + f
		if e := copier(filepath.Join(dir, nom), filepath.Join(temp, f), d.Fichiers[nom], 0600); e != nil {
			return e
		}
	}
	brut, err := os.ReadFile(src)
	if err != nil {
		return err
	}
	projet := strings.Replace(string(brut), "127.0.0.1:9086", adr, 1)
	faute := strings.Replace(projet, "champ montant : décimal", "champ montant : Inconnu", 1)
	if projet == faute {
		return errors.New("exercice de correction absent")
	}
	if err = os.WriteFile(src, []byte(faute), 0600); err != nil {
		return err
	}
	r, err := commande(true, "--json", "verifier", src)
	if err != nil {
		return err
	}
	var diagnostic struct {
		Ligne   int
		Fichier string
	}
	if json.Unmarshal([]byte(r), &diagnostic) != nil || diagnostic.Fichier != "principal.sialors" || diagnostic.Ligne != 6 {
		return errors.New("diagnostic attendu à la ligne 6 du programme principal")
	}
	bilan.Ligne = diagnostic.Ligne
	if err = os.WriteFile(src, []byte(projet), 0600); err != nil {
		return err
	}
	if _, err = commande(false, "verrouiller", src); err != nil {
		return err
	}
	r, err = commande(false, "permissions", src)
	if err != nil {
		return err
	}
	var droits struct{ Droits []string }
	if json.Unmarshal([]byte(r), &droits) != nil || !slices.Equal(droits.Droits, []string{"base:retours.db", "écoute:" + url}) {
		return errors.New("droits imprévus")
	}
	bilan.Droits = len(droits.Droits)
	r, err = commande(false, "--json", "tester", src)
	if err != nil {
		return err
	}
	var tests struct{ Tests int }
	if json.Unmarshal([]byte(r), &tests) != nil || tests.Tests != 5 {
		return errors.New("cinq tests attendus")
	}
	bilan.Tests = tests.Tests
	app := filepath.Join(temp, "appli")
	lancement := time.Now()
	if _, err = commande(false, "compiler", src, app); err != nil {
		return err
	}
	bilan.Construction = time.Since(lancement).Nanoseconds()
	bilan.Premier = time.Since(debut).Nanoseconds()
	original, e := controleHTTP(temp, app, url, true)
	if e != nil {
		return e
	}
	copie := filepath.Join(temp, "essai.db")
	if _, e = commande(false, "sauvegarder", src, copie, "--base", "retours.db"); e != nil {
		return e
	}
	if e = activer(dir, outils, d, true); e != nil {
		return e
	}
	ancien, e := commande(false, "version")
	if e != nil || strings.TrimSpace(ancien) != "SiAlors "+d.Retour+" · SIA2" {
		return errors.New("retour non confirmé")
	}
	// La copie SQLite a été faite après l'arrêt, dans un dossier jetable.
	// Démarrer l'ancienne application dans un dossier distinct sans les sources.
	rep := filepath.Join(temp, "restauration")
	if e = os.Mkdir(rep, 0700); e != nil {
		return e
	}
	if e = os.Rename(copie, filepath.Join(rep, "retours.db")); e != nil {
		return e
	}
	ancienApp := filepath.Join(rep, "avant")
	if _, e = commande(false, "verrouiller", src); e != nil {
		return e
	}
	if _, e = commande(false, "compiler", src, ancienApp); e != nil {
		return e
	}
	retrouve, e := controleHTTP(rep, ancienApp, url, false)
	if e != nil {
		return e
	}
	if !bytes.Equal(original, retrouve) {
		return errors.New("contenu du reçu différent au retour")
	}
	bilan.Recu = true
	bilan.Total = time.Since(debut).Nanoseconds()
	return json.NewEncoder(os.Stdout).Encode(bilan)
}
