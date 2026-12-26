package moteur

import (
	"fmt"
	"slices"
)

// EntreeAvis préserve les distinctions que le pont scalaire transporte en texte.
type EntreeAvis struct {
	Nom   string   `json:"nom"`
	Type  string   `json:"type"`
	Choix []string `json:"choix,omitempty"`
}

// SchemaAvis décrit les faits nécessaires, jamais les valeurs d’un dossier.
func (p *Programme) SchemaAvis() ([]EntreeAvis, error) {
	if _, _, err := p.ContratScalaire(); err != nil {
		return nil, err
	}
	schema := make([]EntreeAvis, len(p.champs))
	for i, c := range p.champs {
		schema[i] = EntreeAvis{c.nom, c.dom.typeNom, slices.Clone(c.dom.valeurs)}
	}
	return schema, nil
}

// Avis numérote les branches à partir de 1. Le cas sinon suit les conditions.
type Avis struct {
	Action  string `json:"action"`
	Motif   string `json:"motif"`
	Branche int    `json:"branche"`
	Ligne   int    `json:"ligne"`
}

func (p *Programme) avis(i int) Avis {
	d := p.decision(i)
	return Avis{d.Action, d.Proposition, i + 1, d.Ligne}
}

// AvisDe vérifie qu’une décision désigne réellement une branche de cette politique.
func (p *Programme) AvisDe(d Decision) (Avis, error) {
	if p != nil && !p.EstWorkflow() && len(p.champs) > 0 {
		for i := 0; i <= len(p.branches); i++ {
			if *p.decision(i) == d {
				return p.avis(i), nil
			}
		}
	}
	return Avis{}, fmt.Errorf("décision étrangère à la règle")
}

// Les indicateurs se cumulent. La catégorie principale sert uniquement à
// ranger les lignes dans un bilan dont le total égale le nombre de dossiers.
type Ecarts struct {
	Action  bool `json:"action"`
	Motif   bool `json:"motif"`
	Branche bool `json:"branche"`
	Ligne   bool `json:"ligne"`
}

func (a Avis) Ecarts(b Avis) Ecarts {
	return Ecarts{a.Action != b.Action, a.Motif != b.Motif, a.Branche != b.Branche, a.Ligne != b.Ligne}
}
func (e Ecarts) Nature() string {
	switch {
	case e.Action:
		return "action"
	case e.Motif:
		return "motif"
	case e.Branche:
		return "branche"
	case e.Ligne:
		return "ligne"
	default:
		return "identique"
	}
}

type Rapprochement struct {
	ID     string `json:"id"`
	Avant  Avis   `json:"avant"`
	Apres  Avis   `json:"apres"`
	Ecarts Ecarts `json:"ecarts"`
	Nature string `json:"nature"`
}

func RapprocherAvis(id string, a, b Avis) Rapprochement {
	ecarts := a.Ecarts(b)
	return Rapprochement{id, a, b, ecarts, ecarts.Nature()}
}

type DescriptionRegle struct {
	Nom       string       `json:"nom"`
	Empreinte string       `json:"empreinte"`
	Schema    []EntreeAvis `json:"schema"`
}
type ComparaisonAvis struct {
	Moteur     string           `json:"moteur"`
	Avant      DescriptionRegle `json:"avant"`
	Apres      DescriptionRegle `json:"apres"`
	Total      int              `json:"total"`
	Categories map[string]int   `json:"categories"`
	Details    []Rapprochement  `json:"details"`
}

// SansAccord retire même les autorisations d'une vue fournie par l'hôte.
func (p *Programme) SansAccord() (*Programme, error) {
	if p == nil || p.EstWorkflow() || len(p.champs) == 0 {
		return nil, fmt.Errorf("règle autonome attendue")
	}
	if len(p.verrous) == 0 {
		return p, nil
	}
	return p.AvecCapacites()
}

// CorrespondanceAvis autorise un changement d’ordre, pas une conversion
// implicite de type, d’unité ni de valeurs possibles.
func CorrespondanceAvis(a, b []EntreeAvis) ([]int, error) {
	if len(a) == 0 || len(a) != len(b) || len(a) > maxEntrees {
		return nil, fmt.Errorf("schéma incompatible")
	}
	perm := make([]int, len(b))
	var vus [maxEntrees]bool
	for i, c := range b {
		k := slices.IndexFunc(a, func(d EntreeAvis) bool { return d.Nom == c.Nom })
		if k < 0 || vus[k] || a[k].Type != c.Type || !slices.Equal(a[k].Choix, c.Choix) {
			return nil, fmt.Errorf("schéma incompatible pour %s", c.Nom)
		}
		vus[k] = true
		perm[i] = k
	}
	return perm, nil
}

// Rapprocher conserve tous les couples, y compris après le 200e changement.
// Aucune opération hôte, aucun droit hérité. Un refus invalide le lot entier.
func (j *LotPrepare) Rapprocher(avant, apres *Programme) (*ComparaisonAvis, error) {
	a, err := avant.SansAccord()
	if err != nil {
		return nil, err
	}
	b, err := apres.SansAccord()
	if err != nil {
		return nil, err
	}
	if !j.compatible(a) {
		return nil, fmt.Errorf("lot incompatible avec la règle d’origine")
	}
	sa, err := a.SchemaAvis()
	if err != nil {
		return nil, err
	}
	sb, err := b.SchemaAvis()
	if err != nil {
		return nil, err
	}
	perm, err := CorrespondanceAvis(sa, sb)
	if err != nil {
		return nil, err
	}
	if len(j.ids) > maxCoutLot/max(1, a.cout+b.cout) {
		return nil, fmt.Errorf("budget de calcul du lot dépassé")
	}
	out := &ComparaisonAvis{Moteur: Version, Avant: DescriptionRegle{a.nom, a.Empreinte(), sa}, Apres: DescriptionRegle{b.nom, b.Empreinte(), sb}, Total: len(j.ids), Categories: map[string]int{"identique": 0, "ligne": 0, "branche": 0, "motif": 0, "action": 0}, Details: make([]Rapprochement, len(j.ids))}
	ctx := contexte(a.calculs || b.calculs)
	if ctx != nil {
		defer ctx.liberer()
	}
	var x, y zone
	largeur := len(perm)
	direct := j.nombres != nil && len(a.directs) > 0 && len(b.directs) > 0 && j.compatible(b)
	for i, id := range j.ids {
		var u, v int
		pos := i * largeur
		if direct {
			ns := j.nombres[pos : pos+largeur]
			u, v = a.surNombres(ns, 0), b.surNombres(ns, 0)
		} else {
			if ctx != nil {
				ctx.utilisees = 0
			}
			if j.nombres != nil {
				for k, n := range j.nombres[pos : pos+largeur] {
					x[k] = valeur{n: n}
				}
			} else {
				copy(x[:], j.valeurs[pos:pos+largeur])
			}
			for k, p := range perm {
				y[k] = x[p]
			}
			if u, err = a.choisir(ctx, x[:]); err != nil {
				return nil, fmt.Errorf("origine, enregistrement %d : %w", i+2, err)
			}
			if v, err = b.choisir(ctx, y[:]); err != nil {
				return nil, fmt.Errorf("simulation, enregistrement %d : %w", i+2, err)
			}
		}
		r := RapprocherAvis(id, a.avis(u), b.avis(v))
		out.Details[i] = r
		out.Categories[r.Nature]++
	}
	return out, nil
}
