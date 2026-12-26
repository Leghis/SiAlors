// Banc autonome. Les entrées décodées et les programmes liés précèdent les
// mesures. Chaque passage rend toutes ses réponses au contrôleur indépendant.
package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"runtime"
	"sialors/compilateur"
	"sialors/intelligence"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
	"syscall"
	"time"
)

type decision struct {
	Action      string `json:"action"`
	Ligne       int    `json:"ligne"`
	Proposition string `json:"proposition,omitempty"`
}

func emettre[T, U any](n int, lot []T, f func(T) U) {
	w := bufio.NewWriter(os.Stdout)
	for range n {
		depart := time.Now()
		r := make([]U, len(lot))
		for i, v := range lot {
			r[i] = f(v)
		}
		ns := time.Since(depart).Nanoseconds()
		var usage syscall.Rusage
		if e := syscall.Getrusage(syscall.RUSAGE_SELF, &usage); e != nil {
			panic(e)
		}
		rss := usage.Maxrss
		if runtime.GOOS != "darwin" {
			rss *= 1024
		}
		fmt.Fprintf(w, "%d %d\n", ns, rss)
		if e := json.NewEncoder(w).Encode(r); e != nil {
			panic(e)
		}
		if e := w.Flush(); e != nil {
			panic(e)
		}
	}
}

func lire[T any]() []T {
	var xs []T
	if e := json.NewDecoder(os.Stdin).Decode(&xs); e != nil || len(xs) == 0 || len(xs) > 10000 {
		panic("lot invalide")
	}
	return xs
}

func examiner(xs []int64) map[string]any {
	p := doit(intelligence.Surveiller(xs, 1))
	return map[string]any{"valeur": p.Valeur, "bas": p.Bas, "haut": p.Haut, "erreur": p.Erreur, "temoins": p.Temoins,
		"methode": p.Methode, "incertain": p.Incertain, "version": "retours-1", "dernier": p.Dernier, "mediane": p.Mediane, "suite": p.Suite, "motif": p.Motif, "politique": p.Politique}
}

func palier(v []int64) decision {
	t, s, r, n := v[0], v[1], v[2], v[3]
	switch {
	case t < 0 || t > 6 || s < 0 || s > 8 || r < 0 || n < 0:
		panic("diagnostic invalide")
	case t < 3:
		return decision{"vérifier", 7, ""}
	case s == 1:
		return decision{"vérifier", 8, ""}
	case s == 2 || s == 3:
		return decision{"vérifier", 9, ""}
	case (s == 0 || n < 12) && r > n/2:
		return decision{"vérifier", 10, ""}
	default:
		return decision{"conserver", 11, ""}
	}
}
func visa(v []int64) decision {
	switch {
	case v[0] == 1 || v[1] == 1:
		return decision{"vérifier", 7, ""}
	case v[2] == 0:
		return decision{"vérifier", 8, ""}
	case v[4] < 0 || v[4] >= 300:
		return decision{"vérifier", 9, ""}
	case v[3] < 60 || v[3] > 100:
		return decision{"vérifier", 10, ""}
	default:
		return decision{"proposer", 11, "Demander un visa"}
	}
}

func mesurer(langue, nom string, n int) {
	direct := langue == "Go"
	if !direct && langue != "SiAlors" {
		panic("langage inattendu")
	}
	switch nom {
	case "volume":
		if direct {
			emettre(n, lire[[]int64](), examiner)
			return
		}
		src := contenu("projets/intelligence/retours/principal.sialors")
		c := doit(programme.Lier(programme.Image{Corps: compilateur.Amorce2()}))
		img, _, e := c.TraduireProjet(src, nil)
		if e != nil {
			panic(e)
		}
		p := doit(programme.Lier(img))
		lot := lire[[]int64]()
		xs := make([][]any, len(lot))
		for i, s := range lot {
			xs[i] = make([]any, len(s))
			for j, v := range s {
				xs[i][j] = v
			}
		}
		emettre(n, xs, func(x []any) any { return doit(p.Invoquer("examiner", programme.Options{}, x)) })
	case "messages":
		src := contenu(racine + "second.sialors")
		lot := lire[string]()
		if direct {
			m := apprendre(src)
			emettre(n, lot, m.prevoir)
			return
		}
		p := lier(src)
		xs := make([]map[string]string, len(lot))
		for j, s := range lot {
			xs[j] = map[string]string{"message": s, "numero": strconv.Itoa(j + 1)}
		}
		emettre(n, xs, func(x map[string]string) tri { r, _ := classer(p, x); return r })
	case "vigilance", "concordance":
		xs := lire[[]int64]()
		if direct {
			f := palier
			if nom == "concordance" {
				f = visa
			}
			emettre(n, xs, f)
			return
		}
		p := lier(contenu("projets/controles/" + nom + ".sialors"))
		champs, _, e := p.ContratScalaire()
		if e != nil {
			panic(e)
		}
		lot := make([][]moteur.ScalaireLie, len(xs))
		for j, x := range xs {
			if len(x) != len(champs) {
				panic("colonnes")
			}
			lot[j] = make([]moteur.ScalaireLie, len(x))
			for i, v := range x {
				lot[j][i] = moteur.ScalaireLie{Type: champs[i].Type, Nombre: v}
			}
		}
		emettre(n, lot, func(x []moteur.ScalaireLie) moteur.Decision { return doit(p.EvaluerScalaires(x)) })
	default:
		panic("cas inconnu")
	}
}
func main() {
	if len(os.Args) == 5 && os.Args[1] == "qualite" {
		mesuresTri(os.Args[2], os.Args[3], os.Args[4])
		return
	}
	if len(os.Args) != 4 {
		panic("langage cas passages")
	}
	n := doit(strconv.Atoi(os.Args[3]))
	if n < 1 || n > 200 {
		panic("nombre de passages")
	}
	mesurer(os.Args[1], os.Args[2], n)
}
