package moteur

import (
	"fmt"
	"strings"
	"testing"
)

// Ces mesures sont aussi exécutées contre la 0.5 sans modifier ses sources.
func BenchmarkPreparerLarge(b *testing.B) {
	p := compilerTest(b, "entrée a : entier\nentrée b : entier\nentrée c : entier\nentrée d : entier\nentrée e : entier\nentrée f : entier\nentrée g : entier\nentrée h : entier\nsi h > $a alors vérifier")
	var sb strings.Builder
	sb.WriteString("id,a,b,c,d,e,f,g,h\n")
	for i := 0; i < 50000; i++ {
		fmt.Fprintf(&sb, "%d,1,2,3,4,5,6,7,8\n", i)
	}
	s := sb.String()
	for b.Loop() {
		j, e := p.Preparer(s)
		if e != nil || len(j.ids) != 50000 {
			b.Fatal(e)
		}
	}
}
func BenchmarkTrace(b *testing.B) {
	p := programme(b, "support/apres.sialors")
	data := map[string]string{"réponse": "automatique", "attente": "2 h"}
	if _, _, e := p.Expliquer(data); e != nil {
		b.Fatal(e)
	}
	for b.Loop() {
		d, t, e := p.Expliquer(data)
		if e != nil || len(t.Empreinte) != 64 || t.Action != d.Action || d.Proposition != "Prioritaire" {
			b.Fatal(e)
		}
	}
}
func BenchmarkComparaison100000(b *testing.B) {
	a := programme(b, "support/avant.sialors")
	p := programme(b, "support/apres.sialors")
	s := dossiers(100000)
	for b.Loop() {
		r, e := a.Comparer(p, s)
		if e != nil || r.Total != 100000 || r.Changements != 49960 {
			b.Fatal(e, r.Changements)
		}
	}
}
