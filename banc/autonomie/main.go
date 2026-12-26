// Duel interne reproductible. Depuis la racine, après make comparer.
// Les deux chemins reçoivent des sources et données en mémoire identiques.
package main

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"os"
	"reflect"
	"runtime"
	"sialors/compilateur"
	"sialors/moteur"
	"sialors/programme"
	"slices"
	"strconv"
	"strings"
	"time"
)

const tours = 40

type mesure struct {
	NS       []int64
	Octets   []uint64
	P50, P95 int64
	Alloues  uint64
}
type cas struct {
	Phase, Nom  string
	Dossiers    int
	Go, SiAlors mesure
	Rapport     float64
	Empreinte   string
}

var resultats []cas
var puits any

type operation func() any

func ok[T any](x T, e error) T {
	if e != nil {
		panic(e)
	}
	return x
}
func fichier(n string) string { return string(ok(os.ReadFile(n))) }
func (m *mesure) prendre(f operation) {
	var a, b runtime.MemStats
	runtime.ReadMemStats(&a)
	debut := time.Now()
	v := f()
	dt := time.Since(debut).Nanoseconds()
	runtime.ReadMemStats(&b)
	puits = v
	m.NS = append(m.NS, dt)
	m.Octets = append(m.Octets, b.TotalAlloc-a.TotalAlloc)
}
func (m *mesure) finir() {
	n := slices.Clone(m.NS)
	slices.Sort(n)
	b := slices.Clone(m.Octets)
	slices.Sort(b)
	m.P50 = (n[19] + n[20]) / 2
	m.P95 = n[37]
	m.Alloues = (b[19] + b[20]) / 2
}
func comparer(phase, nom string, nb int, temoin, candidat operation, preuve any) {
	if phase != "compilation" && !reflect.DeepEqual(temoin(), candidat()) {
		panic("résultat différent " + nom)
	}
	c := cas{Phase: phase, Nom: nom, Dossiers: nb, Empreinte: fmt.Sprintf("%x", sha256.Sum256(ok(json.Marshal(preuve))))}
	runtime.GC()
	for i := 0; i < 5; i++ {
		puits = temoin()
		puits = candidat()
	}
	for i := 0; i < tours; i++ {
		// Repartir du même état du ramasse-miettes avant chaque participant.
		if i%2 == 0 {
			runtime.GC()
			c.Go.prendre(temoin)
			runtime.GC()
			c.SiAlors.prendre(candidat)
		} else {
			runtime.GC()
			c.SiAlors.prendre(candidat)
			runtime.GC()
			c.Go.prendre(temoin)
		}
	}
	c.Go.finir()
	c.SiAlors.finir()
	c.Rapport = float64(c.SiAlors.P50) / float64(c.Go.P50)
	fmt.Fprintf(os.Stderr, "%s %s %d %d %.2fx %d %d\n", phase, nom, c.Go.P50, c.SiAlors.P50, c.Rapport, c.Go.Alloues, c.SiAlors.Alloues)
	resultats = append(resultats, c)
}

func natif(n string) string {
	var b strings.Builder
	for i := int64(0); i < 10000; i++ {
		var v int64
		if n == "colis" {
			p, k := i*17%130, i*11%31
			if p <= 0 || k <= 0 {
				v = -1
			} else {
				r := p % k
				if (p-r)/k >= 4 {
					v = 2
				} else if r > 0 {
					v = 1
				}
			}
		} else {
			d := i % 47
			xs := []int64{d + 3, d + 25, d + 7, d + 26, d + 6, d + 26, d + 8, d + 22, d + 12, d + 28, d + 5, d + 23 + i%21}
			if len(xs) != 12 {
				panic("taille")
			}
			for _, x := range xs {
				if x < 0 || x > 1000000000 {
					panic("série invalide")
				}
			}
			slices.Sort(xs)
			somme := xs[5] + xs[6]
			v = (somme + somme%2) / 2
		}
		b.WriteString(strconv.FormatInt(v, 10))
		b.WriteByte('\n')
	}
	return b.String()
}

func main() {
	runtime.GOMAXPROCS(1)
	c := ok(programme.Lier(programme.Image{Corps: compilateur.Amorce2()}))
	if len(os.Args) == 2 && (os.Args[1] == "courtes" || os.Args[1] == "editions") {
		testerCourtes(c, os.Args[1] == "editions")
		return
	}
	if len(os.Args) == 2 && os.Args[1] == "sources" {
		testerSources(c)
		return
	}
	if len(os.Args) == 2 && os.Args[1] == "phases" {
		testerEtapes(c)
		return
	}
	for _, nom := range []string{"colisage", "tri", "relais"} {
		s := fichier("projets/controles/" + nom + ".sialors")
		lot := fichier("banc/" + nom + ".csv")
		historique := func() any { return ok(moteur.CompilerProjet(s, nil)) }
		autonome := func() any { return ok(programme.LierDecision(ok(c.TraduireDecision(s, nil)))) }
		a, b := historique().(*moteur.Programme), autonome().(*moteur.Programme)
		x, y := ok(a.SimulerDetaille(lot, 10000)), ok(b.SimulerDetaille(lot, 10000))
		if !reflect.DeepEqual(x, y) || len(x.Details) != 10000 || !reflect.DeepEqual(a.Tester(), b.Tester()) {
			panic("décisions non conformes " + nom)
		}
		comparer("compilation", nom, 1, historique, autonome, x.Details)
		comparer("execution", nom, 10000, func() any { return ok(a.Simuler(lot)) }, func() any { return ok(b.Simuler(lot)) }, x.Details)
	}
	for _, f := range []struct {
		nom, path string
		nb        int
	}{
		{"remises", "banc/programmes/remises.sialors", 10000},
		{"anomalies", "banc/intelligence/anomalies.sialors", 10000},
		{"stable", "banc/intelligence/stable.sialors", 10000},
		{"boutique", "projets/services/boutique/principal.sialors", 0},
		{"achats", "projets/services/achats/principal.sialors", 0},
		{"compilateur", "compilateur/independant.sialors", 0},
		{"colis", "banc/autonomie/colis.sialors", 10000},
		{"previsions", "banc/autonomie/previsions.sialors", 10000},
	} {
		s := fichier(f.path)
		historique := func() any { q := ok(programme.Charger(s, nil)); return ok(q.Compiler()) }
		autonome := func() any {
			img, _, e := c.TraduireProjet(s, nil)
			if e != nil {
				panic(e)
			}
			return ok(programme.Lier(img))
		}
		a, b := historique().(*programme.Programme), autonome().(*programme.Programme)
		if !reflect.DeepEqual(a.Service, b.Service) || !reflect.DeepEqual(a.Droits, b.Droits) || ok(a.Tester()).Tests != ok(b.Tester()).Tests {
			panic(f.nom)
		}
		if f.nb == 0 {
			var preuve any = a.Service
			if f.nom == "compilateur" {
				x, y := ok(a.Traduire(s)), ok(b.Traduire(s))
				if x != y || y != compilateur.Amorce2() {
					panic("amorce différente")
				}
				preuve = x
			}
			comparer("compilation", f.nom, 1, historique, autonome, preuve)
			continue
		}
		exec := func(p *programme.Programme) operation {
			return func() any { return ok(p.Executer(programme.Options{})).Sortie }
		}
		x, y := exec(a), exec(b)
		if f.nom == "colis" || f.nom == "previsions" {
			if strings.Count(y().(string), "\n") != f.nb {
				panic("dossiers manquants")
			}
			comparer("algorithme", f.nom, f.nb, func() any { return natif(f.nom) }, y, x())
		} else {
			comparer("compilation", f.nom, 1, historique, autonome, x())
			comparer("execution", f.nom, f.nb, x, y, x())
		}
	}
	e := json.NewEncoder(os.Stdout)
	e.SetIndent("", "  ")
	if err := e.Encode(map[string]any{"version": moteur.Version, "go": runtime.Version(), "cpu": runtime.GOARCH, "tours": tours, "cas": resultats}); err != nil {
		panic(err)
	}
}
