package moteur

import (
	"fmt"
	"strings"
	"testing"
)

func BenchmarkComparaisonTexte10000(b *testing.B) {
	a := programme(b, "support/avant.sialors")
	p := programme(b, "support/apres.sialors")
	var csv strings.Builder
	csv.WriteString("id,réponse,attente\n")
	reponses := []string{"automatique", "humaine", "inconnue", "aucune"}
	for i := 0; i < 10000; i++ {
		fmt.Fprintf(&csv, "ticket-%06d,%s,%d min\n", i, reponses[i%4], i%240)
	}
	s := csv.String()
	b.ReportAllocs()
	for b.Loop() {
		r, e := a.Comparer(p, s)
		if e != nil || r.Changements != 2480 || r.Total != 10000 {
			b.Fatal(e)
		}
	}
}
