package historique

import (
	"fmt"
	"sialors/programme"
	"time"
)

// L'atelier n'ouvre aucune base. Chaque preuve reproduit le format du service
// en mémoire, avec un titulaire, des faits et une date entièrement fictifs.
type Dossier struct {
	ID    string            `json:"id"`
	Faits map[string]string `json:"faits"`
}
type Atelier struct {
	nom      string
	instant  time.Time
	ordre    []string
	archives map[string]Archive
}

func OuvrirAtelier(s Source, dossiers []Dossier) (*Atelier, error) {
	if len(dossiers) == 0 || len(dossiers) > 32 {
		return nil, fmt.Errorf("choisissez de 1 à 32 dossiers")
	}
	img, e := s.Compiler()
	if e != nil {
		return nil, e
	}
	orig, e := Proposer(img)
	if e != nil {
		return nil, e
	}
	a := &Atelier{nom: orig.p.Nom(), instant: time.Date(2026, 12, 26, 10, 0, 0, 0, time.UTC), archives: map[string]Archive{}}
	for _, d := range dossiers {
		if _, ok := a.archives[d.ID]; ok || !programme.NomLocal(d.ID) || len(d.ID) > 64 {
			return nil, fmt.Errorf("référence invalide ou répétée")
		}
		decision, e := orig.p.Evaluer(d.Faits)
		if e != nil {
			return nil, e
		}
		c := programme.Consignation{Reference: d.ID, Regle: orig.p, Decision: decision, Faits: d.Faits, Image: img}
		_, piece, e := Conserver("atelier", "exemple", c, a.instant, 90)
		if e != nil {
			return nil, e
		}
		a.archives[d.ID] = piece
		a.ordre = append(a.ordre, d.ID)
	}
	return a, nil
}

func (a *Atelier) Examiner(op string, s Source, masquerFaits bool) ([]Rapport, error) {
	if a == nil || len(a.ordre) == 0 {
		return nil, fmt.Errorf("ouvrez les reçus avant de continuer")
	}
	var c *Candidate
	if op == "simuler" {
		var e error
		c, e = s.Candidate()
		if e != nil {
			return nil, e
		}
	} else if op != "relire" && op != "recalculer" {
		return nil, fmt.Errorf("opération de lecture inconnue")
	}
	var l Lecteur
	rapports := make([]Rapport, len(a.ordre))
	for i, id := range a.ordre {
		copie := a.archives[id]
		if masquerFaits {
			copie.Faits = ""
		}
		var e error
		if op == "relire" {
			rapports[i], e = copie.Relire("atelier", a.nom, id, a.instant)
		} else {
			rapports[i], e = l.Analyser(copie, "atelier", a.nom, id, a.instant, c)
		}
		if e != nil {
			return nil, e
		}
	}
	return rapports, nil
}
