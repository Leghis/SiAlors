// Package programme compile les programmes autonomes de SiAlors. Les registres
// sont locaux à un appel. Les modules et les fonctions n'ont pas d'accès hôte.
package programme

import (
	"fmt"
	"sialors/compilateur"
	"sialors/moteur"
	"slices"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

const MaxSource = 256 << 10
const MaxEntrees = 100000
const MaxFichier = 8 << 20
const Budget = 10000000

type mot = moteur.MotSource
type ligne struct {
	n int
	m []mot
}
type position struct {
	Fichier    string
	Ligne, Col int
}
type Diagnostic struct {
	position
	Message string
}

func (e *Diagnostic) Error() string {
	return e.Fichier + ", ligne " + strconv.Itoa(e.Ligne) + ", colonne " + strconv.Itoa(e.Col) + " : " + e.Message
}

type symbole struct {
	nom, t string
	r      int
	mod    bool
	def    position
}
type fonction struct {
	variables          variablesType
	nom, mod, sortie   string
	debut              position
	params             []symbole
	types              []string
	code               []instruction
	locaux             []symbole
	source             []ligne
	simple, gen, prive bool
	predicat           bool
}

// Seules les instructions de parcours possèdent ces données.
type planIteration struct {
	parTexte      byte
	tranches      *sommeTranches
	boucle, fixes []pasEntier
}
type instruction struct {
	temporaire bool
	pas        operationVM
	iteration  *planIteration
	op         string
	d, a, b, n int
	args       []int
	k          valeur
	calcul     func(int64, int64) (int64, error)
}
type Programme struct {
	signatureService                   string
	unites                             map[string]string
	choix                              *choixEntiers
	variantes                          map[string][]brancheType
	constructeurs                      map[string]brancheType
	repartition                        *repartition
	modeles                            map[string]*schemaType
	instances, champsLies, effortTypes int
	regles                             map[string]regleLiee
	appelsRegles                       []appelRegle
	natif, reference                   bool
	travail                            *depot
	edition                            *memoireEdition
	domaine                            *domaineFini
	Service                            *Service
	fonctions                          []*fonction
	index                              map[string]int
	champs                             map[string][]symbole
	prive                              map[string]bool
	main                               int
	tests                              []int
	Droits                             []string
	refs                               map[position]position
}
type analyse struct {
	structureEnCours string
	paramStructure   variablesType
	p                *Programme
	f                *fonction
	fichier, mod     string
	ls               []ligne
	i, j, prof       int
	noms             map[string]symbole
	imports          map[string]bool
}

func analyser(s string) ([]ligne, error) {
	if len(s) > MaxSource || !utf8.ValidString(s) {
		return nil, fmt.Errorf("source UTF-8 attendue, 256 Kio au maximum")
	}
	ls := make([]ligne, 0, min(4096, strings.Count(s, "\n")+1))
	for i, s := range strings.Split(strings.ReplaceAll(s, "\r\n", "\n"), "\n") {
		m, e := moteur.LigneSource(s, i+1)
		if e != nil {
			return nil, e
		}
		if len(m) > 0 {
			ls = append(ls, ligne{i + 1, m})
		}
	}
	return ls, nil
}
func (a *analyse) pos() position {
	if a.i >= len(a.ls) {
		n := 1
		if a.i > 0 && len(a.ls) > 0 {
			n = a.ls[len(a.ls)-1].n + 1
		}
		return position{a.fichier, n, 1}
	}
	l := a.ls[a.i]
	col := 1
	if a.j < len(l.m) {
		col = l.m[a.j].Col
	} else if len(l.m) > 0 {
		m := l.m[len(l.m)-1]
		col = m.Col + utf8.RuneCountInString(m.Mot)
	}
	return position{a.fichier, l.n, col}
}
func (a *analyse) err(s string, v ...any) {
	panic(&Diagnostic{a.pos(), strings.ReplaceAll(fmt.Sprintf(s, v...), "$", "")})
}
func (a *analyse) fin() bool { return a.i >= len(a.ls) || a.j >= len(a.ls[a.i].m) }
func (a *analyse) voir() string {
	if a.fin() {
		return ""
	}
	m := a.ls[a.i].m[a.j]
	if m.Cite {
		return "\""
	}
	return m.Mot
}
func (a *analyse) prend(m string) bool {
	if a.voir() == m {
		a.j++
		return true
	}
	return false
}
func (a *analyse) exige(m string) {
	if !a.prend(m) {
		a.err("« %s » attendu", m)
	}
}
func (a *analyse) suite() {
	if !a.fin() {
		a.err("fin de ligne attendue, trouvé « %s »", a.voir())
	}
	a.i++
	a.j = 0
}
func (a *analyse) texte() string { a.exige("\""); return a.ls[a.i].m[a.j-1].Mot }
func ident(s string) bool {
	r, _ := utf8.DecodeRuneInString(s)
	return len(s) <= 80 && (r == '_' || unicode.IsLetter(r))
}
func (a *analyse) nom() string {
	x := a.voir()
	switch x {
	case "si", "alors", "sinon", "fin", "pour", "chaque", "dans", "tant", "que", "variable", "soit", "retourner", "devient", "fonction", "structure", "utiliser", "programme", "test", "afficher", "requiert", "module", "vrai", "faux", "et", "ou", "non", "ajouter", "selon", "cas", "vérifier", "à", "lecture", "écriture", "environnement", "arguments", "horloge", "hasard", "T":
		a.err("nom réservé « %s »", x)
	}
	if !ident(x) {
		a.err("nom attendu")
	}
	a.j++
	return x
}
func qual(mod, n string) string {
	if mod != "" {
		return mod + "." + n
	}
	return n
}
func (a *analyse) qualifie(n string) string {
	if a.imports[n] && a.prend(".") {
		m := n + "." + a.nom()
		if a.p.prive[m] {
			a.err("membre privé « %s »", m)
		}
		return m
	}
	return qual(a.mod, n)
}
func (a *analyse) typeNom() string { return a.lireType(0) }
func (a *analyse) lireType(depth int) string {
	if depth >= maxProfondeurType {
		a.err("type trop profond")
	}
	s := a.voir()
	switch s {
	case "entier", "décimal", "flottant", "texte", "booléen", "octets", "date", "durée":
		a.j++
		return s
	case "liste", "ensemble", "option", "dictionnaire", "fonction", "résultat":
		a.j++
		a.exige("(")
	default:
		if a.variablesType().indice(s) >= 0 {
			a.j++
			return "$" + s
		}
		s = a.qualifie(a.nom())
		if !a.prend("(") {
			return a.typeSimple(s)
		}
	}
	ts := []string{a.lireType(depth + 1)}
	for a.prend(",") {
		ts = append(ts, a.lireType(depth+1))
	}
	a.exige(")")
	return a.typeCompose(s, ts)
}
func cle(s string) bool                    { return s == "entier" || s == "texte" }
func typeDe(n string, ts ...string) string { return n + "(" + strings.Join(ts, ",") + ")" }
func parts(t string) []string {
	i := strings.IndexByte(t, '(')
	if i < 0 {
		return nil
	}
	var ts []string
	d := 0
	for j := i + 1; j < len(t); j++ {
		switch t[j] {
		case '(':
			d++
		case ')', ',':
			if d == 0 {
				ts = append(ts, t[i+1:j])
				i = j
			} else if t[j] == ')' {
				d--
			}
		}
	}
	return ts
}
func est(t, k string) bool { return strings.HasPrefix(t, k+"(") }
func (a *analyse) definitions() {
	if a.mod != "" {
		a.exige("module")
		if a.nom() != a.mod {
			a.err("module « %s » attendu", a.mod)
		}
		a.suite()
	}
	for a.prend("utiliser") {
		x := a.nom()
		if !a.imports[x] {
			a.err("module absent « %s »", x)
		}
		a.suite()
	}
	for a.i < len(a.ls) {
		if a.mod != "" && a.prend("fin") {
			a.suite()
			if a.i < len(a.ls) {
				a.err("contenu après le module")
			}
			return
		}
		a.f = nil
		prive := a.prend("privé")
		k := a.voir()
		if a.mod == "" && !prive && (k == "service" || k == "table" || k == "file" || k == "écran") {
			a.ressource(k)
			continue
		}
		if k != "type" && k != "variante" && k != "structure" && k != "fonction" && (a.mod != "" || k != "programme" && k != "test" && k != "action") {
			a.err("structure, fonction, programme ou test attendu")
		}
		a.j++
		pos := a.pos()
		var x string
		if k == "test" {
			x = "test " + a.texte()
		} else {
			x = qual(a.mod, a.nom())
		}
		if a.p.occupe(x) {
			a.err("déclaration répétée « %s »", x)
		}
		a.p.prive[x] = prive
		if k == "type" || k == "variante" {
			a.declarationType(k, x, pos)
			continue
		}
		if k == "structure" {
			a.structureEnCours = x
			a.paramStructure = a.parametresType()
			a.suite()
			var cs []symbole
			for a.prend("champ") {
				pos := a.pos()
				n := a.nom()
				a.exige(":")
				t := a.typeNom()
				a.p.refs[pos] = pos
				for _, c := range cs {
					if c.nom == n {
						a.err("champ répété « %s »", n)
					}
				}
				if len(cs) >= 64 {
					a.err("structure de 1 à 64 champs attendue")
				}
				cs = append(cs, symbole{nom: n, t: t, def: pos})
				a.suite()
			}
			a.definirStructure(x, cs)
			a.exige("fin")
			a.suite()
			continue
		}
		f := &fonction{nom: x, mod: a.mod, debut: pos, prive: prive}
		a.f = f
		a.p.refs[f.debut] = f.debut
		id := len(a.p.fonctions)
		a.p.index[x] = id
		a.p.fonctions = append(a.p.fonctions, f)
		switch k {
		case "programme":
			if a.p.main >= 0 {
				a.err("un seul programme attendu")
			}
			a.p.main = id
		case "test":
			a.p.tests = append(a.p.tests, id)
		case "fonction", "action":
			f.variables = a.parametresType()
			f.gen = len(f.variables) > 0
			if f.gen && k == "action" {
				a.err("une action demande des types concrets")
			}
			a.exige("(")
			if !a.prend(")") {
				for {
					pos := a.pos()
					n := a.nom()
					a.exige(":")
					t := a.typeNom()
					f.params = append(f.params, symbole{nom: n, t: t, def: pos})
					if !a.prend(",") {
						break
					}
				}
				a.exige(")")
			}
			a.exige(":")
			f.sortie = a.typeNom()
			a.verifierVariables(x, f.variables, f.params)
			if k == "action" {
				a.contrat(f)
			} else if a.prend("=") {
				if a.fin() {
					a.err("expression de retour attendue")
				}
				f.simple = true
				f.source = []ligne{{pos.Ligne, a.ls[a.i].m[a.j:]}}
				a.i++
				a.j = 0
				continue
			}
		}
		a.suite()
		start := a.i
		d := 1
		for a.i < len(a.ls) {
			switch a.voir() {
			case "si", "pour", "tant", "selon":
				d++
				if d > 48 {
					a.err("trop de blocs imbriqués")
				}
			case "fin":
				d--
			}
			if d == 0 {
				break
			}
			a.i++
		}
		if d != 0 {
			a.err("« fin » manque pour %s", x)
		}
		f.source = a.ls[start:a.i]
		a.exige("fin")
		a.suite()
	}
	if a.mod != "" {
		a.err("« fin » manque pour le module")
	}
}
func Compiler(source string, modules map[string]string) (*Programme, error) {
	return compiler(source, modules, false)
}
func Reference(source string, modules map[string]string) (*Programme, error) {
	return compiler(source, modules, true)
}
func compiler(source string, modules map[string]string, reference bool) (p *Programme, err error) {
	defer func() {
		if x := recover(); x != nil {
			if e, ok := x.(*Diagnostic); ok {
				p = nil
				src := source
				if e.Fichier != "programme.sialors" {
					src = modules[strings.TrimSuffix(e.Fichier, ".sialors")]
				}
				err = situer(e, src)
			} else {
				panic(x)
			}
		}
	}()
	p = &Programme{reference: reference, main: -1, index: map[string]int{}, champs: champsInitiaux(), prive: map[string]bool{}, refs: map[position]position{}}
	total := len(source)
	var noms []string
	for n, s := range modules {
		noms = append(noms, n)
		total += len(s)
	}
	if total > MaxSource || len(noms) > 32 {
		return nil, fmt.Errorf("limite du projet dépassée")
	}
	slices.Sort(noms)
	// Séparer les modules du langage de décision des modules applicatifs.
	// L’empreinte du dossier porte sur le même plan dans les deux pilotes.
	reserves := map[string]bool{}
	for _, nom := range noms {
		src := modules[nom]
		if !EstDecision(src) {
			continue
		}
		c, e := Lier(Image{Corps: compilateur.Amorce2()})
		if e != nil {
			return nil, e
		}
		deps := map[string]string{}
		img, e := c.TraduireDecision(src, func(k string) (string, error) {
			v, ok := modules[k]
			if !ok || Natif(k) {
				return "", fmt.Errorf("module de règle indisponible %s", k)
			}
			deps[k] = v
			reserves[k] = true
			return v, nil
		})
		if e != nil {
			return nil, erreurUnite(nom+".sialors", src, e)
		}
		r, e := moteur.CompilerProjet(src, deps)
		if e != nil {
			return nil, erreurUnite(nom+".sialors", src, e)
		}
		if e = p.importerRegle(nom, r, img); e != nil {
			return nil, e
		}
	}
	var principal []ligne
	for _, n := range append(noms, "") {
		s := modules[n]
		file := n + ".sialors"
		if n == "" {
			s = source
			file = "programme.sialors"
		}
		if n != "" && (reserves[n] || EstDecision(s)) {
			continue
		}
		ls, e := analyser(s)
		if e != nil {
			return nil, erreurUnite(file, s, e)
		}
		imp := map[string]bool{}
		if n == "" {
			principal = ls
			for _, k := range noms {
				if reserves[k] {
					continue
				}
				imp[k] = true
			}
			for _, k := range natifs {
				imp[k] = true
			}
		}
		a := analyse{p: p, mod: n, fichier: file, ls: ls, imports: imp}
		a.definitions()
	}
	if p.Service != nil {
		p.signerService("source", Image{Corps: source, Modules: modules})
		if e := p.valideService(); e != nil {
			if d, ok := e.(*Diagnostic); ok {
				return nil, situer(d, source)
			}
			return nil, e
		}
	} else if p.main < 0 {
		return nil, fmt.Errorf("déclaration « programme » attendue")
	}
	ia := map[string]bool{}
	for _, l := range principal {
		if l.m[0].Mot != "utiliser" {
			break
		}
		ia[l.m[1].Mot] = true
	}
	if p.Service != nil {
		for n := range p.Service.Tables {
			ia[n] = true
		}
		for n := range p.Service.Files {
			ia[n] = true
		}
	}
	for id, f := range p.fonctions {
		a := analyse{p: p, f: f, mod: f.mod, fichier: f.debut.Fichier, ls: f.source, noms: map[string]symbole{}, imports: ia}
		if f.mod != "" {
			a.imports = map[string]bool{}
		}
		for _, x := range f.params {
			a.declarer(x)
		}
		if id == p.main {
			a.droits()
		}
		if f.simple {
			a.retour()
			a.suite()
		} else {
			ok := a.bloc()
			if a.i < len(a.ls) {
				a.err("instruction hors bloc")
			}
			if !ok && f.sortie != "" {
				panic(&Diagnostic{f.debut, "retourner une valeur sur chaque chemin"})
			}
		}
		if !reference {
			optimiser(f)
		}
		f.figer()
	}
	if !reference {
		p.domaines()
	}
	return p, nil
}
func (a *analyse) droits() {
	for a.prend("requiert") {
		k := a.voir()
		a.j++
		switch k {
		case "connexion":
			cible := a.texte()
			if !Destination(cible) {
				a.err("destination réseau invalide")
			}
			k += ":" + cible
		case "lecture", "écriture", "répertoire", "environnement":
			s := a.texte()
			if !NomLocal(s) {
				a.err("nom local simple requis, sans dossier")
			}
			k += ":" + s
		case "horloge", "hasard", "arguments":
		default:
			a.err("droit inconnu")
		}
		if slices.Contains(a.p.Droits, k) {
			a.err("droit répété")
		}
		a.p.Droits = append(a.p.Droits, k)
		a.suite()
	}
	slices.Sort(a.p.Droits)
}
func NomLocal(n string) bool {
	if len(n) == 0 || len(n) > 128 || strings.HasPrefix(n, ".") || strings.HasSuffix(n, ".") {
		return false
	}
	for _, r := range n {
		if !unicode.IsLetter(r) && !unicode.IsDigit(r) && !strings.ContainsRune("._-", r) {
			return false
		}
	}
	return true
}
