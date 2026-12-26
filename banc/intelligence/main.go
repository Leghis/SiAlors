package main

import (
	"encoding/json"
	"os"
	"sialors/compilateur"
	"sialors/intelligence"
	"sialors/programme"
	"strconv"
	"strings"
	"time"
)

func temoin(cas string) string {
	var b strings.Builder
	for i := int64(0); i < 10000; i++ {
		if cas == "stable" || cas == "rythme" {
			d := i % 47
			xs := []int64{d + 3, d + 25, d + 7, d + 26, d + 6, d + 26, d + 8, d + 22, d + 12, d + 28, d + 5, d + 23, d + 4, d + 24, d + 9, d + 27 + i%21}
			if cas == "stable" {
				p, e := intelligence.PrevoirStable(xs, 1)
				if e != nil {
					panic(e)
				}
				b.WriteString(strconv.FormatInt(p.Valeur*1000+p.Erreur, 10))
			} else {
				a, e := intelligence.Rythme(xs, d+i*11%37, 2, 2)
				if e != nil {
					panic(e)
				}
				if a.Anormale {
					b.WriteByte('1')
				} else {
					b.WriteByte('0')
				}
			}
		} else if cas == "seuils" || cas == "derive" {
			d := i % 53
			if cas == "derive" {
				d = i * 13
			}
			a, e := intelligence.Anomalie([]int64{d + 3, d + 5, d + 4, d + 6, d + 1, d + 7, d + 2}, d+i*11%31, 4)
			if e != nil {
				panic(e)
			}
			if a.Anormale {
				b.WriteString(strconv.FormatInt(a.Centre, 10))
			} else {
				b.WriteString("-1")
			}
		} else if cas == "offres" {
			offres := []intelligence.Offre{{Nom: "A", Prix: 85, Delai: 9, Capacite: 50}, {Nom: "B", Prix: 100 + i%31, Delai: 4, Capacite: 35}, {Nom: "C", Prix: 118, Delai: 6, Capacite: 45}}
			p, e := intelligence.Choisir(1+i%50, 4900, 7, offres, 3)
			if e != nil {
				panic(e)
			}
			b.WriteString(strconv.FormatInt(p.Montant, 10))
		} else {
			d := i % 47
			a, e := intelligence.Anomalie([]int64{d + 3, d + 5, d + 4, d + 6, d + 1, d + 7, d + 2}, d+i*13%19, 3)
			if e != nil {
				panic(e)
			}
			if a.Anormale {
				b.WriteByte('1')
			} else {
				b.WriteByte('0')
			}
		}
		b.WriteByte('\n')
	}
	return b.String()
}
func main() {
	n, choix := os.Args[1], os.Args[2]
	var fn func() string
	if choix == "Go" {
		fn = func() string { return temoin(n) }
	} else {
		src, e := os.ReadFile(n + ".sialors")
		if e != nil {
			panic(e)
		}
		compiler := func(s string, _ map[string]string) (*programme.Programme, error) {
			c, e := programme.Lier(programme.Image{Corps: compilateur.Amorce2()})
			if e != nil {
				return nil, e
			}
			img, _, e := c.TraduireProjet(s, nil)
			if e != nil {
				return nil, e
			}
			return programme.Lier(img)
		}
		if choix == "Reference" {
			compiler = programme.Reference
		}
		p, e := compiler(string(src), nil)
		if e != nil {
			panic(e)
		}
		fn = func() string {
			r, e := p.Executer(programme.Options{})
			if e != nil {
				panic(e)
			}
			return r.Sortie
		}
	}
	var t []int64
	sortie := fn()
	for k := 0; k < 35; k++ {
		a := time.Now()
		v := fn()
		dt := time.Since(a).Nanoseconds()
		if sortie != v {
			panic("écart")
		}
		if k >= 10 {
			t = append(t, dt)
		}
	}
	json.NewEncoder(os.Stdout).Encode([]any{sortie, t})
}
