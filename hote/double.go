package hote

import (
	"errors"
	"maps"
	"sialors/moteur"
	"strings"
	"time"
)

var (
	ErrRelecteur = errors.New("relecteur distinct et habilité requis")
	ErrIncomplet = errors.New("deux validations distinctes requises")
)

// Habilitation consulte les droits actuels dans l'application. Les identifiants
// doivent être canoniques, stables et déjà authentifiés par celle-ci.
type Habilitation func(relecteur, capacite string) bool
type double struct {
	accord    Accord
	habilite  Habilitation
	personnes [2]string
	nb        int
}

// DoubleAccord partage sa consommation et ses deux validations entre copies.
type DoubleAccord struct{ etat *double }

func OuvrirDouble(p *moteur.Programme, d Demande, duree time.Duration, habilite Habilitation) (DoubleAccord, error) {
	if habilite == nil {
		return DoubleAccord{}, ErrDemande
	}
	a, e := Approuver(p, d, duree)
	if e != nil {
		return DoubleAccord{}, e
	}
	return DoubleAccord{&double{accord: a, habilite: habilite}}, nil
}
func (a DoubleAccord) Revoquer() {
	if a.etat != nil {
		a.etat.accord.Revoquer()
	}
}

// Valider reçoit la version examinée par la personne. Une divergence avec
// la demande initiale invalide immédiatement le circuit.
func (a DoubleAccord) Valider(p *moteur.Programme, d Demande, qui string) error {
	if a.etat == nil {
		return ErrUtilise
	}
	c := a.etat
	if !identifiant(qui) || qui == d.Sujet {
		return ErrRelecteur
	}
	s := c.accord.etat
	s.mu.Lock()
	if e := s.verifier(p, d); e != nil {
		s.mu.Unlock()
		return e
	}
	s.mu.Unlock()
	if !c.habilite(qui, d.Capacite) {
		return ErrRelecteur
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if e := s.verifier(p, d); e != nil {
		return e
	}
	if c.nb >= 2 || c.personnes[0] == qui {
		return ErrRelecteur
	}
	c.personnes[c.nb] = strings.Clone(qui)
	c.nb++
	return nil
}

// Utiliser réclame les deux visas avant de lancer la consommation unique.
// Une nouvelle vérification des droits est exécutée hors verrou.
func (a DoubleAccord) Utiliser(p *moteur.Programme, d Demande) (moteur.Decision, error) {
	refus := moteur.Decision{Action: "vérifier"}
	if a.etat == nil {
		return refus, ErrUtilise
	}
	c := a.etat
	s := c.accord.etat
	s.mu.Lock()
	if e := s.verifier(p, d); e != nil {
		s.mu.Unlock()
		return refus, e
	}
	if c.nb != 2 {
		s.mu.Unlock()
		return refus, ErrIncomplet
	}
	personnes := c.personnes
	s.mu.Unlock()
	for _, qui := range personnes {
		if !c.habilite(qui, d.Capacite) {
			a.Revoquer()
			return refus, ErrRevoque
		}
	}
	return c.accord.Utiliser(p, d)
}

// L'appelant tient le verrou. Comparer les champs et la version exacte.
// Une erreur de portée ou de durée est irréversible pour les deux modes.
func (s *etat) verifier(p *moteur.Programme, d Demande) error {
	if s.fin != nil {
		return s.fin
	}
	ref := s.demande
	if p == nil || d.Sujet != ref.Sujet || d.Revision != ref.Revision || d.Capacite != ref.Capacite || !maps.Equal(ref.Donnees, d.Donnees) || p.Empreinte() != s.empreinte {
		s.fermer(ErrUtilise)
		return ErrModification
	}
	now := s.instant()
	if !now.Before(s.limite) || !now.Round(0).Before(s.limite.Round(0)) {
		s.fermer(ErrUtilise)
		return ErrExpire
	}
	return nil
}
