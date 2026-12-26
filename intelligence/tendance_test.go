package intelligence

import (
	"slices"
	"testing"
)

func TestTendanceHorsEchantillon(t *testing.T) {
	v := make([]int64, 23)
	for i := range v {
		v[i] = int64(7 + i*3)
	}
	original := slices.Clone(v)
	p, e := Tendance(v, 1)
	if e != nil || p.Valeur != 76 || p.Methode != "pente médiane" || p.Incertain || p.Temoins != 6 || p.Erreur != 0 || !slices.Equal(v, original) {
		t.Fatal(e, p)
	}
	v[22] = 1000000000
	q, e := Tendance(v, 1)
	if e != nil || q.Methode != p.Methode || q.Valeur != p.Valeur || !q.Incertain || q.Erreur == 0 {
		t.Fatal("la pointe doit élargir l'incertitude", e, q)
	}
	if p, e := Tendance(v[:9], 1); e != nil || !p.Incertain || p.Temoins != 0 {
		t.Fatal(e, p)
	}
	for _, h := range []int{-1, 0, 3, 91} {
		if _, e := Tendance(v, h); e == nil {
			t.Fatal(h)
		}
	}
	for i := range 100 {
		xs := make([]int64, 23*90+i)
		for j := range xs {
			xs[j] = 1000000000
		}
		if p, e := Tendance(xs, 90); e != nil || p.Valeur != 90000000000 || p.Erreur != 0 {
			t.Fatal(e, p)
		}
	}
	v[0] = -1
	if _, e := Tendance(v, 1); e == nil {
		t.Fatal("négatif accepté")
	}
}
func BenchmarkTendance(b *testing.B) {
	xs := make([]int64, 23)
	for j := range xs {
		xs[j] = int64(3*j + 4)
	}
	b.ReportAllocs()
	for b.Loop() {
		if p, e := Tendance(xs, 1); e != nil || p.Valeur != 73 {
			b.Fatal(p, e)
		}
	}
}
func TestCycleEtLimitesChronologiques(t *testing.T) {
	xs := make([]int64, 23)
	for j := range xs {
		xs[j] = []int64{11, 64, 7, 40}[j%4]
	}
	p, e := Tendance(xs, 1)
	if e != nil || p.Valeur != 40 || p.Methode != "cycle" || p.Erreur != 0 {
		t.Fatal(e, p)
	}
	for j := 17; j < 23; j++ {
		xs[j] = 1
	}
	q, e := Tendance(xs, 1)
	if e != nil || q.Methode != p.Methode || !q.Incertain {
		t.Fatal(e, q)
	}
}

func TestChangementDeNiveau(t *testing.T) {
	for _, niveau := range []int64{4, 400} {
		x := make([]int64, 23)
		for i := range x {
			x[i] = 100
		}
		for i := 1; i <= 3; i++ {
			x[len(x)-i] = niveau
			p, e := Tendance(x, 1)
			if e != nil {
				t.Fatal(e)
			}
			if i < 3 && p.Methode == "changement de niveau" {
				t.Fatal("signal trop précoce")
			}
			if i == 3 && (p.Valeur != niveau || p.Methode != "changement de niveau" || !p.Incertain) {
				t.Fatal(p)
			}
		}
	}
}
