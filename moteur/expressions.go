package moteur

import "slices"

const maxListe = 32

func (d domaine) comparableEnOrdre() bool { return d.ordonne() || d.typeNom == "date" }
func (d domaine) ordonne() bool {
	return d.typeNom == "entier" || d.typeNom == "décimal" || d.typeNom == "durée"
}

// Un choix est représenté par sa position. L'ordre fait donc partie du type.
func (d domaine) identique(autre domaine) bool {
	return d.typeNom == autre.typeNom && d.element == autre.element && slices.Equal(d.valeurs, autre.valeurs)
}

func comparer(a, b valeur, op string) bool {
	switch op {
	case "=":
		return a == b
	case "!=":
		return a != b
	case ">":
		return a.n > b.n
	case ">=":
		return a.n >= b.n
	case "<":
		return a.n < b.n
	case "<=":
		return a.n <= b.n
	}
	return false
}

func (a *analyse) ensemble(g expression, op string) (expression, error) {
	if g.dom.typeNom == "liste" {
		return expression{}, a.erreur("utilisez contient pour chercher dans une liste")
	}
	r := expression{dom: typeBooleen, cout: g.cout + 1, profondeur: g.profondeur}
	var ok func(valeur) bool
	if op == "entre" {
		if !g.dom.comparableEnOrdre() {
			return expression{}, a.erreur("intervalle réservé aux nombres, durées et dates")
		}
		debut, err := a.constante(g.dom)
		if err != nil {
			return expression{}, err
		}
		if err = a.exige("et"); err != nil {
			return expression{}, err
		}
		fin, err := a.constante(g.dom)
		if err != nil {
			return expression{}, err
		}
		if debut.n > fin.n {
			return expression{}, a.erreur("bornes inversées")
		}
		ok = func(z valeur) bool { return debut.n <= z.n && z.n <= fin.n }
	} else {
		if err := a.exige("("); err != nil {
			return expression{}, err
		}
		if a.voir() == ")" {
			return expression{}, a.erreur("liste vide après « dans »")
		}
		var valeurs []valeur
		for {
			if len(valeurs) >= maxListe {
				return expression{}, a.erreur("liste limitée à %d valeurs", maxListe)
			}
			z, err := a.constante(g.dom)
			if err != nil {
				return expression{}, err
			}
			if slices.Contains(valeurs, z) {
				return expression{}, a.erreur("valeur répétée dans la liste")
			}
			valeurs = append(valeurs, z)
			if !a.prend(",") {
				break
			}
		}
		if err := a.exige(")"); err != nil {
			return expression{}, err
		}
		if len(valeurs) <= 4 {
			ok = func(z valeur) bool { return slices.Contains(valeurs, z) }
		} else {
			index := make(map[valeur]bool, len(valeurs))
			for _, z := range valeurs {
				index[z] = true
			}
			ok = func(z valeur) bool { return index[z] }
		}
	}
	if g.champ != 0 {
		i := g.champ - 1
		r.rapide = func(v []valeur) bool { return ok(v[i]) }
	} else {
		r.calcul = func(x *execution, v []valeur) (valeur, error) {
			z, err := g.eval(x, v)
			if err != nil {
				return valeur{}, err
			}
			return booleen(ok(z)), nil
		}
	}
	return r, nil
}
