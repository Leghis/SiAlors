package programme

import (
	"strings"
	"testing"
)

// La dernière ligne occupe 21 octets avec le signe du plus petit entier
// et le saut de ligne. La limite doit rester inclusive, sans sortie partielle.
func TestAffichageEntierALaLimite(t *testing.T) {
	c := amorcer(t)
	for _, extra := range []int{0, 1} {
		source := `programme fin_de_sortie
  pour chaque n dans intervalle(0, 2047)
    afficher "` + strings.Repeat("a", 511) + `"
  fin
  afficher "` + strings.Repeat("b", 490+extra) + `"
  afficher -9223372036854775807 - 1
fin`
		ref, p, e, f := deuxTypes(t, c, source, nil)
		if e != nil || f != nil {
			t.Fatal(e, f)
		}
		for _, pr := range []*Programme{ref, p} {
			r, err := pr.Executer(Options{})
			if extra == 0 {
				if err != nil || len(r.Sortie) != 1<<20 || !strings.HasSuffix(r.Sortie, "b\n-9223372036854775808\n") {
					t.Fatal(err, len(r.Sortie))
				}
			} else if err == nil || !strings.Contains(err.Error(), "sortie supérieure") || r.Sortie != "" {
				t.Fatal(err, len(r.Sortie))
			}
		}
	}
	deuxMachines(t, `programme signes
  afficher 0
  afficher 1
  afficher -1
  afficher 9223372036854775807
  afficher vrai
  afficher "fin"
fin`, "0\n1\n-1\n9223372036854775807\nvrai\nfin\n")
}
