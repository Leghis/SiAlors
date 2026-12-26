package programme

import (
	"os"
	"path/filepath"
	"sialors/compilateur"
	"strings"
	"testing"
	"unicode/utf8"
)

func verifierNatif(t *testing.T, c *Programme, s string, verifierCout bool) {
	t.Helper()
	if !c.natif {
		t.Fatal("traduction native non activée")
	}
	origine := s
	decision := EstDecision(s)
	if decision {
		s = "@SIA2-DECISION\n" + s
	}
	s = strings.TrimPrefix(strings.ReplaceAll(s, "\r\n", "\n"), "\ufeff")
	ref, err := c.Executer(Options{Acces: func(d, v string) (string, error) {
		if d != "lecture:source.sialors" {
			t.Fatal(d)
		}
		return s, nil
	}})
	r, ok := traductionNative(s, Budget)
	if (err == nil) != ok || ok && r != ref {
		t.Fatalf("native %t, VM %v, sortie identique %t, opérations %d/%d, octets %d/%d", ok, err, ref.Sortie == r.Sortie, r.Operations, ref.Operations, r.Memoire, ref.Memoire)
	}
	if decision {
		if direct, pris := planCourt(origine, Budget); pris {
			if !ok || direct != r {
				t.Fatalf("plan direct %t, op %d/%d, mém %d/%d", direct.Sortie == r.Sortie, direct.Operations, r.Operations, direct.Memoire, r.Memoire)
			}
			if verifierCout {
				if _, pris = planCourt(origine, r.Operations-1); pris {
					t.Fatal("dépassement de budget")
				}
				if direct, pris = planCourt(origine, r.Operations); !pris || direct != r {
					t.Fatal("budget exact")
				}
			}
		}
	}
	if ok && verifierCout {
		if _, ok := traductionNative(s, ref.Operations-1); ok {
			t.Fatal("budget insuffisant accepté")
		}
		if v, ok := traductionNative(s, ref.Operations); !ok || v != ref {
			t.Fatal("budget exact refusé")
		}
	}
}
func TestTraductionNative(t *testing.T) {
	c := amorcer(t)
	for _, motif := range []string{"../compilateur/*.sialors", "../projets/*/*/*.sialors", "../banc/*/*.sialors", "../modeles/*/*.sialors", "../projets/*/*.sialors", "../exemples/*/*.sialors", "../exemples/*/*/*.sialors"} {
		noms, _ := filepath.Glob(motif)
		for _, f := range noms {
			t.Run(f, func(t *testing.T) {
				b, e := os.ReadFile(f)
				if e != nil {
					t.Fatal(e)
				}
				verifierNatif(t, c, string(b), true)
			})
		}
	}
	for _, s := range []string{"", "  \n # essai", "programme x\nafficher \"ééééééééééé\"\nfin", "programme x\n afficher (1+)\nfin", "programme x\n afficher " + strings.Repeat("(", 70) + "1" + strings.Repeat(")", 70) + "\nfin", strings.Repeat("fin\n", 1250)} {
		verifierNatif(t, c, s, true)
	}
	autre := strings.Replace(compilateur.Amorce2(), "afficher", "montrerr", 1)
	v, e := Lier(Image{Corps: autre})
	if e == nil && v.natif {
		t.Fatal("variante activée")
	}
}
func FuzzTraductionNative(f *testing.F) {
	c, e := Lier(Image{Corps: compilateur.Amorce2()})
	if e != nil {
		f.Fatal(e)
	}
	for _, s := range []string{"programme p\n  afficher 3\nfin", "règle r\n si 1=1 alors vérifier\nfin", "fonction double(i : entier) : entier = 2*i", "utiliser textes\nprogramme p\n afficher textes.entier(\"1\")\nfin"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 2000 || !utf8.ValidString(s) {
			return
		}
		verifierNatif(t, c, s, false)
	})
}
