package intelligence

import "slices"

// Tendance prédit la somme des h prochaines observations. Les périodes
// complètes sont alignées sur la fin. La sélection des méthodes précède
// la série de contrôle, qui ne sert jamais à départager les candidats.
func Tendance(xs []int64, h int) (Prevision, error) {
	if h < 1 || h > 90 || !verifier(xs, 9*h) {
		return Prevision{}, ErrDonnees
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
	// À chaque origine de prévision, regarder uniquement les observations
	// déjà disponibles à cette date, y compris pour le contrôle final.
	estimer := func(fin int) (int64, bool) {
		if niveau, rupture := ruptureRecente(blocs[:fin]); rupture {
			return niveau, true
		}
		return candidat(meilleur, fin), false
	}
	var erreurs [6]int64
	var total int64
	for i := depart; i < n; i++ {
		attendu, _ := estimer(i)
		v := abs(blocs[i] - attendu)
		total += v
		erreurs[i-depart] = v
	}
	r := quantile(erreurs[:controle])
	cible, rupture := estimer(n)
	methode := noms[min(3, meilleur)]
	if rupture {
		methode = "changement de niveau"
	}
	// Les six derniers tests donnent un écart observé, sans garantie de couverture.
	return Prevision{Valeur: cible, Bas: max(0, cible-r), Haut: cible + r, Erreur: total / int64(max(1, controle)), Temoins: int64(controle), Methode: methode, Incertain: rupture || controle < 3 || r*2 > cible}, nil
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

// Il faut trois valeurs consécutives hors de la bande, toutes du même
// côté. La médiane et son écart absolu amortissent une pointe isolée.
func ruptureRecente(xs []int64) (int64, bool) {
	if len(xs) < 15 {
		return 0, false
	}
	i := len(xs) - 3
	avant := [12]int64(xs[i-12 : i])
	apres := [3]int64(xs[i:])
	slices.Sort(avant[:])
	slices.Sort(apres[:])
	centre := (avant[5] + avant[6] + 1) / 2
	for i, x := range avant {
		avant[i] = abs(x - centre)
	}
	slices.Sort(avant[:])
	rayon := max(4, centre/10, 3*(avant[5]+avant[6]))
	if apres[0] > centre+rayon || apres[2] < centre-rayon {
		return apres[1], true
	}
	return 0, false
}
