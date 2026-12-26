package programme

import (
	"fmt"
	"os"
	"strings"
	"testing"
)

const ficheV2 = `structure Demande
 champ code : texte
 champ montant : décimal
fin
programme retour
 soit d = Demande(montant: 49.90, code: "R1")
 afficher d.code + " " + texte(d.montant)
fin
`

func TestChampsNommes(t *testing.T) {
	deuxMachines(t, ficheV2, "R1 49.900000\n")
	deuxMachines(t, strings.Replace(ficheV2, `montant: 49.90, code: "R1"`, `"R1",49.90`, 1), "R1 49.900000\n")
	c := amorcer(t)
	for _, s := range []string{`montant: 2.0, montant: 1.0`, `code: "R1"`, `montant: 4.0, id: "R1"`, `"R1", montant: 2.0`, `code: "R1", 2.0`, `code: "R1", montant: vrai`, `montant: 1.0, code: 42`} {
		src := strings.Replace(ficheV2, `montant: 49.90, code: "R1"`, s, 1)
		if _, e := Compiler(src, nil); e == nil {
			t.Fatal("lecteur historique", s)
		}
		img, _, e := c.TraduireProjet(src, nil)
		if e == nil {
			_, e = Lier(img)
		}
		if e == nil {
			t.Fatal("SIA2", s)
		}
	}
	img, _, e := c.TraduireProjet(ficheV2, nil)
	if e != nil {
		t.Fatal(e)
	}
	img.Corps = strings.Replace(img.Corps, "Demande:montant:code", "Demande:montant:prix", 1)
	if _, e = Lier(img); e == nil {
		t.Fatal("champ étranger accepté dans une image modifiée")
	}
}

const protection = `règle garantie
 entrée prix : décimal
 entrée ouvert : booléen
 si non ouvert alors conserver
 si prix > 90.00 alors proposer "Direction" requiert direction
 sinon proposer "Atelier"
fin
exemple "Lot"
 avec prix = 90.00, ouvert = vrai
 alors proposer "Atelier"
fin
`
const essaiRegle = `utiliser garantie
structure Achat
 champ ouvert : booléen
 champ prix : décimal
fin
programme retour
 soit r = garantie.decider(Achat(prix: 90.00, ouvert: vrai))
 afficher r.proposition
 afficher r.ligne
 afficher r.empreinte
 afficher garantie.decider(Achat(vrai,91.00)).action
fin
`

func TestAppelRegle(t *testing.T) {
	c := amorcer(t)
	importer := func(s string) (string, error) {
		if s != "garantie" {
			t.Fatal(s)
		}
		return protection, nil
	}
	img, q, e := c.TraduireProjet(essaiRegle, importer)
	if e != nil {
		t.Fatal(e)
	}
	ref, e := q.Compiler()
	if e != nil {
		t.Fatal(e)
	}
	lie, e := Lier(img)
	if e != nil {
		t.Fatal(e)
	}
	var attendu string
	for _, p := range []*Programme{lie, ref} {
		r, e := p.Executer(Options{})
		if e != nil {
			t.Fatal(e)
		}
		v := strings.Split(strings.TrimSpace(r.Sortie), "\n")
		if len(v) != 4 || v[0] != "Atelier" || v[1] != "6" || len(v[2]) != 64 || v[3] != "vérifier" {
			t.Fatal(r.Sortie)
		}
		if attendu != "" && attendu != r.Sortie {
			t.Fatal("divergence", r.Sortie, attendu)
		}
		attendu = r.Sortie
	}
	for _, s := range []string{strings.Replace(essaiRegle, "champ prix", "champ prime", 1), strings.ReplaceAll(strings.ReplaceAll(strings.Replace(essaiRegle, "décimal", "entier", 1), "90.00", "90"), "91.00", "91"), strings.Replace(essaiRegle, "prix : décimal", "prix : décimal\n champ id : texte", 1)} {
		if _, e := Compiler(s, q.Modules); e == nil {
			t.Fatal("contrat accepté")
		}
		bad, _, e := c.TraduireProjet(s, importer)
		if e == nil {
			_, e = Lier(bad)
		}
		if e == nil {
			t.Fatal("image acceptée")
		}
	}
	img.Modules["garantie"] = strings.Replace(img.Modules["garantie"], "prix", "faux", 1)
	if _, e = Lier(img); e == nil {
		t.Fatal("modification non recontrôlée")
	}
}

func TestQuotientConstant(t *testing.T) {
	c := amorcer(t)
	b, e := os.ReadFile("../banc/flux/palettes.sialors")
	if e != nil {
		t.Fatal(e)
	}
	for _, k := range []string{"1", "3", "12", "97", "2500", "0"} {
		src := strings.Replace(string(b), ", 24)", ", "+k+")", 1)
		img, _, e := c.TraduireProjet(src, nil)
		if e != nil {
			t.Fatal(e)
		}
		p, e := Lier(img)
		if e != nil {
			t.Fatal(e)
		}
		ref, e := Lier(img)
		if e != nil {
			t.Fatal(e)
		}
		ref.domaine = nil
		if k != "0" && (p.domaine == nil || !p.domaine.quotientSortie) {
			t.Fatalf("forme ignorée %s · %+v · %+v", k, p.fonctions[0].code, p.fonctions[p.main].code)
		}
		for _, fin := range []string{"11\n12\n13", "-9223372036854775808\n", "-13\n", "invalide\n", "9223372036854775807\n"} {
			for _, budget := range []int{0, 5000} {
				o := Options{Budget: budget, Acces: func(d, s string) (string, error) { return strings.Repeat("121\n0\n4\n", 320) + fin, nil }}
				a, e := p.Executer(o)
				r, f := ref.Executer(o)
				if a != r || fmt.Sprint(e) != fmt.Sprint(f) {
					t.Fatalf("k=%s, %q · %v/%v · pas %d/%d, octets %d/%d", k, fin, e, f, a.Operations, r.Operations, a.Memoire, r.Memoire)
				}
			}
		}
	}
}
