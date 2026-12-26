package moteur

import (
	"math"
	"testing"
)

func TestTempsV2(t *testing.T) {
	for _, c := range []struct {
		typ, v string
		n      int64
	}{{"date", "0001-01-01", 10101}, {"date", "9999-12-31", 99991231}, {"date", "2000-02-29", 20000229}, {"durée", "2 j", 172800}, {"durée", "0s", 0}, {"durée", "7 min", 420}, {"durée", "1h", 3600}, {"durée", "9223372036854775807 s", math.MaxInt64}} {
		n, ok := LireTemps(c.typ, c.v)
		if !ok || n != c.n {
			t.Fatal(c, n)
		}
		texte, ok := EcrireTemps(c.typ, n)
		if !ok {
			t.Fatal(n)
		}
		if m, ok := LireTemps(c.typ, texte); !ok || m != n {
			t.Fatal(texte)
		}
	}
	for _, s := range []string{"", "1900-02-29", "0000-01-01", "2028-02-30", "2028-2-29", "2028-02-29 ", "2028-02-29T10:00:00Z", "-1 s", "1.5 h", "1", "1 m", "1\u00a0j", " 1 h", "2h ", "+0 h", "9223372036854775808 s", "9223372036854775807 min"} {
		for _, typ := range []string{"date", "durée"} {
			if _, ok := LireTemps(typ, s); ok {
				t.Fatal(typ, s)
			}
		}
	}
	if _, e := AjouterJours(99991231, 1); e == nil {
		t.Fatal("lendemain hors limite")
	}
	if _, e := AjouterJours(10101, -1); e == nil {
		t.Fatal("veille hors limite")
	}
	if n, e := JoursEntre(10101, 99991231); e != nil || n != 3652058 {
		t.Fatal(n, e)
	}
	if _, e := JoursEntre(20260229, 20260301); e == nil {
		t.Fatal("jour fictif")
	}
}
func FuzzTempsV2(f *testing.F) {
	for _, s := range []string{"2000-02-29", "29 j", "0 min", "1900-02-29", "9223372036854775807 s"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		for _, typ := range []string{"date", "durée"} {
			n, ok := LireTemps(typ, s)
			if !ok {
				continue
			}
			texte, ok := EcrireTemps(typ, n)
			if !ok {
				t.Fatal(s, n)
			}
			if m, ok := LireTemps(typ, texte); !ok || m != n {
				t.Fatal(n, texte)
			}
		}
	})
}
