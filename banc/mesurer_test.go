package main

import (
	"fmt"
	"reflect"
	"sialors/moteur"
	"strings"
	"testing"
	"time"
)

func TestTemoinSupport(t *testing.T) {
	a, err := moteur.Compiler(read("../exemples/support/avant.sialors"))
	if err != nil {
		t.Fatal(err)
	}
	b, err := moteur.Compiler(read("../exemples/support/apres.sialors"))
	if err != nil {
		t.Fatal(err)
	}
	var csv strings.Builder
	csv.WriteString("id,réponse,attente\n")
	for _, rep := range []string{"aucune", "automatique", "humaine", "inconnue"} {
		for n := 0; n <= 720; n++ {
			fmt.Fprintf(&csv, "%s%d,%s,%d min\n", rep, n, rep, n)
		}
	}
	attendu, e := a.Comparer(b, csv.String())
	if e != nil {
		t.Fatal(e)
	}
	verifierPartage(a, b, csv.String(), toutes(a, b, csv.String()))
	if !reflect.DeepEqual(attendu, direct(csv.String())) {
		t.Fatal("le programme témoin diverge de la règle de support")
	}
}

func TestNouveauxTemoins(t *testing.T) {
	for _, nom := range []string{"reserve", "diffusion", "rendement", "echeance", "export", "qualite", "tri", "location", "entretien", "achats", "recours", "colisage", "relais"} {
		a, b := regles(nom)
		csv := read("../projets/controles/" + nom + ".csv")
		var notes []avis
		temoin := directCas(csv, nom, &notes)
		verifierPartage(a, b, csv, notes)
		bilan, err := a.Comparer(b, csv)
		if err != nil || !reflect.DeepEqual(temoin, bilan) || !reflect.DeepEqual(notes, toutes(a, b, csv)) {
			t.Fatal(nom, err)
		}
	}
}

func TestDatesTemoin(t *testing.T) {
	for _, a := range []int{0, 1, 1600, 1899, 1900, 2000, 2024, 2027, 2100, 2400, 9999} {
		for m := 0; m < 14; m++ {
			for j := 0; j <= 32; j++ {
				s := fmt.Sprintf("%04d-%02d-%02d", a, m, j)
				_, e := time.Parse(time.DateOnly, s)
				if dateValide(s) != (a != 0 && e == nil) {
					t.Fatal(s)
				}
			}
		}
	}
	for _, s := range []string{"2027/01/01", "2027-01-01z", "2027-1-01", "2027-01-0a"} {
		if dateValide(s) {
			t.Fatal(s)
		}
	}
}
