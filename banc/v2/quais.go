// Huit quais. Entrées contrôlées par le générateur, sorties intégrales
// remises au vérificateur. Aucun chronométrage du transport JSON.
package main

import (
	"encoding/json"
	"os"
	"runtime"
	"sialors/compilateur"
	"sialors/programme"
	"strconv"
	"strings"
	"time"
)

func valeur[T any](v T, e error) T {
	if e != nil {
		panic(e)
	}
	return v
}

type colis struct{ numero, masse int64 }

func quais(s string) string {
	n := strings.Count(s, "\n")
	index := make(map[int64]colis, n)
	var groupes [8][]colis
	var totaux [8]int64
	for j := range groupes {
		groupes[j] = make([]colis, 0, n/8)
	}
	for len(s) > 0 {
		var x int64
		j := 0
		for j < len(s) && s[j] >= '0' && s[j] <= '9' && j < 18 {
			x = x*10 + int64(s[j]-'0')
			j++
		}
		if j == 0 || j >= len(s) || s[j] != '\n' {
			panic("ligne invalide")
		}
		s = s[j+1:]
		c := colis{x / 100000, x % 100000}
		if _, present := index[c.numero]; present {
			panic("clé répétée")
		}
		index[c.numero] = c
		k := c.numero % 8
		groupes[k] = append(groupes[k], c)
		totaux[k] += c.masse
	}
	var b strings.Builder
	b.Grow(10 * (n + 8))
	var tampon [21]byte
	for j, g := range groupes {
		b.Write(append(strconv.AppendInt(tampon[:0], totaux[j], 10), '\n'))
		for _, v := range g {
			x := index[v.numero]
			b.Write(append(strconv.AppendInt(tampon[:0], x.numero*100000+x.masse, 10), '\n'))
		}
	}
	return b.String()
}
func main() {
	runtime.GOMAXPROCS(1)
	var lots []string
	if e := json.NewDecoder(os.Stdin).Decode(&lots); e != nil {
		panic(e)
	}
	traiter := quais
	if os.Args[1] == "GoDense" {
		traiter = quaisDenses
	} else if os.Args[1] != "Go" {
		nom := "quais.sialors"
		if os.Args[1] == "SiAlorsDirect" {
			nom = "quais-direct.sialors"
		}
		src := string(valeur(os.ReadFile(nom)))
		c := valeur(programme.Lier(programme.Image{Corps: compilateur.Amorce2()}))
		img, pr, e := c.TraduireProjet(src, nil)
		if e != nil {
			panic(e)
		}
		p := valeur(programme.Lier(img))
		if os.Args[1] == "Reference" {
			p = valeur(pr.Compiler())
		} else if os.Args[1] != "SiAlors" && os.Args[1] != "SiAlorsDirect" {
			panic("moteur inconnu")
		}
		traiter = func(s string) string {
			return valeur(p.Executer(programme.Options{Acces: func(d, v string) (string, error) {
				if d != "lecture:mesures.txt" {
					panic("permission inattendue")
				}
				return s, nil
			}})).Sortie
		}
	}
	enc := json.NewEncoder(os.Stdout)
	for _, s := range lots {
		t := time.Now()
		v := traiter(s)
		ns := time.Since(t).Nanoseconds()
		if e := enc.Encode([]any{ns, v}); e != nil {
			panic(e)
		}
	}
}
