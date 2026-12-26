package programme

import (
	"sialors/moteur"
	"slices"
	"strconv"
	"strings"
)

// La pile de vérification ne contient que les registres déjà définis. Un
// argument littéral d'accès ne peut pas venir d'une variable ni d'un calcul.
type operande struct {
	r               int
	litteral, genre string
	estTexte        bool
}

func (l *liaison) constanteImage(s string) operande {
	switch s {
	case "vrai", "faux":
		return operande{r: l.val("booléen", vrai(s == "vrai"))}
	}
	if strings.HasPrefix(s, "\"") {
		t := l.lit(s)
		return operande{r: l.val("texte", valeur{s: t}), litteral: t, estTexte: true}
	}
	if strings.Contains(s, ".") {
		v, ok := moteur.DecimalExact(s)
		l.exigeImage(ok)
		return operande{r: l.val("décimal", valeur{n: v})}
	}
	n, e := strconv.ParseInt(s, 10, 64)
	l.exigeImage(e == nil)
	return operande{r: l.val("entier", valeur{n: n})}
}
func (l *liaison) variableImage(n string) int {
	if s, ok := l.noms[n]; ok {
		return s.r
	}
	id, ok := l.p.index[l.nomLie(n)]
	if !ok {
		l.err("nom inconnu « %s »", n)
	}
	return l.referenceFonction(id)
}
func (l *liaison) paire(op string, x, y int) int {
	t := l.t(x)
	i := instruction{op: op, a: x, b: y}
	if slices.Contains([]string{"=", "!=", "<", ">", "<=", ">="}, op) {
		l.check(y, t)
		if !l.ordonnable(t) || t == "booléen" && op != "=" && op != "!=" {
			l.err("comparaison interdite pour %s", t)
		}
		return l.produit("booléen", i)
	}
	if op == "+" && t == "texte" {
		l.check(y, t)
		return l.produit(t, i)
	}
	l.exigeImage(slices.Contains([]string{"+", "-", "*", "/", "%"}, op))
	if t == "flottant" && op != "%" {
		l.check(y, t)
		i.op = "réel" + op
		return l.produit(t, i)
	}
	typ, fn := l.calculType(op, t, l.t(y))
	if fn == nil {
		l.err("calcul impossible entre %s et %s", t, l.t(y))
	}
	i.k.s = op
	i.op = "calcul"
	i.calcul = fn
	return l.produit(typ, i)
}
func (l *analyse) verifierSymboles(vs []int, ch []symbole) {
	if len(vs) != len(ch) {
		l.err("%d argument(s) attendu(s), reçu %d", len(ch), len(vs))
	}
	for j, v := range vs {
		l.check(v, ch[j].t)
	}
}
func (l *liaison) invoquer(n string, ops []operande) int {
	vs := make([]int, len(ops))
	for i, x := range ops {
		if x.r < 0 {
			l.exigeImage(n == "fichiers.lire_csv" && len(ops) == 2 && i == 1 && x.genre != "")
		}
		vs[i] = x.r
	}
	if typeNom, liste, ok := strings.Cut(n, ":"); ok {
		l.exigeImage(len(vs) > 0 && len(vs) <= 64 && strings.Count(liste, ":") == len(vs)-1)
		_, local := l.noms[typeNom]
		l.exigeImage(!local)
		return l.construire(l.nomLie(typeNom), strings.Split(liste, ":"), vs)
	}
	if n == "[" {
		l.exigeImage(len(vs) > 0)
		t := l.t(vs[0])
		for _, r := range vs {
			l.check(r, t)
		}
		return l.produit(typeDe("liste", t), instruction{op: "liste", args: vs})
	}
	if local, ok := l.noms[n]; ok {
		l.exigeImage(est(local.t, "fonction"))
		ts := parts(local.t)
		l.verifier(vs, ts[:len(ts)-1])
		return l.produit(ts[len(ts)-1], instruction{op: "indirect", a: local.r, args: vs})
	}
	name := l.nomLie(n)
	if l.mod == "" {
		if r, consigner, ok := l.p.regleAppelee(name); ok {
			return l.appelRegle(r, vs, consigner)
		}
	}
	if id, ok := l.p.index[name]; ok {
		f := l.p.fonctions[id]
		if l.p.act(name) != nil || f.sortie == "" {
			l.err("accès direct interdit à %s", n)
		}
		ret := f.sortie
		if f.gen {
			ret = l.retourGenerique(f, vs)
		} else {
			l.verifierSymboles(vs, f.params)
		}
		return l.produit(ret, instruction{op: "appel", a: id, args: vs})
	}
	if c, ok := l.p.constructeurs[name]; ok {
		return l.construireCas(c, vs, l.pos())
	}
	if l.schema(name) != nil {
		return l.assembler(name, vs)
	}
	if n == "json.decoder" || n == "json.decoderType" || n == "json.projeter" {
		if len(ops) != 2 || !ops[1].estTexte {
			l.err("texte et nom littéral de structure attendus")
		}
		return l.appelJSON(n, vs[0], ops[1].litteral)
	}
	if n == "taches.appliquer" {
		return l.parallelisme(vs)
	}
	fixe := func() string {
		if len(ops) == 0 || !ops[0].estTexte {
			l.err("cible littérale attendue")
		}
		vs = vs[1:]
		return ops[0].litteral
	}
	if i, ts, t, ok := l.signatureEffet(n, fixe); ok {
		l.verifier(vs, ts)
		i.args = vs
		return l.produit(t, i)
	}
	i := instruction{op: "outil", k: valeur{s: n}}
	if droit, ok := acces[n]; ok {
		if l.p.main < 0 || l.f != l.p.fonctions[l.p.main] {
			l.err("accès interdit dans une fonction, un module ou un test")
		}
		switch droit {
		case "lecture", "écriture", "répertoire", "environnement":
			droit += ":" + fixe()
		}
		if !slices.Contains(l.p.Droits, droit) {
			l.err("permission manquante · requiert %s", droit)
		}
		i.op = "accès"
		i.k.p = &objet{nom: droit}
		if n == "fichiers.lire_csv" {
			l.exigeImage(len(ops) == 2 && ops[1].r < 0)
			t := ops[1].genre
			l.exigeImage(len(l.p.champs[t]) > 0)
			for _, c := range l.p.champs[t] {
				l.exigeImage(comparable(c.t))
			}
			return l.produit(typeDe("liste", t), i)
		}
	}
	return l.intrinseque(n, i, vs)
}
func (l *liaison) depiler(seq []string) []int {
	var local [12]operande
	pile := local[:0]
	type court struct{ r, j, n int }
	var rapides [4]court
	enCours := rapides[:0]
	plancher := 0
	retire := func() int {
		l.exigeImage(len(pile) > plancher)
		x := pile[len(pile)-1]
		pile = pile[:len(pile)-1]
		l.exigeImage(x.r >= 0)
		return x.r
	}
	for j := 0; j < len(seq); j++ {
		op := seq[j]
		x := op[1:]
		var r int
		switch op[0] {
		case 'K':
			pile = append(pile, l.constanteImage(x))
			continue
		case 'Y':
			pile = append(pile, operande{r: -1, genre: l.typeLie(x, 0)})
			continue
		case 'Z':
			t := l.typeLie(x, 0)
			k, _, _ := strings.Cut(t, "(")
			l.exigeImage(k == "liste" || k == "dictionnaire" || k == "ensemble" || k == "option")
			r = l.produit(t, instruction{op: k})
		case 'V':
			if l.imports[x] && j+1 < len(seq) && seq[j+1][0] == 'F' {
				j++
				x += "." + seq[j][1:]
			}
			r = l.variableImage(x)
		case 'F':
			a := retire()
			t := l.t(a)
			k := slices.IndexFunc(l.p.champs[t], func(c symbole) bool { return c.nom == x })
			if k < 0 {
				l.err("champ %s inconnu sur %s", x, t)
			}
			r = l.produit(l.p.champs[t][k].t, instruction{op: "champ", a: a, b: k})
		case 'X':
			b, a := retire(), retire()
			t := l.t(a)
			switch {
			case est(t, "liste"):
				l.check(b, "entier")
				r = l.produit(parts(t)[0], instruction{op: "index", a: a, b: b})
			case est(t, "dictionnaire"):
				ps := parts(t)
				l.check(b, ps[0])
				r = l.produit(ps[1], instruction{op: "index", a: a, b: b})
			case t == "octets":
				l.check(b, "entier")
				r = l.produit("entier", instruction{op: "octet", a: a, b: b})
			default:
				l.err("indexation impossible sur %s", t)
			}
		case 'C':
			compte, nom, ok := strings.Cut(x, ":")
			l.exigeImage(ok)
			k := len(pile) - l.entier(compte, 0, len(pile)-plancher)
			r = l.invoquer(nom, pile[k:])
			pile = pile[:k]
		case 'U':
			a := retire()
			t := l.t(a)
			if x == "non" {
				l.check(a, "booléen")
				r = l.produit(t, instruction{op: "non", a: a})
			} else {
				l.exigeImage(x == "-" && (t == "entier" || t == "décimal" || t == "flottant"))
				r = l.produit(t, instruction{op: "moins", a: a})
			}
		case 'B':
			b, a := retire(), retire()
			r = l.paire(x, a, b)
		case '?':
			l.exigeImage(x == "ou" || x == "et")
			a := retire()
			l.check(a, "booléen")
			d := l.produit("booléen", instruction{op: "copie", a: a})
			saut := "faux"
			if x == "ou" {
				saut = "vrai"
			}
			enCours = append(enCours, court{d, l.emit(instruction{op: saut, a: d}), plancher})
			plancher = len(pile)
			continue
		case ',':
			l.exigeImage(len(enCours) > 0 && len(pile) == plancher+1)
			q := enCours[len(enCours)-1]
			enCours = enCours[:len(enCours)-1]
			a := retire()
			l.check(a, "booléen")
			l.emit(instruction{op: "copie", a: a, d: q.r})
			l.cible(q.j)
			plancher = q.n
			r = q.r
		default:
			l.err("opération de pile inconnue")
		}
		pile = append(pile, operande{r: r})
	}
	l.exigeImage(len(enCours) == 0)
	var vs []int
	for _, v := range pile {
		l.exigeImage(v.r >= 0)
		vs = append(vs, v.r)
	}
	return vs
}

type cadreImage struct {
	vus                  uint64
	genre                string
	portee               int
	debut, saut, choix   int
	sauts                []int
	termine, alternative bool
}

func (l *liaison) instructions(seq []pasImage) {
	var courts [5]cadreImage
	pile := courts[:0]
	fini := false
	for _, z := range seq {
		l.placer(z.Ligne)
		w := z.Operandes
		op := w[len(w)-1]
		forme := op[1:]
		if op == "}" || op == ":" || op == "?cas" {
			l.exigeImage(len(pile) > 0)
			h := &pile[len(pile)-1]
			// Le langage interdit de masquer un nom. À la sortie d’un bloc,
			// retirer uniquement les noms de cette portée.
			for _, s := range l.f.locaux[h.portee:] {
				delete(l.noms, s.nom)
			}
			h.portee = len(l.f.locaux)
			if op == "}" {
				l.exigeImage(len(w) == 1)
				switch h.genre {
				case "W", "P":
					l.emit(instruction{op: "saut", b: h.debut})
					l.cible(h.saut)
					fini = false
				case "M":
					if !h.alternative {
						l.exigeImage(h.saut >= 0 && l.p.variantes[l.t(h.choix)] != nil)
						l.complet(h.choix, h.vus)
						l.cible(h.saut)
					}
					for _, pc := range h.sauts {
						l.cible(pc)
					}
					fini = fini && h.termine
				case "?si":
					l.cible(h.saut)
					fini = fini && h.alternative && h.termine
				}
				pile = pile[:len(pile)-1]
				continue
			}
			l.exigeImage(!h.alternative)
			if h.genre == "?si" {
				l.exigeImage(op == ":" && len(w) == 1)
				saut := l.emit(instruction{op: "saut"})
				l.cible(h.saut)
				h.saut = saut
				h.alternative = true
				h.termine = fini
			} else {
				l.exigeImage(h.genre == "M")
				if h.saut >= 0 {
					h.sauts = append(h.sauts, l.emit(instruction{op: "saut"}))
					l.cible(h.saut)
					h.termine = h.termine && fini
				}
				if op == ":" {
					l.exigeImage(h.saut >= 0 && len(w) == 1)
					h.alternative = true
				} else if l.p.variantes[l.t(h.choix)] != nil {
					l.motifImage(h, w[:len(w)-1])
				} else {
					vs := l.depiler(w[:len(w)-1])
					l.exigeImage(len(vs) == 1)
					m := l.paire("=", h.choix, vs[0])
					h.saut = l.emit(instruction{op: "faux", a: m})
				}
			}
			fini = false
			continue
		}
		if fini {
			l.err("instruction inaccessible après le retour")
		}
		if len(pile) > 0 {
			h := pile[len(pile)-1]
			l.exigeImage(h.genre != "M" || h.saut >= 0)
		}
		avant := len(l.f.code)
		vs := l.depiler(w[:len(w)-1])
		if op[0] == '[' || op[0] == 'G' {
			l.exigeImage(len(vs) == 2)
		} else {
			l.exigeImage(len(vs) == 1)
		}
		r := vs[0]
		switch op[0] {
		case 'A':
			l.t(r)
			l.exigeImage(op == "A" && l.f.sortie == "")
			l.emit(instruction{op: "afficher", a: r})
		case 'R':
			l.exigeImage(op == "R" && l.f.sortie != "")
			l.check(r, l.f.sortie)
			l.emit(instruction{op: "retour", a: r})
			fini = true
		case '!':
			l.check(r, "booléen")
			i := instruction{op: "vérifier", a: r}
			if forme != "" {
				i.k.s = l.lit(forme)
			}
			l.emit(i)
		case 'D', 'S':
			n, typ, ok := strings.Cut(forme, ":")
			l.exigeImage(ok)
			if typ != "" {
				l.check(r, l.typeLie(typ, 0))
			}
			dest := l.declarer(symbole{nom: l.id(n), t: l.t(r), mod: op[0] == 'D', def: l.pos()})
			l.emit(instruction{op: "copie", a: r, d: dest})
		case 'G':
			l.ajoutGroupe(l.mutable(l.id(forme), l.pos()), r, vs[1])
		case '=', '+', '[':
			dst := l.mutable(l.id(forme), l.pos())
			ps := parts(dst.t)
			switch op[0] {
			case '=':
				l.check(r, dst.t)
				l.emit(instruction{op: "copie", a: r, d: dst.r})
			case '+':
				l.exigeImage(est(dst.t, "liste") || est(dst.t, "ensemble"))
				l.check(r, ps[0])
				l.emit(instruction{op: "ajouter", a: r, d: dst.r})
			case '[':
				l.exigeImage(len(vs) == 2)
				if est(dst.t, "liste") {
					l.check(r, "entier")
					l.check(vs[1], ps[0])
				} else {
					l.exigeImage(est(dst.t, "dictionnaire"))
					l.check(r, ps[0])
					l.check(vs[1], ps[1])
				}
				l.emit(instruction{op: "modifier", d: dst.r, a: r, b: vs[1]})
			}
		case '?', 'W', 'P', 'M':
			t := l.t(r)
			h := cadreImage{genre: op, debut: avant, portee: len(l.f.locaux), saut: -1, termine: true}

			switch op[0] {
			case 'P':
				h.genre = "P"
				l.exigeImage(est(t, "liste"))
				src := l.produit(t, instruction{op: "copie", a: r})
				compteur := l.val("entier", valeur{})
				ref := l.declarer(symbole{nom: l.id(forme), t: parts(t)[0], def: l.pos()})
				h.saut = l.emit(instruction{op: "suivant", a: src, d: ref, args: []int{compteur}})
				h.debut = h.saut
			case 'M':
				l.exigeImage(op == "M" && (l.ordonnable(t) || l.p.variantes[t] != nil))
				h.choix = r
			default:
				l.exigeImage(op == "?si" || op == "W")
				l.check(r, "booléen")
				h.saut = l.emit(instruction{op: "faux", a: r})
			}
			pile = append(pile, h)
		default:
			l.err("terminaison de pile inconnue")
		}
	}
	if len(pile) != 0 {
		l.err("fin de bloc manquante")
	}
	if !fini && l.f.sortie != "" {
		l.err("retourner une valeur sur chaque chemin")
	}
}
