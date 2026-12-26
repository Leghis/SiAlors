package main

import (
	"math"
	"sialors/moteur"
	"strconv"
	"strings"
	"time"
	"unicode"
)

// Témoin indépendant à deux classes. Apprentissage hors chronomètre.
func apprendre() map[string][2]int {
	data := [2]string{"colis livraison retard commande colis suivi", "facture paiement montant facture paiement reçu"}
	return apprendreSur(data)
}
func apprendreSur(data [2]string) map[string][2]int {
	lex := map[string][2]int{}
	var totaux [2]int
	for i, s := range data {
		for _, mot := range strings.Fields(s) {
			v := lex[mot]
			v[i]++
			lex[mot] = v
			totaux[i]++
		}
	}
	for mot, v := range lex {
		for i, c := range v {
			v[i] = int(math.Round(math.Log(float64(1+c)/float64(totaux[i]+len(lex))) * 1e6))
		}
		lex[mot] = v
	}
	return lex
}

var lexique = apprendre()

func message(texte, urgent string) paire {
	check(urgent == "vrai" || urgent == "faux")
	ecart := 0
	for _, mot := range strings.FieldsFunc(strings.ToLower(texte), func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) }) {
		v := lexique[mot]
		ecart += v[0] - v[1]
	}
	score := math.Round(100 / (1 + math.Exp(-math.Abs(float64(ecart))/1e6)))
	decision := func(seuil float64) moteur.Decision {
		switch {
		case ecart == 0 || score < seuil:
			return moteur.Decision{Action: "vérifier", Ligne: 11}
		case urgent == "vrai":
			return moteur.Decision{Action: "proposer", Proposition: "Priorité", Ligne: 12}
		case ecart > 0:
			return moteur.Decision{Action: "proposer", Proposition: "Logistique", Ligne: 13}
		default:
			return moteur.Decision{Action: "proposer", Proposition: "Facturation", Ligne: 14}
		}
	}
	return paire{decision(60), decision(80)}
}
func commande(q, p string) paire {
	x, e := strconv.Atoi(q)
	check(e == nil && x > 0)
	y, e := strconv.Atoi(p)
	check(e == nil && y > 0)
	montant := x * y
	f := func(n int) moteur.Decision {
		if montant >= n {
			return moteur.Decision{Action: "vérifier", Ligne: 10}
		}
		return moteur.Decision{Action: "conserver", Ligne: 11}
	}
	return paire{f(5000), f(2500)}
}
func calendrier(location bool) func(string, string) paire {
	return func(debut, fin string) paire {
		a, e := time.Parse(time.DateOnly, debut)
		check(e == nil)
		b, e := time.Parse(time.DateOnly, fin)
		check(e == nil && !b.Before(a))
		f := func(oui bool, texte string) moteur.Decision {
			if oui {
				return moteur.Decision{Action: "proposer", Proposition: texte, Ligne: 6}
			}
			return tard
		}
		if location {
			jours := (b.Unix() - a.Unix()) / 86400
			return paire{f(jours > 7, "Prolongation"), f(jours > 5, "Prolongation")}
		}
		return paire{f(!b.Before(a.AddDate(0, 0, 90)), "Prévoir un contrôle"), f(!b.Before(a.AddDate(0, 0, 60)), "Prévoir un contrôle")}
	}
}

var domaines = apprendreSur([2]string{"ordinateur écran", "logiciel application"})
var impacts = apprendreSur([2]string{"panne totale", "simple question"})

func classerOutil(phrase string, modele map[string][2]int) int {
	delta := 0
	for _, m := range strings.FieldsFunc(strings.ToLower(phrase), func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) }) {
		w := modele[m]
		delta += w[0] - w[1]
	}
	if delta == 0 || math.Round(100/(1+math.Exp(-math.Abs(float64(delta))/1e6))) < 80 {
		return -1
	}
	if delta > 0 {
		return 0
	}
	return 1
}
func fluxSupport(r, s string) paire {
	h, e := strconv.Atoi(s)
	check(e == nil && h >= 0)
	sujet := classerOutil(r, lexique)
	decision := func(marge int) moteur.Decision {
		if sujet < 0 {
			return moteur.Decision{Action: "vérifier", Ligne: 18}
		}
		if h-[2]int{48, 24}[sujet] >= marge {
			return moteur.Decision{Action: "vérifier", Ligne: 20}
		}
		return moteur.Decision{Action: "conserver", Ligne: 21}
	}
	return paire{decision(24), decision(0)}
}
func fluxRelais(r, s string) paire {
	h, e := strconv.Atoi(s)
	check(e == nil && h >= 0)
	sujet := classerOutil(r, domaines)
	if sujet < 0 {
		d := moteur.Decision{Action: "vérifier", Ligne: 27}
		return paire{d, d}
	}
	urgence := classerOutil(r, impacts)
	if urgence < 0 {
		d := moteur.Decision{Action: "vérifier", Ligne: 28}
		return paire{d, d}
	}
	delai := [2]int{48, 24}[sujet]
	if urgence == 0 {
		delai /= 2
	}
	decision := func(marge int) moteur.Decision {
		if delai-h <= marge {
			return moteur.Decision{Action: "proposer", Proposition: "Rappeler", Ligne: 30}
		}
		return moteur.Decision{Action: "conserver", Ligne: 31}
	}
	return paire{decision(-6), decision(0)}
}
func fluxCarton(r, s string) paire {
	n, e := strconv.Atoi(r)
	check(e == nil && n > 0)
	c, e := strconv.Atoi(s)
	check(e == nil && c > 0)
	decision := func(seuil int) moteur.Decision {
		if n/c >= seuil {
			return moteur.Decision{Action: "proposer", Proposition: "Palette", Ligne: 8}
		}
		if n%c > 0 {
			return moteur.Decision{Action: "proposer", Proposition: "Compléter un carton", Ligne: 9}
		}
		return moteur.Decision{Action: "conserver", Ligne: 10}
	}
	return paire{decision(6), decision(4)}
}
