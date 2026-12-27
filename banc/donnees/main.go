// Décisions sur des colonnes déjà décodées. Le temps s'arrête avant
// l'encodage du résultat et la comparaison par le contrôleur Python.
package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"runtime"
	"sialors/historique"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
	"syscall"
	"time"
)

func doit[T any](v T, e error) T {
	if e != nil {
		panic(e)
	}
	return v
}
func decision(ligne int, libelle string) moteur.Decision {
	action := "proposer"
	if libelle == "" {
		action = "conserver"
	}
	if libelle == "?" {
		action = "vérifier"
		libelle = ""
	}
	return moteur.Decision{Action: action, Ligne: ligne, Proposition: libelle}
}
func echeancier(x []int64) moteur.Decision {
	achat := x[0]
	d := time.Date(int(achat/10000), time.Month(achat/100%100), int(achat%100), 0, 0, 0, 0, time.UTC).AddDate(0, 0, 30)
	an, mois, jour := d.Date()
	limite := int64(10000*an + 100*int(mois) + jour)
	if x[1] < achat {
		return decision(6, "?")
	}
	if x[1] > limite {
		return decision(7, "Hors délai")
	}
	if x[2] >= 7200 {
		return decision(8, "Relancer")
	}
	return decision(9, "")
}
func periode(x []int64) moteur.Decision {
	if x[0] == 0 {
		return decision(5, "")
	}
	if x[1] < 20280229 || x[1] > 20280331 {
		return decision(6, "")
	}
	if x[2] < 10000000 || x[2] > 100000001 {
		return decision(7, "")
	}
	return decision(8, "Inclure")
}
func rapprochement(x []int64) moteur.Decision {
	if x[0] == 0 || x[1] == 0 {
		return decision(7, "?")
	}
	if x[2] != x[3] {
		return decision(8, "?")
	}
	if x[4] != 0 {
		return decision(9, "Examiner le complément")
	}
	return decision(10, "")
}
func main() {
	if len(os.Args) != 4 {
		panic("langue scénario passages")
	}
	langue, nom, n := os.Args[1], os.Args[2], doit(strconv.Atoi(os.Args[3]))
	temoin := map[string]func([]int64) moteur.Decision{"echeancier": echeancier, "periode": periode, "rapprochement": rapprochement,
		"depot": depot, "reservation": reservation, "transmission": transmission,
		"piste": piste, "cible": cible, "restaurer": restaurer}[nom]
	if temoin == nil || n < 1 || n > 200 || langue != "SiAlors" && langue != "Go" {
		panic("paramètres")
	}
	var xs [][]int64
	if e := json.NewDecoder(os.Stdin).Decode(&xs); e != nil || len(xs) != 10000 {
		panic("entrées")
	}
	src := doit(os.ReadFile("projets/controles/" + nom + ".sialors"))
	p := doit(programme.LierDecision(doit((historique.Source{Regle: string(src)}).Compiler())))
	cs, _, e := p.ContratScalaire()
	if e != nil {
		panic(e)
	}
	lot := make([][]moteur.ScalaireLie, len(xs))
	for j, x := range xs {
		if len(cs) != len(x) {
			panic("colonnes")
		}
		lot[j] = make([]moteur.ScalaireLie, len(cs))
		for i, c := range cs {
			lot[j][i] = moteur.ScalaireLie{Type: c.Type, Nombre: x[i]}
		}
	}
	w := bufio.NewWriter(os.Stdout)
	for range n {
		debut := time.Now()
		r := make([]moteur.Decision, len(lot))
		if langue == "SiAlors" {
			for j, x := range lot {
				r[j] = doit(p.EvaluerScalaires(x))
			}
		} else {
			for j, x := range xs {
				r[j] = temoin(x)
			}
		}
		dt := time.Since(debut).Nanoseconds()
		var u syscall.Rusage
		if syscall.Getrusage(syscall.RUSAGE_SELF, &u) != nil {
			panic("mémoire")
		}
		pic := u.Maxrss
		if runtime.GOOS != "darwin" {
			pic *= 1024
		}
		fmt.Fprintf(w, "%d %d\n", dt, pic)
		if json.NewEncoder(w).Encode(r) != nil || w.Flush() != nil {
			panic("sortie")
		}
	}
}
