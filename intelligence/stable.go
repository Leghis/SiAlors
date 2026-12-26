package intelligence

import "slices"

// PrevoirStable vise les flux irréguliers avec pointes, sans extrapolation.
// La médiane porte sur 12 périodes complètes alignées à droite. Les erreurs
// historiques comparent chaque nouvelle période à ses 12 précédentes.
func PrevoirStable(xs []int64, h int) (Prevision, error) {
	if h < 1 || h > 90 || !verifier(xs, h*12) {
		return Prevision{}, ErrDonnees
	}
	var blocs [22]int64
	n := min(len(xs)/h, len(blocs))
	for i, x := range xs[len(xs)-n*h:] {
		blocs[i/h] += x
	}
	mediane := func(fin int) int64 {
		a := [12]int64(blocs[fin-12 : fin])
		slices.Sort(a[:])
		return (a[5] + a[6] + 1) / 2
	}
	var residus [10]int64
	var somme int64
	for i := 12; i < n; i++ {
		d := abs(blocs[i] - mediane(i))
		somme += d
		residus[i-12] = d
	}
	k := n - 12
	cible := mediane(n)
	r := quantile(residus[:k])
	// Sans recul, signaler explicitement une estimation non vérifiée.
	return Prevision{cible, max(0, cible-r), cible + r, somme / int64(max(1, k)), int64(k), "médiane de douze périodes", k < 3 || 2*r > cible || abs(blocs[n-1]-cible) > r}, nil
}
