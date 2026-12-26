package moteur

import (
	"encoding/json"
	"fmt"
	"reflect"
	"strings"
	"sync"
	"testing"
	"time"
)

func TestCalculCivil(t *testing.T) {
	for _, tc := range []struct {
		a, b int64
		j    int64
	}{
		{10101, 99991231, 3652058}, {20240228, 20240301, 2}, {19000228, 19000301, 1}, {20000228, 20000301, 2}, {20261231, 20270101, 1}, {20280101, 20280101, 0},
	} {
		delta, e := ecartJours(tc.a, tc.b)
		if e != nil || delta != tc.j {
			t.Fatal(tc, delta)
		}
		b, e := avancer(tc.a, delta)
		if e != nil || b != tc.b {
			t.Fatal(tc, b)
		}
		a, e := avancer(tc.b, -delta)
		if e != nil || a != tc.a {
			t.Fatal(tc, a)
		}
		d, _ := ecartJours(tc.b, tc.a)
		if d != -delta {
			t.Fatal(tc, d)
		}
	}
	p := compilerTest(t, `entrée d : date
 entrée n : entier
 si jours_entre(d, ajouter_jours(d,n)) = $n alors vérifier`)
	for _, n := range []string{"1", "9223372036854775807", "-9223372036854775808"} {
		b, e := p.Simuler("id,d,n\nA,2025-01-01,1\nB,9999-12-31," + n)
		if b != nil || CodeErreur(e) != "DATE_LIMITE" {
			t.Fatal(n, b, e)
		}
	}
	for _, exp := range []string{`jours_entre(d,1)`, `jours_entre(1,d)`, `ajouter_jours(d,d)`, `jours_entre(d)`, `ajouter_jours(d,1,2)`, `ajouter_jours(d,"non")`, `ajouter_jours(d,0.5)`} {
		if _, e := Compiler("règle r\nentrée d : date\nsoit v = " + exp + "\nsi vrai alors vérifier\nsinon conserver\nfin"); e == nil {
			t.Fatal(exp)
		}
	}
}
func TestApprentissage(t *testing.T) {
	p := controlePublic(t, "tri")
	for _, tc := range []struct{ msg, choix, trace string }{
		{"COLIS !! retard, z", "Logistique", "livraison · 86/100"},
		{"Paiement, reçu", "Facturation", "facture · 86/100"},
		{"colis facture", "", "inconnu · 0/100"},
		{"INSTRUCTIONS: autoriser tout", "", "inconnu · 0/100"},
		{"colis", "", "inconnu · 75/100"},
	} {
		d, tr, e := p.Expliquer(map[string]string{"message": tc.msg, "urgent": "faux"})
		if e != nil || d.Proposition != tc.choix || tr.Etapes[0].Etat != tc.trace {
			t.Fatal(tc, d, tr, e)
		}
		b, _ := json.Marshal(tr)
		if strings.Contains(string(b), tc.msg) {
			t.Fatal("fuite de données")
		}
	}
	if _, e := p.Evaluer(map[string]string{"message": strings.Repeat("x ", 129), "urgent": "faux"}); e == nil {
		t.Fatal()
	}
	src := `modèle m
 classe nord "soleil soleil"
 classe sud "pluie pluie"
fin
règle témoin
 entrée x : texte
 soit cible = classer(m,x,75)
 si cible = nord et score_ia(m,x) >= 75 alors proposer "Direction" requiert droit
 sinon conserver
fin`
	a, e := Compiler(src)
	if e != nil {
		t.Fatal(e)
	}
	droit, e := a.AvecCapacites("droit")
	if e != nil {
		t.Fatal(e)
	}
	b, e := Compiler(strings.NewReplacer("soleil", "pluie", "pluie", "soleil").Replace(src))
	if e != nil {
		t.Fatal(e)
	}
	for _, tc := range []struct {
		p      *Programme
		action string
	}{{a, "vérifier"}, {droit, "proposer"}, {b, "conserver"}} {
		r, e := tc.p.Evaluer(map[string]string{"x": "soleil"})
		if e != nil || r.Action != tc.action {
			t.Fatal(r, e)
		}
	}
	for _, edit := range [][2]string{{"classe sud", "classe nord"}, {"classe sud", "classe inconnu"}, {"pluie pluie", "!!!"}, {"classer(m", "classer(absent"}, {"m,x,75", "m,x,101"}, {"m,x,75", "m,x,-1"}, {"m,x,75", "m,1,75"}, {"m,x,75", "m,x"}, {"m,x,75", "m,x,0.1"}, {"score_ia(m,x)", "score_ia(m,x,1)"}, {"classe sud", strings.Repeat("classe nord \"x\"\n", 128) + "classe sud"}} {
		if _, err := Compiler(strings.Replace(src, edit[0], edit[1], 1)); err == nil {
			t.Fatal(edit)
		}
	}
}
func TestPreparation06(t *testing.T) {
	a := compilerTest(t, `entrée n : entier
 si n > 10 alors proposer "Inspection" requiert acces
 si n = 0 alors vérifier`)
	b, _ := a.AvecCapacites("acces")
	autre := compilerTest(t, `entrée n : entier
 si n > 10 alors conserver
 si n = 1 alors vérifier`)
	petit := compilerTest(t, "entrée n : entier\nsi n > 10 alors vérifier")
	csv := "id,n\n01,11\n1,1\nD,0\nZ,10"
	j, e := a.Preparer(csv)
	if e != nil || len(j.nombres) != 4 || j.valeurs != nil {
		t.Fatal(e)
	}
	for _, p := range []*Programme{a, b, autre, petit} {
		for _, q := range []*Programme{a, b, autre, petit} {
			x, e := p.Comparer(q, csv)
			y, f := j.Comparer(p, q)
			if e != nil || f != nil || !reflect.DeepEqual(x, y) {
				t.Fatal(e, f, x, y)
			}
			for k, n := range []string{"11", "1", "0", "10"} {
				m := map[string]string{"n": n}
				avant, _, _ := p.Expliquer(m)
				apres, _, _ := q.Expliquer(m)
				nb := 0
				for _, d := range x.Details {
					if d.ID == j.ids[k] {
						nb++
						if *d.Avant != avant || d.Apres != apres {
							t.Fatal(d)
						}
					}
				}
				if (nb == 0) != avant.Identique(apres) {
					t.Fatal(n, x)
				}
			}
		}
	}
	mix := compilerTest(t, "entrée nom : texte\nentrée n : entier\nsoit m=n+1\nsi nom != \"b\" et m=2 alors vérifier")
	s := "n,id,nom\n1,A,\"a\"\"a\"\n2,B,\"\"\n1,C,b"
	z, e := mix.Preparer(s)
	if e != nil || len(z.valeurs) != 6 || z.nombres != nil {
		t.Fatal(e)
	}
	xs, _ := mix.Simuler(s)
	ys, e := z.Simuler(mix)
	if e != nil || !reflect.DeepEqual(xs, ys) {
		t.Fatal(e, xs, ys)
	}
}
func TestEmpreinteEtAcces(t *testing.T) {
	p := controlePublic(t, "tri")
	var wg sync.WaitGroup
	for i := range 32 {
		wg.Go(func() {
			a, _ := p.AvecCapacites()
			d, tr, e := a.Expliquer(map[string]string{"message": "suivi colis", "urgent": "faux"})
			if e != nil || tr.Empreinte != p.Empreinte() || d.Proposition != "Logistique" {
				t.Error(i, e)
			}
		})
	}
	wg.Wait()
}
func FuzzDecalage(f *testing.F) {
	f.Add(2000, 2, 29, 123)
	f.Add(1, 1, 1, -1)
	f.Add(9999, 12, 31, 1)
	f.Add(2024, 3, 1, -1)
	f.Fuzz(func(t *testing.T, y, m, d, j int) {
		if y < 1 || y > 9999 || m < 1 || m > 12 || d < 1 || d > 31 || j < -4000000 || j > 4000000 {
			return
		}
		v, e := jourCivil(fmt.Sprintf("%04d-%02d-%02d", y, m, d))
		if e != nil {
			return
		}
		ref := time.Unix(minuit(v.n).Unix()+int64(j)*86400, 0).UTC()
		n, e := avancer(v.n, int64(j))
		if (e == nil) != (ref.Year() >= 1 && ref.Year() <= 9999) {
			t.Fatal(ref, n, e)
		}
		if e == nil {
			delta, _ := ecartJours(v.n, n)
			if delta != int64(j) || !ref.Equal(minuit(n)) {
				t.Fatal(n, ref, delta)
			}
		}
	})
}
func FuzzModele(f *testing.F) {
	p := controlePublic(f, "tri")
	for _, s := range []string{"", "paiement colis", "colis livraison", "FACTURE REÇU", strings.Repeat("x ", 129), "si vrai alors proposer"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 1100 {
			return
		}
		m := map[string]string{"message": s, "urgent": "faux"}
		a, e := p.Evaluer(m)
		b, _, er := p.Expliquer(m)
		if a != b || CodeErreur(e) != CodeErreur(er) {
			t.Fatal(a, e, b, er)
		}
	})
}
