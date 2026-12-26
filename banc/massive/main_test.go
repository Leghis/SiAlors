package main

import (
	"sialors/classement"
	"testing"
)

func TestTemoinGroupe(t *testing.T) {
	// Les classes 0 et 3 ne font pas partie de ce groupe.
	ids := map[string]int{"sans": 0, "a": 1, "b": 2, "autre": 3}
	classifier := temoin([]classement.Exemple{
		{Classe: "a", Texte: "un un deux trois quatre cinq six"},
		{Classe: "b", Texte: "sept sept huit neuf dix onze douze"},
	}, ids)
	for texte, attendu := range map[string]int{"un": 1, "SEPT": 2, "un sept": 4, "absence": 4, "un un sept": 1} {
		if n := classifier(texte); n != attendu {
			t.Fatal(texte, n)
		}
	}
}
func TestDossiers(t *testing.T) {
	e := essai{}
	for _, paire := range [][2]int{{0, 0}, {1, 1}, {0, 1}, {1, 2}} {
		e.ajouter(2, paire[0], paire[1])
	}
	e.clore()
	if e.Dossiers != 4 || e.Erreurs != 1 || e.Relectures != 1 || e.Justes != 2 || e.MacroF1 != 58.33 {
		t.Fatal(e)
	}
}
