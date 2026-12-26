package hote_test

import (
	"fmt"
	"os"
	"sialors/hote"
	"sialors/moteur"
	"time"
)

// Cet exemple suppose que l'application a déjà authentifié le sujet,
// vérifié son droit, relu le fichier et approuvé la règle chargée.
func ExampleApprouver() {
	source, err := os.ReadFile("../projets/controles/export.sialors")
	if err != nil {
		panic(err)
	}
	p, err := moteur.Compiler(string(source))
	if err != nil {
		panic(err)
	}
	demande := hote.Demande{
		Sujet: "agent-07", Revision: "fichier-A", Capacite: "partage",
		Donnees: map[string]string{"masque": "vrai", "lignes": "120"},
	}
	accord, err := hote.Approuver(p, demande, 2*time.Minute)
	if err != nil {
		panic(err)
	}
	avis, err := accord.Utiliser(p, demande)
	if err != nil {
		panic(err)
	}
	fmt.Println(avis.Proposition)
	_, err = accord.Utiliser(p, demande)
	fmt.Println(err)
	// Output:
	// Relecture du fichier
	// accord absent ou déjà utilisé
}
