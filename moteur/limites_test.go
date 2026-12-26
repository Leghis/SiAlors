package moteur

import (
	"fmt"
	"strings"
	"sync"
	"testing"
)

func TestTypeEtImbrication(t *testing.T) {
	src := `# Un texte peut contenir une virgule, des guillemets et le symbole #
règle tri
entrée x : texte
entrée a : booléen
entrée b : booléen
entrée n : entier
soit seuil = n >= -2 et n < 10
soit accord = a ou b et seuil
si non (accord ou n = 12) alors vérifier
si x = "a, # \"hello\"" alors proposer "Test"
sinon conserver
fin
exemple "A prioritaire"
avec x = "a, # \"hello\"", n = 22, a = vrai, b = faux
alors proposer "Test"
fin
exemple "Cas du douze"
avec x = "z", n = 12, a = faux, b = faux
alors conserver
fin
exemple "Borne incluse"
avec x = "z", n = -2, a = faux, b = vrai
alors conserver
fin
exemple "Borne exclue"
avec x = "z", n = 10, a = faux, b = vrai
alors vérifier
fin`
	p, e := Compiler(src)
	if e != nil {
		t.Fatal(e)
	}
	for _, x := range p.Tester() {
		if !x.OK {
			t.Fatal(x)
		}
	}
	r, e := p.Simuler("id,x,n,b,a\r\nx1,\"a, # \"\"hello\"\"\",22,faux,vrai\r\n")
	if e != nil || r.Details[0].Apres.Proposition != "Test" {
		t.Fatal(e)
	}
}
func TestErreurSource(t *testing.T) {
	base := charger(t, "support/apres.sialors")
	for _, pair := range [][2]string{
		{">= 2 h", ">= 2"}, {">= 2 h", ">= -2 h"}, {">= 2 h", ">= 9999999999999999999 j"}, {"si attente", "si inconnu"}, {"si attente", "si " + strings.Repeat("non ", 30) + "attente"}, {"entrée attente", "entrée réponse"}, {"entrée attente", "entrée id"}, {"réponse = humaine", "réponse = absent"}, {"réponse = humaine", "réponse > humaine"}, {"sinon conserver", "sinon faire"}, {"sinon conserver", ""}, {"fin", "fin x"}, {"automatique, humaine", "automatique, automatique"}, {"1 h\"", "2 h\""}, {"réponse = automatique, attente", "réponse = automatique, réponse"}, {"alors conserver", "alors proposer \"\""}, {"règle", "\u202erègle"}, {"vérifier", "vérifier extra"}, {"automatique, attente", "inconnue, autre"}, {"priorité", "main()"}, {"choix", "inconnu"},
	} {
		mod := strings.Replace(base, pair[0], pair[1], 1)
		if _, e := Compiler(mod); e == nil || !strings.Contains(e.Error(), "ligne") {
			t.Errorf("rejet attendu pour %q : %v", pair, e)
		}
	}
	for _, invalid := range []string{"", strings.Repeat("x", MaxSource+1), string([]byte{0xff}), "règle essai\n" + strings.Repeat("a", MaxLigne+1), "règle \"x\\", "règle x\n#\x00"} {
		if _, e := Compiler(invalid); e == nil {
			t.Fatal("source incorrecte acceptée")
		}
	}
}
func TestEntrees(t *testing.T) {
	p := programme(t, "support/apres.sialors")
	for _, v := range []map[string]string{nil, {"réponse": "x", "attente": "1 h"}, {"réponse": "automatique", "attente": "-1 h"}, {"réponse": "humaine", "attente": "2562047788015216 h"}, {"réponse": "inconnue", "attente": "j"}, {"réponse": "automatique", "attente": "1 h", "extra": "a"}} {
		if _, e := p.Evaluer(v); e == nil {
			t.Fatal(v)
		}
	}
	for _, csv := range []string{"", "id,réponse,attente\n", "réponse,attente\nautomatique,2 h", "id,attente,attente\na,2 h,2 h", "id,réponse,attente\n,aucune,2 h", "id,réponse,attente\na,aucune,1 h\na,aucune,1 h", "id,réponse,attente\n1,automatique,2 h\n2,aucune,2", "id,réponse,attente\n1,aucune,1 h,x", strings.Repeat(",", 65537)} {
		if r, e := p.Simuler(csv); r != nil || e == nil {
			t.Fatal("lot invalide accepté")
		}
	}
	a := programme(t, "ia/regle.sialors")
	r, e := a.Evaluer(map[string]string{"inventaire": "connu", "pièces_jointes": "-1"})
	if e != nil || r.Action != "vérifier" {
		t.Fatal(e, r)
	}
}
func TestLotEtAccesConcurrents(t *testing.T) {
	p := programme(t, "support/apres.sialors")
	lot := dossiers(201)
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			s, e := p.Simuler(lot)
			if e != nil || len(s.Details) != 200 || !s.Tronque || s.Total != 201 {
				t.Errorf("lot: %v", e)
			}
			c, e := p.Comparer(p, lot)
			if e != nil || c.Changements != 0 || c.Total != 201 {
				t.Errorf("comparaison: %v", e)
			}
			p.Tester()
		}()
	}
	wg.Wait()
}
func dossiers(n int) string {
	var b strings.Builder
	b.WriteString("id,réponse,attente\n")
	for i := 0; i < n; i++ {
		fmt.Fprintf(&b, "%d,automatique,%d min\n", i, i%240)
	}
	return b.String()
}
func FuzzLecture(f *testing.F) {
	for _, s := range []string{"", "règle x\nentrée a : booléen\nsi non a alors vérifier\nsinon conserver\nfin", "règle x\nentrée b : choix(a,b)\nsi b = a alors proposer \"oui\"\nsinon conserver\nfin", "\"\\", "\xff"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		p, e := Compiler(s)
		if e == nil {
			p.Tester()
			p.Evaluer(nil)
			p.Simuler(s)
		}
	})
}
func BenchmarkCompiler(b *testing.B) {
	s := charger(b, "support/apres.sialors")
	b.ReportAllocs()
	for b.Loop() {
		if _, err := Compiler(s); err != nil {
			b.Fatal(err)
		}
	}
}
func BenchmarkDecision(b *testing.B) {
	p := programme(b, "support/apres.sialors")
	data := map[string]string{"réponse": "automatique", "attente": "2 h"}
	b.ReportAllocs()
	for b.Loop() {
		r, e := p.Evaluer(data)
		if e != nil || r.Proposition == "" {
			b.Fatal(e)
		}
	}
}
func BenchmarkSimulation10000(b *testing.B) {
	p := programme(b, "support/apres.sialors")
	s := dossiers(10000)
	b.ReportAllocs()
	for b.Loop() {
		r, e := p.Simuler(s)
		if e != nil || r.Total != 10000 {
			b.Fatal(e)
		}
	}
}
func BenchmarkComparaison10000(b *testing.B) {
	p := programme(b, "support/apres.sialors")
	a := programme(b, "support/avant.sialors")
	s := dossiers(10000)
	b.ReportAllocs()
	for b.Loop() {
		r, e := a.Comparer(p, s)
		if e != nil || r.Total != 10000 {
			b.Fatal(e)
		}
	}
}
