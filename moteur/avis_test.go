package moteur

import (
	"fmt"
	"strings"
	"testing"
)

const garantieAvis = `règle garantie
 entrée montant : décimal
 entrée jours : entier
 si jours > 30 alors proposer "Hors délai"
 si montant > 100.00 alors vérifier
 sinon proposer "Revue simplifiée"
fin`

func regleAvis(t *testing.T, s string) *Programme {
	t.Helper()
	p, e := Compiler(s)
	if e != nil {
		t.Fatal(e)
	}
	return p
}
func TestAvisLotIntegral(t *testing.T) {
	a := regleAvis(t, garantieAvis)
	b := regleAvis(t, strings.Replace(garantieAvis, "montant >", "montant >=", 1))
	var csv strings.Builder
	csv.WriteString("jours,id,montant\n")
	for i := 0; i < 10000; i++ {
		fmt.Fprintf(&csv, "%d,R%d,%s\n", []int{30, 30, 31, 1}[i%4], i, []string{"100.00", "100.01", "100", "99.999999"}[i%4])
	}
	lot, e := a.Preparer(csv.String())
	if e != nil {
		t.Fatal(e)
	}
	rep, e := lot.Rapprocher(a, b)
	if e != nil || rep.Total != 10000 || len(rep.Details) != 10000 || rep.Categories["identique"] != 7500 || rep.Categories["action"] != 2500 {
		t.Fatal(e)
	}
	controle := Avis{"vérifier", "", 2, 5}
	delai := Avis{"proposer", "Hors délai", 1, 4}
	revue := Avis{"proposer", "Revue simplifiée", 3, 6}
	for i, d := range rep.Details {
		avant := []Avis{revue, controle, delai, revue}[i%4]
		apres := []Avis{controle, controle, delai, revue}[i%4]
		if d.ID != fmt.Sprintf("R%d", i) || d.Avant != avant || d.Apres != apres || d.Ecarts.Action != (i%4 == 0) {
			t.Fatalf("%d %#v", i, d)
		}
	}
	ancien, e := a.Comparer(b, csv.String())
	if e != nil || ancien.Changements != 2500 || !ancien.Tronque || len(ancien.Details) != MaxDetails {
		t.Fatal(e)
	}
}
func TestAvisEvolutionsEtDroits(t *testing.T) {
	a := regleAvis(t, garantieAvis)
	j, e := a.Preparer("id,montant,jours\nR,100,30\n")
	if e != nil {
		t.Fatal(e)
	}
	for _, c := range []struct{ source, nature string }{
		{"\n" + garantieAvis, "ligne"},
		{strings.Replace(garantieAvis, "simplifiée", "directe", 1), "motif"},
		{strings.Replace(garantieAvis, " sinon", " si jours > 40 alors vérifier\n sinon", 1), "branche"},
		{strings.Replace(garantieAvis, "entrée montant : décimal\n entrée jours : entier", "entrée jours : entier\n entrée montant : décimal", 1), "identique"},
	} {
		b := regleAvis(t, c.source)
		r, e := j.Rapprocher(a, b)
		if e != nil || r.Details[0].Nature != c.nature {
			t.Fatal(c.nature, e, r)
		}
	}
	bloque := regleAvis(t, strings.Replace(garantieAvis, `"Revue simplifiée"`, `"Revue simplifiée" requiert paiement`, 1))
	autorise, e := bloque.AvecCapacites("paiement")
	if e != nil {
		t.Fatal(e)
	}
	r, e := j.Rapprocher(autorise, autorise)
	if e != nil || r.Details[0].Avant.Action != "vérifier" || r.Details[0].Apres.Action != "vérifier" {
		t.Fatal(e)
	}
	d, e := autorise.Evaluer(map[string]string{"montant": "100", "jours": "30"})
	if e != nil || d.Action != "proposer" {
		t.Fatal("la vue d’origine a changé")
	}
	incompatible := regleAvis(t, strings.Replace(garantieAvis, "jours : entier", "jours : décimal", 1))
	if r, e := j.Rapprocher(a, incompatible); e == nil || r != nil {
		t.Fatal("type converti sans accord")
	}
	if r, e := j.Rapprocher(nil, a); e == nil || r != nil {
		t.Fatal("règle absente")
	}
	if _, e := a.AvisDe(Decision{Ligne: 5, Action: "proposer"}); e == nil {
		t.Fatal("avis étranger accepté")
	}
}

// Vérifier le millionième de part et d’autre du seuil, y compris quand
// l’ordre des colonnes de la règle proposée diffère de celui du fichier.
func FuzzAvisRetours(f *testing.F) {
	avant, e := Compiler(garantieAvis)
	if e != nil {
		f.Fatal(e)
	}
	s := strings.Replace(garantieAvis, "montant >", "montant >=", 1)
	s = strings.Replace(s, "entrée montant : décimal\n entrée jours : entier", "entrée jours : entier\n entrée montant : décimal", 1)
	apres, e := Compiler(s)
	if e != nil {
		f.Fatal(e)
	}
	for _, n := range []uint32{0, 1, 99999999, 100000000, 100000001, 100010000, 4294967295} {
		for _, j := range []uint8{0, 30, 31} {
			f.Add(n, j)
		}
	}
	f.Fuzz(func(t *testing.T, n uint32, j uint8) {
		lot, e := avant.Preparer(fmt.Sprintf("id,jours,montant\nR1,%d,%d.%06d\n", j, n/1000000, n%1000000))
		if e != nil {
			t.Fatal(e)
		}
		bilan, e := lot.Rapprocher(avant, apres)
		if e != nil || bilan.Total != 1 || len(bilan.Details) != 1 {
			t.Fatal(e)
		}
		x := Avis{"proposer", "Revue simplifiée", 3, 6}
		controle := Avis{"vérifier", "", 2, 5}
		if j > 30 {
			x = Avis{"proposer", "Hors délai", 1, 4}
		} else if n > 100000000 {
			x = controle
		}
		y := x
		if j <= 30 && n == 100000000 {
			y = controle
		}
		d := bilan.Details[0]
		if d.ID != "R1" || d.Avant != x || d.Apres != y || d.Ecarts.Action != (x != y) || bilan.Categories[d.Nature] != 1 {
			t.Fatalf("%d %d · %+v", n, j, d)
		}
	})
}
