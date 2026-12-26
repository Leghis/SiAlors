package classement

import (
	"errors"
	"slices"
	"unicode"
)

// ApprendreFormes ajoute des indices génériques aux fragments lexicaux.
// Le numéro lui-même n'est jamais la clé d'un indice de forme.
func ApprendreFormes(exemples []Exemple) (*Modele, error) {
	return apprendre(exemples, 3, true)
}
func extraire(s string, formes bool, emettre func(string, int)) error {
	vu := false
	if err := decrire(s, func(cle string, poids int) { vu = true; emettre(cle, poids) }); err != nil {
		return err
	}
	if !vu || !formes {
		return nil
	}
	chiffres, capitales, lettres, taille := 0, 0, 0, 0
	sequence := func() {
		switch {
		case chiffres >= 8:
			emettre("F:8+", 16)
		case chiffres >= 4:
			emettre("F:4+", 14)
		case chiffres >= 2:
			emettre("F:2+", 9)
		case chiffres == 1:
			emettre("F:1", 6)
		}
		chiffres = 0
	}
	for _, r := range s {
		taille++
		if unicode.IsDigit(r) {
			chiffres++
			continue
		}
		sequence()
		if unicode.IsLetter(r) {
			lettres++
		}
		if unicode.IsUpper(r) {
			capitales++
		}
		switch {
		case unicode.Is(unicode.Sc, r):
			emettre("F:prix", 15)
		case r == '!' || r == '?' || r == '@' || r == '/' || r == ':':
			emettre("F:"+string(r), 9)
		}
	}
	sequence()
	if lettres >= 6 && capitales*2 > lettres {
		emettre("F:majuscules", 10)
	}
	if taille >= 120 {
		emettre("F:long", 8)
	} else if taille <= 30 {
		emettre("F:court", 8)
	}
	return nil
}

// Orienter applique un seuil distinct à une classe sensible. L'abstention
// reste irréversible et une classe inconnue dans la politique est une erreur.
func (m *Modele) Orienter(s string, seuil int, classe string, minimum int) (Resultat, error) {
	if m == nil || minimum < seuil || minimum > 100 || !slices.Contains(m.noms, classe) {
		return Resultat{}, errors.New("politique de classement invalide")
	}
	r, e := m.Classer(s, seuil)
	if e != nil {
		return Resultat{}, e
	}
	if r.Classe == classe && r.Score < minimum {
		return Resultat{Classe: "inconnu", Score: r.Score}, nil
	}
	return r, nil
}
