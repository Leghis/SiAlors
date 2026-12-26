package moteur

import (
	"encoding/csv"
	"fmt"
	"io"
	"slices"
	"strings"
	"testing"
	"unicode/utf8"
)

func FuzzGuillemets(f *testing.F) {
	for _, s := range []string{`"A",B`, `a,"1,2",b`, `"1,2","3,4"`, "a,b\n\"c\",d\r\n", `"incomplet`, `mau"vais`, `"trop"x`, `a,"",b`, `"a""b",c`, `"A",`, `"A","B"`} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 4096 || !utf8.ValidString(s) || !strings.Contains(s, `"`) {
			return
		}
		// Les sauts de ligne au milieu d'un champ et les enregistrements
		// de plus de 33 colonnes ont une politique plus stricte dans SiAlors.
		for ligne := range strings.Lines(s) {
			if strings.Count(ligne, `"`)%2 == 1 || strings.Count(ligne, ",") > maxEntrees {
				return
			}
		}
		r, e := ouvrirCSV(s)
		if e != nil {
			t.Fatal(e)
		}
		std := csv.NewReader(strings.NewReader(strings.TrimPrefix(s, "\ufeff")))
		for {
			a, e1 := r.lire()
			b, e2 := std.Read()
			if (e1 == nil) != (e2 == nil) || (e1 == io.EOF) != (e2 == io.EOF) || e1 == nil && !slices.Equal(a, b) {
				t.Fatalf("%q : %q %v / %q %v", s, a, e1, b, e2)
			}
			if e1 != nil {
				return
			}
		}
	})
}
func FuzzDecodage(f *testing.F) {
	for _, s := range []string{"55 min", "12 h", "-7", "0", "099", "1 j", "a", "texte", "1\tmin", "1\u2007h", "\u202e", "99999", "9999999999999999999999 s", "vrai", " 0 "} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > MaxValeur+4 {
			return
		}
		for _, d := range []domaine{typeDuree, typeBooleen, {typeNom: "choix", valeurs: []string{"texte", "a", "été"}}} {
			v, e := d.decoder(nil, s)
			ref, e2 := d.lire(s)
			if v != ref || (e == nil) != (e2 == nil) {
				t.Fatal(s, v, ref, e, e2)
			}
		}
		if n, ok := petitID(s); ok && (n < 0 || n >= MaxDossiers || fmt.Sprint(n) != s) {
			t.Fatal(s, n)
		}
	})
}
func TestIdentifiantsMixtes(t *testing.T) {
	p := compilerTest(t, "entrée n : entier\nsi n = 1 alors vérifier")
	ids := []string{"1", "01", "0", "000", "99999", "100000", "100001", "00123", "123", "é01", "a", "９", "-1", "9223372036854775808"}
	lot := "id,n\n" + strings.Join(ids, ",1\n") + ",1\n"
	if r, e := p.Simuler(lot); e != nil || r.Total != len(ids) {
		t.Fatal(r, e)
	}
	for _, id := range ids {
		for _, final := range []string{" " + id + " ", `"` + id + `"`, "\t" + id, id + "\u2028"} {
			if r, e := p.Simuler(lot + final + ",1"); e == nil || r != nil {
				t.Fatal(final)
			}
		}
	}
}
func TestBudgetLot(t *testing.T) {
	var s strings.Builder
	s.WriteString("fonction f0(n : entier) : entier = n\n")
	for i := 1; i <= 10; i++ {
		fmt.Fprintf(&s, "fonction f%d(n : entier) : entier = f%d(n)+f%d(n)\n", i, i-1, i-1)
	}
	// La branche est ignorée pendant l’exécution. Le budget doit quand
	// même prévoir une entrée atteignant le pire chemin possible.
	s.WriteString("règle r\nentrée n : entier\nsi n = 1 ou f10(n) = 0 alors vérifier\nsinon conserver\nfin")
	p, e := Compiler(s.String())
	if e != nil {
		t.Fatal(e)
	}
	var lot strings.Builder
	lot.WriteString("id,n\n")
	for i := 0; i < maxCoutLot/p.cout+1; i++ {
		fmt.Fprintf(&lot, "%d,1\n", i)
	}
	if r, e := p.Simuler(lot.String()); e == nil || !strings.Contains(e.Error(), "budget") || r != nil {
		t.Fatal(e)
	}
}
