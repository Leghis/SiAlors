package intelligence

import (
	"math/rand/v2"
	"slices"
	"testing"
)

func TestSurveillerLesDeuxPremiersJours(t *testing.T) {
	for _, niveau := range []int64{50, 200} {
		xs := slices.Repeat([]int64{100}, 23)
		for n := range 8 {
			xs[n+15] = niveau
			historique := xs[:n+16]
			sauvegarde := slices.Clone(historique)
			d, e := Surveiller(historique, 1)
			q, err := Tendance(historique, 1)
			if e != nil || err != nil || q != d.Prevision || !slices.Equal(historique, sauvegarde) || d.Politique != "vigilance-1" || d.Suite != int64(n+1) || d.Incertain != (n < 3) || (d.Motif != "") != d.Incertain || d.Dernier != niveau || (n > 0 && d.Valeur != niveau) || (n == 0 && d.Valeur != 100) {
				t.Fatal(n, d, e, q, err)
			}
		}
	}
}

func TestPointeCycleEtRecul(t *testing.T) {
	haut := slices.Repeat([]int64{100}, 23)
	haut[15], haut[21], haut[22] = 320, 320, 320
	d, e := Surveiller(haut, 1)
	if e != nil || d.Suite != 2 || !d.Incertain || d.Valeur != 100 || d.Methode != "pointes répétées" {
		t.Fatal(d, e)
	}
	for i := range haut {
		haut[i] = []int64{100, 100, 100, 100, 100, 100, 100, 400}[i%8]
	}
	for i := 0; i < 8; i++ {
		v := make([]int64, 23)
		for j := range v {
			v[j] = []int64{100, 100, 100, 100, 100, 100, 100, 400}[(i+j)%8]
		}
		p, e := Surveiller(v, 1)
		if e != nil || p.Suite != 0 || p.Incertain || p.Valeur != v[15] {
			t.Fatal(i, p, e)
		}
	}
	for n := 9; n < 15; n++ {
		d, e := Surveiller(haut[:n], 1)
		if e != nil || !d.Incertain || d.Motif != "historique insuffisant" {
			t.Fatal(n, d, e)
		}
	}
	for i := range haut {
		haut[i] = 100
	}
	for i := 19; i < len(haut); i++ {
		haut[i] = 0
	}
	if p, e := Surveiller(haut, 1); e != nil || !p.Incertain || p.Valeur != 0 {
		t.Fatal(p, e)
	}
}

func TestSurveillerPeriodesCompletes(t *testing.T) {
	rng := rand.New(rand.NewPCG(88, 505))
	for i := range 1200 {
		h := 1 + rng.IntN(90)
		n := 9 + rng.IntN(15)
		v := make([]int64, n*h)
		sommes := make([]int64, n)
		for j := range v {
			v[j] = rng.Int64N(10000)
			sommes[j/h] += v[j]
		}
		d, e := Surveiller(append(make([]int64, h-1), v...), h)
		q, f := Surveiller(sommes, 1)
		if e != nil || f != nil || d != q || d.Bas < 0 || d.Bas > d.Valeur || d.Haut < d.Valeur || d.Dernier != sommes[n-1] || d.Temoins != int64(min(6, (n-9)/2)) {
			t.Fatal(i, d, q, e, f)
		}
	}
}

func BenchmarkSurveillerRupture(b *testing.B) {
	xs := slices.Repeat([]int64{100}, 23)
	xs[22], xs[21] = 200, 202
	b.ReportAllocs()
	for b.Loop() {
		if p, e := Surveiller(xs, 1); e != nil || p.Suite != 2 || p.Valeur != 201 {
			b.Fatal(p, e)
		}
	}
}

// Vérifier les invariants indépendants de la méthode gagnante, en particulier
// la décision de relire sur les volumes impairs et le nombre de témoins.
func FuzzSurveiller(f *testing.F) {
	f.Add([]byte{99, 101, 100, 100, 99, 101, 100, 102, 99, 98, 102, 100, 99, 101, 100, 99, 101, 100, 100, 99, 100, 101, 200}, uint8(1), false)
	f.Add(make([]byte, 90*23), uint8(90), true)
	f.Add([]byte{255, 0}, uint8(0), true)
	f.Fuzz(func(t *testing.T, data []byte, horizon uint8, grand bool) {
		if len(data) > 4097 {
			data = data[:4097]
		}
		h := int(horizon)
		xs := make([]int64, len(data))
		for i, n := range data {
			xs[i] = int64(n)
			if grand {
				xs[i] = 1_000_000_000 - xs[i]
			}
		}
		initial := slices.Clone(xs)
		d, e := Surveiller(xs, h)
		if !slices.Equal(xs, initial) {
			t.Fatal("entrées modifiées")
		}
		ok := h >= 1 && h <= 90 && len(xs) <= 4096 && len(xs) >= 9*h
		if (e == nil) != ok {
			t.Fatal(len(xs), h, e)
		}
		if !ok {
			return
		}
		var dernier int64
		for _, n := range xs[len(xs)-h:] {
			dernier += n
		}
		rayon := d.Haut - d.Valeur
		alerte := d.Temoins < 3 || (d.Suite >= 1 && d.Suite <= 3) || ((d.Suite == 0 || d.Valeur < 12) && rayon > d.Valeur-rayon)
		if d.Incertain != alerte || d.Incertain != (d.Motif != "") || d.Dernier != dernier || d.Temoins != int64(min(6, (len(xs)/h-9)/2)) || d.Bas != max(0, d.Valeur-rayon) || d.Haut < d.Valeur || d.Valeur < 0 || d.Suite < 0 || d.Suite > 8 || d.Erreur < 0 {
			t.Fatal(len(xs), h, d)
		}
	})
}
