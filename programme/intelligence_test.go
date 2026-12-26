package programme

import (
	"strings"
	"testing"
)

func TestIntelligenceEtLimites(t *testing.T) {
	const train = `  soit jeu = [ia.Exemple("stock", "lampe stock"), ia.Exemple("vente", "vente prix")]
  soit m = ia.apprendre(jeu, "jeu-1")
`
	for _, cas := range []struct {
		code, attendu string
		refus         bool
	}{
		{train + `  soit b = ia.evaluer(m, jeu, 0)
  afficher b.justes
  afficher b.erreurs
  afficher b.relectures
  afficher b.version
  afficher ia.classer(m, "zzzz", 0).relire`, "2\n0\n0\njeu-1\nvrai\n", false},
		{train + `  afficher ia.classer(m, "vente", 101).classe`, "seuil", true},
		{train + `  soit autre = ia.renforcer(jeu, "x")`, "une fois", true},
		{`  afficher ia.prevoir(ia.Serie("a b", [1,2,3,4,5,6,7,8]), 1).valeur`, "version", true},
		{`  afficher ia.rythme(ia.Serie("a", [1,2,3,4,5,6,7,8]), 4, 3, 14).anormale`, "incompatibles", true},
		{`  variable choix = liste(ia.Plan)
  pour chaque n dans intervalle(1, 6)
    soit p = ia.choisir(n, 2000, 7, [ia.Offre("A", 50, 9, 100),ia.Offre("B", 100, 2, 10)], 2)
    ajouter p à choix
  fin
  pour chaque plan dans choix
    afficher plan.montant
  fin`, "100\n200\n300\n400\n500\n", false},
		{`  afficher ia.choisir(10, 2000, 7, [ia.Offre("A", 50, 3, 100),ia.Offre("B", 100, 2, 10)], 1).incertain`, "vrai\n", false},
	} {
		for _, c := range []func(string, map[string]string) (*Programme, error){Compiler, Reference} {
			p, e := c("utiliser ia\nprogramme audit\n"+cas.code+"\nfin\n", nil)
			if e != nil {
				t.Fatal(e)
			}
			r, e := p.Executer(Options{})
			if cas.refus {
				if e == nil || !strings.Contains(e.Error(), cas.attendu) {
					t.Fatal(cas.attendu, e)
				}
			} else if e != nil || r.Sortie != cas.attendu {
				t.Fatal(cas.attendu, r, e)
			}
		}
	}
}
