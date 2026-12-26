package moteur

import (
	"errors"
	"fmt"
	"slices"
	"strconv"
)

// AvisAgent expose uniquement les données de décision nécessaires à l'hôte.
// Le texte et les paramètres restent privés. Les classes sont une copie.
type AvisAgent struct {
	Agent, Classe, Outil, Motif string
	Ligne, Score, Seuil         int
	Classes                     []string
}

// FiltreAgent peut uniquement suspendre une délégation.
type FiltreAgent func(AvisAgent) bool

// Un agent ne reçoit que des fonctions pures résolues à la compilation.
// L’indice zéro ne désigne jamais un outil. Il interrompt le workflow.
type agent struct {
	modele *modele
	seuil  int
	outils []*fonction
}
type parcours struct {
	noms   []string
	arrets []Decision
}

var errAbstention = errors.New("relecture requise par l’agent")

func (p *Programme) EstWorkflow() bool { return p != nil && p.flux != nil }

// CapaciteRequise permet à l’hôte d’identifier une demande même lorsque
// la trace a atteint sa limite de taille. Ne confère aucune permission.
func (p *Programme) CapaciteRequise(ligne int) string {
	for _, v := range p.verrous {
		if v.original.Ligne == ligne {
			return v.nom
		}
	}
	return ""
}

func declarerAgents(ls []*ligne, env *espace) ([]*ligne, error) {
	for len(ls) > 0 && ls[0].prend("agent") {
		debut := ls[0]
		nom, err := debut.ident()
		if err != nil {
			return nil, err
		}
		if err = debut.termine(); err != nil {
			return nil, err
		}
		if len(env.agents) >= 8 || env.agents[nom] != nil {
			return nil, debut.erreur("agent répété ou limite de huit agents")
		}
		ls = ls[1:]
		if len(ls) == 0 || !ls[0].prend("modèle") {
			return nil, debut.erreur("modèle et seuil de l’agent attendus")
		}
		l := ls[0]
		ref, err := l.ident()
		if err != nil {
			return nil, err
		}
		m := env.modeles[ref]
		if m == nil {
			return nil, l.erreur("modèle inconnu « %s »", ref)
		}
		if err = l.exige("seuil"); err != nil {
			return nil, err
		}
		seuil, err := strconv.Atoi(l.voir())
		if err != nil || seuil < 0 || seuil > 100 {
			return nil, l.erreur("seuil entier de 0 à 100 attendu")
		}
		l.pos++
		if err = l.termine(); err != nil {
			return nil, err
		}
		a := &agent{modele: m, seuil: seuil, outils: make([]*fonction, len(m.sorties))}
		ls = ls[1:]
		var premier *fonction
		for len(ls) > 0 && ls[0].prend("outil") {
			l = ls[0]
			ls = ls[1:]
			etiquette, e := l.ident()
			if e != nil {
				return nil, e
			}
			i := slices.Index(m.sorties, etiquette)
			if i < 1 || a.outils[i] != nil {
				return nil, l.erreur("catégorie d’outil inconnue, réservée ou répétée « %s »", etiquette)
			}
			if e = l.exige("="); e != nil {
				return nil, e
			}
			analyse := analyse{ligne: l, espace: env}
			f, e := analyse.reference()
			if e != nil {
				return nil, e
			}
			if e = l.termine(); e != nil {
				return nil, e
			}
			if premier == nil {
				premier = f
			}
			if !premier.corps.dom.identique(f.corps.dom) || !slices.EqualFunc(premier.params, f.params, domaine.identique) {
				return nil, l.erreur("les outils de %s doivent avoir les mêmes types d’arguments et de résultat", nom)
			}
			a.outils[i] = f
		}
		for i := 1; i < len(m.sorties); i++ {
			if a.outils[i] == nil {
				return nil, debut.erreur("outil manquant pour « %s »", m.sorties[i])
			}
		}
		if len(ls) == 0 || !ls[0].prend("fin") {
			return nil, debut.erreur("fin de l’agent attendue")
		}
		if e := ls[0].termine(); e != nil {
			return nil, e
		}
		ls = ls[1:]
		if env.agents == nil {
			env.agents = map[string]*agent{}
		}
		env.agents[nom] = a
	}
	return ls, nil
}

// confier est une étape complète, inaccessible dans une condition ou un
// repli. L'abstention précède même le calcul des arguments des outils.
func (a *analyse) delegation() (expression, error) {
	pos := a.ici()
	a.pos += 2
	nom, err := a.ident()
	if err != nil {
		return expression{}, err
	}
	ag := a.espace.agents[nom]
	if ag == nil {
		return expression{}, a.erreur("agent inconnu « %s »", nom)
	}
	if err = a.exige(","); err != nil {
		return expression{}, err
	}
	texte, err := a.lire(1, 1, typeTexte)
	if err != nil {
		return expression{}, err
	}
	if !texte.dom.identique(typeTexte) {
		return expression{}, a.erreur("message de type texte attendu")
	}
	f := ag.outils[1]
	r := expression{dom: f.corps.dom, profondeur: texte.profondeur, cout: texte.cout + 1 + maxTermes*(len(ag.outils)-1)}
	cout := 0
	if ag.modele.enrichi != nil {
		r.cout += 2304
	}
	if ag.modele.garde != nil {
		r.cout += maxTermes
	}
	for _, outil := range ag.outils[1:] {
		cout = max(cout, outil.corps.cout)
		r.profondeur = max(r.profondeur, outil.corps.profondeur+1)
	}
	r.cout += cout
	args := make([]expression, len(f.params))
	for i, d := range f.params {
		if !a.prend(",") {
			return expression{}, a.erreur("argument %d de l’outil manquant", i+1)
		}
		v, e := a.lire(1, 1, d)
		if e != nil {
			return expression{}, e
		}
		if !v.dom.identique(d) {
			return expression{}, a.erreur("outil, argument %d de type %s attendu", i+1, d)
		}
		r.cout += v.cout
		r.profondeur = max(r.profondeur, v.profondeur+1)
		args[i] = v
	}
	if err = a.exige(")"); err != nil {
		return expression{}, err
	}
	if r.profondeur > maxAppels {
		return expression{}, a.erreur("trop d’appels imbriqués")
	}
	r.calcul = func(x *execution, v []valeur) (valeur, error) {
		saisie, e := texte.eval(x, v)
		if e != nil {
			return valeur{}, e
		}
		index, score, e := x.predire(ag.modele, saisie.s, pos.ligne)
		if e != nil {
			return valeur{}, pos.erreur(e)
		}
		if score < ag.seuil {
			index = 0
		}
		if x.trace != nil {
			x.trace.ajouter("agent", pos.ligne, ag.modele.sorties[index]+" · "+strconv.Itoa(score)+"/100 · seuil "+strconv.Itoa(ag.seuil), nom)
		}
		if x.filtre != nil {
			avis := AvisAgent{Agent: nom, Classe: ag.modele.sorties[index], Ligne: pos.ligne, Score: score, Seuil: ag.seuil, Classes: slices.Clone(ag.modele.sorties[1:]), Motif: x.predictions[ag.modele.rang].raison}
			if index != 0 {
				avis.Outil = ag.outils[index].nom
			} else if avis.Motif == "" {
				avis.Motif = "classement incertain"
			}
			if !x.filtre(avis) {
				if x.trace != nil {
					x.trace.ajouter("supervision", pos.ligne, "suspendue", nom)
				}
				return valeur{}, errAbstention
			}
		}
		if index == 0 {
			return valeur{}, errAbstention
		}
		outil := ag.outils[index]
		cadre := x.cadres[x.niveau][:len(args)]
		x.niveau++
		for i := range args {
			z, e := args[i].eval(x, v)
			if e != nil {
				x.niveau--
				return valeur{}, e
			}
			cadre[i] = z
		}
		z, e := outil.corps.eval(x, cadre)
		x.niveau--
		if e != nil {
			return valeur{}, pos.erreur(fmt.Errorf("outil %s : %w", outil.nom, e))
		}
		if x.trace != nil {
			x.trace.ajouter("outil", pos.ligne, "exécuté", outil.nom)
		}
		return z, nil
	}
	return r, nil
}
