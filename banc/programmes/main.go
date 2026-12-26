// Un processus, un coeur et une nouvelle exécution à chaque passage.
package main

import (
	"encoding/json"
	"fmt"
	"os"
	"sialors/programme"
	"strings"
	"time"
)

func temoin(cas string) string {
	var total int64
	switch cas {
	case "cumul":
		for i := int64(0); i < 10000; i++ {
			total += i
		}
	case "energie":
		for i := int64(-5000); i < 5000; i++ {
			total += i * i
		}
	case "remises":
		count := 0
		for i := int64(0); i < 10000; i++ {
			prix := i*37%9700 + 300
			if prix >= 5000 {
				total += prix - 200
				count++
			} else {
				total += prix
			}
		}
		return fmt.Sprintln(total) + fmt.Sprintln(count)
	case "inventaire":
		c := make(map[int]int)
		for i := 0; i < 10000; i++ {
			c[i%97]++
		}
		var b strings.Builder
		for i := 0; i < 97; i++ {
			fmt.Fprintln(&b, c[i])
		}
		return b.String()
	}
	return fmt.Sprintln(total)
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
		compiler := programme.Compiler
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
