package classement

import (
	"fmt"
	"strings"
	"sync"
	"testing"
)

var base = []Exemple{
	{"papier", "impression imprimante cartouche"}, {"papier", "papier coincé dans le copieur"},
	{"réseau", "routeur internet réseau"}, {"réseau", "connexion internet wifi"},
	{"accès", "identifiants perdus"}, {"accès", "réinitialiser mon compte"},
}

func TestDiscrimination(t *testing.T) {
	m, e := Apprendre(base)
	if e != nil {
		t.Fatal(e)
	}
	for _, c := range [][2]string{{"papier", "imprimnte"}, {"réseau", "INTERNET"}, {"accès", "identifant"}, {"inconnu", "..."}, {"inconnu", "Ἑλλάς"}, {"inconnu", ""}} {
		r, e := m.Classer(c[1], 0)
		if e != nil || r.Classe != c[0] || r.Score < 0 || r.Score > 100 {
			t.Fatal(c, r, e)
		}
		if r.Indice != 0 {
			z, _ := m.Classer(c[1], r.Score)
			if z != r || r.Classe != base[(r.Indice-1)*2].Classe {
				t.Fatal("seuil inclusif", z)
			}
			if r.Score < 100 {
				b, _ := m.Classer(c[1], r.Score+1)
				if b.Indice != 0 || b.Score != r.Score {
					t.Fatal("seuil", b)
				}
			}
		}
	}
}
func TestBornes(t *testing.T) {
	for _, m := range [][]Exemple{nil, base[:1], base[:2], {{"x", "bonjour"}, {"y", "..."}}, {{"inconnu", "un"}, {"x", "deux"}}, {{"a", "1"}, {"x y", "2"}}, make([]Exemple, MaxExemples+1)} {
		if _, e := Apprendre(m); e == nil {
			t.Fatal("apprentissage invalide")
		}
	}
	var classes []Exemple
	for j := range MaxClasses + 1 {
		classes = append(classes, Exemple{fmt.Sprint("équipe", j), fmt.Sprint("texte", j)})
	}
	if _, e := Apprendre(classes); e == nil {
		t.Fatal("classes")
	}
	if _, e := Apprendre(classes[:MaxClasses]); e != nil {
		t.Fatal(e)
	}
	m, e := Apprendre(base)
	if e != nil {
		t.Fatal(e)
	}
	for _, s := range []string{strings.Repeat("x", 1025), strings.Repeat("a ", 129), "a\u202eb", "\ufeff", "\xff", "a\nb"} {
		if _, e := m.Classer(s, 0); e == nil {
			t.Fatal("contrôle du texte")
		}
	}
	for _, n := range []int{-1, 101} {
		if _, e := m.Classer("chat", n); e == nil {
			t.Fatal("seuil")
		}
	}
	var vide *Modele
	if _, e := vide.Classer("vide", 0); e == nil {
		t.Fatal("modèle vide")
	}
}
func TestPartage(t *testing.T) {
	m, e := Apprendre(base)
	if e != nil {
		t.Fatal(e)
	}
	ref, _ := m.Classer("imprimnte", 0)
	var g sync.WaitGroup
	for range 12 {
		g.Go(func() {
			autre, e := Apprendre(base)
			if e != nil {
				t.Error(e)
				return
			}
			for range 70 {
				a, e := m.Classer("imprimnte", 0)
				b, _ := autre.Classer("imprimnte", 0)
				if e != nil || a != ref || a != b {
					t.Error("classement instable")
					return
				}
			}
		})
	}
	g.Wait()
}
func FuzzClassement(f *testing.F) {
	m, e := Apprendre(base)
	if e != nil {
		f.Fatal(e)
	}
	for _, s := range []string{"a b", "हिन्दी में", "مساعدة", "...!!", "imprimnte", "connexion internet", strings.Repeat("abcdefghijklmnop", 64)} {
		f.Add(s, 60)
	}
	f.Fuzz(func(t *testing.T, s string, n int) {
		r, e := m.Classer(s, n)
		if e != nil {
			return
		}
		if r.Score < 0 || r.Score > 100 || r.Indice < 0 || r.Indice > 3 || r.Score < n && r.Indice != 0 {
			t.Fatal(r)
		}
		z, e := m.Classer(s, n)
		if z != r || e != nil {
			t.Fatal("instable")
		}
	})
}
