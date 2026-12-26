package intelligence

import "testing"

func TestAccordFacultatif(t *testing.T) {
	d := Dossier{Reference: [32]byte{1}, Classes: []string{"vente", "stock"}, Classe: "vente"}
	a := Proposition{Schema: 1, Version: "essai-1", Reference: d.Reference, Classe: "vente", Score: 89, DureeMS: 3}
	if Concilier(d, nil) != Concilier(d, &a) || Concilier(d, nil).Relire {
		t.Fatal("module désactivé")
	}
	d.Expertise = &Exigence{"essai-1", 80, 5}
	if !Concilier(d, nil).Relire || Concilier(d, &a).Relire {
		t.Fatal("module facultatif")
	}
	for _, muter := range []func(*Dossier, *Proposition){
		func(d *Dossier, _ *Proposition) { d.Refus = true },
		func(d *Dossier, _ *Proposition) { d.Ambigu = true },
		func(d *Dossier, _ *Proposition) { d.Relire = true },
		func(d *Dossier, _ *Proposition) { d.Classes = []string{"vente", "vente"} },
		func(d *Dossier, _ *Proposition) { d.Classe = "non_declare" },
		func(d *Dossier, _ *Proposition) { d.Reference = [32]byte{} },
		func(_ *Dossier, a *Proposition) { a.Schema = 2 },
		func(_ *Dossier, a *Proposition) { a.Reference[0]++ },
		func(_ *Dossier, a *Proposition) { a.Score = 79 },
		func(_ *Dossier, a *Proposition) { a.Score = 101 },
		func(_ *Dossier, a *Proposition) { a.Version = "essai-2" },
		func(_ *Dossier, a *Proposition) { a.Classe = "stock" },
		func(_ *Dossier, a *Proposition) { a.DureeMS = 6 },
	} {
		x, y := d, a
		muter(&x, &y)
		if r := Concilier(x, &y); !r.Relire || r.Classe != "" {
			t.Fatal("relecture manquante", r)
		}
	}
}
func TestStable(t *testing.T) {
	for _, x := range [][]int64{nil, make([]int64, 11), make([]int64, 4097), {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, -12}} {
		if _, e := PrevoirStable(x, 1); e == nil {
			t.Fatal("limites")
		}
	}
	xs := make([]int64, 44)
	for i := range xs {
		xs[i] = 10
	}
	xs[43] = 10000
	p, e := PrevoirStable(xs, 2)
	if e != nil || p.Valeur != 20 || p.Temoins != 10 || !p.Incertain || xs[43] != 10000 {
		t.Fatal(p, e)
	}
	for i := range xs {
		xs[i] = 1000000000
	}
	p, e = PrevoirStable(xs, 2)
	if e != nil || p.Valeur != 2000000000 || p.Incertain || p.Erreur != 0 {
		t.Fatal(p, e)
	}
}
