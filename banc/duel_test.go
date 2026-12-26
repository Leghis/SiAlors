package main

import (
	"fmt"
	"os"
	"reflect"
	"sialors/moteur"
	"strings"
	"testing"
)

// Tous les fichiers sont déterministes et régénérés par experience.py.
// La campagne est séparée des tests unitaires pour ne pas exiger de CSV
// externes dans une extraction neuve du dépôt.
func TestDuel(t *testing.T) {
	if os.Getenv("SIALORS_DUEL") != "1" {
		t.Skip("utiliser make duel")
	}
	for _, n := range []string{"site", "varie", "reserve", "diffusion", "rendement", "echeance", "export", "qualite", "location", "entretien", "achats", "tri", "recours", "relais", "colisage", "uniques"} {
		s := read(n + ".csv")
		id := n
		if id == "uniques" {
			id = "tri"
		}
		a, b := regles(id)
		ref := directCas(s, id, nil)
		if !reflect.DeepEqual(ref, specialise(s, id)) {
			t.Fatal(n)
		}
		r, e := a.Comparer(b, s)
		if e != nil || !reflect.DeepEqual(ref, r) {
			t.Fatal(n, e)
		}
		// Fenêtres tournantes. Chaque dossier figure au moins une fois parmi
		// les 200 premiers résultats tout en parcourant la voie accélérée.
		h, corps, _ := strings.Cut(s, "\n")
		lignes := strings.Split(strings.TrimSuffix(corps, "\n"), "\n")
		if len(lignes) != 10000 {
			t.Fatal("volume")
		}
		liste := append(lignes, lignes[:2048]...)
		for i := 0; i < len(lignes); i += 200 {
			csv := h + "\n" + strings.Join(liste[i:i+2048], "\n") + "\n"
			r, e = a.Comparer(b, csv)
			if e != nil || !reflect.DeepEqual(r, directCas(csv, id, nil)) {
				t.Fatal(n, i, e)
			}
			for _, p := range []*moteur.Programme{a, b} {
				f, e := p.Simuler(csv)
				g, err := p.Simuler("\ufeff" + csv)
				if e != nil || err != nil || !reflect.DeepEqual(f, g) {
					t.Fatal(n, i, e, err)
				}
			}
		}
	}
}

func BenchmarkDuel(b *testing.B) {
	for _, nom := range []string{"site", "tri", "relais", "colisage", "uniques"} {
		chemin := nom + ".csv"
		if _, err := os.Stat(chemin); err != nil {
			b.Skip("générer les fichiers avec make comparer")
		}
		src := read(chemin)
		id := nom
		if id == "uniques" {
			id = "tri"
		}
		p, q := regles(id)
		for _, mode := range []string{"Go", "SiAlors"} {
			b.Run(fmt.Sprintf("%s/%s", nom, mode), func(b *testing.B) {
				b.ReportAllocs()
				for b.Loop() {
					if mode == "Go" {
						if specialise(src, id).Total != 10000 {
							b.Fatal()
						}
					} else if x, e := p.Comparer(q, src); e != nil || x.Total != 10000 {
						b.Fatal(e)
					}
				}
			})
		}
	}
}
