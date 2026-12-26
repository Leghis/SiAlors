package intelligence

import "slices"

// PolitiqueTendance permet de rattacher une prévision à son réglage.
const PolitiqueTendance = "vigilance-1"

// Diagnostic conserve les deux témoins contemporains. Suite est le nombre
// de périodes consécutives qui appuient le changement, borné à huit.
type Diagnostic struct {
	Prevision
	Dernier, Mediane, Suite int64
	Motif, Politique        string
}

// Tendance prédit le total des h prochaines observations. Les périodes
// complètes sont alignées sur la fin. La sélection des méthodes précède
// la série de contrôle, qui ne sert jamais à départager les candidats.
func Tendance(xs []int64, h int) (Prevision, error) {
	d, e := Surveiller(xs, h)
	return d.Prevision, e
}

// Surveiller calcule les indicateurs sur des périodes terminées, sans
// accéder à la cible. Les valeurs fournies ne sont jamais triées sur place.
func Surveiller(xs []int64, h int) (Diagnostic, error) {
	if h < 1 || h > 90 || !verifier(xs, 9*h) {
		return Diagnostic{}, ErrDonnees
	}
	var blocs [23]int64
	n := min(len(xs)/h, len(blocs))
	for i, x := range xs[len(xs)-n*h:] {
		blocs[i/h] += x
	}
	candidat := func(k, fin int) int64 {
		switch k {
		case 0:
			var a [12]int64
			n := copy(a[:], blocs[max(0, fin-12):fin])
			slices.Sort(a[:n])
			return (a[(n-1)/2] + a[n/2] + 1) / 2
		case 1:
			return blocs[fin-1]
		case 2:
			return tendanceRobuste(blocs[fin-9 : fin])
		default:
			return blocs[fin-(k-1)]
		}
	}
	noms := [4]string{"médiane locale", "dernière période", "pente médiane", "cycle"}
	controle := min(6, (n-9)/2)
	depart := n - controle
	meilleur := 0
	var minimum, base int64
	// Une série stable est la référence. Un cycle doit s'être répété
	// au moins deux fois dans l'apprentissage. À gain incertain, garder
	// la médiane. La validation finale n'intervient dans aucun choix.
	for k := 0; k <= max(2, min(9, depart/2+1)); k++ {
		var erreur int64
		for i := 9; i < depart; i++ {
			erreur += abs(blocs[i] - candidat(k, i))
		}
		if k == 0 {
			base, minimum = erreur, erreur
			continue
		}
		if depart-9 < 3 || erreur >= minimum {
			continue
		}
		if k > 2 && erreur*2 >= base {
			continue
		}
		if erreur*4 < base*3 {
			meilleur, minimum = k, erreur
		}
	}
	// Un cycle n'explique un écart que si le point de même phase
	// du cycle précédent annonçait déjà ce niveau.
	estimer := func(fin int) (int64, int, string) {
		niveau, suite, repete := palier(blocs[:fin])
		if meilleur >= 3 && suite > 0 {
			phase := blocs[fin-suite-(meilleur-1)]
			if abs(phase-blocs[fin-suite]) <= max(4, phase/10) {
				suite = 0
			}
		}
		switch {
		case suite >= 3:
			return niveau, suite, "changement de niveau"
		case suite == 2 && !repete:
			return niveau, suite, "palier provisoire"
		case suite == 2:
			return candidat(0, fin), suite, "pointes répétées"
		case suite == 1 && meilleur != 2:
			return candidat(0, fin), suite, noms[0]
		default:
			return candidat(meilleur, fin), suite, noms[min(3, meilleur)]
		}
	}
	var erreurs [6]int64
	var total int64
	for i := depart; i < n; i++ {
		attendu, _, _ := estimer(i)
		v := abs(blocs[i] - attendu)
		total += v
		erreurs[i-depart] = v
	}
	r := quantile(erreurs[:controle])
	cible, suite, methode := estimer(n)
	// Conserver le pire écart historique, même après stabilisation. La
	// politique de relecture est une décision distincte de la fourchette.
	motif := motifPrevision(controle, suite, r, cible)
	return Diagnostic{
		Prevision: Prevision{Valeur: cible, Bas: max(0, cible-r), Haut: cible + r, Erreur: total / int64(max(1, controle)), Temoins: int64(controle), Methode: methode, Incertain: motif != ""},
		Dernier:   blocs[n-1], Mediane: candidat(0, n), Suite: int64(suite), Motif: motif, Politique: PolitiqueTendance,
	}, nil
}

func motifPrevision(temoins, suite int, rayon, niveau int64) string {
	switch {
	case temoins < 3:
		return "historique insuffisant"
	case suite == 1:
		return "pointe ou rupture à vérifier"
	case suite == 2 || suite == 3:
		return "nouveau niveau à confirmer"
	case (suite == 0 || niveau < 12) && rayon*2 > niveau:
		return "écart récent important"
	default:
		return ""
	}
}

// Neuf blocs de 90 observations d'au plus 10^9. Les différences,
// mises à l'échelle et projections restent dans la plage d'un entier signé.
func tendanceRobuste(v []int64) int64 {
	const echelle int64 = 1_000_000
	var pentes [36]int64
	k := 0
	for j := 1; j < len(v); j++ {
		for i := 0; i < j; i++ {
			pentes[k] = (v[j] - v[i]) * echelle / int64(j-i)
			k++
		}
	}
	slices.Sort(pentes[:])
	pente := (pentes[17] + pentes[18]) / 2
	var projections [9]int64
	for i, n := range v {
		projections[i] = n*echelle + int64(9-i)*pente
	}
	slices.Sort(projections[:])
	return max(0, (projections[4]+echelle/2)/echelle)
}

// Chercher un groupe récent et resserré, du même côté de la bande.
// La référence, 9 à 12 périodes, précède le groupe testé. Une pointe
// unique appelle une vérification sans remplacer une tendance établie.
func palier(xs []int64) (int64, int, bool) {
	n := len(xs)
	if n < 10 {
		return 0, 0, false
	}
	var cumul, niveau int64
	repete := false
	suite := 0
	bas, haut := xs[n-1], xs[n-1]
	for k := 1; k <= min(8, n-9); k++ {
		i := n - k
		bas, haut = min(bas, xs[i]), max(haut, xs[i])
		if haut-bas > max(6, bas/8) {
			break
		}
		cumul += xs[i]
		var avant [12]int64
		a := avant[:copy(avant[:], xs[max(0, i-12):i])]
		slices.Sort(a)
		g, d := (len(a)-1)/2, len(a)/2
		centre := (a[g] + a[d] + 1) / 2
		borneBasse, borneHaute := a[0], a[len(a)-1]
		for j, x := range a {
			a[j] = abs(x - centre)
		}
		slices.Sort(a)
		rayon := max(4, centre/10, 3*(a[g]+a[d]))
		if bas > centre+rayon || haut < centre-rayon {
			suite = k
			repete = bas > centre+rayon && borneHaute > centre+rayon || haut < centre-rayon && borneBasse < centre-rayon
			niveau = (cumul + int64(k/2)) / int64(k)
		}
	}
	return niveau, suite, repete
}
