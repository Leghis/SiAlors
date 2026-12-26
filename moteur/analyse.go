package moteur

import (
	"fmt"
	"strings"
)

// Analyse par précédence. Chaque nœud conserve son type et une borne de
// travail, calculée sans dérouler les fonctions appelées.
type analyse struct {
	*ligne
	espace *espace
	noms   table
}

func (p *Programme) expression(l *ligne, t table, env *espace, condition bool) (expression, error) {
	a := analyse{l, env, t}
	var e expression
	var err error
	if p.flux != nil && !condition && l.voir() == "confier" && a.suivant(1) == "(" {
		e, err = a.delegation()
	} else {
		e, err = a.lire(1, 0, domaine{})
	}
	if err != nil {
		return expression{}, err
	}
	if condition && e.dom.typeNom != "booléen" {
		return expression{}, l.erreur("condition booléenne attendue, %s obtenu", e.dom)
	}
	if e.rapide == nil && e.direct.op == 0 {
		e.rapide = e.testSimple()
	}
	if e.calcul != nil {
		p.calculs = true
	}
	p.cout += e.cout
	if plafond := limiteCalcul(env); p.cout > plafond {
		return expression{}, l.erreur("coût de la règle supérieur à %d unités", plafond)
	}
	return e, nil
}
func priorite(op string) int {
	switch op {
	case "ou":
		return 1
	case "et":
		return 2
	case "=", "!=", "<", "<=", ">", ">=", "entre", "dans":
		return 4
	case "+", "-":
		return 5
	case "*", "/", "%":
		return 6
	}
	return 0
}

func (a *analyse) lire(niveau, prof int, attendu domaine) (expression, error) {
	if prof > maxProfondeur {
		return expression{}, a.erreur("imbrication excessive")
	}
	if a.image {
		return a.lierNoeud(prof, attendu)
	}
	e, err := a.atome(prof, attendu)
	if err != nil {
		return expression{}, err
	}
	compare := false
	for {
		if plafond := limiteCalcul(a.espace); e.cout > plafond {
			return expression{}, a.erreur("coût de calcul supérieur à %d unités", plafond)
		}
		if e.profondeur > maxAppels {
			return expression{}, a.erreur("limite de %d appels imbriqués", maxAppels)
		}
		op := a.voir()
		prec := priorite(op)
		if prec < niveau {
			break
		}
		if prec == 4 {
			if compare {
				return expression{}, a.erreur("comparaisons en chaîne interdites, séparez-les par « et »")
			}
			compare = true
		}
		pos := a.ici()
		a.pos++
		if op == "entre" || op == "dans" {
			e, err = a.ensemble(e, op)
		} else {
			var droite expression
			d := domaine{}
			if prec == 4 || prec == 5 && e.dom.typeNom == "décimal" {
				d = e.dom
			}
			droite, err = a.lire(prec+1, prof+1, d)
			if err == nil {
				e, err = a.binaire(e, droite, op, pos)
			}
		}
		if err != nil {
			return expression{}, err
		}
	}
	return e, nil
}
func (l *ligne) suivant(delta int) string {
	if l.pos+delta >= len(l.mots) || l.mots[l.pos+delta].chaine {
		return ""
	}
	return l.mots[l.pos+delta].texte
}
func nombre(s string) bool { return len(s) != 0 && s[0] >= '0' && s[0] <= '9' }

func (l *ligne) typeConstant(attendu domaine) domaine {
	if l.fin() {
		return domaine{}
	}
	if l.mots[l.pos].chaine {
		if attendu.typeNom == "date" {
			return attendu
		}
		return typeTexte
	}
	if attendu.typeNom == "choix" {
		return attendu
	}
	switch l.voir() {
	case "vrai", "faux":
		return typeBooleen
	case "[":
		if attendu.typeNom == "liste" {
			return attendu
		}
	}
	decalage := 0
	if l.voir() == "-" {
		decalage++
	}
	mot := l.suivant(decalage)
	if nombre(mot) {
		if unite(l.suivant(decalage+1)) != 0 || attendu.typeNom == "durée" && l.suivant(decalage+1) != "*" {
			return typeDuree
		}
		if strings.Contains(mot, ".") || attendu.typeNom == "décimal" {
			return typeDecimal
		}
		return typeEntier
	}
	return domaine{}
}
func (a *analyse) atome(prof int, attendu domaine) (expression, error) {
	if a.fin() {
		return expression{}, a.erreur("expression attendue")
	}
	if a.prend("(") {
		e, err := a.lire(1, prof+1, attendu)
		if err != nil {
			return expression{}, err
		}
		return e, a.exige(")")
	}
	if a.voir() == "non" || a.voir() == "-" && !nombre(a.suivant(1)) {
		pos := a.ici()
		op := a.voir()
		a.pos++
		prec := 7
		if op == "non" {
			prec = 3
		}
		e, err := a.lire(prec, prof+1, attendu)
		if err != nil {
			return expression{}, err
		}
		return a.unaire(e, op, pos)
	}
	reference := a.prend("$")
	nom := a.voir()
	if !reference {
		if nom != "" && (a.suivant(1) == "(" || a.suivant(1) == "." && a.suivant(3) == "(") && nom != "[" {
			return a.appel(prof)
		}
		if nom == "[" && attendu.typeNom != "liste" {
			a.pos++
			d := a.typeConstant(domaine{})
			a.pos--
			if !d.ordonne() && d.typeNom != "texte" && d.typeNom != "booléen" {
				return expression{}, a.erreur("type de liste indéterminé, fournissez une première constante")
			}
			attendu = domaine{typeNom: "liste", element: d.typeNom}
		}
		if d := a.typeConstant(attendu); d.typeNom != "" {
			v, err := a.constante(d)
			if err != nil {
				return expression{}, err
			}
			return expression{dom: d, cout: 1, fixe: &v}, nil
		}
	}
	if a.suivant(1) == "." {
		n, e := a.chemin()
		if e != nil {
			return expression{}, e
		}
		sym, ok := a.noms[n]
		if !ok {
			return expression{}, a.erreur("champ inconnu « %s »", n)
		}
		return expression{dom: sym.dom, champ: sym.indice + 1, cout: 1}, nil
	}
	sym, ok := a.noms[nom]
	if !ok {
		return expression{}, a.erreur("nom inconnu « %s »", nom)
	}
	a.pos++
	return expression{dom: sym.dom, champ: sym.indice + 1, cout: 1}, nil
}

func (a *analyse) unaire(e expression, op string, pos position) (expression, error) {
	r := expression{dom: e.dom, cout: e.cout + 1, profondeur: e.profondeur}
	if op == "non" {
		if e.dom.typeNom != "booléen" {
			return expression{}, a.erreur("booléen attendu après « non »")
		}
		if f := e.testSimple(); f != nil {
			r.rapide = func(v []valeur) bool { return !f(v) }
			return r, nil
		}
	} else if e.dom.typeNom != "entier" && e.dom.typeNom != "décimal" {
		return expression{}, a.erreur("signe moins réservé aux entiers et décimaux")
	}
	r.calcul = func(x *execution, v []valeur) (valeur, error) {
		z, err := e.eval(x, v)
		if err != nil {
			return valeur{}, err
		}
		if op == "non" {
			return booleen(z.n == 0), nil
		}
		n, err := soustraction(0, z.n)
		if err != nil {
			return valeur{}, pos.erreur(err)
		}
		return valeur{n: n}, nil
	}
	return r, nil
}
func (a *analyse) binaire(g, d expression, op string, pos position) (expression, error) {
	r := expression{dom: typeBooleen, cout: g.cout + d.cout + 1, profondeur: max(g.profondeur, d.profondeur)}
	switch priorite(op) {
	case 1, 2:
		if g.dom.typeNom != "booléen" || d.dom.typeNom != "booléen" {
			return expression{}, a.erreur("deux booléens attendus avec « %s »", op)
		}
		ou := op == "ou"
		if f, h := g.testSimple(), d.testSimple(); f != nil && h != nil {
			if ou {
				r.rapide = func(v []valeur) bool { return f(v) || h(v) }
			} else {
				r.rapide = func(v []valeur) bool { return f(v) && h(v) }
			}
		} else {
			r.calcul = connecteur(g, d, ou)
		}
	case 4:
		if !g.dom.identique(d.dom) || g.dom.typeNom == "liste" {
			if g.dom.typeNom == "choix" && d.dom.typeNom == "choix" {
				return expression{}, a.erreur("les choix doivent être identiques et dans le même ordre")
			}
			return expression{}, a.erreur("comparaison incompatible entre %s et %s", g.dom, d.dom)
		}
		if op != "=" && op != "!=" && !g.dom.comparableEnOrdre() {
			return expression{}, a.erreur("comparaison ordonnée réservée aux nombres, durées et dates")
		}
		if g.champ != 0 && d.fixe != nil {
			if g.dom.typeNom != "texte" {
				r.direct = conditionNombre(g.champ-1, op, d.fixe.n)
			} else {
				i, s := g.champ-1, d.fixe.s
				r.rapide = func(v []valeur) bool { return (v[i].s == s) == (op == "=") }
			}
		} else if g.champ != 0 && d.champ != 0 {
			i, j := g.champ-1, d.champ-1
			r.rapide = func(v []valeur) bool { return comparer(v[i], v[j], op) }
		} else {
			if g.dom.typeNom == "entier" {
				left, right := g.lireScalaire(), d.lireScalaire()
				if left != nil && right != nil {
					r.scalaire = func(v []valeur) (int64, bool) {
						x, ok := left(v)
						if !ok {
							return 0, false
						}
						y, ok := right(v)
						if !ok {
							return 0, false
						}
						return booleen(comparer(valeur{n: x}, valeur{n: y}, op)).n, true
					}
				}
			}
			if g.motif.op == '*' && d.motif.op == '*' {
				r.scalaire = comparerProduits(g.motif, d.motif, op)
			}
			r.calcul = comparaisonCalculee(g, d, op)
		}
	default:
		typ, f := arithmetique(op, g.dom, d.dom)
		if f == nil {
			return expression{}, pos.erreur(fmt.Errorf("opération %s impossible entre %s et %s", op, g.dom, d.dom))
		}
		r.dom = typ
		if typ.typeNom == "entier" && g.dom.typeNom == "entier" && d.dom.typeNom == "entier" {
			r.scalaire = calculEntier(g, d, f, op)
			r.motif = operationEntiere(g, d, op)
		}
		r.calcul = operationCalculee(g, d, f, pos)
	}
	return r, nil
}

// Les expressions qui ne peuvent pas échouer gardent le prédicat direct.
// Seules les autres capturent leurs deux opérandes pour le calcul différé.
func connecteur(g, d expression, ou bool) calcul {
	return func(x *execution, v []valeur) (valeur, error) {
		u, err := g.eval(x, v)
		if err != nil || (u.n == 1) == ou {
			return u, err
		}
		return d.eval(x, v)
	}
}

func comparaisonCalculee(g, d expression, op string) calcul {
	return func(x *execution, v []valeur) (valeur, error) {
		u, err := g.eval(x, v)
		if err != nil {
			return valeur{}, err
		}
		w, err := d.eval(x, v)
		if err != nil {
			return valeur{}, err
		}
		return booleen(comparer(u, w, op)), nil
	}
}

func operationCalculee(g, d expression, f operation, pos position) calcul {
	// Deux données déjà typées peuvent être lues sans traverser à nouveau
	// les expressions. L'opération conserve ses contrôles de dépassement.
	if g.champ != 0 && (d.champ != 0 || d.fixe != nil) {
		i, j := g.champ-1, d.champ-1
		constante := int64(0)
		if d.fixe != nil {
			constante = d.fixe.n
		}
		return func(x *execution, v []valeur) (valeur, error) {
			droite := constante
			if j >= 0 {
				droite = v[j].n
			}
			n, err := f(v[i].n, droite)
			if err != nil {
				if x.repli > 0 {
					return valeur{}, err
				}
				return valeur{}, pos.erreur(err)
			}
			return valeur{n: n}, nil
		}
	}
	return func(x *execution, v []valeur) (valeur, error) {
		u, err := g.eval(x, v)
		if err != nil {
			return valeur{}, err
		}
		w, err := d.eval(x, v)
		if err != nil {
			return valeur{}, err
		}
		n, err := f(u.n, w.n)
		if err != nil {
			if x.repli > 0 {
				return valeur{}, err
			}
			return valeur{}, pos.erreur(err)
		}
		return valeur{n: n}, nil
	}
}

// Réserver la place d’une inférence à 64 catégories. Le coût réel reste
// facturé à chaque appel et réduit d’autant la taille maximale des lots.
func limiteCalcul(env *espace) int {
	if env != nil {
		for _, m := range env.modeles {
			if len(m.sorties) > 33 {
				return maxCout + 4096
			}
		}
	}
	return maxCout
}
