package main

import (
	"fmt"
	"os"
	"sialors/compilateur"
	"sialors/programme"
	"testing"
)

// Les empreintes et les sorties sont vérifiées hors mesure par mesurer.py.
// Ces profils séparent les allocations du coût de transport du protocole.
func BenchmarkCompilation(b *testing.B) {
	c := verifier(programme.Lier(programme.Image{Corps: compilateur.Amorce2()}))
	for _, n := range []string{"tri", "relais", "colisage"} {
		source := string(verifier(os.ReadFile("../../projets/controles/" + n + ".sialors")))
		b.Run(n, func(b *testing.B) {
			for b.Loop() {
				verifier(programme.LierDecision(verifier(c.TraduireDecision(source, nil))))
			}
		})
	}
}
func BenchmarkDestinations(b *testing.B) {
	d := os.Getenv("SIALORS_LOTS")
	if d == "" {
		b.Skip("utiliser le script memoire.py")
	}
	for _, n := range []string{"equilibre", "absentes", "pointe", "tarifs"} {
		if n == "tarifs" && os.Getenv("SIALORS_TEMOIN") == "dev.3" {
			continue
		}
		s := string(verifier(os.ReadFile(d + "/" + n + ".csv")))
		attendu := string(verifier(os.ReadFile(d + "/" + n + ".txt")))
		programme := "tri"
		if n == "tarifs" {
			programme = n
		}
		for _, mode := range []string{"SiAlors", "Reference", "Go"} {
			b.Run(fmt.Sprintf("%s/%s", n, mode), func(b *testing.B) {
				traiter := preparer(programme, mode)
				if traiter(s) != attendu {
					b.Fatal("sortie différente avant profil")
				}
				var sortie string
				for b.Loop() {
					sortie = traiter(s)
				}
				if sortie != attendu {
					b.Fatal("sortie différente après profil")
				}
			})
		}
	}
}
