package programme

import (
	"fmt"
	"os"
	"strings"
	"testing"
)

func TestExemples(t *testing.T) {
	for _, ex := range []struct{ nom, out, mod string }{{"devis", "3000,00 EUR\n", "tarif"}, {"panier", "3000,00 EUR\n", ""}, {"tri", "1,12 EUR\n2,10 EUR\n3,15 EUR\n3,15 EUR\n2\n", "series"}, {"trajet", "vrai\nfaux\n", ""}} {
		t.Run(ex.nom, func(t *testing.T) {
			lire := func(n string) string {
				b, e := os.ReadFile("../projets/programmes/" + ex.nom + "/" + n + ".sialors")
				if e != nil {
					t.Fatal(e)
				}
				return string(b)
			}
			m := map[string]string{}
			if ex.mod != "" {
				s, ok := Standard(ex.mod)
				if !ok {
					s = lire(ex.mod)
				}
				m[ex.mod] = s
			}
			for _, c := range []func(string, map[string]string) (*Programme, error){Compiler, Reference} {
				p, e := c(lire("principal"), m)
				if e != nil {
					t.Fatal(e)
				}
				if _, e := p.Tester(); e != nil {
					t.Fatal(e)
				}
				r, e := p.Executer(Options{Acces: func(d, v string) (string, error) {
					if d != "lecture:commandes.csv" {
						return "", fmt.Errorf("droit imprévu")
					}
					return "reference,prix_centimes,quantite\n" + strings.Repeat("A,300,2\n", 500), nil
				}})
				if e != nil || r.Sortie != ex.out {
					t.Fatalf("%+v, %v", r, e)
				}
			}
		})
	}
}

func TestFrontieres(t *testing.T) {
	for _, tc := range []struct{ corps, attendu string }{
		{"soit x = 1\nx devient 2", "fixe"},
		{"variable a = 0\na devient faux", "entier"},
		{"afficher 9223372036854775807 + 1", "dépassement"},
		{"afficher 3 / 2", "inexact"},
		{"afficher 1 / 0", "division par zéro"},
		{"afficher [2][1]", "hors limites"},
		{"afficher taille(intervalle(0, 100001))", "intervalle"},
		{"afficher valeur(option(texte))", "absente"},
		{"tant que vrai\nfin", "budget"},
		{"soit lecture = 3", "réservé"},
		{"requiert lecture \"../secret\"", "local"},
		{"afficher horloge()", "droit"},
		{"requiert horloge\nafficher horloge()", "refusé"},
		{"afficher inconnu(1)", "inconnue"},
		{"si vrai alors\n afficher 1\nsinon\n afficher 1 + vrai\nfin", "impossible"},
	} {
		p, e := Compiler("programme essai\n"+tc.corps+"\nfin", nil)
		if e == nil {
			_, e = p.Executer(Options{Budget: 1000})
		}
		if e == nil || !strings.Contains(e.Error(), tc.attendu) {
			t.Errorf("%s : %v, attendu %s", tc.corps, e, tc.attendu)
		}
	}
}
func TestFonctions(t *testing.T) {
	src := `utiliser textes
utiliser json
utiliser maths
utiliser temps
utiliser compression
utiliser calculs
fonction factorielle(n : entier) : entier
  si n < 2 alors
    retourner 1
  sinon
    retourner n * factorielle(n - 1)
  fin
fin
fonction nom(n : entier) : texte
  selon n
  cas 1 alors
    retourner "un"
  cas 2 alors
    retourner "deux"
  sinon
    retourner "autre"
  fin
fin
programme verifier_programme
  vérifier nom(2) = "deux" et nom(3) = "autre"
  vérifier factorielle(10) = 3628800
  vérifier calculs.borner(80, 1, 42) = 42
  vérifier vrai ou 1 / 0 = 0
  vérifier 12.25 * 2 = 24.50
  vérifier non valide(textes.entier("douze"))
  vérifier textes.majuscules("été") = "ÉTÉ"
  vérifier temps.jour("2026-12-21") = 1
  vérifier textes.correspond("A21", "^A[0-9]+$")
  vérifier textes.joindre(textes.decouper("a-b", "-"), ":") = "a:b"
  vérifier compression.decompresser(compression.compresser("école")) = "école"
  vérifier maths.arrondir(maths.racine(flottant(25))) = 5
  vérifier raison(échec(0, "abandon")) = "abandon"
  vérifier valeur(succès(1, "")) = 1
  soit data = json.lire("{\"a\":\"b\"}")
  vérifier json.ecrire(data) = "{\"a\":\"b\"}"
  variable xs = [1, 2]
  soit ys = xs
  xs[0] devient 3
  ajouter 4 à xs
  vérifier taille(ys) = 2 et ys[0] = 1
  variable prix = dictionnaire(texte, entier)
  prix["café"] devient 300
  soit avant = prix
  prix["café"] devient 400
  vérifier avant["café"] = 300
  vérifier taille(clés(prix)) = 1
fin`
	mod, _ := Standard("calculs")
	p, e := Compiler(src, map[string]string{"calculs": mod})
	if e != nil {
		t.Fatal(e)
	}
	if _, e = p.Executer(Options{}); e != nil {
		t.Fatal(e)
	}
}
func TestRefusFonctions(t *testing.T) {
	for _, f := range []string{"fonction secret() : entier = horloge()", "fonction secret() : entier\n si vrai alors\n retourner 1\n fin\nfin", "fonction secret() : entier = secret()"} {
		p, e := Compiler(f+"\nprogramme exemple\nafficher secret()\nfin", nil)
		if e == nil {
			_, e = p.Executer(Options{})
		}
		if e == nil {
			t.Fatal(f)
		}
	}
}
func TestEquivalence(t *testing.T) {
	for _, init := range []string{"0", "9223372036854775806"} {
		for _, expr := range []string{"i", "i * i", "i + i", "i - i", "i % i"} {
			for _, budget := range []int{3, 12, 10000} {
				source := "programme calcul\nvariable x = " + init + "\npour chaque i dans intervalle(1, 50)\nx devient x + " + expr + "\nfin\nafficher x\nfin"
				p, e := Compiler(source, nil)
				if e != nil {
					t.Fatal(e)
				}
				ref, e := Reference(source, nil)
				if e != nil {
					t.Fatal(e)
				}
				a, x := p.Executer(Options{Budget: budget})
				b, y := ref.Executer(Options{Budget: budget})
				if a.Sortie != b.Sortie || a.Operations != b.Operations || fmt.Sprint(x) != fmt.Sprint(y) {
					t.Errorf("%s : %+v %v / %+v %v", expr, a, x, b, y)
				}
			}
		}
	}
}
func FuzzProgramme(f *testing.F) {
	for _, v := range []string{"programme p\nfin", "programme p\nsoit x = 1\nafficher x\nfin", "fonction f(n : entier) : entier = f(n)\nprogramme p\nafficher f(1)\nfin", "programme p\nsi vrai alors\nfin\nfin", "utiliser series\nprogramme p\nafficher 1\nfin"} {
		f.Add(v)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 4096 {
			return
		}
		q, e := Charger(s, nil)
		if e != nil {
			return
		}
		p, e := q.Compiler()
		if e != nil {
			return
		}
		_, _ = p.Executer(Options{Budget: 10000})
	})
}

func TestGroupementsEtBudgets(t *testing.T) {
	for _, cle := range []string{"i", "i % 97", "i / 0", "i + 8"} {
		for _, op := range []string{"+ 1", "- 2", "* 3", "+ 9223372036854775807"} {
			for _, budget := range []int{50, 100000} {
				s := `programme comptage
 variable c = dictionnaire(entier, entier)
 c[0] devient 1
 soit origine = c
 pour chaque i dans intervalle(0, 160)
  soit k = ` + cle + `
  c[k] devient ou_sinon(chercher(c, k), 0) ` + op + `
 fin
 vérifier origine[0] = 1 et taille(origine) = 1
 pour chaque k dans clés(c)
  afficher c[k]
 fin
fin`
				p, e := Compiler(s, nil)
				if e != nil {
					t.Fatal(e)
				}
				ref, e := Reference(s, nil)
				if e != nil {
					t.Fatal(e)
				}
				a, x := p.Executer(Options{Budget: budget})
				b, y := ref.Executer(Options{Budget: budget})
				if a.Sortie != b.Sortie || a.Operations != b.Operations || fmt.Sprint(x) != fmt.Sprint(y) {
					t.Errorf("%s : %v %v", s, x, y)
				}
			}
		}
	}
}
func TestAccessibilite(t *testing.T) {
	mods := map[string]string{"calcul": "module calcul\n privé fonction secret() : entier = 7\nfin"}
	if _, e := Compiler("utiliser calcul\nprogramme exemple\nafficher calcul.secret()\nfin", mods); e == nil {
		t.Fatal("fonction privée accessible")
	}
	p, e := Compiler("programme maintenant\nrequiert horloge\npour chaque i dans intervalle(0, 129)\n soit instant = horloge()\nfin\nfin", nil)
	if e != nil {
		t.Fatal(e)
	}
	appels := 0
	_, e = p.Executer(Options{Acces: func(k, v string) (string, error) { appels++; return "1", nil }})
	if appels != 128 || e == nil {
		t.Fatalf("appels %d, %v", appels, e)
	}
}

func TestBouclesConditionnelles(t *testing.T) {
	for _, op := range []string{"* 37", "/ 2", "* 9223372036854775807", "- 2", "+ 17", "% 7"} {
		for _, cond := range []string{"prix >= 5", "prix > -1", "prix = 1 ou prix != 2", "prix < 0 et non faux", "prix <= 999", "vrai et prix < 9", "faux ou prix = 9"} {
			src := `programme essai
  variable cumul = 0
  pour chaque n dans intervalle(0, 100)
    soit prix = n ` + op + `
    si ` + cond + ` alors
      cumul devient cumul + prix
    sinon
      cumul devient cumul - 1
    fin
  fin
  afficher cumul
fin`
			p, e := Compiler(src, nil)
			if e != nil {
				t.Fatal(e)
			}
			ref, e := Reference(src, nil)
			if e != nil {
				t.Fatal(e)
			}
			for _, budget := range []int{25, 1500, 100000} {
				a, x := p.Executer(Options{Budget: budget})
				b, y := ref.Executer(Options{Budget: budget})
				if a.Sortie != b.Sortie || a.Operations != b.Operations || fmt.Sprint(x) != fmt.Sprint(y) {
					t.Errorf("%s : %+v %+v %v %v", src, a, b, x, y)
				}
			}
		}
	}
}

func TestReductionsFermees(t *testing.T) {
	for _, bornes := range [][2]int{{-37, 48}, {-101, -17}, {100, 500}, {0, 0}, {-1100000, -1099990}} {
		for _, terme := range []string{"i", "i * i"} {
			for _, total := range []string{"0", "-9223372036854775807", "9223372036854775700"} {
				s := fmt.Sprintf("programme somme_test\n  variable x = %s\n  pour chaque i dans intervalle(%d,%d)\n    x devient x + %s\n  fin\n  afficher x\nfin", total, bornes[0], bornes[1], terme)
				comparerVM(t, s)
			}
		}
	}
	for _, m := range []int{1, 3, 11, 55, 93, 120, 0} {
		comparerVM(t, fmt.Sprintf(`programme comptes
 variable histogramme = dictionnaire(entier,entier)
 pour chaque x dans intervalle(8,119)
   soit cle = x %% %d
   histogramme[cle] devient ou_sinon(chercher(histogramme, cle), 4) + 3
 fin
 pour chaque c dans clés(histogramme)
   afficher c
   afficher histogramme[c]
 fin
fin`, m))
	}
}
func comparerVM(t *testing.T, s string) {
	t.Helper()
	opt, e := Compiler(s, nil)
	if e != nil {
		t.Fatal(e)
	}
	ref, e := Reference(s, nil)
	if e != nil {
		t.Fatal(e)
	}
	for _, b := range []int{22, 1000000, 0} {
		x, a := opt.Executer(Options{Budget: b})
		y, d := ref.Executer(Options{Budget: b})
		if fmt.Sprint(a) != fmt.Sprint(d) || x.Sortie != y.Sortie || x.Operations != y.Operations {
			t.Fatal(s, x, y, a, d)
		}
	}
}
