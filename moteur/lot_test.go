package moteur

import (
	"encoding/csv"
	"fmt"
	"io"
	"slices"
	"strings"
	"sync"
	"testing"
	"unicode"
	"unicode/utf8"
)

func TestCompatibiliteSchema(t *testing.T) {
	apres := compilerTest(t, "entrée a : choix(bleu, vert)\nentrée b : entier\nsoit ok = b > 0\nsi ok et a = bleu alors vérifier")
	lot := "b,id,a\n1,01,bleu\n0,1,vert\n"
	for _, c := range []struct {
		source      string
		changements int
	}{
		{"entrée a : choix(vert, bleu)\nentrée b : entier\nsi b > 0 et a = bleu alors vérifier", 0},
		{"entrée b : entier\nentrée a : choix(bleu, vert)\nsi b > 0 et a = bleu alors vérifier", 0},
		{"entrée a : choix(bleu, vert)\nentrée b : entier\nsoit ok = b = 0\nsi ok alors vérifier", 2},
		{"entrée a : texte\nentrée b : décimal\nsi b = 0.000001 alors vérifier", 1},
	} {
		avant := compilerTest(t, c.source)
		r, e := avant.Comparer(apres, lot)
		if e != nil || r.Changements != c.changements {
			t.Fatalf("%s %v %v", c.source, r, e)
		}
	}
	autre := compilerTest(t, "entrée a : choix(bleu, rouge)\nentrée b : entier\nsi b > 0 alors vérifier")
	for _, texte := range []string{lot, strings.ReplaceAll(lot, "bleu", "\"bleu\"")} {
		if r, e := autre.Comparer(apres, texte); e == nil || r != nil || !strings.Contains(e.Error(), "ancienne règle, enregistrement 3") {
			t.Fatal(r, e)
		}
	}
	if r, e := apres.Comparer(nil, lot); r != nil || e == nil {
		t.Fatal(r, e)
	}
	var vide Programme
	if _, e := vide.Evaluer(nil); e == nil {
		t.Fatal("règle vide")
	}
	if r, e := vide.Comparer(apres, lot); r != nil || e == nil {
		t.Fatal(r, e)
	}
	if r, e := apres.Comparer(&vide, lot); r != nil || e == nil {
		t.Fatal(r, e)
	}
}

func TestLotsComplets(t *testing.T) {
	a := programme(t, "support/avant.sialors")
	b := programme(t, "support/apres.sialors")
	lot := dossiers(10000)
	for _, l := range []string{lot, strings.ReplaceAll(lot, "automatique", `"automatique"`), "\ufeff" + strings.ReplaceAll(lot, "\n", "\r\n")} {
		r, e := a.ComparerTout(b, l)
		if e != nil || r.Total != 10000 || r.Changements != 4960 || len(r.Details) != 4960 || r.Tronque {
			t.Fatal(e)
		}
		n := 0
		for i := 0; i < 10000; i++ {
			if i%240 < 120 {
				continue
			}
			d := r.Details[n]
			if d.ID != fmt.Sprint(i) || d.Avant.Action != "conserver" || d.Apres.Proposition != "Prioritaire" {
				t.Fatal(i, d)
			}
			n++
		}
		if r, e = a.ComparerTout(b, l+"0,automatique,2 h"); r != nil || e == nil {
			t.Fatal("doublon tardif")
		}
	}
	lot = dossiers(MaxDossiers)
	if r, e := b.Simuler(lot); e != nil || r.Total != MaxDossiers || !r.Tronque {
		t.Fatal(e)
	}
	if r, e := b.Simuler(lot + "fin,aucune,4 h\n"); e == nil || r != nil {
		t.Fatal("quota de dossiers")
	}
}

func TestCSVLimites(t *testing.T) {
	p := compilerTest(t, `entrée note : texte
si note = "x" alors vérifier
si note = "y" alors vérifier`)
	b, e := p.Simuler("\ufeffid,note\r\n\n1,x\r\n2,y\n\"3,4\",\"a,\"\"b\"\"\"\n\n4,")
	if e != nil || b.Total != 4 || b.Decisions["vérifier"] != 2 || b.Details[2].ID != "3,4" {
		t.Fatal(b, e)
	}
	for _, s := range []string{
		"\t1,x", "1\t,x", "1,\t", "1,\u2029", "1,\uffff\u202e", "x,\xff", "1,\"a\nb\"", "\"x\n\",ok",
		"1,\"a\"b", "1,\"", "1,\"a\"\n2,z,", "1," + strings.Repeat("a", MaxValeur+1),
		strings.Repeat(",", 40), strings.Repeat(",", 40) + `""`, strings.Repeat(" ", maxLigneCSV) + "1,x",
		strings.Repeat(" ", maxLigneCSV) + `1,"x"`, strings.Repeat("a", 129) + ",x", " 1 ,x\n1,y",
	} {
		if r, e := p.Simuler("id,note\n" + s); e == nil || r != nil {
			t.Fatalf("entrée acceptée %.30q", s)
		}
	}
	if r, e := p.Simuler(strings.Repeat(" ", MaxCSV+1)); r != nil || e == nil {
		t.Fatal("limite CSV")
	}
	for _, h := range []string{"", "\ufeff"} {
		if r, e := p.Simuler(h + strings.Repeat(" ", maxLigneCSV-len(h)) + "\n"); r != nil || e != errLigneCSV {
			t.Fatal(e)
		}
	}
	s := strings.Repeat("a", MaxValeur)
	if _, e := p.Simuler("id,note\n1," + s); e != nil {
		t.Fatal(e)
	}
}

// Comparer le parcours sans guillemets à encoding/csv et la validation
// accélérée à la définition Unicode de référence de 0.1.
func FuzzCSV(f *testing.F) {
	for _, s := range []string{"", "a,b\n1,2\n", "a,b\r\n\nx,y\r", "a,b\n1,", "\ra,b\n\n", "\xef\xbb\xbf\n\n", ",,,,,", "é\u2028", "\xff", "\r", "\t", "x,y,z\n1,2"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 8192 {
			return
		}
		ok := utf8.ValidString(s)
		for _, r := range s {
			if unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || r == '\u2028' || r == '\u2029' {
				ok = false
				break
			}
		}
		if ok != valide(s) {
			t.Fatalf("validation de %q", s)
		}
		if !utf8.ValidString(s) || strings.Contains(s, "\"") {
			return
		}
		r, e := ouvrirCSV(s)
		if e != nil {
			t.Fatal(e)
		}
		std := csv.NewReader(strings.NewReader(strings.TrimPrefix(s, "\ufeff")))
		for {
			a, e1 := r.lire()
			b, e2 := std.Read()
			if len(b) > maxEntrees+1 {
				if e1 == nil {
					t.Fatal("trop de colonnes")
				}
				return
			}
			if (e1 == nil) != (e2 == nil) || (e1 == io.EOF) != (e2 == io.EOF) || (e1 == nil && !slices.Equal(a, b)) {
				t.Fatalf("%q : %q %v / %q %v", s, a, e1, b, e2)
			}
			if e1 != nil {
				return
			}
		}
	})
}

func BenchmarkComparaisonCitee10000(b *testing.B) {
	a := programme(b, "support/avant.sialors")
	p := programme(b, "support/apres.sialors")
	s := strings.ReplaceAll(dossiers(10000), "automatique", `"automatique"`)
	b.ReportAllocs()
	for b.Loop() {
		r, e := a.Comparer(p, s)
		if e != nil || r.Changements != 4960 {
			b.Fatal(e)
		}
	}
}

// Des appels concurrents avec des identifiants identiques doivent garder
// leur propre index, y compris après une erreur proche de la fin du lot.
func TestIsolationLots(t *testing.T) {
	p := programme(t, "support/apres.sialors")
	data := dossiers(2200)
	mauvais := data + "3,aucune,2 h"
	var wg sync.WaitGroup
	for i := 0; i < 6; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for j := 0; j < 3; j++ {
				if r, err := p.Simuler(mauvais); r != nil || err == nil {
					t.Error("doublon accepté")
				}
				if r, err := p.Simuler(data); err != nil || r.Total != 2200 || r.Details[0].ID != "0" {
					t.Error("données croisées", err)
				}
			}
		}()
	}
	wg.Wait()
}
