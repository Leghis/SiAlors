package moteur

import "fmt"

// ChampLie décrit le contrat scalaire d'une règle. Les nombres décimaux
// sont exprimés en millionièmes dans les deux machines.
type ChampLie struct{ Nom, Type string }

func (p *Programme) ContratScalaire() ([]ChampLie, int, error) {
	if p == nil || p.EstWorkflow() || len(p.champs) == 0 {
		return nil, 0, fmt.Errorf("une règle autonome est attendue")
	}
	cs := make([]ChampLie, len(p.champs))
	for i, c := range p.champs {
		t := c.dom.typeNom
		switch t {
		case "texte", "entier", "décimal", "booléen":
		case "date", "durée":
		case "choix":
			t = "texte"
		default:
			return nil, 0, fmt.Errorf("entrée de règle non scalaire %s", c.nom)
		}
		cs[i] = ChampLie{c.nom, t}
	}
	return cs, p.cout + len(cs) + len(p.branches) + 1, nil
}

type ScalaireLie struct {
	Type, Texte string
	Nombre      int64
}

// EvaluerScalaires ne change aucune capacité. Seuls des champs déjà
// résolus peuvent entrer dans la zone de calcul. Pas d'alias au retour.
func (p *Programme) EvaluerScalaires(args []ScalaireLie) (Decision, error) {
	if p == nil || p.EstWorkflow() || len(args) == 0 || len(args) != len(p.champs) {
		return Decision{}, fmt.Errorf("contrat de règle invalide")
	}
	x := contexte(p.calculs)
	if x != nil {
		defer x.liberer()
	}
	v := zones.Get().(*zone)
	defer func() { clear(v[:len(p.champs)+len(p.locaux)]); zones.Put(v) }()
	for i, a := range args {
		c := &p.champs[i]
		switch c.dom.typeNom {
		case "entier", "décimal", "booléen":
			if a.Type != c.dom.typeNom || a.Type == "booléen" && (a.Nombre < 0 || a.Nombre > 1) {
				return Decision{}, fmt.Errorf("type incorrect pour %s", c.nom)
			}
			v[i] = valeur{n: a.Nombre}
		case "date", "durée":
			if _, ok := EcrireTemps(c.dom.typeNom, a.Nombre); !ok || a.Type != c.dom.typeNom {
				return Decision{}, fmt.Errorf("temps invalide pour %s", c.nom)
			}
			v[i] = valeur{n: a.Nombre}
		case "texte", "choix":
			if a.Type != "texte" || len(a.Texte) > MaxValeur {
				return Decision{}, fmt.Errorf("texte borné attendu pour %s", c.nom)
			}
			u, e := c.dom.decoder(x, a.Texte)
			if e != nil {
				return Decision{}, fmt.Errorf("entrée de règle %s invalide", c.nom)
			}
			v[i] = u
		default:
			return Decision{}, fmt.Errorf("type non scalaire pour %s", c.nom)
		}
	}
	return p.decider(x, v[:])
}
