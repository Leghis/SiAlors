package main

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"os"
	"reflect"
	"runtime"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
	"strings"
)

// Modifier aussi les exemples aux bornes. Ces 120 fichiers ne sont pas
// les trois cas historiques recopiés sous des noms différents.
func variantes(source, nom string, j int) string {
	switch nom {
	case "colisage":
		n := 5 + j
		return strings.NewReplacer("complets >= 4", "complets >= "+strconv.Itoa(n), "pieces = 40,", "pieces = "+strconv.Itoa(n*10)+",").Replace(source)
	case "tri":
		return strings.NewReplacer("classe livraison", "classe quai_"+strconv.Itoa(j), "motif = livraison", "motif = quai_"+strconv.Itoa(j), "Logistique", "Quai "+strconv.Itoa(j)).Replace(source)
	case "relais":
		h := 13 + j
		return strings.NewReplacer("entier = 24", "entier = "+strconv.Itoa(h*2), "heures = 12\n  alors proposer", "heures = "+strconv.Itoa(h)+"\n  alors proposer").Replace(source)
	}
	panic(nom)
}

func testerCourtes(c *programme.Programme, edition bool) {
	var cas []etape
	for _, nom := range []string{"colisage", "tri", "relais"} {
		s := fichier("projets/controles/" + nom + ".sialors")
		essai := etape{Nom: nom, Mesures: map[string]*mesure{"Go": {}, "SIA2": {}}}
		var doc *programme.Document
		if edition {
			doc = c.Document()
			defer doc.Oublier()
		}
		h := sha256.New()
		vus := map[string]bool{}
		for j := 0; j < tours+4; j++ {
			v := variantes(s, nom, j)
			if v == s || vus[v] {
				panic("source répétée")
			}
			vus[v] = true
			if j >= 4 {
				fmt.Fprintf(h, "%d:%s", len(v), v)
			}
			direct := func() any { return ok(moteur.CompilerProjet(v, nil)) }
			natif := func() any { return ok(programme.LierDecision(ok(c.TraduireDecision(v, nil)))) }
			if edition {
				natif = func() any {
					p, n, err := doc.CompilerDecision(v)
					if err != nil || j > 0 && n < 1 {
						panic("édition non vérifiée")
					}
					essai.Lignes = n
					return p
				}
			}
			var ref []moteur.ResultatTest
			for k := 0; k < 2; k++ {
				id, fn := "Go", direct
				if (j+k)%2 == 1 {
					id, fn = "SIA2", natif
				}
				if j < 4 {
					puits = fn()
				} else {
					runtime.GC()
					essai.Mesures[id].prendre(fn)
				}
				tests := puits.(*moteur.Programme).Tester()
				if len(tests) != 3 || k == 1 && !reflect.DeepEqual(tests, ref) {
					panic("réponses divergentes")
				}
				for _, t := range tests {
					if !t.OK {
						panic(t.Nom)
					}
				}
				ref = tests
			}
		}
		for _, m := range essai.Mesures {
			m.finir()
		}
		essai.Empreinte = fmt.Sprintf("%x", h.Sum(nil))
		cas = append(cas, essai)
	}
	if e := json.NewEncoder(os.Stdout).Encode(map[string]any{"version": moteur.Version, "cpu": runtime.GOARCH, "tours": tours, "cas": cas}); e != nil {
		panic(e)
	}
}
