package main

import (
	"runtime"
	"sialors/moteur"
	"strings"
	"sync"
)

// Témoin Go supplémentaire. Les données du banc ont une colonne id suivie
// de deux valeurs, sans guillemets. Les règles métier sont celles du témoin
// séquentiel. Cet index ne vise que les identifiants canoniques du générateur.
type bilanGo struct {
	ids                [1563]uint64
	comptes            [32]int
	decisions          [32]moteur.Decision
	n, changements, nb int
	notes              [200]struct {
		id string
		p  paire
	}
}

var libres = sync.Pool{New: func() any { return new(bilanGo) }}

func (t *bilanGo) evalue(src, prefixe string, f func(string, string) paire) {
	for len(src) > 0 {
		var line, k, reste, r, v string
		var ok bool
		line, src, _ = strings.Cut(src, "\n")
		k, reste, ok = strings.Cut(line, ",")
		check(ok)
		nombre := k
		if prefixe != "" {
			check(len(k) == len(prefixe)+5 && strings.HasPrefix(k, prefixe))
			nombre = k[len(prefixe):]
		} else {
			check(len(k) > 0 && len(k) <= 5 && (len(k) == 1 || k[0] != '0'))
		}
		i := 0
		for j := range len(nombre) {
			c := nombre[j] - '0'
			check(c <= 9)
			i = i*10 + int(c)
		}
		s := uint64(1) << (i & 63)
		check(t.ids[i>>6]&s == 0)
		t.ids[i>>6] |= s
		r, v, ok = strings.Cut(reste, ",")
		check(ok)
		p := f(r, v)
		t.n++
		t.comptes[p.apres.Ligne]++
		t.decisions[p.apres.Ligne] = p.apres
		if !p.avant.Identique(p.apres) {
			t.changements++
			if t.nb < len(t.notes) {
				t.notes[t.nb].id = k
				t.notes[t.nb].p = p
				t.nb++
			}
		}
	}
}

func specialise(src, id string) *moteur.Bilan {
	h, f := temoins(id)
	entete, corps, ok := strings.Cut(src, "\n")
	check(ok && entete == h)
	cle, _, _ := strings.Cut(corps, ",")
	prefixe := ""
	if len(cle) > 5 {
		prefixe = cle[:len(cle)-5]
	}
	n := min(4, runtime.GOMAXPROCS(0))
	var tranches [4]*bilanGo
	var g sync.WaitGroup
	for i := range n {
		t := libres.Get().(*bilanGo)
		tranches[i] = t
		if i == n-1 {
			t.evalue(corps, prefixe, f)
			break
		}
		pivot := len(corps) / (n - i)
		fin := strings.IndexByte(corps[pivot:], '\n') + 1 + pivot
		partie := corps[:fin]
		corps = corps[fin:]
		g.Go(func() { t.evalue(partie, prefixe, f) })
	}
	g.Wait()
	out := &moteur.Bilan{Details: make([]moteur.Detail, 0, 200), Decisions: map[string]int{}}
	avant := make([]moteur.Decision, 200)
	for i := range n {
		t := tranches[i]
		if i > 0 {
			for j, v := range t.ids {
				if v != 0 {
					check(tranches[0].ids[j]&v == 0)
					tranches[0].ids[j] |= v
				}
			}
		}
		out.Total += t.n
		out.Changements += t.changements
		for j, c := range t.comptes {
			if c != 0 {
				out.Decisions[t.decisions[j].String()] += c
			}
		}
		for _, v := range t.notes[:min(t.nb, 200-len(out.Details))] {
			k := len(out.Details)
			avant[k] = v.p.avant
			out.Details = append(out.Details, moteur.Detail{ID: v.id, Avant: &avant[k], Apres: v.p.apres})
		}
	}
	for i := range n {
		t := tranches[i]
		clear(t.ids[:])
		clear(t.comptes[:])
		clear(t.decisions[:])
		clear(t.notes[:t.nb])
		t.changements, t.n, t.nb = 0, 0, 0
		libres.Put(t)
	}
	out.Tronque = out.Changements > len(out.Details)
	return out
}
