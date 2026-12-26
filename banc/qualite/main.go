// Validation à origine glissante et endurance de l'inférence locale.
package main

import (
	"bufio"
	"encoding/json"
	"math/rand/v2"
	"os"
	"runtime"
	"sialors/classement"
	"sialors/intelligence"
	"sort"
	"strings"
	"time"
)

type bilan struct {
	Semaines, Erreur, Reference, Couverts, Relectures, Ruptures, Alertes, Fausses, Normaux int64
}

func abs(n int64) int64 {
	if n < 0 {
		return -n
	}
	return n
}
func total(xs []int64) (s int64) {
	for _, v := range xs {
		s += v
	}
	return
}
func campagne() map[string]bilan {
	resultat := map[string]bilan{}
	rnd := rand.New(rand.NewPCG(3517, 1123))
	for _, nom := range []string{"stable", "tendance", "rupture", "alternance"} {
		var b bilan
		for j := range 250 {
			xs := make([]int64, 84*7)
			base := 20 + rnd.Int64N(30)
			for i := range xs {
				semaine := i / 7
				q := base + int64(i%7) + rnd.Int64N(9) - 4
				switch nom {
				case "tendance":
					q += int64(semaine)
				case "alternance":
					q += int64(semaine%2) * 11
				case "rupture":
					if semaine >= 42+j%15 {
						q += 21
					}
				}
				xs[i] = q
			}
			for n := 24 * 7; n < len(xs); n += 7 {
				p, e := intelligence.Prevoir(xs[:n], 7)
				if e != nil {
					panic(e)
				}
				y := total(xs[n : n+7])
				b.Semaines++
				b.Erreur += abs(p.Valeur - y)
				b.Reference += abs(total(xs[n-7:n]) - y)
				if y >= p.Bas && y <= p.Haut {
					b.Couverts++
				}
				if p.Incertain {
					b.Relectures++
				}
				injecte := (j+n)%13 == 0
				x := xs[n]
				if injecte {
					x += 15 + int64(j%20)
					b.Ruptures++
				} else {
					b.Normaux++
				}
				a, e := intelligence.Anomalie(xs[n-28:n], x, 5)
				if e != nil {
					panic(e)
				}
				if a.Anormale {
					if injecte {
						b.Alertes++
					} else {
						b.Fausses++
					}
				}
			}
		}
		resultat[nom] = b
	}
	return resultat
}
func verifier() any {
	sc := bufio.NewScanner(os.Stdin)
	var tr, jeu []classement.Exemple
	for sc.Scan() {
		l := strings.SplitN(sc.Text(), "\t", 3)
		e := classement.Exemple{Classe: l[1], Texte: l[2]}
		if l[0] == "train" {
			tr = append(tr, e)
		} else {
			jeu = append(jeu, e)
		}
	}
	if sc.Err() != nil || len(tr) != 11514 || len(jeu) != 2974 {
		panic("partition française attendue")
	}
	start := time.Now()
	m, e := classement.Apprendre(tr)
	if e != nil {
		panic(e)
	}
	construction := time.Since(start).Microseconds()
	attendu := make([]classement.Resultat, len(jeu))
	for i, x := range jeu {
		attendu[i], e = m.Classer(x.Texte, 60)
		if e != nil {
			panic(e)
		}
	}
	var initial, final runtime.MemStats
	runtime.GC()
	runtime.ReadMemStats(&initial)
	const count = 1000000
	var delais [1000]int64
	var lot [1000]classement.Resultat
	var temps int64
	for k := range delais {
		start = time.Now()
		for j := range lot {
			i := (1000*k + j) % len(jeu)
			lot[j], e = m.Classer(jeu[i].Texte, 60)
			if e != nil {
				panic(e)
			}
		}
		delais[k] = time.Since(start).Nanoseconds()
		temps += delais[k]
		for j, z := range lot {
			if z != attendu[(1000*k+j)%len(jeu)] {
				panic("écart")
			}
		}
	}
	runtime.GC()
	runtime.ReadMemStats(&final)
	runtime.KeepAlive(m)
	sort.Slice(delais[:], func(i, j int) bool { return delais[i] < delais[j] })
	return map[string]any{"apprentissageUS": construction, "demandes": count, "distinctesDansLot": len(jeu), "tempsNs": temps, "p95Lot1000Ns": delais[949], "p50Lot1000Ns": (delais[499] + delais[500]) / 2, "octetsAlloues": final.TotalAlloc - initial.TotalAlloc, "ecarts": 0}
}

type bilanCycle struct{ Semaines, Incidents, Detectes, Fausses, DetectesSansCycle, FaussesSansCycle int }

func cycles() bilanCycle {
	var r bilanCycle
	rnd := rand.New(rand.NewPCG(29183, 43873))
	for range 250 {
		var x [112 + 60*7]int64
		base := 30 + rnd.Int64N(40)
		amplitude := 7 + rnd.Int64N(14)
		for i := range x {
			x[i] = base + int64(i%7) + int64((i/7)%2)*amplitude + rnd.Int64N(9) - 4
		}
		for k := 112; k < len(x); k += 7 {
			r.Semaines++
			observe := x[k]
			injecte := rnd.IntN(12) == 0
			if injecte {
				r.Incidents++
				delta := 15 + rnd.Int64N(20)
				if rnd.IntN(2) == 0 {
					delta = -delta
				}
				observe = max(0, observe+delta)
			}
			avant, e := intelligence.Anomalie(x[k-112:k], observe, 5)
			if e != nil {
				panic(e)
			}
			apres, e := intelligence.Rythme(x[k-112:k], observe, 5, 14)
			if e != nil {
				panic(e)
			}
			if avant.Anormale {
				if injecte {
					r.DetectesSansCycle++
				} else {
					r.FaussesSansCycle++
				}
			}
			if apres.Anormale {
				if injecte {
					r.Detectes++
				} else {
					r.Fausses++
				}
			}
		}
	}
	return r
}
func main() {
	if len(os.Args) == 2 && os.Args[1] == "cycles" {
		json.NewEncoder(os.Stdout).Encode(cycles())
		return
	}
	json.NewEncoder(os.Stdout).Encode(map[string]any{"series": campagne(), "classement": verifier()})
}
