package programme

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestCalendrierV2(t *testing.T) {
	deuxMachines(t, `utiliser temps
utiliser json
structure Dossier
  champ limite : date
  champ attente : durée
  champ prix : option(décimal)
fin
programme essai
  soit jour = valeur(temps.lireDate("2028-02-28"))
  soit finMois = temps.ajouterJours(jour,1)
  soit d = valeur(temps.lireDuree("2 h"))
  afficher finMois
  afficher temps.joursEntre(finMois,jour)
  afficher temps.secondes(d)
  afficher d + d
  afficher finMois > jour et d > valeur(temps.lireDuree("30 min"))
  afficher valide(temps.lireDate("2100-02-29"))
  afficher json.encoder(Dossier(jour,d,présent(0.000001)))
  soit r = valeur(json.decoder("{\"limite\":\"2028-02-29\",\"attente\":\"0 s\"}","Dossier"))
  afficher fourni(r.prix)
  afficher valide(r.prix)
  afficher fourni(valeur(json.decoder(json.encoder(r),"Dossier")).prix)
  afficher json.encoderType(r)
fin`, `2028-02-29
-1
7200
14400 s
vrai
faux
{"limite":"2028-02-28","attente":"7200 s","prix":0.000001}
faux
faux
vrai
{"limite":"2028-02-29","attente":"0 s","prix":null}
`)
	for _, x := range []string{`jour + 1`, `jour = "2028-02-28"`, `jour < d`, `temps.ajouterJours(d,1)`, `temps.secondes(1)`, `fourni(jour)`} {
		src := `utiliser temps
programme refus
  soit jour = valeur(temps.lireDate("2028-02-28"))
  soit d = valeur(temps.lireDuree("2 h"))
  afficher ` + x + "\nfin"
		if _, e := Compiler(src, nil); e == nil {
			t.Fatal(x)
		}
		if img, _, e := amorcer(t).TraduireProjet(src, nil); e == nil {
			if _, e = Lier(img); e == nil {
				t.Fatal("SIA2", x)
			}
		}
	}
}
func TestRegleTemporelleV2(t *testing.T) {
	importer := func(n string) (string, error) {
		return `règle delai
  entrée visite : date
  entrée attente : durée
  si visite = "2028-02-29" et attente = 24 h alors proposer "Contrôler"
  sinon proposer "Attendre"
fin`, nil
	}
	src := `utiliser delai
utiliser temps
structure Faits
  champ visite : date
  champ attente : durée
fin
programme exemple
  afficher delai.decider(Faits(valeur(temps.lireDate("2028-02-29")),valeur(temps.lireDuree("1 j")))).proposition
fin`
	regle, _ := importer("delai")
	modules := map[string]string{"delai": regle}
	p, e := Compiler(src, modules)
	if e != nil {
		t.Fatal(e)
	}
	img, _, e := amorcer(t).TraduireProjet(src, importer)
	if e != nil {
		t.Fatal(e)
	}
	q, e := Lier(img)
	if e != nil {
		t.Fatal(e)
	}
	for _, x := range []*Programme{p, q} {
		r, e := x.Executer(Options{})
		if e != nil || r.Sortie != "Contrôler\n" {
			t.Fatal(r, e)
		}
	}
	invalide := strings.Replace(strings.Replace(src, "visite : date", "visite : texte", 1), `valeur(temps.lireDate("2028-02-29"))`, `"2028-02-29"`, 1)
	if _, e := Compiler(invalide, modules); e == nil {
		t.Fatal("conversion implicite")
	}
	cs := []Champ{{"d", "date"}, {"t", "durée"}}
	m, e := Decoder(cs, `{"d":"2028-02-29","t":"1 j"}`)
	if e != nil || m["t"] != "86400 s" {
		t.Fatal(m, e)
	}
	for _, s := range []string{`{"d":"2027-02-29","t":"1 j"}`, `{"d":20280229,"t":"1 j"}`, `{"d":"2028-02-29","t":60}`} {
		if _, e := Decoder(cs, s); e == nil || !json.Valid([]byte(s)) {
			t.Fatal(s)
		}
	}
}
