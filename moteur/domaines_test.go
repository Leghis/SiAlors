package moteur

import "testing"

func TestDomaines(t *testing.T) {
	cas := []struct {
		d      string
		lignes [4]int
	}{
		{"ia", [4]int{6, 5, 4, 4}},
		{"donnees", [4]int{6, 4, 5, 6}},
		{"boutique", [4]int{4, 6, 5, 4}},
		{"devops", [4]int{4, 6, 5, 4}},
		{"apprendre", [4]int{5, 4, 3, 4}},
	}
	for _, c := range cas {
		t.Run(c.d, func(t *testing.T) {
			p := programme(t, c.d+"/regle.sialors")
			tests := p.Tester()
			if len(tests) != 3 {
				t.Fatal(len(tests))
			}
			for _, x := range tests {
				if !x.OK {
					t.Fatal(x)
				}
			}
			b, err := p.Simuler(charger(t, c.d+"/lot.csv"))
			if err != nil {
				t.Fatal(err)
			}
			if b.Total != 4 {
				t.Fatal(b.Total)
			}
			for i, d := range b.Details {
				if d.Apres.Ligne != c.lignes[i] {
					t.Errorf("%s ligne %d, attendu %d", d.ID, d.Apres.Ligne, c.lignes[i])
				}
			}
		})
	}
}
