package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestCommandes(t *testing.T) {
	path := "../../exemples/support/"
	regle := path + "apres.sialors"
	data := path + "tickets.csv"
	bad := filepath.Join(t.TempDir(), "erreur.sialors")
	s, e := os.ReadFile(regle)
	if e != nil {
		t.Fatal(e)
	}
	if err := os.WriteFile(bad, bytes.Replace(s, []byte(">="), []byte(">"), 1), 0600); err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct {
		args  []string
		code  int
		texte string
	}{
		{nil, 0, "SiAlors"}, {[]string{"version"}, 0, "2.0.0-dev.8"}, {[]string{"vérifier", regle}, 0, "valide"},
		{[]string{"permissions", regle}, 0, "capacites"}, {[]string{"permissions", "../../projets/programmes/meteo"}, 0, "connexion:https://geocoding-api.open-meteo.com"}, {[]string{"tester", regle}, 0, "3/3"}, {[]string{"tester", bad}, 1, "ÉCHEC"},
		{[]string{"evaluer", regle, "réponse=automatique", "attente=2 h"}, 0, "Prioritaire"},
		{[]string{"evaluer", regle, "attente=1 h", "attente=2 h"}, 2, "une seule"},
		{[]string{"simuler", regle, data}, 0, "#47"},
		{[]string{"comparer", path + "avant.sialors", regle, data}, 0, "#43"},
		{[]string{"--json", "comparer", path + "avant.sialors", regle, data}, 0, "\"changements\":2"},
		{[]string{"--json", "verifier", "absent"}, 2, "erreur"},
		{[]string{"tester"}, 2, "commande invalide"},
	} {
		var o bytes.Buffer
		if n := run(c.args, &o, &o); n != c.code || !strings.Contains(o.String(), c.texte) {
			t.Fatalf("%v, %d, %s", c.args, n, o.String())
		}
		if len(c.args) > 0 && c.args[0] == "--json" && !json.Valid(o.Bytes()) {
			t.Fatal("JSON non valide")
		}
	}
}

type sortieEnPanne struct{}

func (sortieEnPanne) Write([]byte) (int, error) { return 0, os.ErrClosed }

func TestExportComplet(t *testing.T) {
	dir := "../../exemples/support/"
	csv := filepath.Join(t.TempDir(), "lot.csv")
	args := []string{"--jsonl", "comparer", dir + "avant.sialors", dir + "apres.sialors", csv}
	var donnees, out, diagnostic bytes.Buffer
	donnees.WriteString("id,réponse,attente\n")
	for i := 0; i < 205; i++ {
		fmt.Fprintf(&donnees, "%d,automatique,2 h\n", i)
	}
	ecrire := func() {
		if err := os.WriteFile(csv, donnees.Bytes(), 0600); err != nil {
			t.Fatal(err)
		}
	}
	ecrire()
	if run(args, &out, &diagnostic) != 0 || diagnostic.Len() != 0 {
		t.Fatal(diagnostic.String())
	}
	lignes := strings.Split(strings.TrimSuffix(out.String(), "\n"), "\n")
	if len(lignes) != 205 || !strings.Contains(lignes[204], `"id":"204"`) {
		t.Fatal(len(lignes))
	}
	for _, l := range lignes {
		if !json.Valid([]byte(l)) {
			t.Fatal(l)
		}
	}
	if run(args, sortieEnPanne{}, &diagnostic) != 2 {
		t.Error("échec d’écriture ignoré")
	}
	donnees.WriteString("0,automatique,2 h\n")
	ecrire()
	for _, appel := range [][]string{args, {"--jsonl", "simuler", dir + "avant.sialors", csv}, {"--jsonl"}} {
		out.Reset()
		diagnostic.Reset()
		if run(appel, &out, &diagnostic) != 2 || out.Len() != 0 || diagnostic.Len() == 0 {
			t.Fatal("export invalide", out.Len())
		}
	}
}

func TestProjets(t *testing.T) {
	chemin := "../../projets/reparation/"
	mod := chemin + "atelier.sialors"
	regle := chemin + "devis.sialors"
	lot := chemin + "lot.csv"
	for _, c := range []struct {
		args    []string
		code    int
		attendu string
	}{
		{[]string{"--module", mod, "tester", regle}, 0, "3/3"},
		{[]string{"--json", "--module", mod, "comparer", regle, chemin + "suivi.sialors", lot}, 0, `"changements":1`},
		{[]string{"--jsonl", "--module", mod, "comparer", regle, chemin + "suivi.sialors", lot}, 0, `"id":"D1"`},
		{[]string{"--module", mod, "evaluer", regle, "montants=[20,0,30]", "plafond=54.99"}, 0, "Demander un accord"},
		{[]string{"--module", mod, "evaluer", regle, "montants=[9223372036854.775807]", "plafond=55"}, 2, "dépassement"},
		{[]string{"--module"}, 2, "manquant"},
		{[]string{"--module", mod}, 2, "commande attendue"},
		{[]string{"--module", lot, "tester", regle}, 2, ".sialors"},
		{[]string{"--module", mod, "--module", mod, "tester", regle}, 2, "plusieurs fois"},
		{[]string{"tester", regle}, 2, "absent"},
	} {
		var b bytes.Buffer
		if code := run(c.args, &b, &b); code != c.code || !strings.Contains(b.String(), c.attendu) {
			t.Fatalf("%v %d %s", c.args, code, b.String())
		}
	}
}

func TestJournal(t *testing.T) {
	dir := t.TempDir()
	regle := "../../projets/controles/diffusion.sialors"
	var b bytes.Buffer
	for _, n := range []string{"83197", "-12345"} {
		b.Reset()
		args := []string{"--json", "--trace", "--autoriser", "diffusion_externe", "--journal", dir, "evaluer", regle, "message.externe=vrai", "message.fichiers=" + n}
		code := run(args, &b, &b)
		if !json.Valid(b.Bytes()) || (n == "83197") != (code == 0) {
			t.Fatal(code, b.String())
		}
	}
	files, _ := os.ReadDir(dir)
	if len(files) != 2 {
		t.Fatal(files)
	}
	for _, f := range files {
		info, _ := f.Info()
		if info.Mode().Perm()&0077 != 0 {
			t.Fatal(info.Mode())
		}
		raw, _ := os.ReadFile(filepath.Join(dir, f.Name()))
		if bytes.Contains(raw, []byte("Relecture externe")) || bytes.Contains(raw, []byte("-12345")) {
			t.Fatal(string(raw))
		}
	}
	b.Reset()
	if run([]string{"--json", "historique", dir}, &b, &b) != 0 || !json.Valid(b.Bytes()) || !strings.Contains(b.String(), "METIER.INVENTAIRE") {
		t.Fatal(b.String())
	}
	for _, args := range [][]string{{"--journal", dir, "tester", regle}, {"--autoriser", "interdit", "evaluer", regle, "a=1"}, {"--journal"}, {"--trace", "simuler", regle, "lot.csv"}} {
		if run(args, &b, &b) != 2 {
			t.Error(args)
		}
	}
}
