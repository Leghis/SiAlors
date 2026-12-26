package main

import (
	"fmt"
	"os"
	"strings"
)

var motPoids, pairePoids, tours int
var idf float64

func main() {
	b, _ := os.ReadFile("dev")
	var tr, ds []Exemple
	for _, l := range strings.Split(strings.TrimSpace(string(b)), "\n") {
		x := strings.Split(l, "\t")
		e := Exemple{x[1], x[2]}
		if x[0] == "train" {
			tr = append(tr, e)
		} else {
			ds = append(ds, e)
		}
	}
	for _, tours = range []int{8, 16} {
		for _, idf = range []float64{0, .25, .5} {
			for _, motPoids = range []int{6, 9, 12, 16} {
				for _, pairePoids = range []int{4, 8, 12} {
					m, err := Apprendre(tr)
					if err != nil {
						panic(err)
					}
					ok, bon, bad := 0, 0, 0
					for _, x := range ds {
						r, _ := m.Classer(x.Texte, 0)
						if r.Classe == x.Classe {
							ok++
							if r.Score >= 60 {
								bon++
							}
						} else if r.Score >= 60 {
							bad++
						}
					}
					fmt.Println(bon-5*bad, ok, bon, bad, tours, idf, motPoids, pairePoids)
				}
			}
		}
	}
}
