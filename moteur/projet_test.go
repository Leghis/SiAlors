package moteur

import (
	"fmt"
	"reflect"
	"strings"
	"sync"
	"testing"
)

const principal = `utiliser factures
règle controle
entrée montants : liste(décimal)
entrée plafond : décimal
soit valides = filtrer(montants, factures.retenir)
soit total = factures.prix(valides)
si taille(valides) = 0 alors vérifier
si total > $plafond alors proposer "Accord"
sinon conserver
fin
exemple "Deux lignes"
avec montants = [20,0,30], plafond = 55.00
alors conserver
fin`
const tarifs = `module tarifs
fonction majorer(x : décimal) : décimal = x + 2.50
fin`
const factures = `module factures
utiliser tarifs
fonction retenir(x : décimal) : booléen = x > 0
fonction prix(xs : liste(décimal)) : décimal = somme(transformer(xs, tarifs.majorer))
fin`
const jeu = "id,plafond,montants\n1,55,\"[20, 0, 30]\"\n2,54.99,\"[20,0,30]\"\n3,55,[]\n"

func TestProjet(t *testing.T) {
	sources := map[string]string{"factures": factures, "tarifs": tarifs}
	p, e := CompilerProjet(principal, sources)
	if e != nil {
		t.Fatal(e)
	}
	sources["tarifs"] = "modifié"
	inline, e := Compiler(factures + "\n" + tarifs + "\n" + principal)
	if e != nil {
		t.Fatal(e)
	}
	for _, prog := range []*Programme{p, inline} {
		if !prog.Tester()[0].OK {
			t.Fatal(prog.Tester())
		}
		b, e := prog.Simuler(jeu)
		if e != nil || !reflect.DeepEqual(b.Decisions, map[string]int{"conserver": 1, `proposer "Accord"`: 1, "vérifier": 1}) {
			t.Fatal(b, e)
		}
	}
	autre, e := CompilerProjet(strings.Replace(principal, "total >", "total >=", 1), map[string]string{"factures": factures, "tarifs": tarifs})
	if e != nil {
		t.Fatal(e)
	}
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for k := 0; k < 30; k++ {
				b, e := p.Comparer(autre, jeu)
				if e != nil || b.Changements != 1 || b.Details[0].ID != "1" {
					t.Errorf("%v %v", b, e)
				}
				d, e := p.Evaluer(map[string]string{"montants": "[20,0,30]", "plafond": "55"})
				if e != nil || d.Action != "conserver" {
					t.Errorf("%v %v", d, e)
				}
				if b, e = p.Simuler(jeu + "4,2,[9223372036854.775807]\n"); b != nil || e == nil || !strings.Contains(e.Error(), "module tarifs") {
					t.Errorf("%v %v", b, e)
				}
			}
		}()
	}
	wg.Wait()
}
func TestListes(t *testing.T) {
	p, e := Compiler(`fonction double(n : entier) : entier = 2*n
fonction produire(n : entier) : booléen = n > 0
fonction écart(a : entier, b : entier) : entier = a-b
fonction vide() : liste(entier) = []
fonction résultat(xs : liste(entier)) : entier = somme(transformer(filtrer(xs, produire), double))
règle test
entrée lignes : liste(entier)
entrée noms : liste(texte)
entrée delais : liste(durée)
entrée droits : liste(booléen)
soit différence = écart(double(4), écart(5, 3))
soit nouveaux = transformer(lignes, produire)
si taille(vide()) != 0 ou somme(vide()) != 0 alors conserver
si non contient(noms, "A,B") ou élément(noms, 2) != "Zoé" alors conserver
si maximum(delais) != 1 h ou minimum(delais) != 30 min alors conserver
si non contient(droits, vrai) ou non élément(nouveaux, 2) alors conserver
si taille([1, 2, 3]) = 3 et résultat(lignes) = 10 et différence = 6 alors vérifier
sinon conserver
fin
exemple "Listes"
avec lignes = [-1, 2, 3], noms = ["A,B", "Zoé"], delais = [1 h, 30 min], droits = [vrai, faux]
alors vérifier
fin`)
	if e != nil {
		t.Fatal(e)
	}
	if !p.Tester()[0].OK {
		t.Fatal(p.Tester())
	}
	data := map[string]string{"lignes": "[-1,2,3]", "noms": `["A,B", "Zoé"]`, "delais": "[60 min,1800 s]", "droits": "[vrai, faux]"}
	d, e := p.Evaluer(data)
	if e != nil || d.Action != "vérifier" {
		t.Fatal(d, e)
	}
	for _, modif := range [][2]string{
		{"lignes", "[1,]"}, {"lignes", "[1.1]"}, {"lignes", "[1,2] #"}, {"lignes", "[1,,2]"}, {"lignes", "[double(1)]"},
		{"noms", `["\n"]`}, {"noms", `["a""b"]`}, {"noms", "[abc]"}, {"noms", `["a",]`}, {"noms", `["A,B"]`},
		{"delais", "[]"}, {"delais", "[60]"}, {"droits", "[true]"}, {"lignes", "[" + strings.Repeat("1,", 32) + "1]"},
	} {
		k := modif[0]
		ancien := data[k]
		data[k] = modif[1]
		if d, e := p.Evaluer(data); e == nil || d != (Decision{}) {
			t.Errorf("%q : %v %v", modif, d, e)
		}
		data[k] = ancien
	}
}
func TestRejetsProjet(t *testing.T) {
	fin := "règle test\nentrée n : entier\nsi n = 1 alors vérifier\nsinon conserver\nfin"
	for _, prefixe := range []string{
		`utiliser "../secret"`, "utiliser absent", "module a\nfin", "module a\nutiliser a\nfin",
		"module a\nutiliser b\nfin\nmodule b\nutiliser a\nfin",
		tarifs + "\n" + tarifs, tarifs + "\nutiliser tarifs\nutiliser tarifs",
		"fonction f(n : entier) : entier = f(n)", "fonction f(n : entier) : entier = g(n)\nfonction g(n : entier) : entier = f(n)",
		"fonction f() : entier = n", "fonction f(a : entier, a : entier) : entier = a",
		"fonction f() : entier = vrai", "fonction f() : entier = 0\nfonction f() : entier = 1",
		"fonction taille() : entier = 3", "fonction f(n : liste(liste(entier))) : entier = 2",
		"fonction f(a : entier,b : entier,c : entier,d : entier,e : entier,g : entier,h : entier,i : entier,j : entier) : entier = 0",
		"module a\nentrée n : entier\nfin",
	} {
		if _, e := Compiler(prefixe + "\n" + fin); e == nil {
			t.Errorf("accepté %s", prefixe)
		}
	}
	for _, cond := range []string{"f()", "f(1, 2)", "f(vrai)", "tarifs.majorer(1)", "1 + vrai", "n = 1 = vrai", "n + 1.00 = 3", "[1,2] = [1,2]", "somme([vrai]) = 0", "taille(1) = 1", "taille([]) = 0", "contient([1],vrai)", "filtrer([1], f)", "taille(transformer([1],inconnue)) = 1", "élément([1],vrai) = 1", "-vrai", "n * 2", "(n + 1", "taille([" + strings.Repeat("1,", 32) + "1]) = 0"} {
		src := tarifs + "\nfonction f(n : entier) : entier = n\n" + strings.Replace(fin, "n = 1", cond, 1)
		if _, e := Compiler(src); e == nil {
			t.Errorf("condition acceptée %s", cond)
		}
	}
	for _, m := range []map[string]string{{"autre": tarifs}, {"tarifs": tarifs + "\n" + fin}, {"tarifs": strings.Repeat("x", MaxSource)}, {"": tarifs}, {"tarifs": fin}, {"../tarifs": tarifs}} {
		if _, e := CompilerProjet(fin, m); e == nil {
			t.Error("module externe invalide")
		}
	}
	var src strings.Builder
	for i := 0; i < MaxModules+1; i++ {
		fmt.Fprintf(&src, "module m%d\nfonction f() : entier = 1\nfin\n", i)
	}
	if _, e := Compiler(src.String() + fin); e == nil {
		t.Error("quota modules")
	}
	src.Reset()
	for i := 0; i < maxFonctions+1; i++ {
		fmt.Fprintf(&src, "fonction f%d() : entier = 1\n", i)
	}
	if _, e := Compiler(src.String() + fin); e == nil {
		t.Error("quota fonctions")
	}
	for _, doubler := range []bool{false, true} {
		src.Reset()
		src.WriteString("fonction f0(x : entier) : entier = x\n")
		for i := 1; i <= 17; i++ {
			corps := fmt.Sprintf("f%d(x)", i-1)
			if doubler {
				corps += " + " + corps
			}
			fmt.Fprintf(&src, "fonction f%d(x : entier) : entier = %s\n", i, corps)
		}
		if _, e := Compiler(src.String() + fin); e == nil {
			t.Error("travail excessif")
		}
	}
}
func TestErreursListes(t *testing.T) {
	for _, cond := range []string{"minimum(xs) = 1", "maximum(xs) = 1", "élément(xs, 0) = 1", "élément(xs, 1) = 1", "élément(xs, -1) = 1"} {
		p := compilerTest(t, "entrée xs : liste(entier)\nsi "+cond+" alors vérifier")
		if _, e := p.Evaluer(map[string]string{"xs": "[]"}); e == nil {
			t.Error(cond)
		}
	}
	p := compilerTest(t, "entrée xs : liste(entier)\nsi somme(xs) = 0 alors vérifier")
	if _, e := p.Evaluer(map[string]string{"xs": "[9223372036854775807,1]"}); e == nil {
		t.Error("somme")
	}
}
func FuzzProjet(f *testing.F) {
	for _, s := range []string{"[]", "[1,2,3]", "[-2.00,0,30]", "[9223372036854.775807]", `["a,b"]`, "[1,]"} {
		f.Add(s)
	}
	p, err := Compiler(tarifs + "\n" + factures + "\n" + principal)
	if err != nil {
		f.Fatal(err)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > MaxValeur {
			return
		}
		d, e := p.Evaluer(map[string]string{"montants": s, "plafond": "45.0"})
		if e != nil && d != (Decision{}) {
			t.Fatal(d)
		}
		if q, e := Compiler("fonction f() : liste(décimal) = " + s + "\nrègle r\nentrée x : entier\nsi somme(f()) > 3 alors vérifier\nsinon conserver\nfin"); e == nil {
			q.Evaluer(map[string]string{"x": "1"})
		}
	})
}

func BenchmarkProjet10000(b *testing.B) {
	p, err := CompilerProjet(principal, map[string]string{"tarifs": tarifs, "factures": factures})
	if err != nil {
		b.Fatal(err)
	}
	var csv strings.Builder
	csv.WriteString("id,montants,plafond\n")
	for i := 0; i < 10000; i++ {
		fmt.Fprintf(&csv, "atelier-%d,\"[20.00, 0.00, 30.00]\",%d\n", i, 54+i%2)
	}
	s := csv.String()
	b.ReportAllocs()
	for b.Loop() {
		r, e := p.Simuler(s)
		if e != nil || r.Total != 10000 || r.Decisions["conserver"] != 5000 || r.Decisions[`proposer "Accord"`] != 5000 {
			b.Fatal(e)
		}
	}
}

func TestCompilationParallele(t *testing.T) {
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for k := 0; k < 35; k++ {
				source := factures + "\n" + tarifs + "\n" + principal
				p, e := Compiler(source)
				if e != nil {
					t.Error(e)
					return
				}
				if _, e = Compiler("règle erreur\nentrée x : entier\nsi x > 1 alors vérifier\nsinon conserver\nfin\n#\x00"); e == nil {
					t.Error("contrôle interdit ignoré")
				}
				if !p.Tester()[0].OK {
					t.Error("portée modifiée")
				}
			}
		}()
	}
	wg.Wait()
}
