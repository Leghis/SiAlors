// Package passerelle relie un programme précompilé à des flux de données.
// L'hôte choisit la règle, les fichiers et la destination avant l'exécution.
package passerelle

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"sialors/moteur"
	"strings"
	"unicode/utf8"
)

const MaxEvenements = 1000
const MaxRequete = 64 << 10

var (
	ErrDonnees     = errors.New("objet JSON plat de chaînes uniques attendu")
	ErrIdentifiant = errors.New("identifiant attendu, de 1 à 64 lettres ASCII, chiffres, tirets ou soulignés")
	ErrDoublon     = errors.New("identifiant déjà traité")
	ErrStockage    = errors.New("stockage de l’événement impossible")
)

type Evenement struct {
	ID        string          `json:"id"`
	Version   string          `json:"version"`
	Regle     string          `json:"regle"`
	Empreinte string          `json:"empreinte"`
	Decision  moteur.Decision `json:"decision"`
}

func nom(id string) (string, error) {
	if len(id) < 1 || len(id) > 64 {
		return "", ErrIdentifiant
	}
	for i := 0; i < len(id); i++ {
		c := id[i]
		if c >= 'A' && c <= 'Z' || c >= 'a' && c <= 'z' || c >= '0' && c <= '9' || c == '-' || c == '_' {
			continue
		}
		return "", ErrIdentifiant
	}
	return "decision-" + hex.EncodeToString([]byte(id)) + ".json", nil
}

// Un seul objet sans champ dupliqué. Les nombres restent sous forme de
// chaînes pour ne jamais passer par un flottant JSON.
func objet(src string) (map[string]string, error) {
	if len(src) > MaxRequete || !utf8.ValidString(src) {
		return nil, ErrDonnees
	}
	d := json.NewDecoder(strings.NewReader(src))
	t, e := d.Token()
	if e != nil || t != json.Delim('{') {
		return nil, ErrDonnees
	}
	m := map[string]string{}
	for d.More() {
		token, err := d.Token()
		k, ok := token.(string)
		if err != nil || !ok || k == "" || len(m) >= 33 || len(k) > 512 || strings.ContainsRune(k, utf8.RuneError) {
			return nil, ErrDonnees
		}
		if _, ok := m[k]; ok {
			return nil, ErrDonnees
		}
		token, err = d.Token()
		v, ok := token.(string)
		if err != nil || !ok || len(v) > moteur.MaxValeur || strings.ContainsRune(v, utf8.RuneError) {
			return nil, ErrDonnees
		}
		m[k] = v
	}
	if t, e = d.Token(); e != nil || t != json.Delim('}') {
		return nil, ErrDonnees
	}
	if _, e = d.Token(); e != io.EOF {
		return nil, ErrDonnees
	}
	return m, nil
}
func evenement(p *moteur.Programme, id string, d moteur.Decision) (Evenement, error) {
	if _, e := nom(id); e != nil {
		return Evenement{}, e
	}
	return Evenement{id, moteur.Version, p.Nom(), p.Empreinte(), d}, nil
}
func classer(p *moteur.Programme, m map[string]string) (Evenement, error) {
	id := m["id"]
	delete(m, "id")
	if _, e := nom(id); e != nil {
		return Evenement{}, e
	}
	d, e := p.Evaluer(m)
	if e != nil {
		return Evenement{}, e
	}
	return evenement(p, id, d)
}

// Preparer valide le lot complet avant la première écriture.
func Preparer(p *moteur.Programme, format, src string) ([]Evenement, error) {
	if p == nil || len(src) > moteur.MaxCSV {
		return nil, ErrDonnees
	}
	var sorties []Evenement
	switch format {
	case "csv":
		b, e := p.SimulerDetaille(src, MaxEvenements)
		if e != nil {
			return nil, e
		}
		if b.Total > MaxEvenements {
			return nil, fmt.Errorf("maximum de %d événements", MaxEvenements)
		}
		for _, v := range b.Details {
			x, e := evenement(p, v.ID, v.Apres)
			if e != nil {
				return nil, e
			}
			sorties = append(sorties, x)
		}
	case "jsonl":
		vus := map[string]bool{}
		for ligne := range strings.Lines(src) {
			if len(sorties) >= MaxEvenements {
				return nil, fmt.Errorf("maximum de %d événements", MaxEvenements)
			}
			m, e := objet(ligne)
			if e != nil {
				return nil, fmt.Errorf("ligne %d : %w", len(sorties)+1, e)
			}
			x, e := classer(p, m)
			if e != nil {
				return nil, fmt.Errorf("ligne %d : %w", len(sorties)+1, e)
			}
			if vus[x.ID] {
				return nil, ErrDoublon
			}
			vus[x.ID] = true
			sorties = append(sorties, x)
		}
	default:
		return nil, fmt.Errorf("extension .csv ou .jsonl attendue")
	}
	if len(sorties) == 0 {
		return nil, ErrDonnees
	}
	return sorties, nil
}

// Enregistrer publie un fichier complet, sans écrasement, même si deux
// événements de même clé arrivent en même temps.
func Enregistrer(r *os.Root, x Evenement) error {
	destination, e := nom(x.ID)
	if e != nil {
		return e
	}
	if r == nil {
		return ErrStockage
	}
	tmp := ".sialors-" + rand.Text()
	f, e := r.OpenFile(tmp, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if e != nil {
		return ErrStockage
	}
	defer r.Remove(tmp)
	e = json.NewEncoder(f).Encode(x)
	if e == nil {
		e = f.Sync()
	}
	if err := f.Close(); err != nil || e != nil {
		return ErrStockage
	}
	if e = r.Link(tmp, destination); e != nil {
		if errors.Is(e, os.ErrExist) {
			return ErrDoublon
		}
		return ErrStockage
	}
	return nil
}

// Lire n'accepte que les enveloppes de décision du répertoire géré par l'hôte.
func Lire(r *os.Root, id string) (Evenement, error) {
	name, e := nom(id)
	if e != nil {
		return Evenement{}, e
	}
	if r == nil {
		return Evenement{}, ErrStockage
	}
	info, e := r.Lstat(name)
	if e != nil || !info.Mode().IsRegular() || info.Size() > MaxRequete {
		return Evenement{}, ErrStockage
	}
	f, e := r.Open(name)
	if e != nil {
		return Evenement{}, ErrStockage
	}
	defer f.Close()
	check, e := f.Stat()
	if e != nil || !os.SameFile(info, check) || !check.Mode().IsRegular() {
		return Evenement{}, ErrStockage
	}
	b, e := io.ReadAll(io.LimitReader(f, MaxRequete+1))
	if e != nil || len(b) > MaxRequete {
		return Evenement{}, ErrStockage
	}
	var x Evenement
	dec := json.NewDecoder(bytes.NewReader(b))
	dec.DisallowUnknownFields()
	if dec.Decode(&x) != nil || dec.Decode(new(any)) != io.EOF || x.ID != id || x.Regle == "" || len(x.Empreinte) != 64 {
		return Evenement{}, ErrStockage
	}
	if x.Decision.Action != "proposer" && x.Decision.Action != "conserver" && x.Decision.Action != "vérifier" {
		return Evenement{}, ErrStockage
	}
	return x, nil
}
