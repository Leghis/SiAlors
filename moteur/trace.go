package moteur

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"
	"sync"
)

type Etape struct {
	Type  string `json:"type"`
	Ligne int    `json:"ligne"`
	Etat  string `json:"etat"`
	Nom   string `json:"nom,omitempty"`
}

// Trace ne contient ni identifiant de dossier, ni valeur d'entrée, ni
// message libre de la règle. Les noms de règle et de capacité sont visibles.
type Trace struct {
	Version   string  `json:"version"`
	Regle     string  `json:"regle"`
	Empreinte string  `json:"empreinte"`
	Etapes    []Etape `json:"etapes"`
	Action    string  `json:"action,omitempty"`
	Code      string  `json:"code,omitempty"`
	Tronquee  bool    `json:"tronquee,omitempty"`
}

func (t *Trace) ajouter(typ string, ligne int, etat, nom string) {
	if len(t.Etapes) >= 256 {
		t.Tronquee = true
		return
	}
	t.Etapes = append(t.Etapes, Etape{typ, ligne, etat, nom})
}

// Les sources validées excluent NUL, qui sépare sans ambiguïté les
// composants. L'ordre des modules externes est déterministe.
type sourcesProgramme struct {
	plan        string
	normaliser  sync.Once
	principal   string
	dependances []string
	une         sync.Once
	empreinte   string
}

// L'empreinte dépend uniquement des sources immuables. Chaque vue de
// permissions partage la même origine, aucun dossier ne passe dans ce cache.
func (p *Programme) Empreinte() string {
	if p == nil || p.origine == nil {
		return ""
	}
	o := p.origine
	o.une.Do(func() {
		h := sha256.New()
		h.Write([]byte(o.source()))
		for _, s := range o.dependances {
			h.Write([]byte{0})
			h.Write([]byte(s))
		}
		o.empreinte = hex.EncodeToString(h.Sum(nil))
	})
	return o.empreinte
}
func (p *Programme) Expliquer(m map[string]string) (Decision, Trace, error) {
	return p.expliquer(m, nil)
}

// ExpliquerSousControle donne à l'hôte la possibilité de suspendre chaque
// délégation avant même le calcul de ses arguments. Un filtre ne peut pas
// rétablir un classement refusé, changer d'outil ni octroyer une capacité.
func (p *Programme) ExpliquerSousControle(m map[string]string, filtre FiltreAgent) (Decision, Trace, error) {
	if filtre == nil || !p.EstWorkflow() {
		return Decision{}, Trace{}, fmt.Errorf("workflow et filtre requis")
	}
	return p.expliquer(m, filtre)
}

func (p *Programme) expliquer(m map[string]string, filtre FiltreAgent) (Decision, Trace, error) {
	if p == nil || len(p.champs) == 0 {
		return Decision{}, Trace{}, fmt.Errorf("règle non compilée")
	}
	t := Trace{Version: Version, Regle: p.nom, Empreinte: p.Empreinte(), Etapes: make([]Etape, 0, min(8, 2+len(p.controles)+len(p.locaux)+len(p.branches)))}
	d, err := p.evaluerAvecFiltre(m, &t, filtre)
	if err != nil {
		t.Code = CodeErreur(err)
		return Decision{}, t, err
	}
	t.Action = d.Action
	for _, v := range p.verrous {
		if d.Ligne == v.original.Ligne {
			etat := "refusée"
			if d.Action == "proposer" {
				etat = "accordée"
			}
			t.ajouter("capacité", d.Ligne, etat, v.nom)
		}
	}
	t.ajouter("décision", d.Ligne, d.Action, "")
	return d, t, nil
}

// ExpliquerPremier relit le premier enregistrement d'un lot déjà validé.
// Le bilan de l'atelier reste atomique en cas d'erreur sur une autre ligne.
func (p *Programme) ExpliquerPremier(src string) (Trace, error) {
	r, err := ouvrirCSV(src)
	if err != nil {
		return Trace{}, err
	}
	h, err := r.lire()
	if err != nil || len(h) < 2 {
		return Trace{}, fmt.Errorf("en-tête absent")
	}
	noms := append([]string(nil), h...)
	row, err := r.lire()
	if err != nil {
		return Trace{}, fmt.Errorf("dossier absent")
	}
	m := map[string]string{}
	id := -1
	for i, n := range noms {
		if n == "id" {
			if id >= 0 || strings.TrimSpace(row[i]) == "" || len(strings.TrimSpace(row[i])) > 128 || !valide(row[i]) {
				return Trace{}, fmt.Errorf("identifiant invalide")
			}
			id = i
		} else {
			if _, ok := m[n]; ok {
				return Trace{}, fmt.Errorf("colonne répétée")
			}
			m[n] = row[i]
		}
	}
	if id < 0 {
		return Trace{}, fmt.Errorf("identifiant absent")
	}
	_, t, e := p.Expliquer(m)
	return t, e
}
