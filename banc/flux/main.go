// Les chronomètres incluent la lecture des entiers, le calcul et le texte
// de sortie. Le transport JSON du banc est extérieur à la mesure.
package main

import (
	"encoding/json"
	"os"
	"runtime"
	"sialors/compilateur"
	"sialors/intelligence"
	"sialors/programme"
	"strconv"
	"strings"
	"time"
)

// Lecture en un passage pour les deux nouvelles opérations. Les tailles
// sont des estimations de capacité. Le corpus contient 10 000 lignes.
func projection(s string, alerte bool) string {
	var sortie strings.Builder
	sortie.Grow(50000)
	var buf [21]byte
	for len(s) > 0 {
		var x int64
		j := 0
		for j < 18 && j < len(s) && s[j] >= '0' && s[j] <= '9' {
			x = x*10 + int64(s[j]-'0')
			j++
		}
		if j > 0 && (j == len(s) || s[j] == '\n') {
			s = s[min(j+1, len(s)):]
		} else {
			ligne, reste, _ := strings.Cut(s, "\n")
			x = ok(strconv.ParseInt(strings.TrimSuffix(ligne, "\r"), 10, 64))
			s = reste
		}
		if alerte {
			if x >= 45 {
				sortie.WriteString("vrai\n")
			} else {
				sortie.WriteString("faux\n")
			}
		} else if x <= 1000 {
			sortie.WriteString("0\n")
		} else {
			sortie.Write(append(strconv.AppendInt(buf[:0], x-1000, 10), '\n'))
		}
	}
	return sortie.String()
}

func natif(s, nom string, prepare, court bool) string {
	if court && (nom == "alerte" || nom == "franchise") {
		return projection(s, nom == "alerte")
	}
	capteurs, froid, expeditions := nom == "capteurs", nom == "froid", nom == "expeditions"
	retards, energie := nom == "retards", nom == "energie"
	attente, stock := nom == "attente", nom == "stock"
	equipes, report := nom == "equipes", nom == "report"
	cartons, thermostat := nom == "cartons", nom == "thermostat"
	palettes, garantie := nom == "palettes", nom == "garantie"
	var sortie strings.Builder
	sortie.Grow(70000)
	historique := []int64{101, 104, 98, 100, 105, 96, 102}
	var modele intelligence.Alerte
	if capteurs && prepare {
		modele = ok(intelligence.Anomalie(historique, 0, 10))
	}
	for ligne := range strings.SplitSeq(strings.TrimSuffix(s, "\n"), "\n") {
		var v int64
		if court && len(ligne) > 0 && len(ligne) <= 18 && ligne[0] >= '0' && ligne[0] <= '9' {
			for i := 0; i < len(ligne); i++ {
				c := ligne[i]
				if c < '0' || c > '9' {
					panic("entier invalide")
				}
				v = v*10 + int64(c-'0')
			}
		} else {
			v = ok(strconv.ParseInt(ligne, 10, 64))
		}
		if nom == "tarifs" {
			switch {
			case v > 2000:
				sortie.WriteString("-1")
			case v > 500:
				sortie.WriteString("490")
			default:
				sortie.WriteString("290")
			}
		} else if nom == "plafond" {
			sortie.WriteString(strconv.FormatInt(min(v, 24), 10))
		} else if nom == "alerte" {
			if v >= 45 {
				sortie.WriteString("vrai")
			} else {
				sortie.WriteString("faux")
			}
		} else if nom == "franchise" {
			if v <= 1000 {
				sortie.WriteByte('0')
			} else {
				sortie.WriteString(strconv.FormatInt(v-1000, 10))
			}
		} else if capteurs {
			var anomalie bool
			if prepare {
				if v < 0 || v > 1_000_000_000 {
					panic("mesure")
				}
				anomalie = v < modele.Centre-modele.Rayon || v > modele.Centre+modele.Rayon
			} else {
				anomalie = ok(intelligence.Anomalie(historique, v, 10)).Anormale
			}
			if anomalie {
				sortie.WriteByte('1')
			} else {
				sortie.WriteByte('0')
			}
		} else if equipes {
			code := byte('0')
			switch {
			case v > 60:
				code = '4'
			case v > 20:
				code = '2'
			case v > 0:
				code = '1'
			}
			sortie.WriteByte(code)
		} else if attente {
			code := byte('0')
			switch {
			case v >= 128:
				code = '3'
			case v >= 80:
				code = '2'
			case v >= 32:
				code = '1'
			}
			sortie.WriteByte(code)
		} else if retards {
			code := byte('0')
			switch {
			case v >= 180:
				code = '3'
			case v >= 60:
				code = '2'
			case v >= 15:
				code = '1'
			}
			sortie.WriteByte(code)
		} else if froid {
			code := byte('0')
			switch {
			case v < 2:
				code = '1'
			case v >= 25:
				code = '3'
			case v > 8:
				code = '2'
			}
			sortie.WriteByte(code)
		} else {
			var prix int64
			if palettes {
				prix = v / 24
			} else if garantie {
				prix = max(0, 30-v)
			} else if cartons {
				prix = v % 12
			} else if thermostat {
				prix = max(0, 20-v, v-80)
			} else if report {
				prix = max(0, v-128)
			} else if stock {
				if v < 12 {
					prix = 48 - v
				} else if v < 36 {
					prix = 36 - v
				}
			} else if expeditions {
				switch {
				case v <= 50:
					prix = 290
				case v <= 500:
					prix = 240 + v
				case v <= 3000:
					prix = 740 + 2*(v-500)
				default:
					prix = 5740 + 3*(v-3000)
				}
			} else if energie {
				switch {
				case v <= 100:
					prix = 500 + v*12
				case v <= 600:
					prix = 1700 + (v-100)*18
				default:
					prix = 10700 + (v-600)*25
				}
			} else if v == 0 {
				prix = 0
			} else if v < 20 {
				prix = 125*v + 490
			} else if v < 200 {
				prix = 110*v + 250
			} else {
				prix = 95 * v
			}
			if court {
				var buf [21]byte
				sortie.Write(strconv.AppendInt(buf[:0], prix, 10))
			} else {
				sortie.WriteString(strconv.FormatInt(prix, 10))
			}
		}
		sortie.WriteByte('\n')
	}
	return sortie.String()
}
func ok[T any](v T, e error) T {
	if e != nil {
		panic(e)
	}
	return v
}
func main() {
	runtime.GOMAXPROCS(1)
	nom, mode := os.Args[1], os.Args[2]
	var lots []string
	if e := json.NewDecoder(os.Stdin).Decode(&lots); e != nil {
		panic(e)
	}
	var traiter func(string) string
	if mode == "Go" || mode == "GoPrepare" || mode == "GoCompact" {
		traiter = func(s string) string { return natif(s, nom, mode != "Go", mode == "GoCompact") }
	} else {
		src := string(ok(os.ReadFile(nom + ".sialors")))
		c := ok(programme.Lier(programme.Image{Corps: compilateur.Amorce2()}))
		if mode == "Dev2" && (nom == "tarifs" || nom == "plafond") {
			src = string(ok(os.ReadFile(nom + ".dev2")))
		}
		img, projet, e := c.TraduireProjet(src, nil)
		if e != nil {
			panic(e)
		}
		p := ok(programme.Lier(img))
		if mode == "Reference" {
			p = ok(programme.Reference(src, projet.Modules))
		}
		traiter = func(s string) string {
			return ok(p.Executer(programme.Options{Acces: func(d, v string) (string, error) {
				if d != "lecture:mesures.txt" {
					panic("droit")
				}
				return s, nil
			}})).Sortie
		}
	}
	sortie := json.NewEncoder(os.Stdout)
	for _, s := range lots {
		avant := time.Now()
		v := traiter(s)
		dt := time.Since(avant)
		if e := sortie.Encode([]any{dt.Nanoseconds(), v}); e != nil {
			panic(e)
		}
	}
}
