package historique

import (
	"fmt"
	"sialors/compilateur"
	"sialors/moteur"
	"sialors/programme"
	"unicode/utf8"
)

// Source ne désigne aucun chemin. Les imports proviennent exclusivement
// du projet fourni par l’appelant, sans élément étranger au calcul.
type Source struct {
	Regle   string            `json:"regle"`
	Modules map[string]string `json:"modules,omitempty"`
}

func (s Source) Compiler() (programme.Image, error) {
	var vide programme.Image
	total := len(s.Regle)
	if total == 0 || total > moteur.MaxSource || !utf8.ValidString(s.Regle) || len(s.Modules) > moteur.MaxModules {
		return vide, fmt.Errorf("règle absente ou hors limites")
	}
	for n, v := range s.Modules {
		total += len(v)
		if !programme.NomLocal(n) || len(n) > 80 || total > moteur.MaxSource || !utf8.ValidString(v) {
			return vide, fmt.Errorf("module de règle invalide")
		}
	}
	c, e := programme.Lier(programme.Image{Corps: compilateur.Amorce2()})
	if e != nil {
		return vide, e
	}
	img, e := c.TraduireDecision(s.Regle, func(n string) (string, error) {
		v, ok := s.Modules[n]
		if !ok {
			return "", fmt.Errorf("module absent %s", n)
		}
		return v, nil
	})
	if e != nil {
		return vide, e
	}
	if len(img.Modules) != len(s.Modules) {
		return vide, fmt.Errorf("module sans lien avec la règle")
	}
	return img, nil
}

func (s Source) Candidate() (*Candidate, error) {
	img, e := s.Compiler()
	if e != nil {
		return nil, e
	}
	return Proposer(img)
}
