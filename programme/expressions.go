package programme

import (
	"sialors/moteur"
	"slices"
	"strconv"
	"strings"
)

var priorite = map[string]int{"ou": 1, "et": 2, "=": 3, "!=": 3, "<": 3, ">": 3, ">=": 3, "<=": 3, "+": 4, "-": 4, "*": 5, "/": 5, "%": 5}

func comparable(t string) bool {
	return cle(t) || Temporel(t) || t == "décimal" || t == "flottant" || t == "booléen"
}
func (a *analyse) expr(min int) int {
	a.prof++
	if a.prof > 64 {
		a.err("expression trop profonde")
	}
	defer func() { a.prof-- }()
	v := a.primaire()
	for {
		op := a.voir()
		prec := priorite[op]
		if prec < min {
			break
		}
		a.j++
		t := a.t(v)
		if prec <= 2 {
			a.check(v, "booléen")
			dst := a.produit(t, instruction{op: "copie", a: v})
			cond := "faux"
			if op == "ou" {
				cond = "vrai"
			}
			pc := a.emit(instruction{op: cond, a: dst})
			right := a.expr(prec + 1)
			a.check(right, t)
			a.emit(instruction{op: "copie", a: right, d: dst})
			a.cible(pc)
			v = dst
			continue
		}
		y := a.expr(prec + 1)
		i := instruction{op: op, a: v, b: y}
		switch {
		case prec == 3:
			a.check(y, t)
			if !a.ordonnable(t) || t == "booléen" && op != "=" && op != "!=" {
				a.err("comparaison invalide pour %s", t)
			}
			v = a.produit("booléen", i)
		case op == "+" && t == "texte":
			a.check(y, t)
			v = a.produit(t, i)
		case t == "flottant" && op != "%":
			a.check(y, t)
			i.op = "réel" + op
			v = a.produit(t, i)
		default:
			typ, fn := a.calculType(op, t, a.t(y))
			if fn == nil {
				a.err("calcul impossible entre %s et %s", t, a.t(y))
			}
			i.k.s = op
			i.op = "calcul"
			i.calcul = fn
			v = a.produit(typ, i)
		}
	}
	return v
}
func (a *analyse) liste(fin string) []int {
	var vs []int
	if !a.prend(fin) {
		for {
			vs = append(vs, a.expr(1))
			if !a.prend(",") {
				break
			}
		}
		a.exige(fin)
	}
	return vs
}
func (a *analyse) primaire() int {
	n := a.voir()
	pos := a.pos()
	var r int
	switch {
	case n == "":
		a.err("expression attendue")
	case n == "\"":
		r = a.val("texte", valeur{s: a.texte()})
	case a.prend("vrai"):
		r = a.val("booléen", valeur{n: 1})
	case a.prend("faux"):
		r = a.val("booléen", valeur{})
	case a.prend("non"):
		x := a.expr(6)
		a.check(x, "booléen")
		r = a.produit("booléen", instruction{op: "non", a: x})
	case a.prend("-"):
		x := a.expr(6)
		t := a.t(x)
		if t != "entier" && t != "décimal" && t != "flottant" {
			a.err("nombre attendu")
		}
		r = a.produit(t, instruction{op: "moins", a: x})
	case a.prend("("):
		r = a.expr(1)
		a.exige(")")
	case a.prend("["):
		vs := a.liste("]")
		if len(vs) == 0 {
			a.err("liste vide sans type, utilisez liste(entier) ou liste(texte)")
		}
		t := a.t(vs[0])
		for _, v := range vs {
			a.check(v, t)
		}
		r = a.produit(typeDe("liste", t), instruction{op: "liste", args: vs})
	case n[0] >= '0' && n[0] <= '9':
		a.j++
		if strings.Contains(n, ".") {
			x, ok := moteur.DecimalExact(n)
			if !ok {
				a.err("décimal invalide")
			}
			r = a.val("décimal", valeur{n: x})
		} else {
			x, err := strconv.ParseInt(n, 10, 64)
			if err != nil {
				a.err("entier hors limites")
			}
			r = a.val("entier", valeur{n: x})
		}
	case n == "liste" || n == "ensemble" || n == "dictionnaire" || n == "option":
		t := a.typeNom()
		r = a.produit(t, instruction{op: n})
	case n == "arguments" || n == "horloge" || n == "hasard" || n == "environnement":
		a.j++
		r = a.appel(n)
	default:
		id := a.nom()
		if s, ok := a.noms[id]; ok {
			a.p.refs[pos] = s.def
			r = s.r
			if a.prend("(") {
				if !est(s.t, "fonction") {
					a.err("« %s » n’est pas une fonction", id)
				}
				vs := a.liste(")")
				types := parts(s.t)
				a.verifier(vs, types[:len(types)-1])
				r = a.produit(types[len(types)-1], instruction{op: "indirect", a: r, args: vs})
			}
		} else {
			name := a.qualifie(id)
			if a.imports[id] && strings.Contains(name, ".") {
				pos.Col = a.ls[a.i].m[a.j-1].Col
			}
			if f, ok := a.p.index[name]; ok && a.p.fonctions[f].sortie != "" {
				fn := a.p.fonctions[f]
				if a.p.act(name) != nil {
					a.err("une action est isolée de tout appel direct")
				}
				a.p.refs[pos] = fn.debut
				if a.prend("(") {
					vs := a.liste(")")
					t := fn.sortie
					if fn.gen {
						t = a.retourGenerique(fn, vs)
					} else {
						a.verifierSymboles(vs, fn.params)
					}
					r = a.produit(t, instruction{op: "appel", a: f, args: vs})
				} else {
					r = a.referenceFonction(f)
				}
			} else if c, ok := a.p.constructeurs[name]; ok {
				a.exige("(")
				r = a.construireCas(c, a.liste(")"), pos)
			} else if a.schema(name) != nil {
				a.exige("(")
				ms := a.ls[a.i].m
				if a.j+1 < len(ms) && !ms[a.j+1].Cite && ms[a.j+1].Mot == ":" {
					var noms []string
					var vs []int
					for {
						noms = append(noms, a.nom())
						a.exige(":")
						vs = append(vs, a.expr(1))
						if !a.prend(",") {
							break
						}
					}
					a.exige(")")
					r = a.construire(name, noms, vs)
				} else {
					vs := a.liste(")")
					r = a.assembler(name, vs)
				}
			} else {
				if a.voir() != "(" {
					a.err("nom inconnu « %s »", id)
				}
				if a.mod != "" {
					name = id
				}
				r = a.appel(name)
			}
		}
	}
	for {
		if a.voir() != "[" && a.voir() != "." {
			return r
		}
		t := a.t(r)
		if a.prend("[") {
			x := a.expr(1)
			a.exige("]")
			if est(t, "liste") {
				a.check(x, "entier")
				r = a.produit(parts(t)[0], instruction{op: "index", a: r, b: x})
			} else if est(t, "dictionnaire") {
				a.check(x, parts(t)[0])
				r = a.produit(parts(t)[1], instruction{op: "index", a: r, b: x})
			} else if t == "octets" {
				a.check(x, "entier")
				r = a.produit("entier", instruction{op: "octet", a: r, b: x})
			} else {
				a.err("indexation impossible sur %s", t)
			}
		} else if a.prend(".") {
			pos := a.pos()
			x := a.nom()
			chs := a.p.champs[t]
			i := slices.IndexFunc(chs, func(c symbole) bool { return c.nom == x })
			if i < 0 {
				a.err("champ « %s » absent de %s", x, t)
			}
			a.p.refs[pos] = chs[i].def
			r = a.produit(chs[i].t, instruction{op: "champ", a: r, b: i})
		} else {
			return r
		}
	}
}
func (a *analyse) verifier(vs []int, ts []string) {
	if len(vs) != len(ts) {
		a.err("%d argument(s) attendu(s), reçu %d", len(ts), len(vs))
	}
	for i, v := range vs {
		a.check(v, ts[i])
	}
}

// Les registres sont produits dans l’ordre du texte. Seul l’ordre de lecture
// lors de la construction dépend du schéma, sans réévaluer les expressions.
func (a *analyse) construire(n string, noms []string, vs []int) int {
	ch := a.schema(n)
	if len(ch) == 0 || len(noms) != len(vs) {
		a.err("construction nommée réservée à une structure, reçu %s", n)
	}
	ordre := make([]int, len(ch))
	var vus uint64
	for j, nom := range noms {
		k := slices.IndexFunc(ch, func(c symbole) bool { return c.nom == nom })
		if k < 0 {
			a.err("champ « %s » inconnu dans %s", nom, n)
		}
		bit := uint64(1) << k
		if vus&bit != 0 {
			a.err("champ « %s » répété dans %s", nom, n)
		}
		vus |= bit
		if a.p.modeles[n] == nil && !a.enAttente(vs[j]) && a.t(vs[j]) != ch[k].t {
			a.err("champ %s.%s · %s attendu, reçu %s", n, nom, ch[k].t, a.t(vs[j]))
		}
		ordre[k] = vs[j]
	}
	for k, c := range ch {
		if vus&(uint64(1)<<k) == 0 {
			a.err("champ « %s » manquant dans %s", c.nom, n)
		}
	}
	return a.assembler(n, ordre)
}
