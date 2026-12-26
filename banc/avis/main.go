// Chronomètres séparés, le transport et la validation complète restent hors mesure.
package main

import (
	"bufio"
	"bytes"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"runtime"
	"sialors/historique"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
	"strings"
	"syscall"
	"time"
)

type entree struct {
	id, reponse   string
	valeur, jours int64
}
type avis struct {
	Action  string `json:"action"`
	Motif   string `json:"motif"`
	Branche int    `json:"branche"`
	Ligne   int    `json:"ligne"`
}
type changement struct {
	Action  bool `json:"action"`
	Motif   bool `json:"motif"`
	Branche bool `json:"branche"`
	Ligne   bool `json:"ligne"`
}
type comparaison struct {
	ID     string     `json:"id"`
	Avant  avis       `json:"avant"`
	Apres  avis       `json:"apres"`
	Ecarts changement `json:"ecarts"`
	Nature string     `json:"nature"`
}
type rapport[T any] struct {
	Total      int            `json:"total"`
	Categories map[string]int `json:"categories"`
	Details    []T            `json:"details"`
}

func ok[T any](v T, e error) T {
	if e != nil {
		panic(e)
	}
	return v
}
func retour(x entree, inclure bool) avis {
	if x.jours > 30 {
		return avis{"proposer", "Hors délai", 1, 4}
	}
	if x.valeur > 100000000 || inclure && x.valeur == 100000000 {
		return avis{"vérifier", "", 2, 5}
	}
	return avis{"proposer", "Revue simplifiée", 3, 6}
}
func support(x entree, seuil int64) avis {
	if x.reponse == "inconnue" {
		return avis{"vérifier", "", 1, 4}
	}
	if x.reponse == "humaine" {
		return avis{"conserver", "", 2, 5}
	}
	if x.valeur >= seuil {
		return avis{"proposer", "Prioritaire", 3, 6}
	}
	return avis{"conserver", "", 4, 7}
}
func traiter(lignes []entree, retours bool) rapport[comparaison] {
	r := rapport[comparaison]{len(lignes), map[string]int{"action": 0, "motif": 0, "ligne": 0, "branche": 0, "identique": 0}, make([]comparaison, len(lignes))}
	for i, x := range lignes {
		var a, b avis
		if retours {
			a, b = retour(x, false), retour(x, true)
		} else {
			a, b = support(x, 240), support(x, 120)
		}
		e := changement{a.Action != b.Action, a.Motif != b.Motif, a.Branche != b.Branche, a.Ligne != b.Ligne}
		nom := "identique"
		switch {
		case e.Action:
			nom = "action"
		case e.Motif:
			nom = "motif"
		case e.Branche:
			nom = "branche"
		case e.Ligne:
			nom = "ligne"
		}
		r.Categories[nom]++
		r.Details[i] = comparaison{x.id, a, b, e, nom}
	}
	return r
}

func preparerGo(data []byte, retours bool) []entree {
	rows := ok(csv.NewReader(bytes.NewReader(data)).ReadAll())
	vus := map[string]bool{}
	lignes := make([]entree, len(rows)-1)
	for j, row := range rows[1:] {
		id := row[0]
		if id == "" || vus[id] {
			panic("identifiant invalide")
		}
		vus[id] = true
		x := entree{id: id}
		if retours {
			n, f, _ := strings.Cut(row[1], ".")
			if len(f) > 6 {
				panic("précision")
			}
			x.valeur = ok(strconv.ParseInt(n, 10, 64))*1000000 + ok(strconv.ParseInt((f + "000000")[:6], 10, 64))
			x.jours = ok(strconv.ParseInt(row[2], 10, 64))
		} else {
			x.reponse = row[1]
			x.valeur = ok(strconv.ParseInt(strings.TrimSuffix(row[2], " min"), 10, 64))
		}
		lignes[j] = x
	}
	return lignes
}

func programmeAvis(f string) *moteur.Programme {
	src := historique.Source{Regle: string(ok(os.ReadFile(f)))}
	return ok(programme.LierDecision(ok(src.Compiler())))
}

func executer[T any](passages int, calculer func() rapport[T]) {
	w := bufio.NewWriter(os.Stdout)
	for range passages {
		start := time.Now()
		r := calculer()
		calcul := time.Since(start)
		debut := time.Now()
		b := ok(json.Marshal(r))
		duree := time.Since(debut)
		var usage syscall.Rusage
		if e := syscall.Getrusage(syscall.RUSAGE_SELF, &usage); e != nil {
			panic(e)
		}
		pic := usage.Maxrss
		if runtime.GOOS != "darwin" {
			pic *= 1024
		}
		fmt.Fprintf(w, "%d %d %d\n", calcul.Nanoseconds(), duree.Nanoseconds(), pic)
		ok(w.Write(b))
		ok(w.WriteString("\n"))
		if e := w.Flush(); e != nil {
			panic(e)
		}
	}
}

func main() {
	if len(os.Args) != 4 {
		panic("voie cas passages")
	}
	voie, nom, n := os.Args[1], os.Args[2], ok(strconv.Atoi(os.Args[3]))
	data := ok(io.ReadAll(io.LimitReader(os.Stdin, moteur.MaxCSV+1)))
	if (nom != "retours" && nom != "support") || n < 1 || n > 1000 || len(data) > moteur.MaxCSV {
		panic("lot inattendu")
	}
	if voie == "Go" {
		lignes := preparerGo(data, nom == "retours")
		executer(n, func() rapport[comparaison] { return traiter(lignes, nom == "retours") })
		return
	}
	if voie != "SiAlors" {
		panic("voie inconnue")
	}
	avant, apres := "exemples/avis/regle.sialors", "exemples/avis/inclusive.sialors"
	if nom == "support" {
		avant, apres = "exemples/support/avant.sialors", "exemples/support/apres.sialors"
	}
	a, b := programmeAvis(avant), programmeAvis(apres)
	lot := ok(a.Preparer(string(data)))
	executer(n, func() rapport[moteur.Rapprochement] {
		r := ok(lot.Rapprocher(a, b))
		return rapport[moteur.Rapprochement]{r.Total, r.Categories, r.Details}
	})
}
