// go run ./projets/assistance
package main

import (
	"fmt"
	"sialors/classement"
)

func main() {
	ex := []classement.Exemple{
		{Classe: "papier", Texte: "imprimante impression papier"},
		{Classe: "papier", Texte: "imprimer une feuille"},
		{Classe: "réseau", Texte: "connexion internet wifi"},
		{Classe: "réseau", Texte: "réseau routeur sans fil"},
	}
	m, e := classement.Apprendre(ex)
	if e != nil {
		panic(e)
	}
	for _, s := range []string{"imprimnte", "connexion internet", "..."} {
		r, e := m.Classer(s, 60)
		if e != nil {
			panic(e)
		}
		if r.Indice == 0 {
			fmt.Printf("%s → à relire\n", s)
			continue
		}
		fmt.Printf("%s → suggestion %s (%d/100)\n", s, r.Classe, r.Score)
	}
}
