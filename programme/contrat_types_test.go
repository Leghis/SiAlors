package programme

import (
	"fmt"
	"strconv"
	"strings"
	"testing"
)

const modeleDev4 = `utiliser json
type Grammes = entier
type Centimes = entier
variante Offre = Tarif(Centimes) ou Refus(texte) ou AVerifier
structure Envoi[A]
 champ poids : Grammes
 champ offre : A
 champ note : option(texte)
fin
programme essai
`

func TestJSONDev4(t *testing.T) {
	deuxMachines(t, modeleDev4+`  soit poids = Grammes(400)
  afficher json.encoder(poids)
  afficher json.encoderType(poids)
  afficher valeur(json.decoder(json.encoder(poids),"Grammes")).valeur
  afficher valide(json.decoderType(json.encoderType(poids),"Centimes"))
  afficher valide(json.decoderType(json.encoder(poids),"Grammes"))
  soit lot = [Envoi(poids,Tarif(Centimes(290)),option(texte)),Envoi(poids,AVerifier(),présent("été"))]
  soit retour = json.decoderType(json.encoderType(lot),"liste(Envoi(Offre))")
  vérifier valide(retour)
  afficher json.encoderType(valeur(retour))
  afficher json.encoder(valeur(json.decoder(json.encoder(Refus("limite")), "Offre")))
fin`, "{\"valeur\":400}\n{\"Grammes\":400}\n400\nfaux\nfaux\n"+`[{"poids":{"Grammes":400},"offre":{"Tarif":{"Centimes":290}},"note":null},{"poids":{"Grammes":400},"offre":{"AVerifier":null},"note":"été"}]
{"Refus":"limite"}
`)
	for _, s := range []string{`{}`, `{"Autre":null}`, `{"AVerifier":0}`, `{"Tarif":null}`,
		`{"Tarif":{"Grammes":290}}`, `{"Tarif":{"valeur":290}}`, `{"Tarif":{"Centimes":1e3}}`,
		`{"Tarif":{"Centimes":290,"Centimes":290}}`, `{"Tarif":{"Centimes":290,"Grammes":500}}`,
		`{"AVerifier":null,"AVerifier":null}`, `{"Refus":"a","AVerifier":null}`, `{"Refus":"a"}{}`,
		`{"Tarif":{"Centimes":9223372036854775808}}`, `{"Tarif":{"Centimes":0.1}}`, `{"Tarif":42}`,
	} {
		for _, verbe := range []string{"decoder", "decoderType", "projeter"} {
			deuxMachines(t, modeleDev4+fmt.Sprintf("  afficher valide(json.%s(%s,\"Offre\"))\nfin", verbe, strconv.Quote(s)), "faux\n")
		}
	}
}
func TestRefusTypeJSONDev4(t *testing.T) {
	c := amorcer(t)
	for _, s := range []string{"choix", "liste(T)", "liste(Offre)extra", "liste()", "liste(Offre,)", "Envoi(Offre,entier)", "Envoi", "option(option(Offre))", "interne.Prix", "fonction(entier)", "octets", "liste(" + strings.Repeat("option(", 50) + "Offre" + strings.Repeat(")", 51)} {
		_, _, e, f := deuxTypes(t, c, modeleDev4+fmt.Sprintf(" afficher valide(json.decoderType(\"{}\",%s))\nfin", strconv.Quote(s)), nil)
		if e == nil || f == nil {
			t.Fatal(s, e, f)
		}
	}
	_, _, e, f := deuxTypes(t, c, modeleDev4+" soit k=\"Offre\"\n afficher valide(json.decoderType(\"{}\",k))\nfin", nil)
	if e == nil || f == nil {
		t.Fatal(e, f)
	}
}
func FuzzEtiquettesJSON(f *testing.F) {
	p, e := Compiler(modeleDev4+" afficher 1\nfin", nil)
	if e != nil {
		f.Fatal(e)
	}
	for _, s := range []string{`{"Tarif":{"Centimes":290}}`, `{"Refus":"été"}`, `{"AVerifier":null}`, `{"Refus":null}`, `{"Tarif":{"Grammes":400}}`, `{"AVerifier":null,"AVerifier":null}`} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 4096 {
			return
		}
		m := machine{p: p, op: Options{Budget: Budget}}
		v := m.decoderJSON(s, "Offre", false, true)
		if v.n != 0 {
			return
		}
		r := m.encoderJSON("Offre", v.p.seq[0], true).s
		rep := m.decoderJSON(r, "Offre", false, true)
		if rep.n != 0 || m.encoderJSON("Offre", rep.p.seq[0], true).s != r {
			t.Fatal("aller-retour JSON")
		}
	})
}

func TestEcritureExacteDev4(t *testing.T) {
	p, e := Compiler(modeleDev4+" afficher 1\nfin", nil)
	if e != nil {
		t.Fatal(e)
	}
	ref := *p
	ref.reference = true
	for _, texte := range []string{"", "sans accents", "des guillemets \"", "barre \\", "a&b<>", "\u0000\u001f", "écarté", "\u2028", "📦", strings.Repeat("a", 4096)} {
		var sortie string
		var avant Rapport
		for _, q := range []*Programme{&ref, p} {
			m := machine{p: q, op: Options{Budget: Budget}}
			xs := m.objet(150, false)
			for j := range xs.seq {
				xs.seq[j] = valeur{s: texte}
			}
			v := m.encoderJSON("liste(texte)", valeur{p: xs}, true)
			if q == &ref {
				sortie, avant = v.s, m.res
			} else if v.s != sortie || avant != m.res {
				t.Fatal("sortie ou budget différent", len(texte), avant, m.res)
			}
			z := m.decoderJSON(v.s, "liste(texte)", false, true)
			if z.n != 0 || z.p.seq[0].p.seq[149].s != texte {
				t.Fatal("valeur perdue", len(texte))
			}
		}
	}
}
