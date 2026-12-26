package moteur

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"reflect"
	"strings"
	"sync"
	"testing"
)

func controlePublic(t testing.TB, id string) *Programme {
	t.Helper()
	b, e := os.ReadFile("../projets/controles/" + id + ".sialors")
	if e != nil {
		t.Fatal(e)
	}
	p, e := Compiler(string(b))
	if e != nil {
		t.Fatal(e)
	}
	return p
}

func TestVuesDroits(t *testing.T) {
	p := controlePublic(t, "diffusion")
	q, e := p.AvecCapacites("diffusion_externe")
	if e != nil {
		t.Fatal(e)
	}
	r, e := q.AvecCapacites()
	if e != nil {
		t.Fatal(e)
	}
	brut := "id,message.externe,message.fichiers\nA,vrai,2\nB,faux,3"
	var wg sync.WaitGroup
	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			programme := []*Programme{p, q, r}[i%3]
			permis := i%3 == 1
			for j := 0; j < 50; j++ {
				b, err := programme.Simuler(brut)
				if err != nil || (b.Details[0].Apres.Action == "proposer") != permis || b.Details[1].Apres.Action != "conserver" {
					t.Error("isolation des vues", err)
					return
				}
				tr, err := programme.ExpliquerPremier(brut)
				if err != nil || len(tr.Etapes) != 4 || (tr.Etapes[2].Etat == "accordée") != permis {
					t.Error(tr, err)
					return
				}
			}
		}(i)
	}
	wg.Wait()
	if b, e := p.Comparer(q, brut); e != nil || b.Changements != 1 {
		t.Fatal(b, e)
	}
	for _, droits := range [][]string{{"inconnu"}, {"diffusion_externe", "diffusion_externe"}, make([]string, 130)} {
		if _, e = p.AvecCapacites(droits...); e == nil {
			t.Fatal(droits)
		}
	}
	z, e := Compiler("règle z\nentrée b : booléen\nsi b alors proposer \"a\" requiert droit\nsinon proposer \"b\" requiert droit\nfin")
	if e != nil || len(z.Capacites()) != 1 {
		t.Fatal(e)
	}
	accorde, e := z.AvecCapacites("droit")
	if e != nil {
		t.Fatal(e)
	}
	for _, c := range []string{"vrai", "faux"} {
		d, _ := z.Evaluer(map[string]string{"b": c})
		a, _ := accorde.Evaluer(map[string]string{"b": c})
		if d.Action != "vérifier" || a.Action != "proposer" {
			t.Fatal(d, a)
		}
	}
}

func TestStructuresEtErreurs(t *testing.T) {
	src := `structure Client
champ nom : texte
champ etat : choix(actif, inactif)
fin
structure Envoi
champ client : Client
champ valeurs : liste(entier)
fin
règle vérifier_envoi
entrée source : Envoi
entrée cible : Client
exiger taille(source.valeurs) > 0 sinon erreur VIDE "Liste vide"
si source.client.nom = $cible.nom et source.client.etat = actif et somme(source.valeurs) > 0 alors proposer "Message confidentiel"
sinon conserver
fin
exemple "Deux clients"
avec source.client.nom = "X", source.client.etat = actif, source.valeurs = [1, 2], cible.nom = "X", cible.etat = inactif
alors proposer "Message confidentiel"
fin`
	p, err := Compiler(src)
	if err != nil {
		t.Fatal(err)
	}
	if !p.Tester()[0].OK || len(p.Entrees()) != 5 {
		t.Fatal(p.Entrees())
	}
	m := map[string]string{"source.client.nom": "confidentiel", "source.client.etat": "actif", "source.valeurs": "[1,2]", "cible.nom": "confidentiel", "cible.etat": "inactif"}
	d, tr, err := p.Expliquer(m)
	raw, _ := json.Marshal(tr)
	if err != nil || d.Action != "proposer" || strings.Contains(string(raw), "confidentiel") || len(tr.Empreinte) != 64 {
		t.Fatal(d, tr, err)
	}
	delete(m, "cible.nom")
	if _, _, e := p.Expliquer(m); e == nil {
		t.Error("champ absent")
	}
	m["cible.nom"] = "X"
	m["source.valeurs"] = "[]"
	_, tr, err = p.Expliquer(m)
	var refus *ErreurMetier
	if !errors.As(err, &refus) || refus.Code != "VIDE" || tr.Code != "METIER.VIDE" {
		t.Fatal(tr, err)
	}
	q := controlePublic(t, "reserve")
	lot := "id,article.stock,article.quantite\n1,6,1\n2,3,0"
	if b, e := q.Simuler(lot); e == nil || b != nil || CodeErreur(e) != "METIER.QUANTITE" {
		t.Fatal(b, e)
	}
	u, _ := CompilerProjet(principal, map[string]string{"tarifs": tarifs, "factures": factures})
	v, _ := CompilerProjet(principal, map[string]string{"factures": factures, "tarifs": tarifs + "\n"})
	w, _ := CompilerProjet(principal, map[string]string{"factures": factures, "tarifs": tarifs})
	if u.Empreinte() == v.Empreinte() || u.Empreinte() != w.Empreinte() {
		t.Fatal("identité des sources")
	}
}

func TestRepli(t *testing.T) {
	for _, c := range []struct{ exp, code string }{
		{"essayer(1 / 0, 7) = 7", "DIVISION_ZERO"},
		{"essayer(5 / 2, 7) = 7", "PRECISION"},
		{"essayer(9223372036854775807 + 1, 7) = 7", "DEPASSEMENT"},
		{"essayer(1 h - 2 h, 7 s) = 7 s", "DUREE_NEGATIVE"},
		{"essayer(7, 1 / 0) = 7", ""},
		{"essayer(essayer(2 / 0, 3), 4) = 3", "DIVISION_ZERO"},
	} {
		p := compilerTest(t, "entrée x : entier\nsi "+c.exp+" alors vérifier")
		d, tr, e := p.Expliquer(map[string]string{"x": "1"})
		if e != nil || d.Action != "vérifier" || c.code != "" && tr.Etapes[0].Etat != c.code {
			t.Fatalf("%s %v %v", c.exp, e, tr)
		}
	}
	for _, exp := range []string{"essayer(1 / 0, 2 / 0)", "essayer(élément([1], 0), 3)"} {
		p := compilerTest(t, "entrée x : entier\nsi "+exp+" > 0 alors vérifier")
		if _, e := p.Evaluer(map[string]string{"x": "1"}); e == nil {
			t.Fatal(exp)
		}
	}
	p := controlePublic(t, "rendement")
	if b, e := p.Simuler("id,lot.pieces,lot.heures\nX,2,NaN"); b != nil || e == nil {
		t.Fatal("repli abusif")
	}
}

func TestRejets04(t *testing.T) {
	fin := "règle r\nentrée objet : T\nsi objet.a = 1 alors vérifier\nsinon conserver\nfin"
	def := "structure T\nchamp a : entier\nfin\n"
	for _, src := range []string{def + def + fin, "structure T\nfin\n" + fin, "structure T\nchamp a : T\nfin\n" + fin,
		"structure T\nchamp a : entier\nchamp a : entier\nfin\n" + fin, def + strings.Replace(fin, "objet.a", "objet.b", 1),
		def + strings.Replace(fin, "si objet", "soit objet = 1\nsi objet", 1),
		strings.Replace(def+fin, "structure T", "structure entier", 1),
		def + strings.Replace(fin, "alors vérifier", "alors vérifier requiert droit", 1),
		def + strings.Replace(fin, "alors vérifier", "alors proposer \"ok\" requiert \"x\"", 1),
		def + strings.Replace(fin, "objet.a = 1", "essayer(1, vrai) = 1", 1),
		def + strings.Replace(fin, "si objet", "exiger faux sinon erreur test \"\"\nsi objet", 1),
		def + strings.Replace(fin, "si objet", strings.Repeat("exiger faux sinon erreur test \"invalide\"\n", 2)+"si objet", 1),
	} {
		if _, e := Compiler(src); e == nil {
			t.Fatal(src)
		}
	}
	var s strings.Builder
	s.WriteString("structure T\n")
	for i := 0; i < 33; i++ {
		fmt.Fprintf(&s, "champ x%d : entier\n", i)
	}
	if _, e := Compiler(s.String() + "fin\n" + fin); e == nil {
		t.Error("trop de champs")
	}
}
func FuzzListesNumeriques(f *testing.F) {
	for _, s := range []string{"[]", "[1,3,4]", "[0.1,-0.3]", "[ ]", "[1,]", "[1,\t2]", "[" + strings.Repeat("1,", 32) + "1]", "[-9223372036854775808]", "[1,\u202e2]", "[1,\u20072]"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > MaxValeur+8 {
			return
		}
		for _, nom := range []string{"décimal", "entier"} {
			d := domaine{typeNom: "liste", element: nom}
			x := contexte(true)
			a, e1 := d.decoder(x, s)
			b, e2 := d.lireListe(x, s)
			if (e1 == nil) != (e2 == nil) || e1 == nil && (a.liste.n != b.liste.n || !reflect.DeepEqual(a.liste.elements[:a.liste.n], b.liste.elements[:b.liste.n])) {
				t.Fatal(s, nom, e1, e2)
			}
			x.liberer()
		}
	})
}
