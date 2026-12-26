package hote

import (
	"encoding/json"
	"errors"
	"sialors/moteur"
	"strings"
	"sync"
	"testing"
	"time"
)

const regle = `règle extrait
 entrée lignes : entier
 exiger lignes > 0 sinon erreur VIDE "Une ligne minimum."
 si lignes >= 100 alors proposer "Relecture" requiert partage
 si lignes = 1 alors proposer "Local" requiert interne
 sinon proposer "Autre"
fin`

func dossier() Demande {
	return Demande{"user-17", "rev_001", "partage", map[string]string{"lignes": "101"}}
}
func programme(t testing.TB, s string) *moteur.Programme {
	t.Helper()
	p, e := moteur.Compiler(s)
	if e != nil {
		t.Fatal(e)
	}
	return p
}
func TestPortee(t *testing.T) {
	p := programme(t, regle)
	avant := time.Date(2026, 12, 3, 11, 30, 0, 0, time.UTC)
	for _, nom := range []string{"sujet", "revision", "capacite", "donnees", "champs", "regle", "module", "expire", "revoque", "nil", "inchangé"} {
		t.Run(nom, func(t *testing.T) {
			now := avant
			d := dossier()
			a, e := approuver(p, d, time.Minute, func() time.Time { return now })
			if e != nil {
				t.Fatal(e)
			}
			b := a
			v := programme(t, regle)
			attendu := ErrModification
			switch nom {
			case "sujet":
				d.Sujet = "autre"
			case "revision":
				d.Revision = "rev_002"
			case "capacite":
				d.Capacite = "interne"
			case "donnees":
				d.Donnees["lignes"] = "0101"
			case "champs":
				d.Donnees["extra"] = "2"
			case "regle":
				v = programme(t, regle+"\n# révisé")
			case "module":
				v, e = moteur.CompilerProjet(regle, map[string]string{"m": "module m\nfonction f(x : entier) : entier = x\nfin"})
				if e != nil {
					t.Fatal(e)
				}
			case "expire":
				now = now.Add(time.Minute)
				attendu = ErrExpire
			case "revoque":
				a.Revoquer()
				a.Revoquer()
				attendu = ErrRevoque
			case "nil":
				v = nil
			case "inchangé":
				now = now.Add(time.Minute - time.Nanosecond)
				attendu = nil
			}
			r, err := b.Utiliser(v, d)
			if !errors.Is(err, attendu) || err == nil && r.Proposition != "Relecture" || err != nil && (r.Proposition != "" || r.Action != "vérifier") {
				t.Fatal(err, r)
			}
			if _, err = a.Utiliser(p, dossier()); err == nil || a.etat.demande.Donnees != nil {
				t.Fatal("rejeu")
			}
		})
	}
}
func TestRefus(t *testing.T) {
	p := programme(t, regle)
	for _, s := range []string{"", "a b", "a\n", strings.Repeat("a", 129)} {
		d := dossier()
		d.Sujet = s
		if _, e := Approuver(p, d, time.Second); e != ErrDemande {
			t.Fatal(s, e)
		}
	}
	for _, duree := range []time.Duration{-1, 0, DureeMax + 1} {
		if _, e := Approuver(p, dossier(), duree); e != ErrDemande {
			t.Fatal(e)
		}
	}
	q, _ := p.AvecCapacites("interne", "partage")
	for _, n := range []string{"0", "1", "2", "invalide"} {
		d := dossier()
		d.Donnees["lignes"] = n
		if _, e := Approuver(q, d, time.Second); e == nil {
			t.Fatal(n)
		}
	}
	d := dossier()
	d.Capacite = "inconnue"
	a, e := Approuver(p, d, time.Minute)
	if e != ErrDemande {
		t.Fatal(e)
	}
	a.Revoquer()
	if _, e = a.Utiliser(p, d); e == nil {
		t.Fatal("absent")
	}
}
func TestUsageUnique(t *testing.T) {
	p := programme(t, regle)
	a, e := Approuver(p, dossier(), DureeMax)
	if e != nil {
		t.Fatal(e)
	}
	b, _ := json.Marshal(a)
	if string(b) != "{}" {
		t.Fatal(string(b))
	}
	var wg sync.WaitGroup
	ok := make(chan int, 64)
	for i := range 64 {
		wg.Go(func() {
			if _, e := a.Utiliser(p, dossier()); e == nil {
				ok <- i
			}
		})
	}
	wg.Wait()
	if len(ok) != 1 {
		t.Fatal(len(ok))
	}
	a.Revoquer()
	if _, e := a.Utiliser(p, dossier()); e != ErrUtilise {
		t.Fatal(e)
	}
}
