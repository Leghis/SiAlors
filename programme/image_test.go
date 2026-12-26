package programme

import (
	"os"
	"path/filepath"
	"reflect"
	"sialors/compilateur"
	"sialors/moteur"
	"strings"
	"testing"
)

func amorcer(t *testing.T) *Programme {
	t.Helper()
	c, e := Lier(Image{Corps: compilateur.Amorce2()})
	if e != nil {
		t.Fatal(e)
	}
	if !c.EstCompilateur() {
		t.Fatal(c.Nom(), c.Droits)
	}
	return c
}
func TestAutoCompilation(t *testing.T) {
	c := amorcer(t)
	b, e := os.ReadFile("../compilateur/independant.sialors")
	if e != nil {
		t.Fatal(e)
	}
	ir, e := c.Traduire(string(b))
	if e != nil {
		t.Fatal(e)
	}
	if ir != compilateur.Amorce2() {
		for i, l := range strings.Split(compilateur.Amorce2(), "\n") {
			if v := strings.Split(ir, "\n"); i >= len(v) || l != v[i] {
				t.Fatalf("amorce différente ligne %d · %s", i+1, l)
			}
		}
		t.Fatal("sortie plus longue")
	}
}
func TestPariteImages(t *testing.T) {
	c := amorcer(t)
	for _, motif := range []string{
		"../projets/*/*/principal.sialors", "../banc/*/*.sialors",
		"../modeles/*/principal.sialors", "../exemples/panorama/*.sialors",
	} {
		files, _ := filepath.Glob(motif)
		for _, f := range files {
			t.Run(f, func(t *testing.T) {
				b, e := os.ReadFile(f)
				if e != nil {
					t.Fatal(e)
				}
				if !EstProgramme(string(b)) {
					return
				}
				img, q, e := c.TraduireProjet(string(b), func(n string) (string, error) {
					m, e := os.ReadFile(filepath.Join(filepath.Dir(f), n+".sialors"))
					return string(m), e
				})
				if e != nil {
					t.Fatal(e)
				}
				ref, e := q.Compiler()
				if e != nil {
					t.Fatal(e)
				}
				p, e := Lier(img)
				if e != nil {
					t.Fatal(e)
				}
				if !reflect.DeepEqual(p.Service, ref.Service) || !reflect.DeepEqual(p.Droits, ref.Droits) || p.Nom() != ref.Nom() {
					t.Fatalf("contrat différent %v / %v, %v / %v", p.Service, ref.Service, p.Droits, ref.Droits)
				}
				a, e := p.Tester()
				if e != nil {
					t.Fatal(e)
				}
				d, e := ref.Tester()
				if e != nil || a.Tests != d.Tests {
					t.Fatalf("tests différents %v, %d / %d", e, a.Tests, d.Tests)
				}
				if p.Service == nil && len(p.Droits) == 0 {
					x, e := p.Executer(Options{})
					y, f := ref.Executer(Options{})
					if x.Sortie != y.Sortie || (e == nil) != (f == nil) {
						t.Fatalf("résultats différents %v / %v", e, f)
					}
				}
			})
		}
	}
}

func TestPariteDecisions(t *testing.T) {
	c := amorcer(t)
	for _, motif := range []string{"../projets/*/*.sialors", "../exemples/*/*.sialors", "../exemples/*/*/*.sialors"} {
		fichiers, _ := filepath.Glob(motif)
		for _, f := range fichiers {
			b, e := os.ReadFile(f)
			if e != nil {
				t.Fatal(e)
			}
			if !EstDecision(string(b)) {
				continue
			}
			t.Run(f, func(t *testing.T) {
				sources := map[string]string{}
				img, e := c.TraduireDecision(string(b), func(n string) (string, error) {
					m, e := os.ReadFile(filepath.Join(filepath.Dir(f), n+".sialors"))
					sources[n] = string(m)
					return string(m), e
				})
				if e != nil {
					t.Fatal(e)
				}
				p, e := LierDecision(img)
				if e != nil {
					t.Fatal(e)
				}
				ref, e := moteur.CompilerProjet(string(b), sources)
				if e != nil {
					t.Fatal(e)
				}
				if p.Nom() != ref.Nom() || !reflect.DeepEqual(p.Entrees(), ref.Entrees()) || p.EstWorkflow() != ref.EstWorkflow() {
					t.Fatal("signature différente")
				}
				if !reflect.DeepEqual(p.Tester(), ref.Tester()) {
					t.Errorf("tests différents %v / %v", p.Tester(), ref.Tester())
				}
				if csv, e := os.ReadFile(strings.TrimSuffix(f, ".sialors") + ".csv"); e == nil {
					x, e := p.Simuler(string(csv))
					y, h := ref.Simuler(string(csv))
					if (e == nil) != (h == nil) || !reflect.DeepEqual(x, y) {
						t.Errorf("bilan différent %v / %v", e, h)
					}
				}
			})
		}
	}
}

func TestRefusImages(t *testing.T) {
	c := amorcer(t)
	for _, s := range []string{
		"programme p\n afficher 2 + vrai\nfin",
		"programme p\n afficher vrai et 4\nfin",
		"programme p\n afficher 1\nfin\nprogramme q\nfin",
		"programme p\n soit x = 1\n x devient 2\nfin",
		"programme p\n si vrai alors\n afficher 1\nfin",
		"programme p\n afficher 1\u202e\nfin",
		"utiliser fichiers\nprogramme p\n afficher fichiers.lire(\"a.csv\")\nfin",
		"utiliser fichiers\nprogramme p\n requiert lecture \"../stock.csv\"\n afficher fichiers.lire(\"../stock.csv\")\nfin",
		"utiliser fichiers\nprogramme p\n requiert lecture \"x\"\n soit x = \"x\"\n afficher fichiers.lire(x)\nfin",
		"utiliser fichiers\nfonction ecoute() : texte = fichiers.lire(\"x\")\nprogramme p\n requiert lecture \"x\"\n afficher ecoute()\nfin",
		"utiliser fichiers\nprogramme p\n requiert lecture \"x\"\nfin\ntest \"hors droits\"\n afficher fichiers.lire(\"x\")\nfin",
		"service local\n écouter http \"0.0.0.0:9000\"\nfin",
		"programme p\n afficher inconnu(1)\nfin",
		"programme p\n afficher 4 /\nfin",
		"programme p\n afficher 1\nfin\nservice local\n écouter http \"127.0.0.1:9000\"\nfin",
	} {
		img, _, e := c.TraduireProjet(s, nil)
		if e == nil {
			if p, err := Lier(img); err == nil {
				t.Errorf("accepté %s avec %v", s, p.Droits)
			}
		}
	}
	for _, s := range []string{"", "SIA2\n", "SIA2\n1 0:\n", "SIA2\n1 5:Hp\n", "SIA2\n1 1:}\n1 1:}\n", "SIA2\n1 2:Hp1:p\n2 2:Bx1:A\n3 1:}\n", "SIA2\n1 2:Hp1:p\n2 2:K11:A\n"} {
		if _, e := Lier(Image{Corps: s}); e == nil {
			t.Errorf("image acceptée %q", s)
		}
	}
	for _, s := range []string{
		"règle r\n entrée n : entier\n si n > 1 > 2 alors vérifier\n sinon conserver\nfin",
		"règle r\n entrée n : entier\n si n alors vérifier\n sinon conserver\nfin",
		"règle r\n entrée n : entier\n si n > 1 alors proposer \"ok\" requiert secret\nfin",
		"règle r\n entrée n : entier\n si n > 1 alors vérifier requiert secret\n sinon conserver\nfin",
		"règle r\n entrée n : entier\n si n entre 4 et 1 alors vérifier\n sinon conserver\nfin",
	} {
		img, e := c.TraduireDecision(s, nil)
		if e == nil {
			if _, err := LierDecision(img); err == nil {
				t.Errorf("règle acceptée %q", s)
			}
		}
	}
}

func FuzzLiaison(f *testing.F) {
	for _, s := range []string{"SIA2\n1 2:Hp1:p\n2 2:K11:A\n3 1:}\n", "SIA2\n1 2:D01:r\n2 2:D21:x1::6:entier\n3 2:D34:~B>=1:x1:19:vérifier\n4 2:D49:conserver\n5 3:D22\n", "SIA2\n1 2:Hp1:x\n"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 32768 {
			return
		}
		img := Image{Corps: s}
		if img.EstDecision() {
			_, _ = LierDecision(img)
			return
		}
		p, e := Lier(img)
		if e == nil && p.Service == nil && len(p.Droits) == 0 {
			_, _ = p.Executer(Options{Budget: 2000})
		}
	})
}
func FuzzTraduire(f *testing.F) {
	c, e := Lier(Image{Corps: compilateur.Amorce2()})
	if e != nil {
		f.Fatal(e)
	}
	for _, s := range []string{"programme p\n afficher (2+3)*4\nfin", "règle x\n entrée a : entier\n si a = 1 alors vérifier\n sinon conserver\nfin", "programme p\n si vrai alors\n afficher 3\n fin\nfin"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 2048 {
			return
		}
		if EstDecision(s) {
			img, e := c.TraduireDecision(s, nil)
			if e == nil {
				_, _ = LierDecision(img)
			}
			return
		}
		if ir, e := c.Traduire(s); e == nil {
			_, _ = Lier(Image{Corps: ir})
		}
	})
}
