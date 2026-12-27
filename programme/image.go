package programme

import (
	"fmt"
	"sialors/internal/emission"
	"sialors/moteur"
	"slices"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

// SIA2 est une pile d'opérations symboliques, indépendante des pointeurs
// et de l'architecture de la machine. Les opérandes sont préfixés par leur
// taille UTF-8, y compris les guillemets ou les séparateurs dans une chaîne.
const MaxImage = 1 << 20

// Les plans sont privés et liés au texte exact qui a été vérifié.
// Une édition ou un chargement JSON repasse obligatoirement par le décodeur
// si les octets diffèrent. Les droits et la liaison sont toujours revérifiés.
type uniteImage struct {
	ir     string
	lignes []pasImage
	source string
}
type Image struct {
	emission emission.Plan
	unites   map[string]uniteImage
	Corps    string            `json:"corps"`
	Modules  map[string]string `json:"modules,omitempty"`
	// Modules de règles privés, isolés de l’espace de noms de l’application.
	Dependances map[string]map[string]string `json:"dependances,omitempty"`
}
type pasImage = moteur.InstructionDecision

func (img Image) lignes(n, s string) ([]pasImage, error) {
	if u, ok := img.unites[n]; ok && s == u.ir && u.lignes != nil {
		return u.lignes, nil
	}
	return decoderImage(s)
}
func decoderImage(s string) ([]pasImage, error) { return decoderUnite(s, nil) }

type ligneDecodee struct {
	brut string
	mots []string
}

// En édition uniquement, les mots d'une ligne déjà décodée sont immuables.
// Vérifier le texte intégral de chaque ligne et l'ordre des numéros. La
// liaison travaille toujours sur toutes les déclarations et instructions.
func decoderUnite(s string, mem *memoireEdition) ([]pasImage, error) {
	if !strings.HasPrefix(s, "SIA2\n") || len(s) > MaxImage || !utf8.ValidString(s) || !strings.HasSuffix(s, "\n") {
		return nil, fmt.Errorf("image SIA2 invalide")
	}
	r := make([]pasImage, 0, min(8192, strings.Count(s, "\n")))
	var pool []string
	if mem == nil {
		pool = make([]string, 0, min(32768, strings.Count(s, ":")))
	} else {
		defer func() {
			if len(mem.operandes) > len(r) {
				clear(mem.operandes[len(r):])
				mem.operandes = mem.operandes[:len(r)]
			}
		}()
	}
	dernier := 0
	for ligne := range strings.SplitSeq(strings.TrimSuffix(s[5:], "\n"), "\n") {
		str, b, ok := strings.Cut(ligne, " ")
		n, e := strconv.Atoi(str)
		if !ok || e != nil || n <= dernier || n > MaxEntrees || len(b) > 16384 || len(b) == 0 {
			return nil, fmt.Errorf("enregistrement SIA2 incorrect")
		}
		dernier = n
		if b[0] == '!' {
			return nil, fmt.Errorf("ligne %d · %s", n, b[1:])
		}
		var ligneMemo *ligneDecodee
		if mem != nil && len(r) < 4096 {
			if len(mem.operandes) == len(r) {
				mem.operandes = append(mem.operandes, ligneDecodee{})
			}
			ligneMemo = &mem.operandes[len(r)]
			if ligneMemo.brut == b {
				r = append(r, pasImage{Ligne: n, Operandes: ligneMemo.mots})
				continue
			}
			// Isoler la chaîne du reste du fichier, même après de nombreuses retouches.
			b = strings.Clone(b)
		}
		brutLigne := b
		depart := len(pool)
		for len(b) > 0 {
			// Une unité complète a déjà passé le contrôle UTF-8. Vérifier
			// que chaque préfixe s'arrête sur une frontière de caractère.
			var k int
			var reste string
			if len(b) >= 2 && b[1] == ':' && b[0] >= '1' && b[0] <= '9' {
				k, reste = int(b[0]-'0'), b[2:]
			} else {
				brut, suite, _ := strings.Cut(b, ":")
				reste = suite
				k, e = strconv.Atoi(brut)
			}
			if e != nil || k <= 0 || k > len(reste) || k > 4096 || len(pool)-depart >= 512 || k < len(reste) && !utf8.RuneStart(reste[k]) {
				return nil, fmt.Errorf("ligne %d · opérande SIA2 incorrect", n)
			}
			pool = append(pool, reste[:k])
			b = reste[k:]
		}
		mots := pool[depart:len(pool):len(pool)]
		if ligneMemo != nil {
			mots = slices.Clone(mots)
			*ligneMemo = ligneDecodee{brutLigne, mots}
		}
		r = append(r, pasImage{Ligne: n, Operandes: mots})
	}
	return r, nil
}
func ImportsImage(s string) ([]string, error) {
	lignes, e := decoderImage(s)
	if e != nil {
		return nil, e
	}
	return importsDecodes(lignes)
}
func importsDecodes(lignes []pasImage) ([]string, error) {
	var modules []string
	for _, l := range lignes {
		if l.Operandes[0] != "Hi" {
			break
		}
		if len(l.Operandes) != 2 || !nomImage(l.Operandes[1]) || !NomLocal(l.Operandes[1]) || slices.Contains(modules, l.Operandes[1]) {
			return nil, fmt.Errorf("ligne %d · import invalide ou répété", l.Ligne)
		}
		modules = append(modules, l.Operandes[1])
	}
	return modules, nil
}
func nomImage(n string) bool {
	if len(n) == 0 || len(n) > 80 {
		return false
	}
	for j, r := range n {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || r == '_' || j > 0 && r >= '0' && r <= '9' {
			continue
		}
		if r < 128 || !unicode.IsLetter(r) || !unicode.Is(unicode.Latin, r) {
			return false
		}
	}
	return true
}

type liaison struct {
	*analyse
	corps     map[*fonction][]pasImage
	autorises map[string]bool
}

func (l *liaison) placer(n int) {
	if len(l.ls) == 0 {
		l.ls = make([]ligne, 1)
	}
	l.ls[0].n = n
	l.i = 0
	l.j = 0
}
func (l *liaison) exigeImage(ok bool) {
	if !ok {
		l.err("contrat d’instructions SIA2 invalide")
	}
}
func (l *liaison) id(n string) string { l.exigeImage(n != "T" && nomImage(n)); return n }
func (l *liaison) lit(s string) string {
	l.exigeImage(len(s) >= 2 && s[0] == '"')
	v, e := strconv.Unquote(s)
	l.exigeImage(e == nil && len(v) <= 1024 && utf8.ValidString(v) && strings.IndexFunc(v, func(r rune) bool {
		if r < 128 {
			return r < 32 || r == 127
		}
		return unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || r == '\u2028' || r == '\u2029'
	}) < 0)
	return v
}
func (l *liaison) nomLie(n string) string {
	if a, b, ok := strings.Cut(n, "."); ok {
		l.exigeImage(l.mod == "" && l.imports[l.id(a)] && nomImage(b))
		if l.p.prive[n] {
			l.err("membre privé « %s »", n)
		}
		return n
	}
	return qual(l.mod, l.id(n))
}
func (l *liaison) typeLie(t string, depth int) string {
	l.exigeImage(depth < maxProfondeurType && len(t) <= maxOctetsType)
	switch t {
	case "entier", "décimal", "booléen", "texte", "flottant", "octets", "date", "durée":
		return t
	}
	if l.variablesType().indice(t) >= 0 {
		return "$" + t
	}
	if k, _, ok := strings.Cut(t, "("); ok {
		ps := parts(t)
		l.exigeImage(len(ps) > 0 && typeDe(k, ps...) == t)
		for i, x := range ps {
			ps[i] = l.typeLie(x, depth+1)
		}
		switch k {
		case "liste", "ensemble", "option", "dictionnaire", "résultat", "fonction":
		default:
			k = l.nomLie(k)
		}
		return l.typeCompose(k, ps)
	}
	return l.typeSimple(l.nomLie(t))
}

// Les deux passes lient d'abord les signatures et les ressources, puis les
// corps. Les entrées modifiables sont bornées avant toute allocation liée.
func Lier(img Image) (*Programme, error) { return lier(img, nil) }

// Les allocations du validateur d'un document sont réutilisables sous son
// verrou. Le programme exécutable public ne partage jamais ces tranches.
type espaceLiaison struct {
	code  []instruction
	types []string
}

func (a *espaceLiaison) vider() {
	clear(a.code)
	clear(a.types)
	a.code = a.code[:0]
	a.types = a.types[:0]
}
func lier(img Image, a *espaceLiaison) (p *Programme, err error) {
	defer func() {
		if x := recover(); x != nil {
			p = nil
			if d, ok := x.(*Diagnostic); ok {
				unite := strings.TrimSuffix(d.Fichier, ".sialors")
				code := img.Modules[unite]
				if d.Fichier == "programme.sialors" {
					unite = ""
					code = img.Corps
				}
				err = d
				if u, ok := img.unites[unite]; ok && u.ir == code {
					err = situer(d, u.source)
				}
			} else {
				err = fmt.Errorf("image SIA2 non conforme")
			}
		}
	}()
	if len(img.Modules) > 32 || len(img.Dependances) > len(img.Modules) {
		return nil, fmt.Errorf("trop de modules")
	}
	total := len(img.Corps)
	for nom, deps := range img.Dependances {
		if len(deps) == 0 || len(deps) > moteur.MaxModules || !(Image{Corps: img.Modules[nom]}).EstDecision() {
			return nil, fmt.Errorf("dépendances de règle invalides")
		}
		for _, dep := range deps {
			total += len(dep)
			if total > MaxImage {
				return nil, fmt.Errorf("image SIA2 trop volumineuse")
			}
		}
	}
	var noms []string
	for n, s := range img.Modules {
		total += len(s)
		if !nomImage(n) || Natif(n) || total > MaxImage {
			return nil, fmt.Errorf("module SIA2 invalide")
		}
		noms = append(noms, n)
	}
	slices.Sort(noms)
	// Les positions du protocole SIA2 ne comportent pas de colonne source.
	// Les symboles du débogueur restent dans f.locaux. La table des
	// références source est construite par l’analyse de l’éditeur.
	p = &Programme{main: -1, index: map[string]int{}, champs: champsInitiaux(), prive: map[string]bool{}}
	l := liaison{&analyse{p: p}, map[*fonction][]pasImage{}, map[string]bool{}}
	for _, n := range noms {
		l.autorises[n] = true
	}
	for _, nom := range append(noms, "") {
		s := img.Modules[nom]
		l.mod = nom
		l.fichier = nom + ".sialors"
		l.imports = map[string]bool{}
		if nom == "" {
			s = img.Corps
			l.fichier = "programme.sialors"
		}
		if nom != "" && (Image{Corps: s}).EstDecision() {
			regle := Image{Corps: s, Modules: img.Dependances[nom]}
			r, e := LierDecision(regle)
			if e != nil {
				if u, ok := img.unites[nom]; ok && u.ir == s {
					return nil, erreurUnite(l.fichier, u.source, e)
				}
				return nil, fmt.Errorf("règle %s · %w", nom, e)
			}
			if e = p.importerRegle(nom, r, regle); e != nil {
				return nil, e
			}
			continue
		}
		lignes, e := img.lignes(nom, s)
		if e != nil {
			return nil, fmt.Errorf("%s · %w", l.fichier, e)
		}
		l.declarations(lignes)
	}
	if p.Service != nil {
		p.signerService("SIA2", img)
		if e := p.valideService(); e != nil {
			if d, ok := e.(*Diagnostic); ok && img.unites[""].ir == img.Corps {
				return nil, situer(d, img.unites[""].source)
			}
			return nil, e
		}
	} else if p.main < 0 {
		return nil, fmt.Errorf("déclaration « programme » attendue")
	}
	for _, n := range noms {
		if !l.imports[n] {
			return nil, fmt.Errorf("module superflu %s", n)
		}
	}
	imp := l.imports
	if p.Service != nil {
		for n := range p.Service.Tables {
			imp[n] = true
		}
		for n := range p.Service.Files {
			imp[n] = true
		}
	}
	if a != nil {
		defer a.vider()
		total := 0
		for _, f := range p.fonctions {
			total += len(f.params)
			for _, z := range l.corps[f] {
				total += len(z.Operandes)
			}
		}
		if total > 8192 {
			a = nil
		} else {
			a.code = slices.Grow(a.code, total)
			a.types = slices.Grow(a.types, total)
		}
	}
	l.noms = make(map[string]symbole)
	for _, f := range p.fonctions {
		l.f = f
		l.mod = f.mod
		l.fichier = f.debut.Fichier
		clear(l.noms)
		l.imports = imp
		if f.mod != "" {
			l.imports = map[string]bool{}
		}
		l.placer(f.debut.Ligne)
		taille := 0
		for _, z := range l.corps[f] {
			taille += len(z.Operandes)
		}
		nc, nt := min(taille, 1024), min(len(f.params)+taille, 1024)
		if a == nil {
			f.code = make([]instruction, 0, nc)
			f.types = make([]string, 0, nt)
		} else {
			pc, pt := len(a.code), len(a.types)
			a.code = a.code[:pc+nc]
			a.types = a.types[:pt+nt]
			f.code = a.code[pc : pc : pc+nc]
			f.types = a.types[pt : pt : pt+nt]
		}
		for _, sym := range f.params {
			l.declarer(sym)
		}
		l.instructions(l.corps[f])
		optimiser(f)
		f.figer()
	}
	p.domaines()
	p.natif = a == nil && len(img.Modules) == 0 && p.EstCompilateur() && img.Corps == imageNative
	return p, nil
}
func (l *liaison) declarations(lines []pasImage) {
	if l.mod != "" {
		if len(lines) < 2 || !slices.Equal(lines[0].Operandes, []string{"Hm", l.mod}) || !slices.Equal(lines[len(lines)-1].Operandes, []string{"}"}) {
			l.err("module « %s » attendu", l.mod)
		}
		lines = lines[1 : len(lines)-1]
	}
	ouvert := true
	for len(lines) > 0 {
		l.placer(lines[0].Ligne)
		v := lines[0].Operandes
		lines = lines[1:]
		l.f = nil
		// Le numéro du premier mot est conservé dans la table de symboles.
		l.exigeImage(len(v) >= 2)
		kind, n := v[0], v[1]
		if kind == "Hi" {
			l.exigeImage(ouvert && len(v) == 2 && l.mod == "" && nomImage(n) && !l.imports[n])
			if !Natif(n) {
				// Les modules sans membres restent valides.
				if !l.autorises[n] {
					l.err("module %s absent", n)
				}
			}
			l.imports[n] = true
			continue
		}
		ouvert = false
		if kind != "Ht" {
			l.id(n)
		} else {
			n = "test " + l.lit(n)
		}
		if l.mod != "" && kind != "Hs" && kind != "Htype" && kind != "Hvariante" && kind != "Hfonction" {
			l.err("seules les fonctions et les structures sont permises dans un module")
		}
		if kind == "He" || kind == "Hq" || kind == "Hr" || kind == "Hb" {
			l.ressourceImage(v, &lines)
			continue
		}
		n = qual(l.mod, n)
		if l.p.occupe(n) {
			l.err("déclaration répétée %s", n)
		}
		if kind == "Htype" || kind == "Hvariante" || kind == "Hs" || kind == "Hfonction" || kind == "Haction" {
			l.exigeImage(len(v) >= 3 && (v[2] == "1" || v[2] == "0"))
		}
		prive := len(v) > 2 && v[2] == "1"
		l.p.prive[n] = prive
		if kind == "Htype" || kind == "Hvariante" {
			l.declarationTypeImage(kind, n, v)
			continue
		}
		if kind == "Hs" {
			l.structureEnCours = n
			l.exigeImage(len(v) == 3 || len(v) == 4)
			if len(v) == 4 {
				l.paramStructure = l.parametresImage(v[3])
				l.exigeImage(len(l.paramStructure) > 0)
			}
			var cs []symbole
			for len(lines) > 0 && lines[0].Operandes[0] == "@champ" {
				l.placer(lines[0].Ligne)
				w := lines[0].Operandes
				lines = lines[1:]
				l.exigeImage(len(w) == 3)
				x := l.id(w[1])
				for _, s := range cs {
					if s.nom == x {
						l.err("champ répété")
					}
				}
				t := l.typeLie(w[2], 0)
				if t == n {
					l.err("structure récursive interdite")
				}
				l.exigeImage(len(cs) < 64)
				cs = append(cs, symbole{nom: x, t: t, def: l.pos()})
			}
			l.definirStructure(n, cs)
			l.exigeImage(len(lines) > 0 && slices.Equal(lines[0].Operandes, []string{"}"}))
			lines = lines[1:]
			continue
		}
		f := &fonction{nom: n, mod: l.mod, debut: l.pos(), prive: prive}
		l.f = f
		idx := len(l.p.fonctions)
		l.p.index[n] = idx
		l.p.fonctions = append(l.p.fonctions, f)
		switch kind {
		case "Ht":
			l.exigeImage(len(v) == 2)
			l.p.tests = append(l.p.tests, idx)
		case "Hp":
			l.exigeImage(len(v) == 2 && l.p.main < 0)
			l.p.main = idx
		case "Haction", "Hfonction":
			l.exigeImage(len(v) >= 6)
			f.variables = l.parametresImage(v[3])
			f.gen = len(f.variables) > 0
			l.exigeImage(!f.gen || kind == "Hfonction")
			r := v[4:]
			for len(r) >= 2 && r[0] != "->" {
				f.params = append(f.params, symbole{nom: l.id(r[0]), t: l.typeLie(r[1], 0), def: l.pos()})
				r = r[2:]
			}
			l.exigeImage(len(r) >= 2 && r[0] == "->")
			f.sortie = l.typeLie(r[1], 0)
			l.verifierVariables(n, f.variables, f.params)
			if kind == "Haction" {
				l.exigeImage(len(r) == 3 && len(lines) > 0)
				l.placer(lines[0].Ligne)
				l.route(f, l.id(r[2]), lines[0].Operandes)
				lines = lines[1:]
			} else if len(r) > 2 {
				l.exigeImage(r[2] == "court" && len(r) > 3 && r[len(r)-1] == "R")
				l.corps[f] = []pasImage{{Ligne: f.debut.Ligne, Operandes: r[3:]}}
				continue
			}
		default:
			l.err("en-tête SIA2 inconnu")
		}
		if kind == "Hp" {
			for len(lines) > 0 && lines[0].Operandes[0] == "@droit" {
				l.placer(lines[0].Ligne)
				l.droit(lines[0].Operandes)
				lines = lines[1:]
			}
			slices.Sort(l.p.Droits)
		}
		debut := lines
		nb := 0
		for len(lines) > 0 {
			pas := lines[0]
			lines = lines[1:]
			l.placer(pas.Ligne)
			op := pas.Operandes[len(pas.Operandes)-1]
			if op == "}" {
				l.exigeImage(len(pas.Operandes) == 1)
				if nb == 0 {
					nb = -1
					break
				}
				nb--
			} else if op == "?si" || op == "M" || op == "W" || op[0] == 'P' {
				nb++
				l.exigeImage(nb <= 48)
			}

		}
		if nb != -1 {
			l.err("« fin » manque pour %s", n)
		}
		l.corps[f] = debut[:len(debut)-len(lines)-1]
	}
}
func (l *liaison) droit(v []string) {
	l.exigeImage(len(v) >= 2)
	k := v[1]
	switch k {
	case "horloge", "hasard", "arguments":
		l.exigeImage(len(v) == 2)
	case "connexion", "lecture", "écriture", "répertoire", "environnement":
		l.exigeImage(len(v) == 3)
		cible := l.lit(v[2])
		if k == "connexion" {
			l.exigeImage(Destination(cible))
		} else {
			l.exigeImage(NomLocal(cible))
		}
		k += ":" + cible
	default:
		l.err("droit inconnu")
	}
	if slices.Contains(l.p.Droits, k) {
		l.err("droit répété")
	}
	l.p.Droits = append(l.p.Droits, k)
}
