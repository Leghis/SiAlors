package programme

import (
	"context"
	"fmt"
	"math/rand/v2"
	"os"
	"strconv"
	"strings"
	"testing"
)

func testerFlux(t *testing.T, c *Programme, s string, lots []string, plan bool) {
	t.Helper()
	img, _, e := c.TraduireProjet(s, nil)
	if e != nil {
		t.Fatal(e)
	}
	p, e := Lier(img)
	if e != nil {
		t.Fatal(e)
	}
	temoin, e := Reference(s, nil)
	if e != nil {
		t.Fatal(e)
	}
	// Une permission littérale mobilise un registre supplémentaire dans
	// SIA2. Comparer les budgets sur les mêmes instructions liées.
	ref, e := Lier(img)
	if e != nil {
		t.Fatal(e)
	}
	ref.domaine = nil
	if _, e = p.Executer(Options{}); e == nil {
		t.Fatal("lecture sans permission")
	}
	for j, lot := range lots {
		acces := 0
		opt := Options{Acces: func(n, v string) (string, error) {
			if n != "lecture:mesures.txt" {
				t.Fatal(n)
			}
			acces++
			return lot, nil
		}}
		a, e1 := p.Executer(opt)
		b, e2 := ref.Executer(opt)
		v, err := temoin.Executer(opt)
		if a.Sortie != v.Sortie || fmt.Sprint(e1) != fmt.Sprint(err) {
			t.Fatalf("lecture historique, lot %d · %v / %v", j, e1, err)
		}
		if a != b || fmt.Sprint(e1) != fmt.Sprint(e2) || acces != 3 {
			t.Fatalf("lot %d, op %d/%d, octets %d/%d, accès %d, sortie identique %v, erreurs %v / %v", j, a.Operations, b.Operations, a.Memoire, b.Memoire, acces, a.Sortie == b.Sortie, e1, e2)
		}
		if j == 0 && (e1 != nil || plan && (p.domaine == nil || len(p.domaine.segments) == 0)) {
			t.Fatalf("premier lot %v, plan absent", e1)
		}
		for _, k := range []int{71, 10002, 110000, a.Operations - 1} {
			opt.Budget = k
			x, err := p.Executer(opt)
			y, h := ref.Executer(opt)
			if x != y || fmt.Sprint(err) != fmt.Sprint(h) {
				t.Fatalf("budget %d · %v / %v", k, err, h)
			}
		}
	}
}

func TestFluxMelanges(t *testing.T) {
	c := amorcer(t)
	rng := rand.New(rand.NewPCG(3, 19))
	var lots []string
	for j := 0; j < 4; j++ {
		var b strings.Builder
		b.WriteString("0\n19\n20\n199\n200\n85\n86\n87\n115\n116\n117\n")
		for k := 0; k < 1024; k++ {
			fmt.Fprintln(&b, rng.IntN(1600))
		}
		lots = append(lots, b.String())
	}
	lots = append(lots, lots[0]+"-1\n", lots[1]+"9223372036854775807\n", lots[2]+"100000001\n", lots[0], "", "0\r\n12\r\n", "1\n\n2", "9\nb", strings.Repeat("7\n", 100001))
	for _, taille := range []int{511, 512, 513, 16384, 16385} {
		lots = append(lots, strings.Repeat("25\n", taille))
	}
	lots = append(lots, lots[1]+"-9223372036854775808\n", lots[0]+"9223372036854775808\n", lots[0]+"17x\n", lots[1])
	for _, n := range []string{"capteurs", "commandes", "froid", "expeditions", "retards", "energie"} {
		b, e := os.ReadFile("../banc/flux/" + n + ".sialors")
		if e != nil {
			t.Fatal(e)
		}
		t.Run(n, func(t *testing.T) { testerFlux(t, c, string(b), lots, true) })
	}
}
func TestLectureEntiers(t *testing.T) {
	s := `utiliser fichiers
programme flux
 requiert lecture "mesures.txt"
 pour chaque i dans fichiers.entiers("mesures.txt")
   afficher i
 fin
fin`
	p, e := Compiler(s, nil)
	if e != nil {
		t.Fatal(e)
	}
	for fichier, sortie := range map[string]string{"": "", "-9223372036854775808\r\n+17\r\n9223372036854775807": "-9223372036854775808\n17\n9223372036854775807\n", "0\n": "0\n"} {
		r, e := p.Executer(Options{Acces: func(string, string) (string, error) { return fichier, nil }})
		if e != nil || r.Sortie != sortie {
			t.Fatal(fichier, e, r)
		}
	}
	for _, bad := range []string{"\n", "3\n\n", " 9", "2.1", "-9223372036854775809", "9223372036854775808", "9\u0000", "12x", "3\n+", "0x11", strings.Repeat("0\n", 100001), strings.Repeat("7", MaxFichier+1)} {
		_, e = p.Executer(Options{Acces: func(string, string) (string, error) { return bad, nil }})
		if e == nil {
			t.Fatal("contenu accepté", len(bad))
		}
	}
	ctx, annuler := context.WithCancel(context.Background())
	_, e = p.Executer(Options{Contexte: ctx, Acces: func(string, string) (string, error) { annuler(); return "2\n", nil }})
	if e == nil {
		t.Fatal("annulation ignorée")
	}
	if _, e = Compiler(strings.Replace(s, "requiert lecture", "requiert écriture", 1), nil); e == nil {
		t.Fatal("lecture sans droit")
	}
}
func TestVariationDecalage(t *testing.T) {
	c := amorcer(t)
	for _, nom := range []string{"rythme", "derive", "stable", "seuils", "anomalies"} {
		b, e := os.ReadFile("../banc/intelligence/" + nom + ".sialors")
		if e != nil {
			t.Fatal(e)
		}
		s := "utiliser fichiers\n" + strings.Replace(strings.Replace(string(b), "  pour chaque", "  requiert lecture \"mesures.txt\"\n  pour chaque", 1), "intervalle(0, 10000)", "fichiers.entiers(\"mesures.txt\")", 1)
		var lot strings.Builder
		for i := 0; i < 4800; i++ {
			fmt.Fprintln(&lot, (i*7919+311)%50491)
		}
		testerFlux(t, c, s, []string{lot.String(), lot.String() + "-9\n", lot.String() + "9223372036854775806\n"}, false)
	}
}
func TestCalculsRefuses(t *testing.T) {
	b, e := os.ReadFile("../banc/autonomie/colis.sialors")
	if e != nil {
		t.Fatal(e)
	}
	for _, expr := range []string{"pieces / limite", "pieces * 9223372036854775807", "pieces + limite", "pieces - limite", "(pieces - reste) / limite", "pieces % (limite - 3)"} {
		comparerVM(t, strings.Replace(string(b), "(pieces - reste) / limite", expr, 1))
	}
}
func TestEditionConcurrente(t *testing.T) {
	c := amorcer(t)
	for n := 0; n < 12; n++ {
		t.Run(fmt.Sprint(n), func(t *testing.T) {
			t.Parallel()
			s := fmt.Sprintf("programme essai\n afficher %d\nfin", n)
			for j := 0; j < 40; j++ {
				img, _, e := c.TraduireProjet(s, nil)
				if e != nil {
					t.Fatal(e)
				}
				p, e := Lier(img)
				if e != nil {
					t.Fatal(e)
				}
				r, e := p.Executer(Options{})
				if e != nil || r.Sortie != fmt.Sprintln(n) {
					t.Fatal(e, r.Sortie)
				}
			}
		})
	}
}

func FuzzZonesAffines(f *testing.F) {
	f.Add(uint16(0), uint16(20), uint16(200), uint8(30), uint8(5))
	f.Add(uint16(513), uint16(153), uint16(437), uint8(2), uint8(1))
	f.Fuzz(func(t *testing.T, depart, a, b uint16, k, u uint8) {
		op := []string{"<=", ">=", "<", ">", "=", "!="}[u%6]
		s := fmt.Sprintf(`fonction taux(v : entier) : entier
  si v %s %d alors
    retourner v * %d - 7
  fin
  si v + 1 >= %d alors
    retourner v - 12
  fin
  retourner 3
fin
programme lot
  pour chaque i dans intervalle(%d, %d)
    afficher taux(i)
  fin
fin`, op, int(a)%1300, k, int(b)%1300, depart%500, int(depart%500)+1025)
		p, e := Compiler(s, nil)
		if e != nil {
			t.Fatal(e)
		}
		temoin := *p
		temoin.domaine = nil
		x, err := p.Executer(Options{})
		y, h := temoin.Executer(Options{})
		if err != nil || h != nil || x != y || p.domaine == nil || len(p.domaine.segments) == 0 {
			t.Fatal(s, err, h)
		}
	})
}

func TestCoupeEtRepli(t *testing.T) {
	c := amorcer(t)
	s := `utiliser fichiers
fonction resultat(x : entier) : entier
  si 400 - x < x + 2 alors
    retourner 3 * x
  fin
  retourner 1
fin
programme lots
  requiert lecture "mesures.txt"
  pour chaque n dans fichiers.entiers("mesures.txt")
    afficher resultat(n)
  fin
fin`
	lot := strings.Repeat("100\n199\n198\n200\n202\n", 310)
	testerFlux(t, c, s, []string{lot, lot + "999999999999999999\n", lot}, true)
	for _, expr := range []string{"x / 3", "x % 77", "x * x", "x * 999999999999999999", "77 / (x - 200)"} {
		testerFlux(t, c, strings.Replace(s, "3 * x", expr, 1), []string{strings.Repeat("0\n", 312), lot}, false)
	}
}

func TestReemploiSansTrace(t *testing.T) {
	c := amorcer(t)
	c.natif = false // Vérifier explicitement le chemin interprété.
	s := "programme exemple\n afficher \"essai personnel isolé\"\nfin"
	if _, e := c.Traduire(s); e != nil {
		t.Fatal(e)
	}
	a := c.travail.libre.Load()
	if a == nil {
		t.Fatal("aucun tampon disponible")
	}
	for _, e := range a.essais {
		if e != (essaiTexte{}) {
			t.Fatal("prédicat conservé")
		}
	}
	for _, v := range a.pile[:cap(a.pile)] {
		if v != (valeur{}) {
			t.Fatal("pile non effacée")
		}
	}
	for _, p := range a.pages {
		if p.nb != 0 || p.pos != 0 {
			t.Fatal("curseur")
		}
		for _, v := range p.valeurs {
			if v != (valeur{}) {
				t.Fatal("fragment conservé")
			}
		}
		for _, v := range p.objets {
			if v.seq != nil || v.index != nil || v.textes != nil || v.groupes != nil || v.entiers != nil || v.nom != "" {
				t.Fatal("objet conservé")
			}
		}
	}
}

func TestEcritureDecimale(t *testing.T) {
	var buf [32]byte
	verifier := func(x int64) {
		if string(ajouterDecimal(buf[:0], x)) != strconv.FormatInt(x, 10) {
			t.Fatal(x)
		}
	}
	for _, x := range []int64{-1 << 63, -1, 0, 9999, 10000, 99999, 100000, 999999, 1000000, 9999999, 10000000, 99999999, 100000000, 1<<63 - 1} {
		verifier(x)
	}
	for x := int64(0); x < 10000; x++ {
		verifier(x*10000 + x)
		verifier(10000 + x)
	}
}
