package moteur

import (
	"fmt"
	"math"
	"math/big"
	"regexp"
	"strings"
	"testing"
)

func compilerTest(t testing.TB, corps string) *Programme {
	t.Helper()
	p, err := Compiler("règle décision\n" + corps + "\nsinon conserver\nfin")
	if err != nil {
		t.Fatal(err)
	}
	return p
}

func TestDecimaux(t *testing.T) {
	for s, attendu := range map[string]int64{"0": 0, "-0.000": 0, "0001.2": 1200000, "-0.000001": -1,
		"9223372036854.775807": math.MaxInt64, "-9223372036854.775808": math.MinInt64} {
		if n, ok := decimal(s); !ok || n != attendu {
			t.Errorf("%s donne %d, %v", s, n, ok)
		}
	}
	p := compilerTest(t, "entrée n : décimal\nsi n entre -0.000001 et 1.23 alors vérifier")
	for _, s := range []string{"", ".", "-", "-.2", "1.", ".1", "1.1.2", "1e2", "NaN", "inf", "+1", "1,2", "1.0000000", "9223372036854.775808", "-9223372036854.775809", "9223372036855", strings.Repeat("9", 1000)} {
		if _, err := p.Evaluer(map[string]string{"n": s}); err == nil {
			t.Error(s)
		}
		if _, err := Compiler("règle r\nentrée n : décimal\nsi n = " + s + " alors vérifier\nsinon conserver\nfin"); err == nil {
			t.Error(s)
		}
	}
	b, err := p.Simuler("id,n\n1,-0.000001\n2,01.230000\n3,1.230001\n4,-0.000002\n5,0\n")
	if err != nil || b.Decisions["vérifier"] != 3 {
		t.Fatal(b, err)
	}
}

func FuzzDecimal(f *testing.F) {
	syntaxe := regexp.MustCompile(`^-?[0-9]+(\.[0-9]{1,6})?$`)
	for _, s := range []string{"", "-0.3", "01.200000", "9223372036854.775807", "-9223372036854.775808", "1.0000000", "9999999999999"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > MaxValeur {
			return
		}
		n, ok := decimal(s)
		if !syntaxe.MatchString(s) {
			if ok {
				t.Fatalf("syntaxe acceptée %q", s)
			}
			return
		}
		r, lisible := new(big.Rat).SetString(s)
		if !lisible {
			t.Fatal(s)
		}
		r.Mul(r, big.NewRat(1000000, 1))
		if ok != r.Num().IsInt64() || ok && n != r.Num().Int64() {
			t.Fatalf("résultat inattendu %q %v %v", s, n, ok)
		}
	})
}

func TestComparaisonChamps(t *testing.T) {
	for _, c := range []struct{ typeNom, a, b, ops string }{
		{"entier", "-1", "0", "< <= !="}, {"décimal", "0.1", "0.100000", "= <= >="}, {"durée", "1 j", "23 h", "> >= !="},
		{"choix(bleu, vert)", "bleu", "vert", "!="}, {"texte", "été", "été", "="}, {"booléen", "vrai", "faux", "!="},
	} {
		for _, op := range []string{"=", "!=", "<", "<=", ">", ">="} {
			if !((domaine{typeNom: c.typeNom}).ordonne()) && op != "=" && op != "!=" {
				continue
			}
			p := compilerTest(t, fmt.Sprintf("entrée a : %[1]s\nentrée b : %[1]s\nsi a %[2]s $b alors vérifier", c.typeNom, op))
			d, e := p.Evaluer(map[string]string{"a": c.a, "b": c.b})
			if e != nil || (d.Action == "vérifier") != strings.Contains(" "+c.ops+" ", " "+op+" ") {
				t.Fatalf("%v %v %v %v", c, op, d, e)
			}
		}
	}
	p := compilerTest(t, `entrée entre : entier
entrée dans : choix(vert, jaune, rouge)
entrée actif : booléen
soit admis = entre entre 1 et 6 et non dans dans (jaune, rouge)
si admis = $actif et entre dans (2, 3, 4, 5, 6) alors vérifier`)
	b, e := p.Simuler("id,entre,dans,actif\n1,3,vert,vrai\n2,2,jaune,vrai\n3,1,vert,vrai\n4,6,rouge,faux\n")
	if e != nil || b.Decisions["vérifier"] != 2 {
		t.Fatal(b, e)
	}
}

func TestRejetsExpressions(t *testing.T) {
	debut := `règle prix
entrée n : entier
entrée x : décimal
entrée f : durée
entrée s : texte
entrée a : choix(web, agence)
entrée b : choix(agence, web)
si `
	for _, c := range []string{"x = $n", "n = $absent", "n = $", "a = $b", "s < $s", "x entre 0 et -1", "x entre 1 ou 2", "s entre 1 et 2", "x entre 1 et", "s dans ()", "s dans (1)", "x dans (1.2,1.200)", "f dans (1 h,60 min)", "a dans (absent)", "n dans (1,)", "x dans (1", "x dans 2", "n = 2.1", "n dans (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32)"} {
		_, err := Compiler(debut + c + " alors vérifier\nsinon conserver\nfin")
		if err == nil || !strings.Contains(err.Error(), "ligne 8, colonne") {
			t.Errorf("%s : %v", c, err)
		}
	}
}
