package programme

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"maps"
	"sialors/moteur"
	"slices"
	"strings"
)

type regleLiee struct {
	programme *moteur.Programme
	champs    []moteur.ChampLie
	cout      int
	empreinte string
	image     Image
}
type appelRegle struct {
	regleLiee
	champsParNom []int
	consigner    bool
}

// Une consignation n’est produite que par une action protégée. Le service
// enregistre la preuve dans la transaction en cours ou annule l’opération.
type Consignation struct {
	Reference string
	Image     Image
	Faits     map[string]string
	Regle     *moteur.Programme
	Decision  moteur.Decision
}

func (p *Programme) ConsigneAvis() bool {
	return slices.ContainsFunc(p.appelsRegles, func(a appelRegle) bool { return a.consigner })
}

func (p *Programme) regleAppelee(n string) (regleLiee, bool, bool) {
	nom, consigner := strings.CutSuffix(n, ".consigner")
	if consigner {
		n = nom + ".decider"
	}
	r, ok := p.regles[n]
	return r, consigner, ok
}

// EmpreinteService identifie le lecteur, le moteur, le corps et toutes les
// dépendances qui ont servi à construire ce service, sans relire ses fichiers.
func (p *Programme) EmpreinteService() string { return p.signatureService }

func (p *Programme) signerService(lecteur string, img Image) {
	b, _ := json.Marshal([]any{moteur.Version, lecteur, img})
	p.signatureService = fmt.Sprintf("%x", sha256.Sum256(b))
}

// EmpreinteRegle conserve l’identité des règles simples de la dev.4.
// Pour un projet, le corps et les modules nommés sont liés dans l’ordre JSON.
func EmpreinteRegle(img Image) string {
	b := []byte(img.Corps)
	if len(img.Modules) > 0 {
		b, _ = json.Marshal(Image{Corps: img.Corps, Modules: img.Modules})
	}
	return fmt.Sprintf("%x", sha256.Sum256(b))
}

func (p *Programme) importerRegle(n string, r *moteur.Programme, img Image) error {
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
	copie := Image{Corps: img.Corps, Modules: maps.Clone(img.Modules)}
	p.regles[n+".decider"] = regleLiee{r, cs, cout, EmpreinteRegle(copie), copie}
	p.champs[n+".Decision"] = []symbole{{nom: "action", t: "texte"}, {nom: "proposition", t: "texte"}, {nom: "ligne", t: "entier"}, {nom: "empreinte", t: "texte"}}
	return nil
}

// La structure d'entrée peut avoir un ordre différent. Ne transmettre ni
// les champs supplémentaires ni l'identité ou les accords de l'application.
func (a *analyse) appelRegle(r regleLiee, vs []int, consigner bool) int {
	n := r.programme.Nom()
	methode := "decider"
	if consigner {
		methode = "consigner"
		if a.f == nil {
			a.err("« %s.consigner » exige une action d’écriture protégée", n)
		}
		action := a.p.act(a.f.nom)
		if action == nil || !action.Ecriture() || action.Role == "" || action.Role == "public" {
			a.err("« %s.consigner » exige une action d’écriture protégée", n)
		}
		if len(vs) != 2 {
			a.err("« %s.consigner » attend les faits et une référence", n)
		}
		a.check(vs[1], "texte")
	} else if len(vs) != 1 {
		a.err("« %s.decider » attend une seule structure", n)
	}
	cs := a.p.champs[a.t(vs[0])]
	if len(cs) != len(r.champs) {
		a.err("« %s.%s » attend une structure de %d champs", n, methode, len(r.champs))
	}
	plan := appelRegle{r, make([]int, len(cs)), consigner}
	for j, c := range r.champs {
		k := slices.IndexFunc(cs, func(s symbole) bool { return c.Nom == s.nom })
		if k < 0 {
			a.err("règle %s · champ %s de type %s attendu · ajoutez ce champ avant l’appel à « %s.%s »", n, c.Nom, c.Type, n, methode)
		}
		if cs[k].t != c.Type {
			a.err("règle %s · champ %s de type %s attendu, reçu %s · vérifiez %s avant l’appel à « %s.%s »", n, c.Nom, c.Type, cs[k].t, a.t(vs[0]), n, methode)
		}
		plan.champsParNom[j] = k
	}
	i := instruction{op: "outil", k: valeur{s: "@décision", n: int64(len(a.p.appelsRegles))}, args: vs}
	a.p.appelsRegles = append(a.p.appelsRegles, plan)
	return a.produit(n+".Decision", i)
}

func (m *machine) decider(j int, v valeur, reference string) valeur {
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
	if a.consigner {
		m.acces++
		if m.acces > 128 || m.op.Effet == nil {
			panic("consignation indisponible")
		}
		faits := make(map[string]string, len(a.champs))
		for i, k := range a.champsParNom {
			c := a.champs[i]
			x := v.p.seq[k]
			if c.Type == "texte" {
				faits[c.Nom] = x.s
			} else {
				faits[c.Nom] = formater(x, c.Type)
			}
			m.reserve(64 + len(faits[c.Nom]))
		}
		envoi := Consignation{reference, Image{Corps: a.image.Corps, Modules: maps.Clone(a.image.Modules)}, faits, a.programme, d}
		if _, err := m.op.Effet("consigner", []any{envoi}); err != nil {
			panic("consignation refusée")
		}
	}
	return m.fiche(nil, d.Action, d.Proposition, d.Ligne, a.empreinte)
}
