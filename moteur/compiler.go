package moteur

import (
	"fmt"
	"strings"
	"sync"
	"unicode/utf8"
)

type symbole struct {
	indice int
	dom    domaine
}
type table map[string]symbole

func (l *ligne) typeValeur() (domaine, error) {
	d := domaine{typeNom: l.voir()}
	switch d.typeNom {
	case "texte", "entier", "décimal", "durée", "date", "booléen":
		l.pos++
	case "liste":
		l.pos++
		if err := l.exige("("); err != nil {
			return d, err
		}
		d.element = l.voir()
		switch d.element {
		case "entier", "décimal", "booléen", "durée", "texte":
			l.pos++
		default:
			return d, l.erreur("élément de liste attendu (entier, décimal, booléen, durée ou texte)")
		}
		if err := l.exige(")"); err != nil {
			return d, err
		}
	case "choix":
		l.pos++
		if err := l.exige("("); err != nil {
			return d, err
		}
		d.valeurs = make([]string, 0, min(16, (len(l.mots)-l.pos)/2))
		seen := map[string]bool{}
		for {
			val, err := l.ident()
			if err != nil {
				return d, err
			}
			if seen[val] {
				return d, l.erreur("choix répété « %s »", val)
			}
			seen[val] = true
			d.valeurs = append(d.valeurs, val)
			if !l.prend(",") {
				break
			}
		}
		if len(d.valeurs) < 2 {
			return d, l.erreur("au moins deux choix attendus")
		}
		if err := l.exige(")"); err != nil {
			return d, err
		}
	default:
		return d, l.erreur("type attendu (texte, entier, décimal, durée, date, booléen, liste ou choix)")
	}
	return d, nil
}

func (l *ligne) donnees(p *Programme, t table, v []valeur) ([]valeur, error) {
	var vus [maxEntrees]bool
	if err := l.exige("avec"); err != nil {
		return nil, err
	}
	for {
		nom, err := l.chemin()
		if err != nil {
			return nil, err
		}
		s, ok := t[nom]
		if !ok || s.indice >= len(v) {
			return nil, l.erreur("entrée inconnue « %s »", nom)
		}
		if vus[s.indice] {
			return nil, l.erreur("entrée répétée « %s »", nom)
		}
		vus[s.indice] = true
		if err := l.exige("="); err != nil {
			return nil, err
		}
		a, err := l.constante(s.dom)
		if err != nil {
			return nil, err
		}
		v[s.indice] = a
		if !l.prend(",") {
			break
		}
	}
	for i, vu := range vus[:len(v)] {
		if !vu {
			return nil, l.erreur("entrée manquante « %s »", p.champs[i].nom)
		}
	}
	return v, l.termine()
}
func exempleCompile(lines []*ligne, p *Programme, t table, v []valeur) (exemple, error) {
	var x exemple
	l := lines[0]
	if err := l.exige("exemple"); err != nil {
		return x, err
	}
	nom, err := l.citation()
	if err != nil {
		return x, err
	}
	if len(nom) > 128 || strings.TrimSpace(nom) == "" {
		return x, l.erreur("nom de test vide ou trop long")
	}
	x.nom = nom
	if err = l.termine(); err != nil {
		return x, err
	}
	if len(lines) < 4 {
		return x, l.erreur("exemple incomplet, lignes avec, alors et fin requises")
	}
	x.donnees, err = lines[1].donnees(p, t, v)
	if err != nil {
		return x, err
	}
	if err = lines[2].exige("alors"); err != nil {
		return x, err
	}
	attente := lines[2]
	if attente.prend("erreur") {
		code, e := attente.ident()
		if e != nil {
			return x, e
		}
		if e = attente.termine(); e != nil {
			return x, e
		}
		for _, c := range p.controles {
			if c.code == code {
				x.attendu = Decision{Action: "erreur", Proposition: code, Ligne: attente.numero}
				break
			}
		}
		if x.attendu.Action == "" {
			return x, attente.erreur("code d’erreur métier non déclaré « %s »", code)
		}
	} else {
		x.attendu, err = attente.decision()
		if err != nil {
			return x, err
		}
	}
	if err = lines[3].exige("fin"); err != nil {
		return x, err
	}
	return x, lines[3].termine()
}

// Le programme final conserve les valeurs et les positions, jamais les
// jetons. Réutiliser le stockage temporaire des petites unités principales.
type tamponLexical struct {
	lignes [64]ligne
	index  [64]*ligne
	mots   [256]jeton
}

var tampons = sync.Pool{New: func() any { return new(tamponLexical) }}

func (t *tamponLexical) liberer() {
	clear(t.lignes[:])
	clear(t.index[:])
	clear(t.mots[:])
	tampons.Put(t)
}

func lignes(source string, t *tamponLexical) ([]*ligne, error) {
	if len(source) > MaxSource {
		return nil, fmt.Errorf("programme trop long (%d octets maximum)", MaxSource)
	}
	if !utf8.ValidString(source) {
		return nil, fmt.Errorf("source UTF-8 invalide")
	}
	source = strings.TrimPrefix(source, "\ufeff")
	// Chaque ligne consomme son segment du tampon. Les tableaux sont
	// propres à cette compilation et ne sont jamais conservés dans le plan.
	n := min(1024, 1+strings.Count(source, "\n"))
	var ls []*ligne
	var stockage []ligne
	var mots []jeton
	if t != nil && n <= len(t.lignes) {
		ls = t.index[:0]
		stockage = t.lignes[:]
		mots = t.mots[:0]
	} else {
		ls = make([]*ligne, 0, n)
		stockage = make([]ligne, n)
		mots = make([]jeton, 0, min(4096, 8+len(source)/5))
	}
	i := 0
	for b := range strings.SplitSeq(source, "\n") {
		i++
		if len(b) == 0 {
			continue
		}
		if len(stockage) == 0 {
			stockage = make([]ligne, 256)
		}
		l := &stockage[0]
		l.numero = i
		l.mots = mots[:0]
		if err := decouper(l, strings.TrimSuffix(b, "\r")); err != nil {
			return nil, err
		}
		if len(l.mots) > 0 {
			ls = append(ls, l)
			stockage = stockage[1:]
			mots = l.mots[len(l.mots):]
			l.mots = l.mots[:len(l.mots):len(l.mots)]
		}
	}
	if len(ls) == 0 {
		return nil, fmt.Errorf("programme vide")
	}
	return ls, nil
}

// Compiler accepte les modules inclus directement avant la règle.
func Compiler(source string) (*Programme, error) { return CompilerProjet(source, nil) }

func compilerRegle(ls []*ligne, env *espace) (*Programme, error) {
	types, ls, err := structures(ls)
	if err != nil {
		return nil, err
	}
	if len(ls) == 0 {
		return nil, fmt.Errorf("règle manquante après les déclarations")
	}
	l := ls[0]
	flux := l.prend("workflow")
	if len(env.agents) > 0 && !flux {
		return nil, l.erreur("un agent doit être utilisé dans un workflow")
	}
	if !flux {
		if err := l.exige("règle"); err != nil {
			return nil, err
		}
	}
	if flux && len(env.agents) > 0 && env.fonctions["confier"] != nil {
		return nil, l.erreur("confier est réservé aux étapes d’agent")
	}

	nom, err := l.ident()
	if err != nil {
		return nil, err
	}
	if err = l.termine(); err != nil {
		return nil, err
	}
	p := &Programme{nom: nom}
	local := "soit"
	if flux {
		p.flux = &parcours{}
		local = "étape"
	}
	t := table{}
	ls = ls[1:]
	nEntrees := 0
	for nEntrees < len(ls) && nEntrees < maxEntrees && ls[nEntrees].voir() == "entrée" {
		nEntrees++
	}
	p.champs = make([]champ, 0, nEntrees)
	for len(ls) > 0 && ls[0].prend("entrée") {
		l = ls[0]
		ls = ls[1:]
		if len(p.champs) >= maxEntrees {
			return nil, l.erreur("trop d’entrées")
		}
		n, e := l.ident()
		if e != nil {
			return nil, e
		}
		if n == "id" {
			return nil, l.erreur("nom « id » réservé à l’identifiant CSV")
		}
		if _, ok := t[n]; ok || types != nil && p.racine(n) {
			return nil, l.erreur("entrée déjà déclarée « %s »", n)
		}
		if e = l.exige(":"); e != nil {
			return nil, e
		}
		if champs := types[l.voir()]; champs != nil {
			if len(champs)+len(p.champs) > maxEntrees {
				return nil, l.erreur("plus de 32 entrées après dépliage")
			}
			l.pos++
			for _, c := range champs {
				p.entree(t, n+"."+c.nom, c.dom)
			}
		} else {
			d, e := l.typeValeur()
			if e != nil {
				return nil, e
			}
			p.entree(t, n, d)
		}
		if e = l.termine(); e != nil {
			return nil, e
		}
	}
	if len(p.champs) == 0 {
		return nil, l.erreur("déclarez au moins une entrée, par exemple « entrée attente : durée »")
	}
	for len(ls) > 0 && ls[0].prend("exiger") {
		if e := p.exiger(ls[0], t, env); e != nil {
			return nil, e
		}
		ls = ls[1:]
	}
	// Réserver seulement les déclarations consécutives effectivement présentes.
	nbLocaux := 0
	for nbLocaux < len(ls) && nbLocaux < maxLocaux && ls[nbLocaux].voir() == local {
		nbLocaux++
	}
	if nbLocaux > 0 {
		p.locaux = make([]expression, 0, nbLocaux)
		p.lignesLocales = make([]int, 0, nbLocaux)
		if flux {
			p.flux.noms = make([]string, 0, nbLocaux)
			p.flux.arrets = make([]Decision, 0, nbLocaux)
		}
	}
	for len(ls) > 0 && ls[0].prend(local) {
		l = ls[0]
		ls = ls[1:]
		if len(p.locaux) >= maxLocaux {
			return nil, l.erreur("trop de variables")
		}
		n, e := l.ident()
		if e != nil {
			return nil, e
		}
		if n == "id" {
			return nil, l.erreur("nom « id » réservé à l’identifiant CSV")
		}
		if _, ok := t[n]; ok || types != nil && p.racine(n) {
			return nil, l.erreur("nom déjà déclaré « %s »", n)
		}
		if e = l.exige("="); e != nil {
			return nil, e
		}
		test, e := p.expression(l, t, env, false)
		if e != nil {
			return nil, e
		}
		if e = l.termine(); e != nil {
			return nil, e
		}
		t[n] = symbole{len(t), test.dom}
		p.locaux = append(p.locaux, test)
		p.lignesLocales = append(p.lignesLocales, l.numero)
		if flux {
			p.flux.noms = append(p.flux.noms, n)
			p.flux.arrets = append(p.flux.arrets, Decision{Action: "vérifier", Ligne: l.numero})
		}
	}
	if flux && len(p.locaux) == 0 {
		return nil, l.erreur("workflow sans étape")
	}
	nBranches := 0
	for nBranches < len(ls) && nBranches < maxBranches && ls[nBranches].voir() == "si" {
		nBranches++
	}
	p.branches = make([]branche, 0, nBranches)
	for len(ls) > 0 && ls[0].prend("si") {
		l = ls[0]
		ls = ls[1:]
		if len(p.branches) >= maxBranches {
			return nil, l.erreur("trop de conditions")
		}
		pred, e := p.expression(l, t, env, true)
		if e != nil {
			return nil, e
		}
		if !l.image {
			if e = l.exige("alors"); e != nil {
				return nil, e
			}
		}
		d, e := p.verdict(l, len(p.branches))
		if e != nil {
			return nil, e
		}
		p.branches = append(p.branches, branche{pred, d})
	}
	if len(p.branches) == 0 {
		return nil, l.erreur("au moins une condition « si » attendue")
	}
	if len(ls) == 0 {
		return nil, l.erreur("ligne « sinon » manquante")
	}
	l = ls[0]
	ls = ls[1:]
	if err = l.exige("sinon"); err != nil {
		return nil, err
	}
	p.defaut, err = p.verdict(l, len(p.branches))
	if err != nil {
		return nil, err
	}
	if len(ls) == 0 {
		return nil, l.erreur("fin de règle manquante")
	}
	if err = ls[0].exige("fin"); err != nil {
		return nil, err
	}
	if err = ls[0].termine(); err != nil {
		return nil, err
	}
	ls = ls[1:]
	p.tests = make([]exemple, 0, min(len(ls)/4, maxExemples))
	// Une seule allocation. Aucune tranche ne peut déborder sur l’exemple suivant.
	valeurs := make([]valeur, len(p.champs)*cap(p.tests))
	noms := map[string]bool{}
	for len(ls) > 0 {
		if len(p.tests) >= maxExemples {
			return nil, ls[0].erreur("trop d’exemples")
		}
		n := min(len(valeurs), len(p.champs))
		x, e := exempleCompile(ls, p, t, valeurs[:n:n])
		valeurs = valeurs[n:]
		if e != nil {
			return nil, e
		}
		if noms[x.nom] {
			return nil, ls[0].erreur("exemple répété « %s »", x.nom)
		}
		noms[x.nom] = true
		p.tests = append(p.tests, x)
		ls = ls[4:]
	}
	// Aucun contrôle ni variable ne peut être contourné. Cette table
	// ne contient que les conditions déjà spécialisées du même programme.
	if len(p.controles) == 0 && len(p.locaux) == 0 && !p.calculs {
		directs := make([]comparaisonNombre, len(p.branches))
		for i := range p.branches {
			if p.branches[i].condition.direct.op == 0 {
				directs = nil
				break
			}
			directs[i] = p.branches[i].condition.direct
		}
		p.directs = directs
	}
	return p, nil
}
