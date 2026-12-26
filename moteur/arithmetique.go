package moteur

import (
	"errors"
	"math"
	"math/bits"
)

var (
	errLimite    = errors.New("dépassement de capacité sur 64 bits")
	errZero      = errors.New("division par zéro")
	errPrecision = errors.New("résultat inexact pour ce type, aucun arrondi effectué")
	errDuree     = errors.New("une durée ne peut pas être négative")
)

func magnitude(n int64) uint64 {
	if n < 0 {
		return uint64(-(n + 1)) + 1
	}
	return uint64(n)
}

// Calculer a*b/diviseur sans perdre de précision dans l'intermédiaire.
// Div64 exige un diviseur non nul strictement supérieur au mot haut.
func produitExact(a, b, diviseur int64) (int64, error) {
	if diviseur == 0 {
		return 0, errZero
	}
	negatif := ((a < 0) != (b < 0)) != (diviseur < 0)
	hi, lo := bits.Mul64(magnitude(a), magnitude(b))
	d := magnitude(diviseur)
	if hi >= d {
		return 0, errLimite
	}
	q := lo
	if d != 1 {
		var reste uint64
		q, reste = bits.Div64(hi, lo, d)
		if reste != 0 {
			return 0, errPrecision
		}
	}
	if negatif && q == 1<<63 {
		return math.MinInt64, nil
	}
	if q > math.MaxInt64 {
		return 0, errLimite
	}
	if negatif {
		return -int64(q), nil
	}
	return int64(q), nil
}

type operation func(a, b int64) (int64, error)

func addition(a, b int64) (int64, error) {
	v := a + b
	if (a^v)&(b^v) < 0 {
		return 0, errLimite
	}
	return v, nil
}
func soustraction(a, b int64) (int64, error) {
	v := a - b
	if (a^b)&(a^v) < 0 {
		return 0, errLimite
	}
	return v, nil
}
func multiplication(a, b int64) (int64, error) {
	// Le produit de deux entiers signés sur 32 bits tient sur 64 bits.
	// Les grandes valeurs passent par la vérification sur 128 bits.
	if a == int64(int32(a)) && b == int64(int32(b)) {
		return a * b, nil
	}
	return produitExact(a, b, 1)
}
func division(a, b int64) (int64, error) {
	if b == 0 {
		return 0, errZero
	}
	if b == -1 && a == math.MinInt64 {
		return 0, errLimite
	}
	if a%b != 0 {
		return 0, errPrecision
	}
	return a / b, nil
}
func multDecimal(a, b int64) (int64, error) { return produitExact(a, b, echelle) }
func divDecimal(a, b int64) (int64, error)  { return produitExact(a, echelle, b) }
func reste(a, b int64) (int64, error) {
	if b == 0 {
		return 0, errZero
	}
	return a % b, nil
}

// Une opération est choisie à la compilation. Le seul facteur sans
// dimension d'une durée est un entier.
func arithmetique(op string, a, b domaine) (domaine, operation) {
	if !a.ordonne() || !b.ordonne() {
		return domaine{}, nil
	}
	switch op {
	case "+", "-":
		if a.identique(b) {
			if op == "+" {
				return a, addition
			}
			if a.typeNom == "durée" {
				return a, func(x, y int64) (int64, error) {
					if x < y {
						return 0, errDuree
					}
					return x - y, nil
				}
			}
			return a, soustraction
		}
	case "*":
		if a.typeNom == "décimal" && b.typeNom == "décimal" {
			return a, multDecimal
		}
		if a.typeNom == "entier" || b.typeNom == "entier" {
			d := a
			if a.typeNom == "entier" {
				d = b
			}
			if d.typeNom == "durée" {
				return d, borneDuree(multiplication)
			}
			return d, multiplication
		}
	case "/":
		if a.typeNom == "décimal" && b.typeNom == "décimal" {
			return a, divDecimal
		}
		if b.typeNom == "entier" {
			if a.typeNom == "durée" {
				return a, borneDuree(division)
			}
			return a, division
		}
		if a.typeNom == "durée" && b.typeNom == "durée" {
			return typeEntier, division
		}
	case "%":
		if a.typeNom == "entier" && b.typeNom == "entier" {
			return a, reste
		}
	}
	return domaine{}, nil
}

func borneDuree(f operation) operation {
	return func(x, y int64) (int64, error) {
		v, err := f(x, y)
		if err == nil && v < 0 {
			return 0, errDuree
		}
		return v, err
	}
}
