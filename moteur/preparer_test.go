package moteur

import (
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"sync"
	"testing"
)

func TestLotPrepare(t *testing.T) {
	a := programme(t, "support/avant.sialors")
	b := programme(t, "support/apres.sialors")
	for _, n := range []int{1, 200, 201, 10000, MaxDossiers} {
		s := dossiers(n)
		lot, e := a.Preparer(s)
		if e != nil {
			t.Fatal(e)
		}
		x, e := a.Comparer(b, s)
		if e != nil {
			t.Fatal(e)
		}
		y, e := lot.Comparer(a, b)
		if e != nil || !reflect.DeepEqual(x, y) {
			t.Fatal(n, e)
		}
		u, e := lot.Simuler(b)
		v, er := b.Simuler(s)
		if e != nil || er != nil || !reflect.DeepEqual(u, v) {
			t.Fatal(n, e, er)
		}
		if len(y.Details) > 0 {
			y.Details[0].Avant.Action = "modifié"
			y.Details[0].ID = "faux"
			z, _ := lot.Comparer(a, b)
			if !reflect.DeepEqual(z, x) {
				t.Fatal("partage des résultats")
			}
		}
	}
	for _, s := range []string{"", "id,réponse,attente\n11,aucune,3 s\n11,humaine,1 h", dossiers(300) + "D,automatique,erreur", strings.Repeat("x", MaxCSV+1)} {
		if j, e := b.Preparer(s); j != nil || e == nil {
			t.Fatal(e)
		}
	}
	if j, e := (*Programme)(nil).Preparer(""); e == nil || j != nil {
		t.Fatal()
	}
	if j, e := compilerTest(t, "entrée v : liste(entier)\nsi somme(v) = 1 alors vérifier").Preparer("id,v\n1,[1]"); e == nil || j != nil {
		t.Fatal()
	}
}
func TestLotPrepareCorpus(t *testing.T) {
	fichiers, _ := filepath.Glob("../exemples/*/*.csv")
	if len(fichiers) < 22 {
		t.Fatal("corpus incomplet")
	}
	for _, f := range fichiers {
		if strings.Contains(f, "/reparation/") {
			continue
		}
		s, e := os.ReadFile(f)
		if e != nil {
			t.Fatal(e)
		}
		nom := filepath.Base(filepath.Dir(f)) + "/regle.sialors"
		if nom == "support/regle.sialors" {
			nom = "support/apres.sialors"
		}
		p := programme(t, nom)
		j, e := p.Preparer(string(s))
		if e != nil {
			t.Fatal(f, e)
		}
		a, e := p.Simuler(string(s))
		b, er := j.Simuler(p)
		if e != nil || er != nil || !reflect.DeepEqual(a, b) {
			t.Fatal(f, e, er)
		}
	}
}
func TestLotPrepareIsolation(t *testing.T) {
	p := controlePublic(t, "diffusion")
	q, e := p.AvecCapacites("diffusion_externe")
	if e != nil {
		t.Fatal(e)
	}
	s := "message.fichiers,id,message.externe\n1,\"A,B\",vrai\n2,\"A\"\"B\",faux"
	j, e := q.Preparer(s)
	if e != nil {
		t.Fatal(e)
	}
	var wg sync.WaitGroup
	for i := range 32 {
		wg.Go(func() {
			avant, apres := p, q
			if i%2 == 1 {
				avant, apres = apres, avant
			}
			a, e := j.Comparer(avant, apres)
			b, err := avant.Comparer(apres, s)
			if e != nil || err != nil || a.Changements != 1 || !reflect.DeepEqual(a, b) {
				t.Error(e, err)
			}
		})
	}
	wg.Wait()
	x := compilerTest(t, "entrée a : entier\nsi a = 0 alors vérifier")
	y := compilerTest(t, "entrée a : entier\nexiger a > 0 sinon erreur DOSSIER \"Minimum un.\"\nsi a > 1 alors vérifier")
	j, e = x.Preparer("id,a\nA,1\nB,0")
	if e != nil {
		t.Fatal(e)
	}
	for _, pair := range [][2]*Programme{{x, y}, {y, x}, {nil, x}, {p, x}, {x, p}} {
		if r, e := j.Comparer(pair[0], pair[1]); r != nil || e == nil {
			t.Fatal(e)
		}
	}
	if r, e := j.Simuler(y); r != nil || CodeErreur(e) != "METIER.DOSSIER" {
		t.Fatal(e)
	}
	if r, e := j.Simuler(x); r == nil || e != nil {
		t.Fatal(e)
	}
	if _, e := (*LotPrepare)(nil).Simuler(x); e == nil {
		t.Fatal()
	}
}
func TestSchemaPrepare(t *testing.T) {
	a := compilerTest(t, "entrée c : choix(a,b)\nentrée n : entier\nsi c = a alors vérifier")
	j, err := a.Preparer("id,c,n\n1,a,23")
	if err != nil {
		t.Fatal(err)
	}
	for _, source := range []string{"entrée n : entier\nentrée c : choix(a,b)", "entrée c : choix(b,a)\nentrée n : entier", "entrée c : choix(a,b)\nentrée n : texte", "entrée c : choix(a,b)\nentrée m : entier"} {
		if _, e := j.Simuler(compilerTest(t, source+"\nsi c = a alors vérifier")); e == nil {
			t.Fatal(source)
		}
	}
	var csv strings.Builder
	csv.WriteString("id,a,b,c,d,e\n")
	for i := 0; i <= MaxValeursPreparees/5; i++ {
		fmt.Fprintf(&csv, "%d,1,2,3,4,5\n", i)
	}
	p := compilerTest(t, "entrée a : entier\nentrée b : entier\nentrée c : entier\nentrée d : entier\nentrée e : entier\nsi a=1 alors vérifier")
	if j, e := p.Preparer(csv.String()); e == nil || j != nil || !strings.Contains(e.Error(), "400000") {
		t.Fatal(e)
	}
	j, e := p.Preparer(strings.TrimSuffix(csv.String(), "80000,1,2,3,4,5\n"))
	if e != nil {
		t.Fatal(e)
	}
	q := *p
	q.cout = maxCout
	if b, e := j.Comparer(p, &q); e == nil || b != nil || !strings.Contains(e.Error(), "budget") {
		t.Fatal(e)
	}
}
func TestComparaisonsDirectes(t *testing.T) {
	for _, op := range []string{"=", "!=", ">", ">=", "<", "<="} {
		p := compilerTest(t, "entrée n : entier\nentrée nom : texte\nsi n "+op+" -1 alors proposer \"accord\" requiert lecture")
		q, _ := p.AvecCapacites("lecture")
		for _, v := range []*Programme{p, q} {
			for _, n := range []string{"-9223372036854775808", "-1", "0", "2", "9223372036854775807", "a", ""} {
				m := map[string]string{"nom": "A", "n": n}
				x, e := v.Evaluer(m)
				y, _, err := v.Expliquer(m)
				if x != y || fmt.Sprint(e) != fmt.Sprint(err) {
					t.Fatal(op, n, x, y, e, err)
				}
			}
		}
	}
}
func FuzzPreparation(f *testing.F) {
	a := programme(f, "support/avant.sialors")
	b := programme(f, "support/apres.sialors")
	for _, s := range []string{"", "1,automatique,2 h", "01,humaine,13 h\n1,inconnue,0 s", "\"a,b\",aucune,12 h", "1,aucune,3 h\n1,humaine,4 h"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 4096 {
			return
		}
		src := "id,réponse,attente\n" + s
		x, e := a.Comparer(b, src)
		j, err := a.Preparer(src)
		if (err == nil) != (e == nil) {
			t.Fatal(e, err)
		}
		if err != nil {
			return
		}
		y, er := j.Comparer(a, b)
		if er != nil || !reflect.DeepEqual(x, y) {
			t.Fatal(s, er)
		}
	})
}
func BenchmarkPreparer10000(b *testing.B) {
	p := programme(b, "support/apres.sialors")
	s := dossiers(10000)
	for b.Loop() {
		if j, e := p.Preparer(s); e != nil || len(j.ids) != 10000 {
			b.Fatal(e)
		}
	}
}
func BenchmarkRejouer10000(b *testing.B) {
	p := programme(b, "support/apres.sialors")
	a := programme(b, "support/avant.sialors")
	j, e := a.Preparer(dossiers(10000))
	if e != nil {
		b.Fatal(e)
	}
	for b.Loop() {
		if x, e := j.Comparer(a, p); e != nil || x.Changements != 4960 {
			b.Fatal(e)
		}
	}
}
