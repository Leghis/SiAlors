package main

import (
	"strconv"
	"strings"
)

// Deuxième témoin indépendant. Quand les clés sont uniques et que les
// entiers sont canoniques, on peut ranger directement le texte par quai.
// Centrer une fenêtre de 100 001 valeurs sur la première grande clé.
// Utiliser une table indépendante pour les clés extérieures.
func quaisDenses(s string) string {
	var vus [1563]uint64
	var base int64
	var hors map[int64]struct{}
	var sommes [8]int64
	var lots [8]strings.Builder
	for j := range lots {
		lots[j].Grow(len(s)/8 + 128)
	}
	for debut := 0; debut < len(s); {
		i := debut
		var x int64
		for i < len(s) && s[i] >= '0' && s[i] <= '9' && i-debut < 18 {
			x = 10*x + int64(s[i]-'0')
			i++
		}
		if i == debut || i >= len(s) || s[i] != '\n' {
			panic("ligne invalide")
		}
		if s[debut] == '0' && i > debut+1 {
			return quais(s)
		}
		k := x / 100000
		if debut == 0 && k > 100000 {
			base = k - 50000
		}
		if numero := uint64(k - base); numero <= 100000 {
			b := uint64(1) << uint(numero&63)
			if vus[numero>>6]&b != 0 {
				panic("clé répétée")
			}
			vus[numero>>6] |= b
		} else {
			if hors == nil {
				hors = make(map[int64]struct{}, len(s)/12)
			}
			if _, ok := hors[k]; ok {
				panic("clé répétée")
			}
			hors[k] = struct{}{}
		}
		j := k & 7
		sommes[j] += x % 100000
		lots[j].WriteString(s[debut : i+1])
		debut = i + 1
	}
	var sortie strings.Builder
	sortie.Grow(len(s) + 8*21)
	var buf [21]byte
	for i, v := range sommes {
		sortie.Write(append(strconv.AppendInt(buf[:0], v, 10), '\n'))
		sortie.WriteString(lots[i].String())
	}
	return sortie.String()
}
