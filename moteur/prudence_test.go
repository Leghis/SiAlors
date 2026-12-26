package moteur

import (
	"fmt"
	"reflect"
	"strings"
	"testing"
	"unicode/utf8"
)

const sujetTest = "modèle support\n classe colis \"commun colis écran suivi\"\n classe prix \"commun carte prix tarif\"\n"
const regleTest = "fin\nrègle service\n entrée message : texte\n soit sujet = classer(support, message, 0)\n si sujet = colis alors proposer \"Livraison\"\n si sujet = prix alors proposer \"Comptes\"\n sinon vérifier\nfin\n"

func TestPrudence(t *testing.T) {
	p, err := Compiler(sujetTest + " séparer colis prix\n écarter \"PAS le sujet\"\n écarter \"sans avis\"\n" + regleTest)
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct{ texte, proposition, cause string }{
		{"COLIS commun", "Livraison", ""}, {"ÉCRAN commun", "Livraison", ""}, {"commun Carte", "Comptes", ""},
		{"colis COLIS carte", "", "sujets incompatibles"},
		{"colis pas PAS, le... sujet", "", "expression à relire"},
		{"pas le vrai sujet colis", "Livraison", ""},
		{"SANS avis, TARIF", "", "expression à relire"},
		{"SANS tarif", "Comptes", ""}, {"avis", "", ""}, {"commun", "", ""},
	} {
		d, tr, err := p.Expliquer(map[string]string{"message": c.texte})
		if err != nil || d.Proposition != c.proposition || c.proposition == "" && d.Action != "vérifier" {
			t.Fatal(c, d, err)
		}
		var motif string
		for _, etape := range tr.Etapes {
			if etape.Type == "prudence" {
				motif = etape.Etat
			}
		}
		if motif != c.cause {
			t.Fatal(c, tr)
		}
	}
	for _, faute := range []string{"séparer prix prix", "séparer prix autre", "séparer colis prix\n séparer prix colis", "séparer colis", "écarter 12", "écarter \"!?\"", "écarter \"1 2 3 4 5 6 7 8 9\"", "écarter \"A B\"\n écarter \"a,b\"", "écarter \"OK\" 2"} {
		if _, e := Compiler(sujetTest + faute + "\n" + regleTest); e == nil {
			t.Fatal(faute)
		}
	}
	for _, trop := range []string{strings.Repeat("colis ", 129), "sans avis " + strings.Repeat("a ", 127)} {
		if _, err := p.Evaluer(map[string]string{"message": trop}); err == nil {
			t.Fatal("plafond des termes")
		}
	}
}

func TestSequencesLongues(t *testing.T) {
	s := sujetTest
	for j := range 8 {
		s += fmt.Sprintf("écarter \"mot%d un deux trois quatre cinq six sept\"\n", j)
	}
	p, e := Compiler(s + regleTest)
	if e != nil {
		t.Fatal(e)
	}
	for j := range 8 {
		for _, f := range []string{"six sept", "six"} {
			d, e := p.Evaluer(map[string]string{"message": fmt.Sprintf("colis mot%d un deux trois quatre cinq %s", j, f)})
			if e != nil || (d.Action == "vérifier") != (f == "six sept") {
				t.Fatal(j, f, d, e)
			}
		}
	}
	if _, e = Compiler(s + "écarter \"dernier\"\n" + regleTest); e == nil {
		t.Fatal("neuvième exclusion")
	}
}

func TestAgentPrudent(t *testing.T) {
	s := strings.Replace(exempleFlux(t, "recours"), "\nfin\nagent accueil", "\n  séparer livraison facture\n  écarter \"ne concerne pas\"\nfin\nagent accueil", 1)
	p, e := Compiler(strings.Replace(s, "seuil 80", "seuil 0", 1))
	if e != nil {
		t.Fatal(e)
	}
	p, e = p.AvecCapacites("escalade")
	if e != nil {
		t.Fatal(e)
	}
	for _, msg := range []string{"Le paiement de la facture de ce colis", "Ne concerne pas ma facture"} {
		d, tr, e := p.Expliquer(map[string]string{"message": msg, "heures": "100"})
		if e != nil || d.Action != "vérifier" {
			t.Fatal(d, e)
		}
		for _, etape := range tr.Etapes {
			if etape.Type == "outil" {
				t.Fatal(tr)
			}
		}
	}
}

func TestComparaisonPartagee(t *testing.T) {
	// Chaque dossier est rejoué séparément, y compris les abstentions.
	compiler := func(s string) *Programme {
		p, e := Compiler(s)
		if e != nil {
			t.Fatal(e)
		}
		return p
	}
	controler := func(a, b *Programme, src string) {
		t.Helper()
		x, e := a.Simuler(src)
		if e != nil {
			t.Fatal(e)
		}
		y, e := b.Simuler(src)
		if e != nil {
			t.Fatal(e)
		}
		lot, e := a.Preparer(src)
		if e != nil {
			t.Fatal(e)
		}
		direct, e := a.Comparer(b, src)
		if e != nil {
			t.Fatal(e)
		}
		prepare, e := lot.Comparer(a, b)
		if e != nil || !reflect.DeepEqual(prepare, direct) {
			t.Fatal(e, prepare, direct)
		}
		k := 0
		for i, g := range x.Details {
			d := y.Details[i]
			if g.Apres.Identique(d.Apres) {
				continue
			}
			if k >= len(direct.Details) {
				t.Fatal("écart perdu", i)
			}
			c := direct.Details[k]
			if c.ID != g.ID || *c.Avant != g.Apres || c.Apres != d.Apres {
				t.Fatal(c, d, g)
			}
			k++
		}
		if direct.Changements != k || direct.Total != x.Total || !reflect.DeepEqual(direct.Decisions, y.Decisions) {
			t.Fatal(k, direct)
		}
	}
	for _, fin := range []string{"\n", "\r\n"} {
		s := strings.ReplaceAll(strings.Split(exempleFlux(t, "recours"), "\n\n")[0], "\n", fin)
		src := "id,message,heures\n1,colis facture,44\n2,colis retard,62\n3,paiement reçu,31\n4,zzz,200\n"
		a := compiler(s)
		b := compiler(strings.Replace(s, "sinon conserver", "si heures > 100 alors proposer \"Délai\""+fin+"  sinon conserver", 1))
		b, e := b.AvecCapacites("escalade")
		if e != nil {
			t.Fatal(e)
		}
		if locauxCommuns(a, b) != 2 {
			t.Fatal("partage des étapes")
		}
		controler(a, b, src)
		controler(b, a, src)
		c := compiler(strings.Replace(s, "ecart >= 0", "ecart >= 21", 1))
		if locauxCommuns(a, c) != 1 {
			t.Fatal("partage partiel")
		}
		controler(c, b, src)
		d := compiler(strings.Replace(s, "heures >= 0", "heures > 0", 1))
		if locauxCommuns(d, a) != 0 {
			t.Fatal("condition différente")
		}
		if _, e := d.Comparer(a, "id,message,heures\n1,colis,0\n"); e == nil {
			t.Fatal("contrôle précédent omis")
		}
	}
	src := "id,message\n1,colis colis prix\n2,prix\n3,colis\n4,colis\n"
	a := compiler(sujetTest + regleTest)
	for _, s := range []string{sujetTest + "séparer colis prix\n" + regleTest, strings.Replace(sujetTest, "commun colis", "commun paquet", 1) + regleTest, sujetTest + strings.Replace(regleTest, "message, 0", "message, 99", 1)} {
		b := compiler(s)
		controler(a, b, src)
		controler(b, a, src)
	}
	const principal = "utiliser prix\nrègle vente\n entrée n : entier\n soit x = prix.calcul(n)\n si x >= 10 alors vérifier\n sinon conserver\nfin"
	module := func(v string) *Programme {
		p, e := CompilerProjet(principal, map[string]string{"prix": "module prix\n fonction calcul(n : entier) : entier = n * " + v + "\nfin"})
		if e != nil {
			t.Fatal(e)
		}
		return p
	}
	controler(module("1"), module("2"), "id,n\n1,7\n2,19\n")
}

func FuzzPrudence(f *testing.F) {
	for _, s := range []string{"ÉCRAN retard", "İstanbul JOŸEuX 片", "a b a b c", "A-bÇ Àbc", strings.Repeat("A", 65)} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > MaxValeur || !utf8.ValidString(s) {
			return
		}
		m := modele{lexique: make(map[string]*termeAppris)}
		parcourirMots(s, func(mot string, adapter bool) {
			k := strings.ToLower(mot)
			marque := &termeAppris{}
			m.lexique[k] = marque
			if m.chercher(mot, adapter) != marque {
				t.Fatal("normalisation", mot)
			}
		})
	})
}
