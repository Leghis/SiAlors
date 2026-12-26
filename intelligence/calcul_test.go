package intelligence

import "testing"

func TestCalcul(t *testing.T) {
	xs := []int64{12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27}
	p, e := Prevoir(xs, 1)
	if e != nil || p.Valeur != 28 || p.Incertain {
		t.Fatal(p, e)
	}
	p, e = Prevoir(append(xs, 300), 1)
	if e != nil || !p.Incertain {
		t.Fatal(p, e)
	}
	if _, e = Prevoir(xs, 9); e == nil {
		t.Fatal("série trop courte")
	}
	if _, e = Prevoir([]int64{1, -2, 3}, 1); e == nil {
		t.Fatal("volume négatif")
	}
	a, e := Anomalie(xs, 222, 5)
	if e != nil || !a.Anormale || xs[0] != 12 {
		t.Fatal(a, e)
	}
	y := make([]int64, len(xs))
	for i, x := range xs {
		y[i] = 3*x + 2
	}
	h, e := Delai(xs, y, 15)
	if e != nil || h.Valeur != 47 || h.Incertain || h.Erreur != 0 {
		t.Fatal(h, e)
	}
	h, e = Delai(xs, y, 90)
	if e != nil || !h.Incertain {
		t.Fatal(h, e)
	}
}
func TestPlans(t *testing.T) {
	offres := []Offre{{"Pin", 17000, 9, 50}, {"Chêne", 20000, 3, 30}, {"Orme", 18000, 2, 4}}
	p, e := Choisir(13, 300000, 7, offres, 3)
	if e != nil || p.Montant != 260000 || p.Fournisseur != "Chêne" || p.Incertain || p.Ecartees != 2 {
		t.Fatal(p, e)
	}
	for _, n := range []int64{1, 2} {
		p, e = Choisir(13, 300000, 7, offres, n)
		if e != nil || !p.Incertain || p.Montant != 0 || p.Fournisseur != "" {
			t.Fatal(p, e)
		}
	}
	p, e = Choisir(13, 100000, 7, offres, 3)
	if e != nil || !p.Incertain {
		t.Fatal(p, e)
	}
	p, e = Choisir(13, 300000, 7, nil, 3)
	if e != nil || !p.Incertain {
		t.Fatal(p, e)
	}
}

func TestAlternance(t *testing.T) {
	var x []int64
	for j := range 112 {
		x = append(x, int64(10+20*(j%14/7)))
	}
	for _, k := range []int64{-1, 0, 1, 15, 129, 1 << 61} {
		if _, e := Rythme(x, 10, 2, k); e == nil {
			t.Fatal(k)
		}
	}
	for _, v := range []int64{8, 10, 12, 18, 30} {
		a, e := Rythme(x, v, 2, 14)
		if e != nil || a.Anormale != (v > 12) || a.Centre != 10 {
			t.Fatal(v, a, e)
		}
	}
	a, e := Rythme(append(x, x[:7]...), 30, 2, 14)
	if e != nil || a.Centre != 30 || a.Anormale {
		t.Fatal(a, e)
	}
}
