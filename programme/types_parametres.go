package programme

import (
	"sialors/moteur"
	"slices"
	"strings"
)

// Les paramètres ont une identité interne inaccessible à la syntaxe source.
// Ainsi une structure appelée A ne peut pas se confondre avec le A de f[A].
const (
	maxLettres        = 8
	maxProfondeurType = 48
	maxOctetsType     = 1024
	maxInstances      = 256
	maxChampsLies     = 4096
	maxTravailTypes   = 1 << 20
)

type lettre struct {
	nom        string
	contrainte string
}
type variablesType []lettre
type schemaType struct {
	vars   variablesType
	champs []symbole
}

func (vs variablesType) indice(s string) int {
	for j, v := range vs {
		if v.nom == s {
			return j
		}
	}
	return -1
}
func (a *analyse) variablesType() variablesType {
	if a.f != nil {
		return a.f.variables
	}
	return a.paramStructure
}
func (a *analyse) estCle(t string) bool {
	if cle(t) {
		return true
	}
	if !strings.HasPrefix(t, "$") {
		return false
	}
	vars := a.variablesType()
	j := vars.indice(t[1:])
	return j >= 0 && vars[j].contrainte == "clé"
}
func (a *analyse) nouvelleLettre(vs variablesType, n, contrainte string) variablesType {
	if len(n) != 1 || n[0] < 'A' || n[0] > 'Z' {
		a.err("paramètre de type attendu, choisissez une lettre de A à Z")
	}
	if len(vs) >= maxLettres {
		a.err("huit paramètres de type au maximum")
	}
	if vs.indice(n) >= 0 {
		a.err("paramètre de type %s répété", n)
	}
	if contrainte != "" && contrainte != "clé" && contrainte != "ordonné" && contrainte != "nombre" {
		a.err("contrainte « %s » inconnue, utilisez clé, ordonné ou nombre", contrainte)
	}
	return append(vs, lettre{n, contrainte})
}
func (a *analyse) parametresType() variablesType {
	if !a.prend("[") {
		return nil
	}
	var vs variablesType
	for {
		n := a.voir()
		a.j++
		c := ""
		if a.prend(":") {
			c = a.nom()
		}
		vs = a.nouvelleLettre(vs, n, c)
		if !a.prend(",") {
			break
		}
	}
	a.exige("]")
	return vs
}
func (l *liaison) parametresImage(s string) variablesType {
	if s == "-" {
		return nil
	}
	l.exigeImage(len(s) <= maxLettres*12)
	var vs variablesType
	for v := range strings.SplitSeq(s, ",") {
		n, c, ok := strings.Cut(v, ":")
		l.exigeImage(!ok || c != "")
		vs = l.nouvelleLettre(vs, n, c)
	}
	return vs
}

// Limiter aussi les types inférés sans annotation et les substitutions
// répétées. Le nombre de nœuds visités n'est jamais illimité.
func (a *analyse) effortType(n int) {
	a.p.effortTypes += n
	if a.p.effortTypes > maxTravailTypes {
		a.err("limite de résolution des types dépassée")
	}
}
func (a *analyse) borneType(t string) string {
	if len(t) > maxOctetsType {
		a.err("type trop long, limite de %d octets", maxOctetsType)
	}
	if len(t) >= maxProfondeurType*3 {
		d := 0
		for i := 0; i < len(t); i++ {
			switch t[i] {
			case '(':
				d++
				if d >= maxProfondeurType {
					a.err("type trop profond")
				}
			case ')':
				d--
			}
		}
	}
	return t
}
func (a *analyse) typeCompose(n string, ts []string) string {
	taille := len(n) + len(ts) + 1
	for _, t := range ts {
		taille += len(t)
	}
	if taille > maxOctetsType {
		a.err("type trop long, limite de %d octets", maxOctetsType)
	}
	switch n {
	case "dictionnaire", "résultat":
		if len(ts) != 2 {
			a.err("deux types attendus pour %s", n)
		}
	case "liste", "ensemble", "option":
		if len(ts) != 1 {
			a.err("un type attendu pour %s", n)
		}
	case "fonction":
		if len(ts) == 0 {
			a.err("type de retour attendu")
		}
	default:
		return a.instance(n, ts)
	}
	if (n == "dictionnaire" || n == "ensemble") && !a.estCle(ts[0]) {
		a.err("clé entière ou texte attendue, reçu %s", ts[0])
	}
	return a.borneType(typeDe(n, ts...))
}
func (a *analyse) typeSimple(n string) string {
	if n == a.structureEnCours && len(a.paramStructure) == 0 {
		return n
	}
	if a.p.modeles[n] != nil {
		a.err("%s attend %d type(s)", n, len(a.p.modeles[n].vars))
	}
	if len(a.p.champs[n]) == 0 && a.p.variantes[n] == nil {
		a.err("type inconnu « %s »", n)
	}
	return n
}
func (a *analyse) schema(n string) []symbole {
	if m := a.p.modeles[n]; m != nil {
		return m.champs
	}
	return a.p.champs[n]
}

// Une structure peut se référer à elle-même sous un conteneur
// pouvant être vide. Un champ directement obligatoire ne se termine pas.
func recursionObligatoire(t, n string) bool {
	base, _, compose := strings.Cut(t, "(")
	if base == n {
		return true
	}
	if !compose || base == "liste" || base == "option" || base == "dictionnaire" {
		return false
	}
	for _, u := range parts(t) {
		if recursionObligatoire(u, n) {
			return true
		}
	}
	return false
}
func (a *analyse) definirStructure(n string, cs []symbole) {
	a.structureEnCours = ""
	for _, c := range cs {
		if strings.Contains(c.t, n) && recursionObligatoire(c.t, n) {
			a.err("champ %s récursif obligatoire, utilisez une option ou une liste", c.nom)
		}
	}
	if len(cs) < 1 || len(cs) > 64 {
		a.err("structure de 1 à 64 champs attendue")
	}
	vars := a.paramStructure
	if len(vars) == 0 {
		a.p.champs[n] = cs
		return
	}
	for _, s := range []string{"entier", "texte", "booléen", "décimal", "flottant", "octets", "date", "durée", "liste", "ensemble", "option", "dictionnaire", "résultat", "fonction"} {
		if n == qual(a.mod, s) {
			a.err("nom de type réservé « %s »", s)
		}
	}
	a.verifierVariables(n, vars, cs)
	if a.p.modeles == nil {
		a.p.modeles = map[string]*schemaType{}
	}
	a.p.modeles[n] = &schemaType{vars, cs}
	a.paramStructure = nil
}
func (a *analyse) verifierVariables(n string, vs variablesType, params []symbole) {
	for _, v := range vs {
		if !slices.ContainsFunc(params, func(x symbole) bool { return strings.Contains(x.t, "$"+v.nom) }) {
			a.err("%s · type %s impossible à déduire, utilisez-le dans les paramètres ou les champs", n, v.nom)
		}
	}
}
func (a *analyse) verifierCle(n string, v lettre, t string) {
	switch v.contrainte {
	case "nombre":
		if !a.nombreExact(t) {
			a.err("%s · %s exige entier ou décimal, reçu %s", n, v.nom, t)
		}
	case "ordonné":
		if !(a.estCle(t) || a.nombreExact(t) || a.contrainte(t) == "ordonné") {
			a.err("%s · %s exige entier, décimal ou texte, reçu %s", n, v.nom, t)
		}
	}
	if v.contrainte == "clé" && !a.estCle(t) {
		a.err("%s · %s exige une clé de type entier ou texte, reçu %s", n, v.nom, t)
	}
}

// Substitution simultanée. Si l'appelant a ses propres lettres, on ne
// réinterprète jamais la valeur qui remplace une lettre de l'appelé.
func (a *analyse) substituer(t string, vs variablesType, choix []string) string {
	if !strings.Contains(t, "$") {
		return t
	}
	a.effortType(len(t))
	if t[0] == '$' {
		k := vs.indice(t[1:])
		if k < 0 || choix[k] == "" {
			a.err("type %s indéterminé", t)
		}
		return choix[k]
	}
	n, _, _ := strings.Cut(t, "(")
	args := parts(t)
	for k, x := range args {
		args[k] = a.substituer(x, vs, choix)
	}
	return a.typeCompose(n, args)
}
func (a *analyse) instance(n string, args []string) string {
	if n == a.structureEnCours {
		vs := a.paramStructure
		if len(vs) == 0 || len(vs) != len(args) {
			a.err("paramètres récursifs de %s incorrects", n)
		}
		for i, v := range vs {
			if args[i] != "$"+v.nom {
				a.err("une structure récursive conserve ses paramètres de type")
			}
		}
		return a.borneType(typeDe(n, args...))
	}
	m := a.p.modeles[n]
	if m == nil {
		a.err("type paramétré inconnu « %s »", n)
	}
	if len(args) != len(m.vars) {
		a.err("%s attend %d type(s), reçu %d", n, len(m.vars), len(args))
	}
	for j, v := range m.vars {
		a.verifierCle(n, v, args[j])
	}
	t := a.borneType(typeDe(n, args...))
	if a.p.champs[t] != nil {
		return t
	}
	// Une définition peut seulement désigner les structures déjà terminées.
	a.p.instances++
	a.p.champsLies += len(m.champs)
	if a.p.instances > maxInstances || a.p.champsLies > maxChampsLies {
		a.err("trop de structures paramétrées dans ce projet")
	}
	cs := slices.Clone(m.champs)
	// Réserver l'identité avant les champs. Une référence récursive ne
	// redéveloppe pas ses enfants. Le programme n'est publié qu'après liaison.
	a.p.champs[t] = cs
	for k, c := range cs {
		cs[k].t = a.substituer(c.t, m.vars, args)
	}
	return t
}

func (a *analyse) deduire(n string, vars variablesType, params []symbole, regs []int) []string {
	if len(params) != len(regs) {
		a.err("%s attend %d argument(s), reçu %d", n, len(params), len(regs))
	}
	for _, r := range regs {
		if a.enAttente(r) {
			return a.composerTypes(n, vars, params, regs)
		}
	}
	choix := make([]string, len(vars))
	var unifier func(string, string, string)
	unifier = func(nom, t, u string) {
		a.effortType(len(t) + len(u))
		if len(t) > 0 && t[0] == '$' {
			j := vars.indice(t[1:])
			if j < 0 {
				a.err("type %s hors contexte", t)
			}
			if choix[j] != "" && choix[j] != u {
				a.err("%s · pour %s, le type %s doit rester %s, reçu %s", n, nom, vars[j].nom, choix[j], u)
			}
			a.verifierCle(n, vars[j], u)
			choix[j] = u
			return
		}
		if !strings.Contains(t, "$") {
			if t != u {
				a.err("%s · %s attend %s, reçu %s", n, nom, t, u)
			}
			return
		}
		f, _, _ := strings.Cut(t, "(")
		g, _, _ := strings.Cut(u, "(")
		x, y := parts(t), parts(u)
		if f != g || len(x) == 0 || len(x) != len(y) {
			a.err("%s · %s attend %s, reçu %s", n, nom, t, u)
		}
		for j, part := range x {
			unifier(nom, part, y[j])
		}
	}
	for j, s := range params {
		unifier(s.nom, s.t, a.t(regs[j]))
	}
	return choix
}
func (a *analyse) retourGenerique(f *fonction, vs []int) string {
	choix := a.deduire(f.nom, f.variables, f.params, vs)
	return a.substituer(f.sortie, f.variables, choix)
}
func (a *analyse) assembler(n string, vs []int) int {
	if m := a.p.modeles[n]; m != nil {
		n = a.instance(n, a.deduire(n, m.vars, m.champs, vs))
	} else {
		cs := a.p.champs[n]
		if len(vs) != len(cs) {
			a.err("%d argument(s) attendu(s), reçu %d", len(cs), len(vs))
		}
		for j, v := range vs {
			a.check(v, cs[j].t)
		}
	}
	return a.produit(n, instruction{op: "liste", args: vs})
}

func (a *analyse) contrainte(t string) string {
	if !strings.HasPrefix(t, "$") {
		return ""
	}
	vs := a.variablesType()
	if i := vs.indice(t[1:]); i >= 0 {
		return vs[i].contrainte
	}
	return ""
}
func (a *analyse) nombreExact(t string) bool {
	return t == "entier" || t == "décimal" || a.contrainte(t) == "nombre"
}
func (a *analyse) ordonnable(t string) bool {
	return comparable(t) || a.contrainte(t) != ""
}
func (a *analyse) calculType(op, t, u string) (string, func(int64, int64) (int64, error)) {
	// Les entiers et les décimaux de même échelle ont la même addition
	// et la même soustraction avec détection de dépassement.
	if (op == "+" || op == "-") && t == u && a.contrainte(t) == "nombre" {
		_, fn := moteur.CalculExact(op, "entier", "entier")
		return t, fn
	}
	return moteur.CalculExact(op, t, u)
}
