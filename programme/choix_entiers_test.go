package programme

import (
	"context"
	"fmt"
	"os"
	"strings"
	"testing"
)

func TestParcoursChoix(t *testing.T) {
	c := amorcer(t)
	var s strings.Builder
	for i := range 5300 {
		fmt.Fprintln(&s, i)
	}
	for _, nom := range []string{"plafond", "tarifs"} {
		src, e := os.ReadFile("../banc/flux/" + nom + ".sialors")
		if e != nil {
			t.Fatal(e)
		}
		for _, code := range []string{string(src), strings.NewReplacer("2000", "800000000", "24", "800000000").Replace(string(src))} {
			a, b, e, f := deuxTypes(t, c, code, nil)
			if e != nil || f != nil {
				t.Fatal(e, f)
			}
			for _, p := range []*Programme{a, b} {
				if p.choix == nil {
					t.Fatal(nom, "analyse manquante")
				}
				for _, entree := range []string{s.String(), strings.TrimSuffix(s.String(), "\n"), strings.Repeat("42\n", 500), s.String() + "800000000\n800000001\n", s.String() + "-1\n", s.String() + "0001\n", s.String() + "invalide\n", s.String() + "99999999999999999999\n"} {
					comparaisonRepartition(t, p, entree, Options{})
				}
				comparaisonRepartition(t, p, s.String(), Options{Budget: 500})
				comparaisonRepartition(t, p, s.String(), Options{Contexte: context.Background()})
				if _, err := p.Executer(Options{}); err == nil {
					t.Fatal("permission")
				}
			}
		}
	}
}

func TestParcoursRefuse(t *testing.T) {
	// La division peut échouer pour une seule entrée. Même si elle est
	// absente d'un lot, conserver intégralement le programme ordinaire.
	s := `utiliser fichiers
fonction autre(x:entier):entier = quotient(10,x)
fonction rp(x:entier):entier
  si x = 123456 alors
    retourner autre(x - 123456)
  fin
  retourner 2
fin
programme exemple
  requiert lecture "mesures.txt"
  pour chaque n dans fichiers.entiers("mesures.txt")
    afficher rp(n)
  fin
fin`
	p, e := Compiler(s, nil)
	if e != nil || p.choix != nil {
		t.Fatal(e)
	}
	r, e := p.Executer(Options{Acces: func(d, x string) (string, error) { return strings.Repeat("42\n", 500) + "123456\n", nil }})
	if e == nil || r.Sortie != "" || !strings.Contains(e.Error(), "division") {
		t.Fatal(r, e)
	}
}
func FuzzRepartition(f *testing.F) {
	src, e := os.ReadFile("../banc/v2/quais.sialors")
	if e != nil {
		f.Fatal(e)
	}
	p, e := Charger(string(src), nil)
	if e != nil {
		f.Fatal(e)
	}
	prog, e := p.Compiler()
	if e != nil {
		f.Fatal(e)
	}
	prefixe := echantillon(257, 100000)
	for _, s := range []string{"", "99900001\n", "100002\n", "0\n", "9999999999999999999", "\r\n"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, fin string) {
		if len(fin) > 150 {
			return
		}
		comparaisonRepartition(t, prog, prefixe+fin, Options{})
	})
}
