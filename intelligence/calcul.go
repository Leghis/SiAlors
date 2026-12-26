// Package intelligence contient des estimateurs locaux sans I/O, ni état partagé.
package intelligence

import (
	"errors"
	"math"
	"slices"
	"strings"
	"unicode/utf8"
)

type Prevision struct {
	Valeur, Bas, Haut, Erreur, Temoins int64
	Methode                            string
	Incertain                          bool
}
type Alerte struct {
	Centre, Rayon int64
	Anormale      bool
}
type Offre struct {
	Nom                   string
	Prix, Delai, Capacite int64
}
type Plan struct {
	Fournisseur                 string
	Quantite, Montant, Ecartees int64
	Motif                       string
	Incertain                   bool
}

var ErrDonnees = errors.New("observations ou limites incompatibles")

func abs(n int64) int64 {
	if n < 0 {
		return -n
	}
	return n
}
func verifier(xs []int64, minimum int) bool {
	if len(xs) < minimum || len(xs) > 4096 {
		return false
	}
	for _, n := range xs {
		if n < 0 || n > 1000000000 {
			return false
		}
	}
	return true
}
func quantile(ds []int64) int64 {
	if len(ds) == 0 {
		return 0
	}
	slices.Sort(ds)
	return ds[min(len(ds)-1, ((len(ds)+1)*9+9)/10-1)]
}
func prochain(v []int64, k int) int64 {
	n := len(v)
	a := v[n-1]
	if n < 3 {
		return a
	}
	b, c := v[n-2], v[n-3]
	switch k {
	case 1:
		return (a + b + c + 1) / 3
	case 2:
		return max(0, a+(a-c)/2)
	case 4:
		return b
	case 5:
		if n < 6 {
			return a
		}
		// Droite des moindres carrés sur six blocs. Pondérations entières exactes.
		t := v[n-6:]
		return max(0, (-5*t[0]-2*t[1]+t[2]+4*t[3]+7*t[4]+10*t[5]+7)/15)
	case 3:
		return a + b + c - min(a, b, c) - max(a, b, c)
	}
	return a
}

// Prevoir estime le total du prochain bloc. Validation à origine glissante,
// puis étalonnage sur des blocs ultérieurs exclus de la sélection.
func Prevoir(xs []int64, h int) (Prevision, error) {
	if h < 1 || h > 90 || !verifier(xs, h*2) {
		return Prevision{}, ErrDonnees
	}
	var blocs [32]int64
	n := min(len(xs)/h, len(blocs))
	for i, v := range xs[len(xs)-n*h:] {
		blocs[i/h] += v
	}
	v := blocs[:n]
	coupe := max(1, n-min(10, (n-1)/2))
	var pertes [6]int64
	for i := 3; i < coupe; i++ {
		for j := range pertes {
			pertes[j] += abs(v[i] - prochain(v[:i], j))
		}
	}
	choix := 0
	if coupe >= 6 {
		for j := 1; j < len(pertes); j++ {
			if pertes[j] < pertes[choix] {
				choix = j
			}
		}
	}
	// Lors d'un changement abrupt, privilégier le bloc le plus récent
	// et suspendre les recommandations jusqu’à la prochaine mesure.
	choc := false
	if n >= 8 {
		var precedents [6]int64
		for i := range precedents {
			j := n - 2 - i
			precedents[i] = abs(v[j] - v[j-1])
		}
		slices.Sort(precedents[:])
		choc = abs(v[n-1]-v[n-2]) > max(5*precedents[3], max(3, v[n-2]/5))
		if choc {
			choix = 0
		}
	}
	var residus [10]int64
	var somme int64
	for i := coupe; i < n; i++ {
		d := abs(v[i] - prochain(v[:i], choix))
		somme += d
		residus[i-coupe] = d
	}
	cible := prochain(v, choix)
	r := quantile(residus[:n-coupe])
	k := int64(n - coupe)
	noms := [...]string{"dernière période", "moyenne de trois périodes", "tendance", "médiane de trois périodes", "cycle de deux périodes", "droite sur six périodes"}
	return Prevision{cible, max(0, cible-r), cible + r, somme / max(1, k), k, noms[choix], choc || k < 3 || r*2 > cible}, nil
}

// Delai ajuste la durée d’une livraison en fonction d’une seule variable
// explicative. L’extrapolation est signalée au lieu de valider un engagement.
func Delai(x, y []int64, cible int64) (Prevision, error) {
	if len(x) != len(y) || !verifier(x, 8) || !verifier(y, 8) || cible < 0 || cible > 1000000000 {
		return Prevision{}, ErrDonnees
	}
	n := len(x) * 3 / 4
	var mx, my, xx, xy float64
	lo, hi := x[0], x[0]
	for i, t := range x[:n] {
		lo = min(lo, t)
		hi = max(hi, t)
		dx := float64(t) - mx
		mx += dx / float64(i+1)
		my += (float64(y[i]) - my) / float64(i+1)
		xx += dx * (float64(t) - mx)
		xy += dx * (float64(y[i]) - my)
	}
	pente := 0.0
	if xx > 0 {
		pente = xy / xx
	}
	pred := func(t int64) int64 { return int64(math.Round(min(1e9, max(0.0, my+pente*(float64(t)-mx))))) }
	residus := make([]int64, len(x)-n)
	var somme int64
	for i, t := range x[n:] {
		d := abs(y[n+i] - pred(t))
		residus[i] = d
		somme += d
	}
	a := pred(cible)
	r := quantile(residus)
	return Prevision{a, max(0, a-r), a + r, somme / int64(len(residus)), int64(len(residus)), "régression linéaire", xx == 0 || cible < lo || cible > hi || r*2 > a || len(residus) < 3}, nil
}

// Anomalie compare à la médiane et à cinq écarts absolus médians.
// Le minimum exprimé dans l’unité métier protège les séries constantes.
func Anomalie(xs []int64, observation, minimum int64) (Alerte, error) {
	if !verifier(xs, 7) || observation < 0 || observation > 1000000000 || minimum < 1 || minimum > 1000000000 {
		return Alerte{}, ErrDonnees
	}
	var court [64]int64
	var v []int64
	if len(xs) <= len(court) {
		v = court[:len(xs)]
		copy(v, xs)
	} else {
		v = slices.Clone(xs)
	}
	slices.Sort(v)
	m := v[len(v)/2]
	for i := range v {
		v[i] = abs(v[i] - m)
	}
	slices.Sort(v)
	r := max(minimum, 5*v[len(v)/2])
	return Alerte{m, r, abs(observation-m) > r}, nil
}

// Une commande indivisible. Les coûts sont en centimes, les jours entiers.
// Une interruption ne publie jamais un minimum partiel.
func Choisir(q, budget, jours int64, offres []Offre, limite int64) (Plan, error) {
	if q < 0 || q > 1000000000 || budget < 0 || jours < 0 || limite < 1 || limite > 4096 || len(offres) > 4096 {
		return Plan{}, ErrDonnees
	}
	if q == 0 {
		return Plan{Motif: "stock suffisant"}, nil
	}
	p := Plan{Quantite: q, Incertain: true, Motif: "aucune offre admissible"}
	var tard, cher, stock int
	for j, o := range offres {
		if int64(j) >= limite {
			return Plan{Quantite: q, Incertain: true, Motif: "recherche interrompue"}, nil
		}
		if !utf8.ValidString(o.Nom) || strings.TrimSpace(o.Nom) == "" || len(o.Nom) > 128 || o.Prix < 1 || o.Prix > 1000000000 || o.Delai < 0 || o.Capacite < 0 {
			return Plan{}, ErrDonnees
		}
		total := q * o.Prix
		switch {
		case o.Delai > jours:
			tard++
		case o.Capacite < q:
			stock++
		case total > budget:
			cher++
		case p.Incertain || total < p.Montant || total == p.Montant && o.Nom < p.Fournisseur:
			p.Montant = total
			p.Fournisseur = o.Nom
			p.Incertain = false
		}
	}
	p.Ecartees = int64(tard + stock + cher)
	if !p.Incertain {
		p.Motif = "coût minimal parmi les offres admissibles"
	}
	if tard > 0 {
		p.Motif += " · délai dépassé"
	}
	if stock > 0 {
		p.Motif += " · capacité insuffisante"
	}
	if cher > 0 {
		p.Motif += " · budget dépassé"
	}
	return p, nil
}

// Rythme s'utilise si la période est connue (p. ex. alternance de deux
// semaines). Estimer chaque phase sur les huit derniers cycles complets,
// mutualiser les résidus pour ne pas calibrer sur huit valeurs seulement.
func Rythme(xs []int64, observation, minimum, periode int64) (Alerte, error) {
	if periode < 2 || periode > 128 || !verifier(xs, int(8*periode)) || observation < 0 || observation > 1000000000 || minimum < 1 || minimum > 1000000000 {
		return Alerte{}, ErrDonnees
	}
	p := int(periode)
	xs = xs[len(xs)-8*p:]
	var h [8]int64
	var court [64]int64
	ecarts := court[:0]
	if len(xs) > len(court) {
		ecarts = make([]int64, 0, len(xs))
	}
	var centre int64
	for i := 0; i < p; i++ {
		for j := range h {
			h[j] = xs[i+p*j]
		}
		slices.Sort(h[:])
		m := (h[3] + h[4] + 1) / 2
		if i == 0 {
			centre = m
		}
		for _, x := range h {
			ecarts = append(ecarts, abs(x-m))
		}
	}
	slices.Sort(ecarts)
	rayon := max(minimum, 5*ecarts[len(ecarts)/2])
	return Alerte{centre, rayon, abs(observation-centre) > rayon}, nil
}
