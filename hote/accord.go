// Package hote fournit un accord à usage unique en mémoire. L'application
// appelante authentifie le sujet, vérifie son droit et choisit une règle de
// confiance. L'accord ne valide jamais une identité et ne produit aucun effet.
package hote

import (
	"errors"
	"sialors/moteur"
	"strings"
	"sync"
	"time"
)

const DureeMax = 15 * time.Minute

var (
	ErrDemande      = errors.New("demande d’accord invalide")
	ErrInapplicable = errors.New("aucune proposition ne requiert ce droit sur ce dossier")
	ErrUtilise      = errors.New("accord absent ou déjà utilisé")
	ErrRevoque      = errors.New("accord révoqué")
	ErrExpire       = errors.New("accord expiré")
	ErrModification = errors.New("demande modifiée, nouvel accord requis")
)

// Demande contient les données de la décision et la révision immuable du
// document complet. Le sujet et la révision viennent du système de confiance.
type Demande struct {
	Sujet, Revision, Capacite string
	Donnees                   map[string]string
}

// Accord est une poignée opaque. Une copie partage le même état de consommation.
type Accord struct{ etat *etat }
type etat struct {
	mu        sync.Mutex
	fin       error
	limite    time.Time
	instant   func() time.Time
	empreinte string
	demande   Demande
	decision  moteur.Decision
}

func identifiant(s string) bool {
	if len(s) < 1 || len(s) > 128 {
		return false
	}
	for i := 0; i < len(s); i++ {
		c := s[i]
		if c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9' || c == '_' || c == '-' || c == '.' || c == ':' {
			continue
		}
		return false
	}
	return true
}

// Approuver exige une proposition effectivement atteinte avec ce droit seul.
// Les droits déjà attribués à p sont remplacés. Les commentaires et les
// modules font partie de l'empreinte. L'hôte doit limiter les accords en vol.
func Approuver(p *moteur.Programme, d Demande, duree time.Duration) (Accord, error) {
	return approuver(p, d, duree, time.Now)
}
func approuver(p *moteur.Programme, d Demande, duree time.Duration, maintenant func() time.Time) (Accord, error) {
	if p == nil || duree <= 0 || duree > DureeMax || !identifiant(d.Sujet) || !identifiant(d.Revision) || d.Capacite == "" || len(d.Capacite) > 80 {
		return Accord{}, ErrDemande
	}
	q, err := p.AvecCapacites(d.Capacite)
	if err != nil {
		return Accord{}, ErrDemande
	}
	decision, trace, err := q.Expliquer(d.Donnees)
	if err != nil {
		return Accord{}, err
	}
	valide := false
	for _, e := range trace.Etapes {
		if e.Type == "capacité" && e.Etat == "accordée" && e.Nom == d.Capacite && e.Ligne == decision.Ligne {
			valide = true
		}
	}
	if !valide || trace.Tronquee || decision.Action != "proposer" {
		return Accord{}, ErrInapplicable
	}
	// Détacher chaque valeur bornée, même si elle pointe dans un très grand CSV.
	copie := Demande{strings.Clone(d.Sujet), strings.Clone(d.Revision), strings.Clone(d.Capacite), make(map[string]string, len(d.Donnees))}
	for k, v := range d.Donnees {
		copie.Donnees[strings.Clone(k)] = strings.Clone(v)
	}
	return Accord{&etat{limite: maintenant().Add(duree), instant: maintenant, empreinte: trace.Empreinte, demande: copie, decision: decision}}, nil
}

// fermer libère tous les faits conservés. L'appelant tient le verrou.
func (s *etat) fermer(err error) {
	s.fin = err
	s.demande = Demande{}
	s.decision = moteur.Decision{}
	s.empreinte = ""
}

// Revoquer rend l'accord inutilisable. Un accord utilisé le reste.
func (a Accord) Revoquer() {
	s := a.etat
	if s == nil {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.fin == nil {
		s.fermer(ErrRevoque)
	}
}

// Utiliser renvoie une seule fois la proposition examinée. Tout écart,
// y compris une donnée textuellement différente, consomme l’accord.
// L'hôte doit encore contrôler ses propres droits au moment de l'action.
func (a Accord) Utiliser(p *moteur.Programme, d Demande) (moteur.Decision, error) {
	refus := moteur.Decision{Action: "vérifier"}
	s := a.etat
	if s == nil {
		return refus, ErrUtilise
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if e := s.verifier(p, d); e != nil {
		return refus, e
	}
	defer s.fermer(ErrUtilise)
	return s.decision, nil
}
