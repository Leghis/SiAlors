package intelligence

import (
	"math"
	"testing"
)

func controleDeux() (PolitiqueAvis, AvisDate, AvisDate) {
	c := PolitiqueAvis{Reference: "R1", Version: "politique-1", Local: "local.1", Second: "controle.2", Maintenant: 1010, Validite: 30, Minimum: 65, Classes: []string{"retour", "suivi"}}
	a := AvisDate{Reference: "R1", Politique: c.Version, Emis: 1000, Version: c.Local, Classe: "suivi", Score: 65}
	b := a
	b.Version = c.Second
	b.Score = 100
	return c, a, b
}

func TestConfronterAvis(t *testing.T) {
	c, a, b := controleDeux()
	if v := Confronter(c, a, b); v.Relire || v.Classe != "suivi" || v.Motif != "avis concordants" {
		t.Fatal(v)
	}
	for j, modifier := range []func(*PolitiqueAvis, *AvisDate, *AvisDate){
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Refus = true; a.Score = 100 },
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Ambigu = true; a.Score = 100 },
		func(c *PolitiqueAvis, a, b *AvisDate) { a.Relire = true; a.Score = 100 },
		func(c *PolitiqueAvis, a, b *AvisDate) { b.Relire = true },
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Classes = []string{"suivi", "suivi"} },
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Classes = []string{"suivi", "inconnu"} },
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Minimum = 0 },
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Validite = 0 },
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Validite = 901 },
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Maintenant = 1030 },
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Maintenant = math.MaxInt64; b.Emis = -1 },
		func(c *PolitiqueAvis, a, b *AvisDate) { c.Reference = "" },
		func(c *PolitiqueAvis, a, b *AvisDate) { a.Score = 64 },
		func(c *PolitiqueAvis, a, b *AvisDate) { b.Score = 101 },
		func(c *PolitiqueAvis, a, b *AvisDate) { a.Version = "local.2" },
		func(c *PolitiqueAvis, a, b *AvisDate) { b.Version = c.Local; c.Second = c.Local },
		func(c *PolitiqueAvis, a, b *AvisDate) { a.Politique = "ancienne" },
		func(c *PolitiqueAvis, a, b *AvisDate) { b.Politique = "autre" },
		func(c *PolitiqueAvis, a, b *AvisDate) { b.Reference = "R2" },
		func(c *PolitiqueAvis, a, b *AvisDate) { a.Emis = 1011 },
		func(c *PolitiqueAvis, a, b *AvisDate) { b.Emis = 980 },
		func(c *PolitiqueAvis, a, b *AvisDate) { b.Classe = "retour" },
		func(c *PolitiqueAvis, a, b *AvisDate) { a.Classe = "commande"; b.Classe = "commande" },
	} {
		c, a, b := controleDeux()
		modifier(&c, &a, &b)
		if v := Confronter(c, a, b); !v.Relire || v.Classe != "" || v.Motif == "" {
			t.Fatal(j, v)
		}
	}
}

func FuzzConfrontation(f *testing.F) {
	f.Add(int64(1000), int64(60), int64(75), "retour", true, false)
	f.Add(int64(1010), int64(1), int64(100), "suivi", false, false)
	f.Fuzz(func(t *testing.T, emis, ttl, score int64, nom string, refus, doute bool) {
		c, a, b := controleDeux()
		c.Refus, c.Ambigu, c.Validite = refus, doute, ttl
		b.Emis, b.Score, b.Classe = emis, score, nom
		v := Confronter(c, a, b)
		ok := !refus && !doute && ttl >= 11 && ttl <= 900 && nom == "suivi" && emis <= 1010 && emis > 1010-ttl && score >= 65 && score <= 100
		if ok == v.Relire || (!ok && v.Classe != "") {
			t.Fatal(c, a, b, v)
		}
	})
}
