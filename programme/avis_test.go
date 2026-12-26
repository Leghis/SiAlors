package programme

import (
	"encoding/json"
	"fmt"
	"reflect"
	"strings"
	"testing"
)

const transactionAvis = `utiliser garantie
structure Retour
 champ jours : entier
 champ montant : décimal
fin
action deposer(x : Retour) : texte requiert gestion
 route POST "/retours" en transaction
 soit avis = garantie.consigner(x, "D1")
 retourner avis.empreinte
fin
service depot
 écouter http "127.0.0.1:9086"
 base sqlite "retours.db"
fin`
const regleAvisV5 = `utiliser seuil
règle garantie
 entrée montant : décimal
 entrée jours : entier
 si jours > 30 alors proposer "Hors délai"
 si seuil.haut(montant) alors vérifier
 sinon proposer "Revue simplifiée"
fin`

func TestV2ConsignerModules(t *testing.T) {
	c := amorcer(t)
	fichiers := map[string]string{
		"garantie": regleAvisV5,
		"seuil":    "module seuil\nutiliser limite\nfonction haut(x : décimal) : booléen = limite.depasse(x)\nfin",
		"limite":   "module limite\nfonction depasse(x : décimal) : booléen = x > 100.00\nfin",
	}
	lire := func(n string) (string, error) {
		s, ok := fichiers[n]
		if !ok {
			return "", fmt.Errorf("absent")
		}
		return s, nil
	}
	q, e := Charger(transactionAvis, lire)
	if e != nil {
		t.Fatal(e)
	}
	img, q2, e := c.TraduireProjet(transactionAvis, lire)
	if e != nil {
		t.Fatal(e)
	}
	if len(q.Modules) != 3 || !reflect.DeepEqual(q, q2) {
		t.Fatal("projets différents", q, q2)
	}
	data, e := json.Marshal(img)
	if e != nil {
		t.Fatal(e)
	}
	var copie Image
	if json.Unmarshal(data, &copie) != nil {
		t.Fatal("sérialisation")
	}
	ref, e := q.Compiler()
	if e != nil {
		t.Fatal(e)
	}
	lie, e := Lier(copie)
	if e != nil {
		t.Fatal(e)
	}
	mod := img.Dependances["garantie"]["limite"]
	copie.Dependances["garantie"]["limite"] = "corrompu"
	if _, e = Lier(copie); e == nil {
		t.Fatal("image altérée")
	}
	var attendu string
	for _, p := range []*Programme{ref, lie} {
		if !p.ConsigneAvis() {
			t.Fatal("consignation absente")
		}
		args := map[string]any{"montant": json.Number("100.000001"), "jours": int64(30)}
		var preuve Consignation
		effet := func(n string, v []any) (any, error) {
			if n != "consigner" || len(v) != 1 {
				t.Fatal(n)
			}
			preuve = v[0].(Consignation)
			return true, nil
		}
		out, e := p.Invoquer("deposer", Options{Effet: effet}, args)
		if e != nil {
			t.Fatal(e)
		}
		if preuve.Reference != "D1" || preuve.Decision.Action != "vérifier" || preuve.Decision.Ligne != 6 || preuve.Image.Modules["limite"] != mod || len(preuve.Faits) != 2 || preuve.Faits["montant"] != "100.000001" || preuve.Faits["jours"] != "30" || out != EmpreinteRegle(preuve.Image) {
			t.Fatalf("%+v", preuve)
		}
		if attendu != "" && attendu != out {
			t.Fatal("empreintes différentes")
		}
		attendu = out.(string)
		preuve.Image.Modules["limite"] = "copie"
		if _, e := p.Invoquer("deposer", Options{}, args); e == nil {
			t.Fatal("effet sans hôte")
		}
		if out, e = p.Invoquer("deposer", Options{Effet: effet}, args); e != nil || preuve.Image.Modules["limite"] != mod {
			t.Fatal(e)
		}
	}
	fichiers["limite"] = strings.Replace(fichiers["limite"], "> 100", ">= 100", 1)
	alt, _, e := c.TraduireProjet(transactionAvis, lire)
	if e != nil {
		t.Fatal(e)
	}
	if EmpreinteRegle(Image{Corps: alt.Modules["garantie"], Modules: alt.Dependances["garantie"]}) == attendu {
		t.Fatal("module changé ignoré")
	}
	for _, src := range []string{
		strings.Replace(transactionAvis, "requiert gestion", "requiert public", 1),
		strings.Replace(transactionAvis, `POST "/retours" en transaction`, `GET "/retours"`, 1),
		strings.Replace(transactionAvis, `x, "D1"`, `x, 1`, 1),
		strings.Replace(essaiRegle, "garantie.decider(Achat(vrai,91.00))", `garantie.consigner(Achat(vrai,91.00), "D1")`, 1),
	} {
		img, q, e := c.TraduireProjet(src, lire)
		if e == nil {
			if _, e = Lier(img); e == nil {
				t.Fatal("image acceptée", src)
			}
			if _, e = q.Compiler(); e == nil {
				t.Fatal("source acceptée", src)
			}
		}
	}
}

func FuzzPolitiqueAvis(f *testing.F) {
	for _, brut := range []string{
		`{"regle":"règle seuil\nfin"}`, `{"regle":"x","modules":{"base":"module base\nfin"}}`,
		`{"regle":"achat","accord":true}`, `{"regle":"x","regle":"x"}`,
		`{"modules":{"étage":"a","étage":"b"},"regle":"x"}`,
	} {
		f.Add(brut)
	}
	f.Fuzz(func(t *testing.T, brut string) {
		p, e := DecoderPolitique(brut)
		if e != nil {
			return
		}
		if !json.Valid([]byte(brut)) || len(p.Source) == 0 || len(p.Modules) > 16 {
			t.Fatal("objet de politique incorrect")
		}
		var attendu struct {
			Regle   string            `json:"regle"`
			Modules map[string]string `json:"modules"`
		}
		if json.Unmarshal([]byte(brut), &attendu) != nil || attendu.Regle != p.Source || !reflect.DeepEqual(attendu.Modules, p.Modules) {
			t.Fatal("contrat divergent")
		}
	})
}
