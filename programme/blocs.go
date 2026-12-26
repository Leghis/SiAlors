package programme

import (
	"maps"
	"strings"
)

func (a *analyse) reg(t string) int {
	n := len(a.f.types)
	if n >= 1024 || len(t) > 1024 {
		a.err("fonction trop complexe, extrayez une fonction")
	}
	a.f.types = append(a.f.types, a.borneType(t))
	return n
}
func (a *analyse) t(r int) string {
	if a.enAttente(r) {
		nom := a.f.types[r][1:]
		var noms []string
		for _, x := range a.p.fonctions[a.p.index[nom]].variables {
			noms = append(noms, x.nom)
		}
		a.err("fonction générique %s · précisez la signature pour déduire %s ou passez cette fonction en argument", nom, strings.Join(noms, ", "))
	}
	return a.f.types[r]
}
func (a *analyse) check(r int, t string) {
	if a.enAttente(r) {
		a.composerTypes("argument", nil, []symbole{{nom: "fonction", t: t}}, []int{r})
	}
	if a.t(r) != t {
		for _, v := range a.f.locaux {
			if v.r == r {
				a.err("type %s attendu, reçu %s · vérifiez « %s »", t, a.t(r), v.nom)
			}
		}
		a.err("type %s attendu, reçu %s", t, a.t(r))
	}
}
func (a *analyse) emit(i instruction) int {
	i.n = a.pos().Ligne
	n := len(a.f.code)
	a.f.code = append(a.f.code, i)
	return n
}
func (a *analyse) produit(t string, i instruction) int { i.d = a.reg(t); a.emit(i); return i.d }
func (a *analyse) val(t string, v valeur) int          { return a.produit(t, instruction{op: "const", k: v}) }
func (a *analyse) declarer(s symbole) int {
	if _, ok := a.noms[s.nom]; ok || a.imports[s.nom] {
		panic(&Diagnostic{s.def, "nom déjà utilisé « " + s.nom + " »"})
	}
	s.r = a.reg(s.t)
	a.noms[s.nom] = s
	a.f.locaux = append(a.f.locaux, s)
	if a.p.refs != nil {
		a.p.refs[s.def] = s.def
	}
	return s.r
}
func (a *analyse) cible(pc int) { a.f.code[pc].b = len(a.f.code) }
func (a *analyse) retour() {
	if a.f.sortie == "" {
		a.err("retourner est réservé aux fonctions")
	}
	r := a.expr(1)
	a.check(r, a.f.sortie)
	a.emit(instruction{op: "retour", a: r})
}
func (a *analyse) mutable(n string, pos position) symbole {
	s, ok := a.noms[n]
	if !ok {
		a.err("nom inconnu « %s »", n)
	}
	if !s.mod {
		a.err("« %s » est fixe, déclarez une variable pour la modifier", n)
	}
	if a.p.refs != nil {
		a.p.refs[pos] = s.def
	}
	return s
}
func (a *analyse) bloc() bool {
	parent := a.noms
	a.noms = maps.Clone(parent)
	defer func() { a.noms = parent }()
	fini := false
	for a.i < len(a.ls) {
		k := a.voir()
		if k == "fin" || k == "sinon" || k == "cas" {
			break
		}
		if fini {
			a.err("instruction inaccessible après le retour")
		}
		switch k {
		case "variable", "soit":
			a.j++
			pos := a.pos()
			x := a.nom()
			t := ""
			if a.prend(":") {
				t = a.typeNom()
			}
			a.exige("=")
			v := a.expr(1)
			if t != "" {
				a.check(v, t)
			}
			r := a.declarer(symbole{nom: x, t: a.t(v), mod: k == "variable", def: pos})
			a.emit(instruction{op: "copie", a: v, d: r})
		case "afficher", "vérifier", "retourner":
			a.j++
			if k == "retourner" {
				a.retour()
				fini = true
				break
			}
			if k == "afficher" && a.f.sortie != "" {
				a.err("une fonction de calcul ne peut pas afficher")
			}
			v := a.expr(1)
			if k == "vérifier" {
				a.check(v, "booléen")
			}
			a.t(v)
			ins := instruction{op: k, a: v}
			if k == "vérifier" && a.prend("sinon") {
				ins.k.s = a.texte()
			}
			a.emit(ins)
		case "si", "tant":
			a.j++
			start := len(a.f.code)
			if k == "tant" {
				a.exige("que")
			}
			v := a.expr(1)
			a.check(v, "booléen")
			if k == "si" {
				a.exige("alors")
			}
			pc := a.emit(instruction{op: "faux", a: v})
			a.suite()
			ret := a.bloc()
			if k == "tant" {
				a.emit(instruction{op: "saut", b: start})
				a.cible(pc)
			} else if a.prend("sinon") {
				jump := a.emit(instruction{op: "saut"})
				a.cible(pc)
				a.suite()
				autre := a.bloc()
				fini = ret && autre
				a.cible(jump)
			} else {
				a.cible(pc)
			}
			a.exige("fin")
		case "selon":
			a.j++
			v := a.expr(1)
			if a.p.variantes[a.t(v)] != nil {
				a.suite()
				fini = a.selonVariante(v)
				break
			}
			if !a.ordonnable(a.t(v)) {
				a.err("valeur simple attendue")
			}
			a.suite()
			var jumps []int
			fini = true
			for a.prend("cas") {
				x := a.expr(1)
				a.check(x, a.t(v))
				a.exige("alors")
				match := a.produit("booléen", instruction{op: "=", a: v, b: x})
				skip := a.emit(instruction{op: "faux", a: match})
				a.suite()
				fini = a.bloc() && fini
				jumps = append(jumps, a.emit(instruction{op: "saut"}))
				a.cible(skip)
			}
			if len(jumps) == 0 {
				a.err("au moins un « cas » attendu")
			}
			a.exige("sinon")
			a.suite()
			fini = a.bloc() && fini
			a.exige("fin")
			for _, j := range jumps {
				a.cible(j)
			}
		case "pour":
			a.j++
			a.exige("chaque")
			pos := a.pos()
			nom := a.nom()
			a.exige("dans")
			v := a.expr(1)
			t := a.t(v)
			if !est(t, "liste") {
				a.err("liste attendue, utilisez les clés pour un dictionnaire")
			}
			liste := a.produit(t, instruction{op: "copie", a: v})
			i := a.val("entier", valeur{})
			r := a.declarer(symbole{nom: nom, t: parts(t)[0], def: pos})
			pc := a.emit(instruction{op: "suivant", a: liste, d: r, args: []int{i}})
			a.suite()
			a.bloc()
			delete(a.noms, nom)
			a.emit(instruction{op: "saut", b: pc})
			a.cible(pc)
			a.exige("fin")
		case "ajouter":
			a.j++
			v := a.expr(1)
			a.exige("à")
			pos := a.pos()
			s := a.mutable(a.nom(), pos)
			if a.prend("[") {
				cle := a.expr(1)
				a.exige("]")
				a.ajoutGroupe(s, v, cle)
				break
			}
			if !est(s.t, "liste") && !est(s.t, "ensemble") {
				a.err("liste ou ensemble attendu")
			}
			a.check(v, parts(s.t)[0])
			a.emit(instruction{op: "ajouter", d: s.r, a: v})
		default:
			pos := a.pos()
			s := a.mutable(a.nom(), pos)
			if a.prend("[") {
				key := a.expr(1)
				a.exige("]")
				a.exige("devient")
				v := a.expr(1)
				ts := parts(s.t)
				if est(s.t, "liste") {
					a.check(key, "entier")
					a.check(v, ts[0])
				} else if est(s.t, "dictionnaire") {
					a.check(key, ts[0])
					a.check(v, ts[1])
				} else {
					a.err("liste ou dictionnaire attendu")
				}
				a.emit(instruction{op: "modifier", d: s.r, a: key, b: v})
			} else {
				a.exige("devient")
				v := a.expr(1)
				a.check(v, s.t)
				a.emit(instruction{op: "copie", a: v, d: s.r})
			}
		}
		a.suite()
	}
	return fini
}

// Garder les adresses de saut stables. Un registre de travail produit juste
// avant son affectation ne s'échappe pas si l'instruction est arithmétique.
func optimiser(f *fonction) {
	for n := 1; n < len(f.code); n++ {
		i, j := &f.code[n-1], &f.code[n]
		if j.op == "copie" && i.d == j.a && i.n == j.n && (i.op == "calcul" || i.op == "const" || i.op == "champ" && i.k.n == 0 && comparable(f.types[i.d])) {
			i.d = j.d
			j.op = "vide"
		}
	}

	// Un intervalle directement parcouru n'a pas besoin d'un tableau en mémoire.
	for j := 3; j < len(f.code); j++ {
		i := &f.code[j]
		if i.op != "suivant" {
			continue
		}
		src, copie := &f.code[j-3], &f.code[j-2]
		if src.op == "outil" && src.k.s == "intervalle" && copie.op == "copie" && copie.a == src.d && copie.d == i.a {
			src.op = "plage"
		}
		// Fusion d'une réduction sans appel, branchement, ni effet. Les deux
		// opérateurs exacts sont ceux résolus par le vérificateur de types.
		corps := f.code[j+1 : i.b-1]
		temporaires(i, corps)
		i.iteration = new(planIteration)
		i.iteration.boucle = boucleEntiere(f, j)
		i.iteration.tranches = sommePossible(f, j)
		if groupement(f, i, corps) {
			i.k.n = 4
			continue
		}
		if len(corps) < 2 || corps[len(corps)-1].op != "vide" {
			continue
		}
		acc := corps[len(corps)-2]
		if acc.op != "calcul" || acc.d != acc.a || f.types[acc.d] != "entier" {
			continue
		}
		switch len(corps) {
		case 2:
			if acc.b == i.d {
				i.k.n = 1
			}
		case 3:
			op := corps[0]
			if op.op == "calcul" && op.a == i.d && op.b == i.d && acc.b == op.d {
				i.k.n = 2
			}
		case 5:
			x, y, op := corps[0], corps[1], corps[2]
			if x.op == "champ" && y.op == "champ" && x.a == i.d && y.a == i.d && op.op == "calcul" && op.a == x.d && op.b == y.d && acc.b == op.d {
				i.k.n = 3
			}
		}
	}
}

// Fusionner une mise à jour par clé entière. Le calcul de la clé peut être
// l'identité ou une opération entre l'élément et une constante. Une expression
// comportant un appel, une condition ou un effet suit toujours le chemin usuel.
func groupement(f *fonction, it *instruction, corps []instruction) bool {
	cle := it.d
	if f.types[cle] != "entier" {
		return false
	}
	if len(corps) == 9 {
		k, op := corps[0], corps[1]
		if k.op != "const" || op.op != "calcul" || op.a != cle || op.b != k.d || corps[2].op != "vide" {
			return false
		}
		cle = op.d
		corps = corps[3:]
	}
	if len(corps) != 6 {
		return false
	}
	get, def, repli, delta, op, set := corps[0], corps[1], corps[2], corps[3], corps[4], corps[5]
	return get.op == "outil" && get.k.s == "chercher" && def.op == "const" && repli.op == "outil" && repli.k.s == "ou_sinon" &&
		delta.op == "const" && op.op == "calcul" && set.op == "modifier" && f.types[set.d] == "dictionnaire(entier,entier)" &&
		get.args[0] == set.d && get.args[1] == cle && set.a == cle && repli.args[0] == get.d && repli.args[1] == def.d &&
		op.a == repli.d && op.b == delta.d && op.d == set.b
}

// Un objet construit dans une boucle sans sortie de référence peut réutiliser
// son stockage au tour suivant. Les registres antérieurs au compteur de boucle
// appartiennent au bloc extérieur. Refuser tout appel, retour, collection
// modifiée ou écriture vers celui-ci, même dans une branche rarement prise.
func temporaires(it *instruction, corps []instruction) {
	for _, x := range corps {
		switch x.op {
		case "copie", "liste", "champ", "calcul", "const", "moins", "non", "<", ">", "<=", ">=", "=", "!=", "+":
			if x.d <= it.d {
				return
			}
		case "outil":
			switch x.k.s {
			case "ia.choisir", "ia.rythme", "ia.anomalie", "ia.delai", "ia.prevoir", "ia.prevoirStable":
			default:
				return
			}
		case "saut", "vrai", "faux", "vide", "afficher", "vérifier":
		default:
			return
		}
	}
	for j := range corps {
		x := &corps[j]
		if x.op == "liste" || x.op == "outil" {
			x.temporaire = true
		}
	}
}

// Un groupe absent est créé au premier ajout. Les deux expressions
// ont déjà été évaluées, d'abord la valeur puis la clé.
func (a *analyse) ajoutGroupe(dst symbole, v, cle int) {
	ts := parts(dst.t)
	if !est(dst.t, "dictionnaire") || len(ts) != 2 || !est(ts[1], "liste") {
		a.err("ajout par clé réservé à un dictionnaire de listes")
	}
	a.check(cle, ts[0])
	a.check(v, parts(ts[1])[0])
	a.emit(instruction{op: "grouper", d: dst.r, a: v, b: cle})
}
