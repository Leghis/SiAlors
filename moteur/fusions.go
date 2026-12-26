package moteur

// La forme d'une expression est établie après résolution des symboles
// et vérification des types entiers. Aucun nom ou seuil du client n'est
// interprété comme une instruction de la machine.
type motifEntier struct {
	facteur         int64
	op, x, y, reste byte
}
type paireDivision struct{ debut, x, y int }

func operationEntiere(g, d expression, op string) motifEntier {
	if g.champ > 0 && d.champ > 0 && (op == "%" || op == "-") {
		return motifEntier{op: op[0], x: byte(g.champ - 1), y: byte(d.champ - 1)}
	}
	if op == "/" && g.motif.op == '-' && d.champ > 0 {
		// x % y puis (x - reste) / y. Le produit tronqué est compris
		// entre zéro et x. Le seul quotient signé impossible reste refusé.
		return motifEntier{op: '/', x: g.motif.x, reste: g.motif.y, y: byte(d.champ - 1)}
	}
	if op == "*" && g.champ > 0 && d.fixe != nil && d.fixe.n == int64(int32(d.fixe.n)) {
		return motifEntier{op: '*', x: byte(g.champ - 1), facteur: d.fixe.n}
	}
	return motifEntier{}
}
func comparerProduits(a, b motifEntier, op string) scalaire {
	c := conditionNombre(0, op, 0)
	return func(v []valeur) (int64, bool) {
		x, y := v[a.x].n, v[b.x].n
		if x != int64(int32(x)) || y != int64(int32(y)) {
			return 0, false
		}
		cmp := c
		cmp.n = y * b.facteur
		if cmp.tester(x * a.facteur) {
			return 1, true
		}
		return 0, true
	}
}
