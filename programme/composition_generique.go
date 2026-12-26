package programme

import "strings"

// La référence n'a pas de signature avant de connaître son contexte.
// Le marqueur n'est ni exprimable dans la source ni admis dans une image.
// La valeur machine reste l'index de la fonction déjà vérifiée.
func (a *analyse) referenceFonction(id int) int {
	f := a.p.fonctions[id]
	if f.sortie == "" || a.p.act(f.nom) != nil {
		a.err("accès direct interdit à %s", f.nom)
	}
	if f.gen {
		return a.val("@"+f.nom, valeur{n: int64(id)})
	}
	ts := make([]string, 0, len(f.params)+1)
	for _, x := range f.params {
		ts = append(ts, x.t)
	}
	return a.val(typeDe("fonction", append(ts, f.sortie)...), valeur{n: int64(id)})
}
func (a *analyse) enAttente(r int) bool { return strings.HasPrefix(a.f.types[r], "@") }

// Chaque occurrence d'une fonction passée en argument a ses propres lettres.
// Les lettres de la fonction appelante, en revanche, sont des types fixes.
// Unification structurelle bornée, sans recherche de candidats ni instanciation
// de code. Les alias ne peuvent pas couvrir un cycle.
type termeType struct {
	nom   string
	args  []*termeType
	libre bool
	lien  *termeType
}
type porteeTypes map[string]*termeType

func ouvrirTypes(vs variablesType) porteeTypes {
	p := make(porteeTypes, len(vs))
	for _, v := range vs {
		p["$"+v.nom] = &termeType{nom: v.nom, libre: true}
	}
	return p
}
func (a *analyse) terme(s string, p porteeTypes) *termeType {
	a.effortType(1 + len(s))
	if v := p[s]; v != nil {
		return v
	}
	n, _, compose := strings.Cut(s, "(")
	t := &termeType{nom: n}
	if compose {
		for _, u := range parts(s) {
			t.args = append(t.args, a.terme(u, p))
		}
	}
	return t
}
func (a *analyse) cibleType(t *termeType) *termeType {
	for t.lien != nil {
		a.effortType(1)
		t = t.lien
	}
	return t
}
func (a *analyse) contientType(t, u *termeType, profondeur int) bool {
	a.effortType(1)
	if profondeur > maxProfondeurType {
		a.err("type trop profond dans la composition")
	}
	t = a.cibleType(t)
	if t == u {
		return true
	}
	for _, ch := range t.args {
		if a.contientType(ch, u, profondeur+1) {
			return true
		}
	}
	return false
}
func (a *analyse) unifierTypes(n string, x, y *termeType, prof int) {
	a.effortType(1)
	if prof > maxProfondeurType {
		a.err("type trop profond dans la composition")
	}
	x, y = a.cibleType(x), a.cibleType(y)
	if x == y {
		return
	}
	if x.libre || y.libre {
		if !x.libre {
			x, y = y, x
		}
		if a.contientType(y, x, 0) {
			a.err("%s · type récursif impossible pour %s", n, x.nom)
		}
		x.lien = y
		return
	}
	if x.nom != y.nom || len(x.args) != len(y.args) {
		a.err("%s · signature incompatible, %s attendu, reçu %s", n, x.nom, y.nom)
	}
	for j, v := range x.args {
		a.unifierTypes(n, v, y.args[j], prof+1)
	}
}
func (a *analyse) concret(n string, t *termeType, prof int) string {
	a.effortType(1)
	if prof >= maxProfondeurType {
		a.err("type trop profond dans la composition")
	}
	t = a.cibleType(t)
	if t.libre {
		a.err("fonction générique %s · type %s indéterminé, précisez la signature ou fournissez un argument typé", n, t.nom)
	}
	if len(t.args) == 0 {
		return t.nom
	}
	args := make([]string, len(t.args))
	for j, x := range t.args {
		args[j] = a.concret(n, x, prof+1)
	}
	return a.typeCompose(t.nom, args)
}
func (a *analyse) resultatsTypes(n string, vs variablesType, portee porteeTypes) []string {
	choix := make([]string, len(vs))
	for j, v := range vs {
		choix[j] = a.concret(n, portee["$"+v.nom], 0)
		a.verifierCle(n, v, choix[j])
	}
	return choix
}
func (a *analyse) composerTypes(n string, vs variablesType, params []symbole, regs []int) []string {
	appel := ouvrirTypes(vs)
	type liaisonFonction struct {
		r         int
		f         *fonction
		types     porteeTypes
		signature *termeType
	}
	var liens []liaisonFonction
	for j, param := range params {
		r := regs[j]
		attendu := a.terme(param.t, appel)
		var fourni *termeType
		if a.enAttente(r) {
			f := a.p.fonctions[a.p.index[a.f.types[r][1:]]]
			p := ouvrirTypes(f.variables)
			fourni = &termeType{nom: "fonction"}
			for _, x := range f.params {
				fourni.args = append(fourni.args, a.terme(x.t, p))
			}
			fourni.args = append(fourni.args, a.terme(f.sortie, p))
			liens = append(liens, liaisonFonction{r, f, p, fourni})
		} else {
			fourni = a.terme(a.t(r), nil)
		}
		a.unifierTypes(n+" · "+param.nom, attendu, fourni, 0)
	}
	for _, l := range liens {
		a.resultatsTypes(l.f.nom, l.f.variables, l.types)
		a.f.types[l.r] = a.concret(l.f.nom, l.signature, 0)
	}
	return a.resultatsTypes(n, vs, appel)
}
