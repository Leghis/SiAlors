package programme

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"testing"
)

func TestProfilsComposes(t *testing.T) {
	for _, s := range []string{"a", "élevé", "z_abc123", "99", "8.50", "\"une chaîne longue\"", "abcdefghij0123456789012345678901"} {
		for _, p := range []string{"soit a = f(@)", "étape z = appeler(a, @)", "soit m = noter(@,x,80)", "étape @ = (x - @) / y", "exiger @ > 0 et y > 0 sinon erreur FORMAT \"Valeurs positives attendues.\"", "si x >= @ ou @ != 9 alors vérifier", "soit x = f(a, b, @, z)", "soit @ = @(x,@)", "étape p = (x + y) * @", "étape p = w(@,@,@)"} {
			src := strings.ReplaceAll(p, "@", s)
			r, ok := planCourt(src, Budget)
			ref, actif := traductionNative("@SIA2-DECISION\n"+src, Budget)
			if !ok || !actif || r != ref {
				t.Fatalf("%s\n%+v\n%+v", src, r, ref)
			}
			if _, ok = planCourt(src, r.Operations-1); ok {
				t.Fatal("budget", src)
			}
		}
	}
}

func deuxMachines(t *testing.T, source string, attendu string) {
	t.Helper()
	p, e := Compiler(source, nil)
	if e != nil {
		t.Fatal(e)
	}
	img, _, e := amorcer(t).TraduireProjet(source, nil)
	if e != nil {
		t.Fatal(e)
	}
	q, e := Lier(img)
	if e != nil {
		t.Fatal(e)
	}
	for _, x := range []*Programme{p, q} {
		r, e := x.Executer(Options{})
		if e != nil || r.Sortie != attendu {
			t.Fatalf("%v, reçu %q, attendu %q", e, r.Sortie, attendu)
		}
	}
}
func TestOutilsRC8(t *testing.T) {
	deuxMachines(t, `utiliser textes
programme repartition
  afficher quotient(17, 5)
  afficher quotient(0 - 17, 5)
  afficher minimum([12,4,8])
  afficher maximum([1.2,6.3,0.5])
  afficher valeur(textes.decimal("6.3"))
  afficher valide(textes.decimal("1.2345678"))
  afficher textes.remplacer("été été", "été", "hiver")
fin`, "3\n-3\n4\n6.300000\n6.300000\nfaux\nhiver hiver\n")
}

const modeleJSON = `utiliser json
structure Point
  champ t : décimal
  champ actif : booléen
fin
structure Serie
  champ ville : texte
  champ points : liste(Point)
  champ age : option(entier)
fin
programme meteo
`

func TestJSONType(t *testing.T) {
	for _, tc := range []struct{ nom, s, sortie string }{
		{"decoder", `{"ville":"Liège","points":[{"t":-6.3,"actif":true}]}`, `{"ville":"Liège","points":[{"t":-6.300000,"actif":true}],"age":null}`},
		{"projeter", `{"ville":"Lyon","points":[],"age":12,"extra":[{"x":null}]}`, `{"ville":"Lyon","points":[],"age":12}`},
		{"decoder", `{"ville":"A","points":[],"age":null}`, `{"ville":"A","points":[],"age":null}`},
	} {
		deuxMachines(t, modeleJSON+fmt.Sprintf("  soit r = json.%s(%s, \"Serie\")\n  afficher json.encoder(valeur(r))\nfin", tc.nom, strconv.Quote(tc.s)), tc.sortie+"\n")
	}
	for _, s := range []string{`{"ville":"A","points":[],"x":1}`, `{"ville":"A","ville":"B","points":[]}`, `{"ville":"A","points":null}`, `{"points":[]}`, `{"ville":"A","points":[],"age":"12"}`, `{"ville":"A","points":[{"t":0.1234567,"actif":true}]}`, `{"ville":"A","points":[]}null`, `{"ville":"A","points":[],"age":9223372036854775808}`} {
		deuxMachines(t, modeleJSON+fmt.Sprintf("  afficher valide(json.decoder(%s, \"Serie\"))\nfin", strconv.Quote(s)), "faux\n")
	}
	for _, s := range []string{`{"x":1,"x":2}`, strings.Repeat("[", 40) + "1" + strings.Repeat("]", 40), `"\ud800"`} {
		j := `{"ville":"A","points":[],"hors":` + s + "}"
		deuxMachines(t, modeleJSON+fmt.Sprintf("  afficher valide(json.projeter(%s, \"Serie\"))\nfin", strconv.Quote(j)), "faux\n")
	}
}

func TestMeteoLocale(t *testing.T) {
	src, e := os.ReadFile("../projets/programmes/meteo/principal.sialors")
	if e != nil {
		t.Fatal(e)
	}
	img, q, e := amorcer(t).TraduireProjet(string(src), nil)
	if e != nil {
		t.Fatal(e)
	}
	p, e := Lier(img)
	if e != nil {
		t.Fatal(e)
	}
	ref, e := q.Compiler()
	if e != nil {
		t.Fatal(e)
	}
	for _, m := range []*Programme{p, ref} {
		for _, cas := range []struct{ reponse, attendu string }{
			{`{"results":[{"latitude":48.5,"longitude":1.5,"name":"Ville test","ignored":1}]}`, "Ville test · -6.300000 °C\n"},
			{`{}`, "Ville inconnue."},
			{`{"results":[]}`, "Ville inconnue."},
			{`{"results":true}`, "Réponse de recherche illisible."},
			{"", "Recherche indisponible."},
		} {
			n := 0
			r, e := m.Executer(Options{Acces: func(d, s string) (string, error) {
				if d != "arguments" {
					t.Fatal(d)
				}
				return `["Ville test"]`, nil
			}, Effet: func(op string, a []any) (any, error) {
				n++
				if op != "réseau.interroger" {
					t.Fatal(op)
				}
				if n == 1 {
					if cas.reponse == "" {
						return nil, fmt.Errorf("privé")
					}
					return cas.reponse, nil
				}
				if fmt.Sprint(a[1]) != "[48.500000 1.500000]" {
					t.Fatal(a)
				}
				return `{"current":{"temperature_2m":-6.3}}`, nil
			}})
			if strings.HasSuffix(cas.attendu, "\n") {
				if e != nil || r.Sortie != cas.attendu || n != 2 {
					t.Fatal(r, e, n)
				}
			} else if e == nil || !strings.Contains(e.Error(), cas.attendu) || n != 1 {
				t.Fatal(cas, e, n)
			}
		}
	}
}

func TestProtectionRC8(t *testing.T) {
	for _, s := range []string{
		"afficher quotient(3,0)",
		"afficher quotient(0 - 9223372036854775807 - 1,0 - 1)",
		"afficher minimum(liste(entier))",
		"afficher textes.remplacer(\"a\", \"\", \"z\")",
		"vérifier faux sinon \"Refus attendu\"",
	} {
		src := "utiliser textes\nprogramme essai\n  " + s + "\nfin"
		p, e := Compiler(src, nil)
		if e != nil {
			t.Fatal(e)
		}
		if _, e = p.Executer(Options{}); e == nil {
			t.Fatal("absence de refus", s)
		}
	}
	for _, s := range []string{
		"soit nom = \"Serie\"\n afficher json.decoder(\"{}\", nom)",
		"afficher json.decoder(\"{}\", \"Inconnue\")",
		"afficher json.decoder(1, \"Serie\")",
	} {
		src := modeleJSON + " " + s + "\nfin"
		if _, e := Compiler(src, nil); e == nil {
			t.Fatal("type dynamique", s)
		}
		img, _, e := amorcer(t).TraduireProjet(src, nil)
		if e == nil {
			if _, e = Lier(img); e == nil {
				t.Fatal("SIA2", s)
			}
		}
	}
	c := amorcer(t)
	img, e := c.TraduireDecision("règle a\n entrée n : entier\n si n > 3 alors proposer \"ab\"\n sinon conserver\nfin", nil)
	if e != nil {
		t.Fatal(e)
	}
	for _, mot := range []string{"\x00z", "\xffq", "\"z"} {
		autre := img
		autre.Corps = strings.Replace(img.Corps, "ab", mot, 1)
		if _, e := LierDecision(autre); e == nil {
			t.Fatal("image retouchée")
		}
	}
}

func FuzzJSONType(f *testing.F) {
	p, e := Compiler(modeleJSON+" afficher 1\nfin", nil)
	if e != nil {
		f.Fatal(e)
	}
	for _, s := range []string{`{"ville":"A","points":[]}`, `{"ville":"A","points":[{"actif":false,"t":1.3}],"age":null}`, `{"ville":"\ud800","points":[]}`, `{"ville":"B","points":[],"age":1,"age":2}`} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 4096 {
			return
		}
		m := machine{p: p, op: Options{Budget: Budget}}
		v := m.lireJSON(s, "Serie", true)
		if v.n != 0 {
			return
		}
		out := m.ecrireJSON("Serie", v.p.seq[0]).s
		w := m.lireJSON(out, "Serie", false)
		if w.n != 0 || out != m.ecrireJSON("Serie", w.p.seq[0]).s {
			t.Fatal("aller-retour JSON")
		}
	})
}

func TestResteConstant(t *testing.T) {
	c := amorcer(t)
	b, e := os.ReadFile("../banc/flux/cartons.sialors")
	if e != nil {
		t.Fatal(e)
	}
	for _, k := range []string{"1", "3", "12", "97", "2500", "0"} {
		src := strings.Replace(string(b), "% 12", "% "+k, 1)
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
		if k != "0" && (p.domaine == nil || p.domaine.moduloSortie == 0) {
			t.Fatalf("forme ignorée %s · %+v · %+v", k, p.fonctions[0].code, p.fonctions[p.main].code)
		}
		for _, fin := range []string{"11\n12\n13", "-13\n", "invalide\n", "9223372036854775807\n"} {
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
