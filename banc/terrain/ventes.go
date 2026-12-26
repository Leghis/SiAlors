// Évalue les fonctions natives exposées par ia.prevoir et ia.prevoirStable.
// Le fichier de développement ne contient aucune des douze dernières semaines.
package main

import (
	"encoding/json"
	"os"
	"sialors/intelligence"
)

type mesure struct {
	Erreur     int64   `json:"erreurAbsolue"`
	MAE        float64 `json:"mae"`
	Cas        int     `json:"cas"`
	Incertains int     `json:"incertains,omitempty"`
}

func somme(xs []int64) int64 {
	var s int64
	for _, x := range xs {
		s += x
	}
	return s
}
func main() {
	var ventes [][]int64
	if e := json.NewDecoder(os.Stdin).Decode(&ventes); e != nil || len(ventes) != 100 {
		panic("100 séries attendues")
	}
	debut, fin := 24, 40
	if len(os.Args) == 2 && os.Args[1] == "test" {
		debut, fin = 40, 52
	}
	bilan := map[string]mesure{}
	for _, xs := range ventes {
		if len(xs) != fin*7 {
			panic("séparation des périodes incorrecte")
		}
		for i := debut * 7; i < len(xs); i += 7 {
			historique := xs[:i:i]
			observe := somme(xs[i : i+7])
			mesurer := func(n string, q int64, incertain bool) {
				v := bilan[n]
				err := q - observe
				if err < 0 {
					err = -err
				}
				v.Erreur += err
				v.Cas++
				v.MAE = float64(v.Erreur) / float64(v.Cas)
				if incertain {
					v.Incertains++
				}
				bilan[n] = v
			}
			mesurer("derniere", somme(xs[i-7:i]), false)
			mesurer("moyenne4", (somme(xs[i-28:i])+2)/4, false)
			for n, f := range map[string]func([]int64, int) (intelligence.Prevision, error){"prevoir": intelligence.Prevoir, "prevoirStable": intelligence.PrevoirStable} {
				p, e := f(historique, 7)
				if e != nil {
					panic(e)
				}
				mesurer(n, p.Valeur, p.Incertain)
			}
		}
	}
	if e := json.NewEncoder(os.Stdout).Encode(bilan); e != nil {
		panic(e)
	}
}
