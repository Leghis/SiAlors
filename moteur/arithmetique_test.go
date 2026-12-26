package moteur

import (
	"math"
	"math/big"
	"strings"
	"testing"
)

func TestCalculs(t *testing.T) {
	for _, exp := range []string{
		"n+3*4 = 14", "(n + 3) * 4 = 20", "n-1 = 1", "n--1 = 3", "-n = -2", "-5 % 2 = -1", "20 / 2 / 2 = 5",
		"1.50 * 2.25 = 3.375", "n * 1.25 = 2.5", "1.50 * n = 3.00", "4.00 / n = 2", "3.0 / 2.0 = 1.50",
		"0.1 + 0.2 = 0.3", "9223372036854.775807 * 1.0 = 9223372036854.775807",
		"-9223372036854775808 / 1 = -9223372036854775808",
		"1 h + 30 min = 90 min", "1 h - 2 min = 58 min", "2 h / 30 min = 4", "1 h / n = 30 min", "n * 3 min = 360 s",
		"non (faux et 1 / 0 = 1)", "vrai ou 1 % 0 = 1", "n=2 et non n=3 ou n=0",
	} {
		p := compilerTest(t, "entrée n : entier\nsoit ok = "+exp+"\nsi ok alors vérifier")
		d, e := p.Evaluer(map[string]string{"n": "2"})
		if e != nil || d.Action != "vérifier" {
			t.Fatalf("%s %v %v", exp, d, e)
		}
	}
	for _, exp := range []string{
		"9223372036854775807+1", "-9223372036854775808-1", "-(-9223372036854775808)", "-9223372036854775808 / -1",
		"9223372036854775807 * 2", "1/0", "100%0", "1/3", "1.00/3.0", "1.00/0", "0.000001 * 0.1",
		"1 min - 2 min", "1 h * -2", "1 min / -1", "1 s / 2", "9223372036854.775807 / 0.000001",
	} {
		p := compilerTest(t, "entrée n : entier\nsoit resultat = "+exp+"\nsi n = 2 alors vérifier")
		d, e := p.Evaluer(map[string]string{"n": "2"})
		if e == nil || d != (Decision{}) || !strings.Contains(e.Error(), "ligne 3, colonne") {
			t.Fatalf("%s %v %v", exp, d, e)
		}
	}
}
func TestEchecCalcul(t *testing.T) {
	src := `fonction moitié(n : entier) : entier = n / 2
règle controle
entrée n : entier
si moitié(n) > 1 alors vérifier
sinon conserver
fin
exemple "Impair"
avec n = 3
alors conserver
fin`
	p, e := Compiler(src)
	if e != nil {
		t.Fatal(e)
	}
	x := p.Tester()[0]
	if x.OK || !strings.Contains(x.Erreur, "ligne 1") || x.Obtenu != (Decision{}) {
		t.Fatal(x)
	}
	autre := compilerTest(t, "entrée n : entier\nsi n > 0 alors vérifier")
	csv := "id,n\n1,4\n2,3\n"
	for _, m := range []func() (*Bilan, error){
		func() (*Bilan, error) { return p.Simuler(csv) },
		func() (*Bilan, error) { return p.Comparer(autre, csv) },
		func() (*Bilan, error) { return autre.ComparerTout(p, csv) },
	} {
		b, e := m()
		if b != nil || e == nil || !strings.Contains(e.Error(), "enregistrement 3") {
			t.Fatal(b, e)
		}
	}
}

// Référence indépendante avec des entiers à précision arbitraire.
func FuzzArithmetique(f *testing.F) {
	for _, p := range [][3]int64{{math.MinInt64, -1, 1}, {math.MinInt64, 1, 1}, {math.MaxInt64, echelle, echelle}, {1, -2, 0}, {3, 5, 7}, {2, 3, 2}} {
		f.Add(p[0], p[1], p[2])
	}
	f.Fuzz(func(t *testing.T, a, b, d int64) {
		A, B := big.NewInt(a), big.NewInt(b)
		verifier := func(n int64, e error, w *big.Int) {
			if w.IsInt64() != (e == nil) || e == nil && n != w.Int64() {
				t.Fatalf("%d %d %d : %d %v attendu %v", a, b, d, n, e, w)
			}
		}
		n, e := addition(a, b)
		verifier(n, e, new(big.Int).Add(A, B))
		n, e = soustraction(a, b)
		verifier(n, e, new(big.Int).Sub(A, B))
		n, e = produitExact(a, b, d)
		if d == 0 {
			if e != errZero {
				t.Fatal(e)
			}
			return
		}
		q, r := new(big.Int).QuoRem(new(big.Int).Mul(A, B), big.NewInt(d), new(big.Int))
		if r.Sign() != 0 {
			if e == nil {
				t.Fatal("arrondi silencieux")
			}
			return
		}
		verifier(n, e, q)
	})
}
