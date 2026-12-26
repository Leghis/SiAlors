package programme

import (
	"crypto/sha256"
	"fmt"
	"sialors/moteur"
	"slices"
)

type regleLiee struct {
	programme *moteur.Programme
	champs    []moteur.ChampLie
	cout      int
	empreinte string
}
type appelRegle struct {
	regleLiee
	champsParNom []int
}

func (p *Programme) importerRegle(n string, r *moteur.Programme, ir string) error {
	if n != r.Nom() || Natif(n) || !NomLocal(n) {
		return fmt.Errorf("règle portant le nom du module %s attendue", n)
	}
	cs, cout, e := r.ContratScalaire()
	if e != nil {
		return e
	}
	if p.regles == nil {
		p.regles = map[string]regleLiee{}
	}
	p.regles[n+".decider"] = regleLiee{r, cs, cout, fmt.Sprintf("%x", sha256.Sum256([]byte(ir)))}
	p.champs[n+".Decision"] = []symbole{{nom: "action", t: "texte"}, {nom: "proposition", t: "texte"}, {nom: "ligne", t: "entier"}, {nom: "empreinte", t: "texte"}}
	return nil
}

// La structure d'entrée peut avoir un ordre différent. Ne transmettre ni
// les champs supplémentaires ni l'identité ou les accords de l'application.
func (a *analyse) appelRegle(r regleLiee, vs []int) int {
	n := r.programme.Nom()
	if len(vs) != 1 {
		a.err("%s.decider attend une seule structure", n)
	}
	cs := a.p.champs[a.t(vs[0])]
	if len(cs) != len(r.champs) {
		a.err("%s attend une structure de %d champs", n, len(r.champs))
	}
	plan := appelRegle{r, make([]int, len(cs))}
	for j, c := range r.champs {
		k := slices.IndexFunc(cs, func(s symbole) bool { return c.Nom == s.nom })
		if k < 0 {
			a.err("règle %s · champ %s de type %s attendu · ajoutez ce champ avant l’appel à « %s.decider »", n, c.Nom, c.Type, n)
		}
		if cs[k].t != c.Type {
			a.err("règle %s · champ %s de type %s attendu, reçu %s · vérifiez %s avant l’appel à « %s.decider »", n, c.Nom, c.Type, cs[k].t, a.t(vs[0]), n)
		}
		plan.champsParNom[j] = k
	}
	i := instruction{op: "outil", k: valeur{s: "@décision", n: int64(len(a.p.appelsRegles))}, args: vs}
	a.p.appelsRegles = append(a.p.appelsRegles, plan)
	return a.produit(n+".Decision", i)
}

func (m *machine) decider(j int, v valeur) valeur {
	a := &m.p.appelsRegles[j]
	m.facture(a.cout)
	var entrees [32]moteur.ScalaireLie
	for i, k := range a.champsParNom {
		x := v.p.seq[k]
		m.facture(1 + len(x.s)/8)
		entrees[i] = moteur.ScalaireLie{Type: a.champs[i].Type, Nombre: x.n, Texte: x.s}
	}
	d, e := a.programme.EvaluerScalaires(entrees[:len(a.champs)])
	if e != nil {
		panic(fmt.Sprintf("règle %s · %s", a.programme.Nom(), e))
	}
	return m.fiche(nil, d.Action, d.Proposition, d.Ligne, a.empreinte)
}
