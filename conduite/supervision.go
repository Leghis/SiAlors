package conduite

import (
	"encoding/json"
	"sialors/intelligence"
	"sialors/moteur"
	"slices"
	"time"
)

// PolitiqueIA appartient à l'application. Le second avis provient d'un autre
// programme local. Durée en secondes, au maximum quinze minutes.
type PolitiqueIA struct {
	Second            *moteur.Programme
	Sources           [2]string // empreintes des fichiers, si l’hôte fournit les sources
	Version, Capacite string
	Minimum, Validite int64
}

// RecuIA ne contient ni texte libre du demandeur, ni secret, ni droit réutilisable.
type RecuIA struct {
	Moteur    string                `json:"moteur"`
	Politique string                `json:"politique"`
	Agent     string                `json:"agent"`
	Outil     string                `json:"outil,omitempty"`
	Minimum   int64                 `json:"minimum"`
	Validite  int64                 `json:"validite"`
	Local     intelligence.AvisDate `json:"local"`
	Second    intelligence.AvisDate `json:"second"`
	Motif     string                `json:"motif"`
	Relire    bool                  `json:"relire"`
}

// Superviser partage le registre, les visas et la consommation unique de
// Traiter. La politique porte sur une seule délégation et une seule capacité.
func (p *Pilote) Superviser(op string, d Dossier, acteur string, c PolitiqueIA) (Bilan, error) {
	if p == nil || p.p == nil || !c.Second.EstWorkflow() || !identifiant(c.Version) || c.Minimum < 1 || c.Minimum > 100 || c.Validite < 1 || c.Validite > 900 || op == "migrer" || p.p.Empreinte() == c.Second.Empreinte() {
		return Bilan{}, ErrEtat
	}
	if len(c.Sources[0]) > 128 || len(c.Sources[1]) > 128 {
		return Bilan{}, ErrPortee
	}
	if !slices.Equal(p.p.Capacites(), []string{c.Capacite}) || !slices.Equal(c.Second.Capacites(), []string{c.Capacite}) {
		return Bilan{}, ErrPortee
	}
	return p.traiter(op, d, acteur, &c)
}

// sonder s'arrête avant les arguments. Le résultat ne peut pas autoriser
// l'outil, même si la vue fournie par l'appelant possédait déjà des droits.
func sonder(p *moteur.Programme, d Dossier) (moteur.AvisAgent, moteur.Trace, error) {
	var a moteur.AvisAgent
	q, err := p.AvecCapacites()
	if err != nil {
		return a, moteur.Trace{}, err
	}
	_, t, err := q.ExpliquerSousControle(d.Donnees, func(v moteur.AvisAgent) bool { a = v; return false })
	if err != nil {
		return a, t, err
	}
	if a.Agent == "" || t.Tronquee {
		return a, t, ErrPortee
	}
	return a, t, nil
}

func (p *Pilote) preparerIA(d Dossier, c PolitiqueIA) (Bilan, string, error) {
	a, t, err := sonder(p.p, d)
	if err != nil {
		return Bilan{}, "", err
	}
	b, u, err := sonder(c.Second, d)
	if err != nil {
		return Bilan{}, "", err
	}
	if a.Agent != b.Agent || !slices.Equal(a.Classes, b.Classes) {
		return Bilan{}, "", ErrPortee
	}
	// Les versions des deux politiques incluent tous les modules du projet.
	donnees, err := json.Marshal(struct {
		Sources                                     [2]string
		Version, Local, Second, Politique, Capacite string
		Minimum, Validite                           int64
		Dossier                                     Dossier
	}{c.Sources, moteur.Version, t.Empreinte, u.Empreinte, c.Version, c.Capacite, c.Minimum, c.Validite, d})
	if err != nil {
		return Bilan{}, "", ErrIdentite
	}
	ref := p.sceau("supervision", donnees)
	avis := func(v moteur.AvisAgent, version string) intelligence.AvisDate {
		return intelligence.AvisDate{Reference: ref, Politique: c.Version, Version: version, Classe: v.Classe, Score: int64(v.Score), Relire: v.Outil == ""}
	}
	r := RecuIA{Moteur: moteur.Version, Politique: c.Version, Minimum: c.Minimum, Validite: c.Validite, Agent: a.Agent, Local: avis(a, t.Empreinte), Second: avis(b, u.Empreinte)}
	// Les avis sont comparés à l'instant de création. Leur date réelle est
	// conservée dans le reçu et contrôlée à chaque transition sensible.
	z := intelligence.Confronter(intelligence.PolitiqueAvis{
		Reference: ref, Version: c.Version, Local: t.Empreinte, Second: u.Empreinte, Classes: a.Classes, Minimum: c.Minimum, Validite: c.Validite,
	}, r.Local, r.Second)
	r.Motif, r.Relire = z.Motif, z.Relire
	if a.Motif != "" {
		r.Motif = a.Motif
	} else if b.Motif != "" {
		r.Motif = b.Motif
	}
	if !r.Relire && a.Outil != b.Outil {
		r.Motif, r.Relire = "outils différents", true
	}
	res := Bilan{ID: d.ID, Etat: "à relire", Avis: moteur.Decision{Action: "vérifier", Ligne: a.Ligne}, Trace: t, Supervision: &r}
	if !r.Relire {
		res.Capacite = c.Capacite
		res.Etat = "en attente"
		r.Outil = a.Outil
	}
	return res, ref, nil
}

func (s *RecuIA) dater(debut int64) {
	if s != nil {
		s.Local.Emis = time.Unix(0, debut).Unix()
		s.Second.Emis = s.Local.Emis
	}
}
func (s *RecuIA) valable(now time.Time) bool {
	if s == nil {
		return true
	}
	n := now.Unix()
	return s.Local.Emis >= 0 && n >= s.Local.Emis && n-s.Local.Emis < s.Validite && s.Local.Emis == s.Second.Emis
}

func (p *Pilote) reprendreIA(q *moteur.Programme, d Dossier, choix preuve, res Bilan) (moteur.Decision, moteur.Trace, error) {
	r := res.Supervision
	autorisations := 0
	var cause error
	// Une autre délégation, même cachée derrière une étape pure, est suspendue.
	decision, trace, err := q.ExpliquerSousControle(d.Donnees, func(a moteur.AvisAgent) bool {
		switch {
		case autorisations != 0 || r.Relire || a.Ligne != res.Avis.Ligne || a.Agent != r.Agent || a.Outil == "" || a.Outil != r.Outil || a.Classe != r.Local.Classe || int64(a.Score) != r.Local.Score:
			cause = ErrPortee
		case !p.droit(choix.Relecteur, res.Capacite):
			cause = ErrDroit
		case !p.valide(choix.Debut) || !r.valable(p.maintenant()):
			cause = ErrExpire
		default:
			autorisations++
			return true
		}
		return false
	})
	if cause != nil {
		return moteur.Decision{}, trace, cause
	}
	if err != nil {
		return moteur.Decision{}, trace, err
	}
	if autorisations != 1 || trace.Tronquee || decision.Action != "proposer" || q.CapaciteRequise(decision.Ligne) != res.Capacite {
		return moteur.Decision{}, trace, ErrPortee
	}
	return decision, trace, nil
}
