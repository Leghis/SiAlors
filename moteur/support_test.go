package moteur

import (
	"os"
	"strings"
	"testing"
)

func charger(t testing.TB, path string) string {
	t.Helper()
	s, err := os.ReadFile("../exemples/" + path)
	if err != nil {
		t.Fatal(err)
	}
	return string(s)
}
func programme(t testing.TB, path string) *Programme {
	t.Helper()
	p, err := Compiler(charger(t, path))
	if err != nil {
		t.Fatal(err)
	}
	return p
}
func TestSupport(t *testing.T) {
	a := programme(t, "support/avant.sialors")
	b := programme(t, "support/apres.sialors")
	for _, p := range []*Programme{a, b} {
		for _, r := range p.Tester() {
			if !r.OK {
				t.Fatal(r)
			}
		}
	}
	data := charger(t, "support/tickets.csv")
	r, err := a.Comparer(b, data)
	if err != nil {
		t.Fatal(err)
	}
	if r.Total != 6 || r.Changements != 2 || r.Details[0].ID != "43" || r.Details[1].ID != "44" || r.Details[1].Apres.Ligne != 6 {
		t.Fatal(r)
	}
	for _, d := range []string{"7200 s", "120 min", "2 h", "1 j"} {
		v, err := b.Evaluer(map[string]string{"réponse": "automatique", "attente": d})
		if err != nil || v.Proposition != "Prioritaire" {
			t.Fatal(d, v, err)
		}
	}
}
func TestBorne(t *testing.T) {
	p, err := Compiler(strings.Replace(charger(t, "support/apres.sialors"), ">=", ">", 1))
	if err != nil {
		t.Fatal(err)
	}
	if p.Tester()[1].OK {
		t.Fatal("la régression sur le seuil est passée inaperçue")
	}
}
