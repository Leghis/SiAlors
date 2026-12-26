package programme

import "strings"

// Les étiquettes et le rangement d'une variante ne sont jamais visibles
// comme champs. Seul un cas vérifié peut ouvrir le second emplacement.
type brancheType struct {
	nom, charge, ensemble string
	rang                  int
	def                   position
}

func (p *Programme) occupe(n string) bool {
	_, ok := p.index[n]
	_, cas := p.constructeurs[n]
	return ok || cas || p.champs[n] != nil || p.modeles[n] != nil || p.variantes[n] != nil
}
func (a *analyse) nomMetier(n string) {
	_, id, ok := strings.Cut(n, ".")
	if !ok {
		id = n
	}
	if !nomImage(id) || id[0] < 'A' || id[0] > 'Z' || id == "T" {
		a.err("nom de type ou de cas attendu avec une majuscule initiale")
	}
}
func (a *analyse) definirUnite(n, t string, pos position) {
	a.nomMetier(n)
	switch t {
	case "entier", "texte", "décimal", "booléen", "flottant", "octets", "date", "durée":
	default:
		a.err("un type distinct enveloppe une valeur simple")
	}
	if a.p.unites == nil {
		a.p.unites = map[string]string{}
	}
	a.p.unites[n] = t
	a.p.champs[n] = []symbole{{nom: "valeur", t: t, def: pos}}
	if a.p.refs != nil {
		a.p.refs[pos] = pos
	}
}
func (a *analyse) definirChoix(n string, b []brancheType) {
	a.nomMetier(n)
	if len(b) < 2 || len(b) > 64 {
		a.err("une variante attend de 2 à 64 cas")
	}
	if a.p.variantes == nil {
		a.p.variantes = map[string][]brancheType{}
		a.p.constructeurs = map[string]brancheType{}
	}
	a.p.variantes[n] = b
	for j := range b {
		v := &b[j]
		a.nomMetier(v.nom)
		if a.p.occupe(v.nom) {
			a.err("déclaration répétée « %s »", v.nom)
		}
		v.ensemble = n
		v.rang = j
		a.p.constructeurs[v.nom] = *v
		a.p.prive[v.nom] = a.p.prive[n]
		if a.p.refs != nil {
			a.p.refs[v.def] = v.def
		}
	}
}

func (a *analyse) declarationType(k, n string, pos position) {
	a.exige("=")
	if k == "type" {
		a.definirUnite(n, a.typeNom(), pos)
	} else {
		var b []brancheType
		for {
			if len(b) >= 64 {
				a.err("64 cas au maximum")
			}
			def := a.pos()
			champ := brancheType{nom: qual(a.mod, a.nom()), def: def}
			if a.prend("(") {
				champ.charge = a.typeNom()
				a.exige(")")
			}
			b = append(b, champ)
			if !a.prend("ou") {
				break
			}
		}
		a.definirChoix(n, b)
	}
	a.suite()
}
func (l *liaison) declarationTypeImage(k, n string, v []string) {
	if k == "Htype" {
		l.exigeImage(len(v) == 4)
		l.definirUnite(n, l.typeLie(v[3], 0), l.pos())
		return
	}
	l.exigeImage(len(v) >= 7 && len(v) <= 131 && len(v)%2 == 1)
	b := make([]brancheType, 0, len(v)/2)
	for j := 3; j < len(v); j += 2 {
		champ := brancheType{nom: qual(l.mod, l.id(v[j])), def: l.pos()}
		if v[j+1] != "-" {
			champ.charge = l.typeLie(v[j+1], 0)
		}
		b = append(b, champ)
	}
	l.definirChoix(n, b)
}

func (a *analyse) construireCas(c brancheType, args []int, pos position) int {
	if a.p.refs != nil {
		a.p.refs[pos] = c.def
	}
	vs := []int{a.val("entier", valeur{n: int64(c.rang)})}
	if c.charge != "" {
		if len(args) != 1 {
			a.err("%s attend une valeur de type %s", c.nom, c.charge)
		}
		a.check(args[0], c.charge)
		vs = append(vs, args[0])
	} else if len(args) != 0 {
		a.err("%s ne prend aucun argument", c.nom)
	}
	return a.produit(c.ensemble, instruction{op: "liste", args: vs})
}

func (a *analyse) casType(v int, vus *uint64, nom, param string, pos, def position) int {
	c, ok := a.p.constructeurs[nom]
	if !ok || c.ensemble != a.t(v) {
		a.err("« %s » n’est pas un cas de %s", nom, a.t(v))
	}
	bit := uint64(1) << c.rang
	if *vus&bit != 0 {
		a.err("cas %s répété", nom)
	}
	*vus |= bit
	if (param == "") != (c.charge == "") {
		a.err("contenu du cas %s incorrect", nom)
	}
	if a.p.refs != nil {
		a.p.refs[pos] = c.def
	}
	tag := a.produit("entier", instruction{op: "champ", a: v, b: 0})
	rang := a.val("entier", valeur{n: int64(c.rang)})
	egal := a.produit("booléen", instruction{op: "=", a: tag, b: rang})
	saut := a.emit(instruction{op: "faux", a: egal})
	if param != "" {
		r := a.declarer(symbole{nom: param, t: c.charge, def: def})
		a.emit(instruction{op: "champ", a: v, b: 1, d: r})
	}
	return saut
}
func (a *analyse) complet(v int, vus uint64) {
	for _, b := range a.p.variantes[a.t(v)] {
		if vus&(uint64(1)<<b.rang) == 0 {
			a.err("cas %s manquant pour %s", b.nom, b.ensemble)
		}
	}
}
func (a *analyse) selonVariante(v int) bool {
	var vus uint64
	var fins []int
	termine := true
	for a.prend("cas") {
		pos := a.pos()
		nom := a.qualifie(a.nom())
		a.exige("(")
		def := a.pos()
		var param string
		if !a.prend(")") {
			param = a.nom()
			a.exige(")")
		}
		a.exige("alors")
		saut := a.casType(v, &vus, nom, param, pos, def)
		a.suite()
		termine = a.bloc() && termine
		if param != "" {
			delete(a.noms, param)
		}
		fins = append(fins, a.emit(instruction{op: "saut"}))
		a.cible(saut)
	}
	if len(fins) == 0 {
		a.err("au moins un cas attendu")
	}
	if a.prend("sinon") {
		a.suite()
		termine = a.bloc() && termine
	} else {
		a.complet(v, vus)
	}
	a.exige("fin")
	for _, j := range fins {
		a.cible(j)
	}
	return termine
}
func (l *liaison) motifImage(h *cadreImage, w []string) {
	l.exigeImage(len(w) == 1 || len(w) == 2)
	cible := w[len(w)-1]
	param := ""
	if len(w) == 1 {
		l.exigeImage(strings.HasPrefix(cible, "C0:"))
	} else {
		l.exigeImage(strings.HasPrefix(cible, "C1:") && strings.HasPrefix(w[0], "V"))
		param = l.id(w[0][1:])
	}
	h.saut = l.casType(h.choix, &h.vus, l.nomLie(cible[3:]), param, l.pos(), l.pos())
}
