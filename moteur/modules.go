package moteur

import (
	"fmt"
	"slices"
)

type fonction struct {
	nom    string
	params []domaine
	corps  expression
}
type espace struct {
	agents    map[string]*agent
	modeles   map[string]*modele
	nom       string
	fonctions map[string]*fonction
	imports   map[string]*espace
}
type module struct {
	corps   []*ligne
	enCours bool
	env     *espace
}
type projet struct {
	modules map[string]*module
	nb      int
}

// CompilerProjet résout les noms exclusivement dans les sources fournies.
// Chaque clé externe correspond au nom déclaré du module, jamais à un chemin.
func CompilerProjet(source string, sources map[string]string) (*Programme, error) {
	if len(sources) > MaxModules {
		return nil, fmt.Errorf("limite de %d modules", MaxModules)
	}
	if len(source) > MaxSource {
		return nil, fmt.Errorf("programme trop long (%d octets maximum)", MaxSource)
	}
	total := len(source)
	var noms []string
	for nom, src := range sources {
		if len(nom) == 0 || len(nom) > 80 || !valide(nom) {
			return nil, fmt.Errorf("nom de module invalide")
		}
		if len(src) > MaxSource-total {
			return nil, fmt.Errorf("sources du projet limitées à %d octets", MaxSource)
		}
		total += len(src)
		noms = append(noms, nom)
	}
	slices.Sort(noms)
	var pr projet
	for _, nom := range noms {
		ls, err := lignes(sources[nom], nil)
		if err != nil {
			return nil, fmt.Errorf("module %s : %w", nom, err)
		}
		reste, err := pr.ajouter(ls, nom)
		if err != nil {
			return nil, fmt.Errorf("module %s : %w", nom, err)
		}
		if len(reste) > 0 {
			return nil, reste[0].erreur("un seul module par fichier fourni")
		}
	}
	var tampon *tamponLexical
	if len(source) <= 4096 {
		tampon = tampons.Get().(*tamponLexical)
		defer tampon.liberer()
	}
	ls, err := lignes(source, tampon)
	if err != nil {
		return nil, err
	}
	return pr.lier(ls, source, sources)
}

func (pr *projet) lier(ls []*ligne, source string, sources map[string]string) (*Programme, error) {
	var err error
	var noms []string
	for len(ls) > 0 && ls[0].voir() == "module" {
		ls, err = pr.ajouter(ls, "")
		if err != nil {
			return nil, err
		}
	}
	// Vérifier également les modules fournis mais non utilisés.

	for nom := range pr.modules {
		noms = append(noms, nom)
	}
	slices.Sort(noms)
	for _, nom := range noms {
		if _, err = pr.resoudre(nom); err != nil {
			return nil, err
		}
	}
	var env espace
	ls, err = pr.declarations(&env, ls)
	if err != nil {
		return nil, err
	}
	ls, err = apprentissage(ls, &env, source)
	if err != nil {
		return nil, err
	}
	ls, err = declarerAgents(ls, &env)
	if err != nil {
		return nil, err
	}
	p, err := compilerRegle(ls, &env)
	if err != nil {
		return nil, err
	}
	p.origine = &sourcesProgramme{principal: source}
	for _, n := range noms {
		if v, ok := sources[n]; ok {
			p.origine.dependances = append(p.origine.dependances, n, v)
		}
	}
	return p, nil
}

func (pr *projet) ajouter(ls []*ligne, attendu string) ([]*ligne, error) {
	if len(ls) == 0 {
		return nil, fmt.Errorf("module vide")
	}
	l := ls[0]
	if err := l.exige("module"); err != nil {
		return nil, err
	}
	nom, err := l.ident()
	if err != nil {
		return nil, err
	}
	if err = l.termine(); err != nil {
		return nil, err
	}
	if attendu != "" && attendu != nom {
		return nil, l.erreur("le fichier doit déclarer le module « %s »", attendu)
	}
	if pr.modules[nom] != nil {
		return nil, l.erreur("module répété « %s »", nom)
	}
	if len(pr.modules) >= MaxModules {
		return nil, l.erreur("trop de modules")
	}
	for i := 1; i < len(ls); i++ {
		if ls[i].prend("fin") {
			if err = ls[i].termine(); err != nil {
				return nil, err
			}
			if pr.modules == nil {
				pr.modules = make(map[string]*module)
			}
			pr.modules[nom] = &module{corps: ls[1:i]}
			return ls[i+1:], nil
		}
	}
	return nil, l.erreur("fin du module « %s » manquante", nom)
}
func (pr *projet) resoudre(nom string) (*espace, error) {
	m := pr.modules[nom]
	if m == nil {
		return nil, fmt.Errorf("module « %s » absent des sources fournies", nom)
	}
	if m.enCours {
		return nil, fmt.Errorf("cycle d’importation du module « %s »", nom)
	}
	if m.env != nil {
		return m.env, nil
	}
	m.enCours = true
	env := &espace{nom: nom}
	reste, err := pr.declarations(env, m.corps)
	if err != nil {
		return nil, fmt.Errorf("module %s : %w", nom, err)
	}
	if len(reste) > 0 {
		return nil, reste[0].erreur("module %s, import ou fonction attendu", nom)
	}
	if len(env.fonctions) == 0 {
		return nil, fmt.Errorf("module %s sans fonction", nom)
	}
	m.enCours = false
	m.env = env
	return env, nil
}

func (pr *projet) declarations(env *espace, ls []*ligne) ([]*ligne, error) {
	for len(ls) > 0 && ls[0].prend("utiliser") {
		l := ls[0]
		ls = ls[1:]
		nom, err := l.ident()
		if err != nil {
			return nil, err
		}
		if err = l.termine(); err != nil {
			return nil, err
		}
		if env.imports[nom] != nil {
			return nil, l.erreur("import répété « %s »", nom)
		}
		module, err := pr.resoudre(nom)
		if err != nil {
			return nil, l.erreur("%s", err)
		}
		if env.imports == nil {
			env.imports = make(map[string]*espace)
		}
		env.imports[nom] = module
	}
	for len(ls) > 0 && ls[0].prend("fonction") {
		pr.nb++
		if pr.nb > maxFonctions {
			return nil, ls[0].erreur("limite de %d fonctions", maxFonctions)
		}
		if err := env.declarer(ls[0]); err != nil {
			return nil, err
		}
		ls = ls[1:]
	}
	return ls, nil
}
func (env *espace) declarer(l *ligne) error {
	nom, err := l.ident()
	if err != nil {
		return err
	}
	if env.fonctions[nom] != nil || primitive(nom) || operationIA(nom) || operationDate(nom) || nom == "essayer" {
		return l.erreur("fonction déjà définie « %s »", nom)
	}
	if err = l.exige("("); err != nil {
		return err
	}
	t := table{}
	f := &fonction{nom: nom}
	if !l.prend(")") {
		for {
			if len(t) >= maxArguments {
				return l.erreur("limite de %d arguments", maxArguments)
			}
			param, e := l.ident()
			if e != nil {
				return e
			}
			if _, ok := t[param]; ok {
				return l.erreur("paramètre répété « %s »", param)
			}
			if e = l.exige(":"); e != nil {
				return e
			}
			d, e := l.typeValeur()
			if e != nil {
				return e
			}
			t[param] = symbole{len(t), d}
			f.params = append(f.params, d)
			if !l.prend(",") {
				break
			}
		}
		if err = l.exige(")"); err != nil {
			return err
		}
	}
	if err = l.exige(":"); err != nil {
		return err
	}
	retour, err := l.typeValeur()
	if err != nil {
		return err
	}
	if err = l.exige("="); err != nil {
		return err
	}
	a := analyse{l, env, t}
	f.corps, err = a.lire(1, 0, retour)
	if err != nil {
		return err
	}
	if err = l.termine(); err != nil {
		return err
	}
	if !retour.identique(f.corps.dom) {
		return l.erreur("fonction %s, résultat %s attendu, %s obtenu", nom, retour, f.corps.dom)
	}
	if env.fonctions == nil {
		env.fonctions = make(map[string]*fonction)
	}
	env.fonctions[nom] = f
	return nil
}
