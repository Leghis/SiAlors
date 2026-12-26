package moteur

import (
	"errors"
	"fmt"
	"slices"
	"strconv"
	"strings"
)

func (l *ligne) literalListe(d domaine) (valeur, error) {
	if err := l.exige("["); err != nil {
		return valeur{}, err
	}
	s := new(serie)
	if !l.prend("]") {
		for {
			if s.n == maxListe {
				return valeur{}, l.erreur("liste limitée à %d éléments", maxListe)
			}
			z, err := l.constante(domaine{typeNom: d.element})
			if err != nil {
				return valeur{}, err
			}
			s.elements[s.n] = z
			s.n++
			if !l.prend(",") {
				break
			}
		}
		if err := l.exige("]"); err != nil {
			return valeur{}, err
		}
	}
	return valeur{liste: s}, nil
}

// Lecture d'un champ de données. Une liste contient uniquement des scalaires.
// Aucun identifiant ou appel issu du CSV ne passe par le compilateur.
func (d domaine) lireListe(x *execution, src string) (valeur, error) {
	if len(src) > MaxValeur || !valide(src) {
		return valeur{}, fmt.Errorf("liste trop longue ou caractères interdits")
	}
	src = strings.TrimSpace(src)
	if len(src) < 2 || src[0] != '[' || src[len(src)-1] != ']' {
		return valeur{}, fmt.Errorf("liste entre crochets attendue")
	}
	src = strings.TrimSpace(src[1 : len(src)-1])
	s := x.nouvelle()
	base := domaine{typeNom: d.element}
	if src != "" {
		for {
			if s.n == maxListe {
				return valeur{}, fmt.Errorf("liste limitée à %d éléments", maxListe)
			}
			var brut string
			var suite bool
			if d.element == "texte" {
				mot, err := strconv.QuotedPrefix(src)
				if err != nil || mot[0] != '"' {
					return valeur{}, fmt.Errorf("élément %d entre guillemets attendu", s.n+1)
				}
				brut, err = strconv.Unquote(mot)
				if err != nil {
					return valeur{}, fmt.Errorf("texte invalide à la position %d", s.n+1)
				}
				src = strings.TrimSpace(src[len(mot):])
				if len(src) > 0 {
					if src[0] != ',' {
						return valeur{}, fmt.Errorf("virgule attendue après l’élément %d", s.n+1)
					}
					src = src[1:]
					suite = true
				}
			} else {
				brut, src, suite = strings.Cut(src, ",")
			}
			z, err := base.lire(brut)
			if err != nil {
				return valeur{}, fmt.Errorf("élément %d : %w", s.n+1, err)
			}
			s.elements[s.n] = z
			s.n++
			if !suite {
				break
			}
			src = strings.TrimSpace(src)
			if src == "" {
				return valeur{}, fmt.Errorf("élément manquant après la virgule")
			}
		}
	}
	return valeur{liste: s}, nil
}

func primitive(nom string) bool {
	switch nom {
	case "taille", "somme", "maximum", "minimum", "contient", "élément", "filtrer", "transformer":
		return true
	}
	return false
}
func (a *analyse) collection(prof int, pos position) (expression, error) {
	nom := a.voir()
	a.pos += 2 // nom et parenthèse déjà reconnus
	entree, err := a.lire(1, prof+1, domaine{})
	if err != nil {
		return expression{}, err
	}
	if entree.dom.typeNom != "liste" {
		return expression{}, a.erreur("%s attend une liste", nom)
	}
	base := domaine{typeNom: entree.dom.element}
	r := expression{dom: base, cout: entree.cout + 1, profondeur: entree.profondeur}
	var arg expression
	var f *fonction
	switch nom {
	case "taille":
		r.dom = typeEntier
	case "somme", "minimum", "maximum":
		if !base.ordonne() {
			return expression{}, a.erreur("%s attend des nombres ou des durées", nom)
		}
		r.cout += maxListe
	case "élément", "contient":
		if err = a.exige(","); err != nil {
			return expression{}, err
		}
		d := typeEntier
		if nom == "contient" {
			d = base
			r.dom = typeBooleen
			r.cout += maxListe
		}
		arg, err = a.lire(1, prof+1, d)
		if err != nil {
			return expression{}, err
		}
		if !arg.dom.identique(d) {
			return expression{}, a.erreur("%s attend %s comme deuxième argument", nom, d)
		}
		r.cout += arg.cout
		r.profondeur = max(r.profondeur, arg.profondeur)
	case "filtrer", "transformer":
		if err = a.exige(","); err != nil {
			return expression{}, err
		}
		f, err = a.reference()
		if err != nil {
			return expression{}, err
		}
		if len(f.params) != 1 || !f.params[0].identique(base) {
			return expression{}, a.erreur("fonction à un argument de type %s attendue", base)
		}
		if nom == "filtrer" {
			if !f.corps.dom.identique(typeBooleen) {
				return expression{}, a.erreur("filtrer attend une fonction booléenne")
			}
			r.dom = entree.dom
		} else {
			if f.corps.dom.typeNom == "liste" || f.corps.dom.typeNom == "choix" {
				return expression{}, a.erreur("type de résultat non admis pour transformer")
			}
			r.dom = domaine{typeNom: "liste", element: f.corps.dom.typeNom}
		}
		r.cout += maxListe * (1 + f.corps.cout)
		r.profondeur = max(r.profondeur, f.corps.profondeur+1)
	}
	if err = a.exige(")"); err != nil {
		return expression{}, err
	}
	r.calcul = func(x *execution, v []valeur) (valeur, error) {
		u, err := entree.eval(x, v)
		if err != nil {
			return valeur{}, err
		}
		s := u.liste
		vs := s.elements[:s.n]
		switch nom {
		case "taille":
			return valeur{n: int64(s.n)}, nil
		case "contient", "élément":
			w, err := arg.eval(x, v)
			if err != nil {
				return valeur{}, err
			}
			if nom == "contient" {
				return booleen(slices.Contains(vs, w)), nil
			}
			if w.n < 1 || w.n > int64(s.n) {
				return valeur{}, pos.erreur(errors.New("position hors liste, la première position vaut 1"))
			}
			return vs[w.n-1], nil
		case "somme":
			var n int64
			for _, z := range vs {
				n, err = addition(n, z.n)
				if err != nil {
					return valeur{}, pos.erreur(err)
				}
			}
			return valeur{n: n}, nil
		case "minimum", "maximum":
			if s.n == 0 {
				return valeur{}, pos.erreur(fmt.Errorf("%s sur une liste vide", nom))
			}
			n := vs[0].n
			for _, z := range vs[1:] {
				if nom == "minimum" {
					n = min(n, z.n)
				} else {
					n = max(n, z.n)
				}
			}
			return valeur{n: n}, nil
		default:
			sortie := x.nouvelle()
			cadre := x.cadres[x.niveau][:1]
			x.niveau++
			for i, z := range vs {
				cadre[0] = z
				produit, e := f.corps.eval(x, cadre)
				if e != nil {
					x.niveau--
					return valeur{}, pos.erreur(fmt.Errorf("%s, élément %d : %w", f.nom, i+1, e))
				}
				if nom == "filtrer" {
					if produit.n == 0 {
						continue
					}
					produit = z
				}
				sortie.elements[sortie.n] = produit
				sortie.n++
			}
			x.niveau--
			return valeur{liste: sortie}, nil
		}
	}
	return r, nil
}

// Le lecteur spécialisé ne reconnaît que les chiffres, le signe moins,
// le point décimal et les espaces ASCII. Le lecteur général reste la
// référence lorsque la syntaxe est différente ou qu'une valeur est invalide.
func nombreCanonique(s string, reel bool) (int64, bool) {
	if reel {
		return decimal(s)
	}
	if len(s) == 0 || s[0] == '+' {
		return 0, false
	}
	if s[0] == '-' {
		n, e := strconv.ParseInt(s, 10, 64)
		return n, e == nil
	}
	n, i, ok := chiffres(s, 1<<63-1)
	return int64(n), ok && i == len(s)
}
func (d domaine) listeNumerique(x *execution, src string) (valeur, bool) {
	if len(src) < 2 || len(src) > MaxValeur || src[0] != '[' || src[len(src)-1] != ']' {
		return valeur{}, false
	}
	// Une série numérique est immuable jusqu’à la réutilisation de sa
	// place. Le texte et le type doivent tous deux coïncider. nouvelle et
	// liberer effacent la marque avant toute réaffectation ou mise en réserve.
	if x.utilisees < len(x.series) {
		s := x.series[x.utilisees]
		if s.genre == d.element && s.source == src {
			x.utilisees++
			return valeur{liste: s}, true
		}
	}
	s := x.nouvelle()
	fin := len(src) - 1
	i := 1
	for i < fin && src[i] == ' ' {
		i++
	}
	if i == fin {
		s.source, s.genre = src, d.element
		return valeur{liste: s}, true
	}
	for s.n < maxListe {
		debut := i
		for i < fin && src[i] != ',' {
			i++
		}
		j := i
		for j > debut && src[j-1] == ' ' {
			j--
		}
		n, ok := nombreCanonique(src[debut:j], d.element == "décimal")
		if !ok {
			break
		}
		s.elements[s.n] = valeur{n: n}
		s.n++
		if i == fin {
			s.source, s.genre = src, d.element
			return valeur{liste: s}, true
		}
		i++
		for i < fin && src[i] == ' ' {
			i++
		}
	}
	x.utilisees--
	return valeur{}, false
}
