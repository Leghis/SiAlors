package main

import (
	"math/rand/v2"
	"os"
	"sialors/compilateur"
	"sialors/programme"
	"strconv"
	"strings"
	"testing"
)

// Préparer les deux lecteurs hors mesure. Le lot reste toujours en mémoire.
func programmes(nom string) [2]*programme.Programme {
	source := string(valeur(os.ReadFile(nom + ".sialors")))
	c := valeur(programme.Lier(programme.Image{Corps: compilateur.Amorce2()}))
	image, pr, err := c.TraduireProjet(source, nil)
	if err != nil {
		panic(err)
	}
	return [2]*programme.Programme{valeur(programme.Lier(image)), valeur(pr.Compiler())}
}

func lireLot(s string) programme.Options {
	return programme.Options{Acces: func(d, v string) (string, error) {
		if d != "lecture:mesures.txt" || v != "" {
			panic("permission inattendue")
		}
		return s, nil
	}}
}

func TestQuais(t *testing.T) {
	const fichier = "200003\n600036\n100005\n300019\n800016\n400017\n500099\n700060\n1000008\n"
	// Sur le quai 2, les deux colis restent dans l'ordre des entrées.
	const attendu = "16\n800016\n5\n100005\n11\n200003\n1000008\n19\n300019\n17\n400017\n99\n500099\n36\n600036\n60\n700060\n"
	if quais(fichier) != attendu || quaisDenses(fichier) != attendu {
		t.Fatal("ordre des colis")
	}
	for _, nom := range []string{"quais", "quais-direct"} {
		for _, p := range programmes(nom) {
			r, e := p.Executer(lireLot(fichier))
			if e != nil || r.Sortie != attendu {
				t.Fatal(nom, r.Sortie, e)
			}
			limite := lireLot(fichier)
			limite.Budget = r.Operations - 1
			for _, test := range []struct {
				opt   programme.Options
				cause string
			}{
				{programme.Options{}, ""},
				{lireLot(fichier + "200062\n"), "clé répétée"},
				{lireLot(fichier + "x\n"), ""},
				{limite, "budget"},
			} {
				rep, e := p.Executer(test.opt)
				if e == nil || !strings.Contains(e.Error(), test.cause) || rep.Sortie != "" {
					t.Fatalf("%s, refus attendu pour %q, sortie %q, erreur %v", nom, test.cause, rep.Sortie, e)
				}
			}
			if apres, e := p.Executer(lireLot(fichier)); e != nil || apres != r {
				t.Fatal("état après refus", e)
			}
		}
	}
}

func BenchmarkQuais(b *testing.B) {
	rng := rand.New(rand.NewPCG(124, 783))
	var entree strings.Builder
	for _, i := range rng.Perm(10000) {
		entree.WriteString(strconv.Itoa((i+1)*100000 + 1 + rng.IntN(50000)))
		entree.WriteByte('\n')
	}
	s := entree.String()
	expect := quais(s)
	if quaisDenses(s) != expect {
		b.Fatal("quais denses")
	}
	b.Run("GoDense", func(b *testing.B) {
		b.ReportAllocs()
		for b.Loop() {
			quaisDenses(s)
		}
	})
	b.Run("Go", func(b *testing.B) {
		b.ReportAllocs()
		for b.Loop() {
			quais(s)
		}
	})
	for _, nom := range []string{"quais", "quais-direct"} {
		p := programmes(nom)[0]
		opts := lireLot(s)
		r := valeur(p.Executer(opts))
		if r.Sortie != expect {
			b.Fatal(nom)
		}
		b.Run(nom, func(b *testing.B) {
			b.ReportAllocs()
			for b.Loop() {
				valeur(p.Executer(opts))
			}
			b.ReportMetric(float64(r.Memoire), "octets-logiques/op")
			b.ReportMetric(float64(r.Operations), "instructions/op")
		})
	}
}
