package moteur

import "errors"

var errQuotient = errors.New("division inexacte entre entiers. Utilisez quotient(a, b) pour la partie entière ou a % b pour le reste.")

// MotSource conserve les colonnes Unicode du lecteur commun aux deux modes.
type MotSource struct {
	Mot  string
	Col  int
	Cite bool
}

func LigneSource(s string, n int) ([]MotSource, error) {
	l := ligne{numero: n}
	if err := decouper(&l, s); err != nil {
		return nil, err
	}
	a := make([]MotSource, len(l.mots))
	for i, j := range l.mots {
		a[i] = MotSource{j.texte, j.colonne, j.chaine}
	}
	return a, nil
}
func DecimalExact(s string) (int64, bool) { return decimal(s) }
func CalculExact(op, a, b string) (string, func(int64, int64) (int64, error)) {
	d, f := arithmetique(op, domaine{typeNom: a}, domaine{typeNom: b})
	if f != nil && op == "/" && a == "entier" && b == "entier" {
		return d.typeNom, divisionProgramme
	}
	return d.typeNom, f
}

func divisionProgramme(x, y int64) (int64, error) {
	v, e := division(x, y)
	if e == errPrecision {
		return 0, errQuotient
	}
	return v, e
}
