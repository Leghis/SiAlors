package moteur

import (
	"fmt"
	"strings"
	"testing"
	"time"
)

func TestDatesCiviles(t *testing.T) {
	p := compilerTest(t, `entrée livraison : date
entrée limite : date
si livraison > $limite alors vérifier
si livraison entre "2024-02-29" et "2024-03-01" alors proposer "Fenêtre"
si livraison dans ("0001-01-01", "9999-12-31") alors vérifier`)
	for _, test := range [][3]string{
		{"2000-02-29", "2000-03-01", "conserver"},
		{"2024-02-29", "2024-02-29", "proposer"},
		{"2024-03-01", "2024-02-28", "vérifier"},
		{"2024-03-01", "2024-03-01", "proposer"},
		{"0001-01-01", "2024-03-01", "vérifier"},
		{"9999-12-31", "9999-12-31", "vérifier"},
	} {
		d, e := p.Evaluer(map[string]string{"livraison": test[0], "limite": test[1]})
		if e != nil || d.Action != test[2] {
			t.Fatal(test, d, e)
		}
	}
	for _, s := range []string{"0000-01-01", "1900-02-29", "2100-02-29", "2025-04-31", "2025-05-00", " 2025-05-01", "2025-12-01 ", "2025-2-05", "2025-01-03T00:00Z", "9999-13-12", "2025-01-0x", "2025-00-01", "2025/01/01", "-025-01-01"} {
		if b, e := p.Simuler("id,livraison,limite\n1,2000-02-29,2024-03-01\n2," + s + ",2024-03-01"); e == nil || b != nil {
			t.Fatal(s, b, e)
		}
	}
	for _, s := range []string{`d = "2026-02-29"`, `d = 20260101`, `d = "2026-03-04  "`, `d < $t`, `d + d = d`, `d - d = 1`, `d * 2 = d`, `-d = d`, `d entre "2026-02-02" et "2025-02-01"`} {
		if _, e := Compiler("règle r\nentrée d : date\nentrée t : texte\nsi " + s + " alors vérifier\nsinon conserver\nfin"); e == nil {
			t.Fatal(s)
		}
	}
}

func TestAttenteMetier(t *testing.T) {
	src := `règle rebut
 entrée q : entier
 exiger q >= 0 sinon erreur NEGATIF "Minimum zéro"
 exiger q <= 10 sinon erreur MAXIMUM "Maximum dix"
 si 4 / q > 0 alors vérifier
 sinon conserver
fin
exemple "refus"
 avec q = -1
 alors erreur NEGATIF
fin`
	for _, tc := range []struct {
		q, code string
		ok      bool
	}{{"-1", "NEGATIF", true}, {"11", "NEGATIF", false}, {"0", "MAXIMUM", false}, {"1", "NEGATIF", false}, {"20", "MAXIMUM", true}} {
		s := strings.Replace(strings.Replace(src, "q = -1", "q = "+tc.q, 1), "alors erreur NEGATIF", "alors erreur "+tc.code, 1)
		p, e := Compiler(s)
		if e != nil {
			t.Fatal(e)
		}
		r := p.Tester()
		if len(r) != 1 || r[0].OK != tc.ok || tc.ok && (r[0].Erreur != "" || r[0].Obtenu.Proposition != tc.code) {
			t.Fatal(tc, r)
		}
	}
	for _, s := range []string{`erreur AUTRE`, `erreur`, `erreur NEGATIF inattendu`, `erreur "NEGATIF"`} {
		if _, e := Compiler(strings.Replace(src, "alors erreur NEGATIF", "alors "+s, 1)); e == nil {
			t.Fatal(s)
		}
	}
}

func FuzzCalendrier(f *testing.F) {
	for _, s := range []string{"0001-01-01", "2000-02-29", "2024-01-03", "1900-02-29", "9999-12-31", "2026-00-00", ""} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 40 {
			return
		}
		d, e := jourCivil(s)
		ref, err := time.Parse(time.DateOnly, s)
		ok := err == nil && ref.Year() > 0 && ref.Format(time.DateOnly) == s
		if (e == nil) != ok || ok && fmt.Sprintf("%08d", d.n) != strings.ReplaceAll(s, "-", "") {
			t.Fatal(s, d, e, ref, err)
		}
	})
}
