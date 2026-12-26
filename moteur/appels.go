package moteur

import "fmt"

// Résoudre les noms une fois, dans la portée de définition. Un appel
// qualifié n'expose pas les imports privés du module.
func (a *analyse) reference() (*fonction, error) {
	nom, err := a.ident()
	if err != nil {
		return nil, err
	}
	env := a.espace
	if a.prend(".") {
		env = env.imports[nom]
		if env == nil {
			return nil, a.erreur("module « %s » non importé", nom)
		}
		nom, err = a.ident()
		if err != nil {
			return nil, err
		}
	}
	f := env.fonctions[nom]
	if f == nil {
		return nil, a.erreur("fonction « %s » inconnue ou déclarée trop tard, récursion interdite", nom)
	}
	return f, nil
}
func (a *analyse) appel(prof int) (expression, error) {
	pos := a.ici()
	if a.voir() == "essayer" && a.suivant(1) == "(" {
		return a.essayer(prof)
	}
	if operationIA(a.voir()) && a.suivant(1) == "(" {
		return a.inference(prof, pos)
	}
	if operationDate(a.voir()) && a.suivant(1) == "(" {
		return a.calendrier(prof, pos)
	}
	if primitive(a.voir()) && a.suivant(1) == "(" {
		return a.collection(prof, pos)
	}
	f, err := a.reference()
	if err != nil {
		return expression{}, err
	}
	if err = a.exige("("); err != nil {
		return expression{}, err
	}
	r := expression{dom: f.corps.dom, cout: 1 + f.corps.cout, profondeur: f.corps.profondeur + 1}
	args := make([]expression, len(f.params))
	for i, d := range f.params {
		if i != 0 && !a.prend(",") || a.voir() == ")" {
			return expression{}, a.erreur("%s attend %d argument(s)", f.nom, len(f.params))
		}
		arg, e := a.lire(1, prof+1, d)
		if e != nil {
			return expression{}, e
		}
		if !arg.dom.identique(d) {
			return expression{}, a.erreur("%s, argument %d de type %s attendu, %s obtenu", f.nom, i+1, d, arg.dom)
		}
		args[i] = arg
		r.cout += arg.cout
		r.profondeur = max(r.profondeur, arg.profondeur+1)
	}
	if !a.prend(")") {
		return expression{}, a.erreur("%s attend %d argument(s) et une parenthèse fermante", f.nom, len(f.params))
	}
	// Un transfert des paramètres à l'identique n'a pas besoin de copie.
	direct := true
	for i := range args {
		if args[i].champ != i+1 {
			direct = false
			break
		}
	}
	if direct {
		r.scalaire = f.corps.scalaire
		r.calcul = func(x *execution, v []valeur) (valeur, error) {
			z, err := f.corps.eval(x, v[:len(args)])
			if err != nil {
				return valeur{}, pos.erreur(fmt.Errorf("appel de %s : %w", f.nom, err))
			}
			return z, nil
		}
		return r, nil
	}
	r.calcul = func(x *execution, v []valeur) (valeur, error) {
		cadre := x.cadres[x.niveau][:len(args)]
		x.niveau++
		for i := range args {
			z, err := args[i].eval(x, v)
			if err != nil {
				x.niveau--
				return valeur{}, err
			}
			cadre[i] = z
		}
		z, err := f.corps.eval(x, cadre)
		x.niveau--
		if err != nil {
			return valeur{}, pos.erreur(fmt.Errorf("appel de %s : %w", f.nom, err))
		}
		return z, nil
	}
	return r, nil
}
