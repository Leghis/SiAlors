package programme

import (
	"context"
	"fmt"
	"math/rand/v2"
	"os"
	"reflect"
	"strings"
	"sync"
	"testing"
)

func TestDocumentLocal(t *testing.T) {
	c := amorcer(t)
	d := c.Document()
	if d.memoire.traduction < 0 || d.memoire.plan < 0 {
		t.Fatal("raccourci indisponible")
	}
	bon := "utiliser fichiers\nprogramme essai\n requiert lecture \"jour.csv\"\n afficher fichiers.lire(\"jour.csv\")\n afficher 2\n afficher 3\n afficher 4\n afficher 5\nfin\n"
	interdit := strings.Replace(bon, "requiert lecture", "requiert écriture", 1)
	for j, s := range []string{bon, bon, interdit, bon, strings.Replace(bon, "afficher 2", "afficher faux+3", 1), bon} {
		n, e := d.Valider(s)
		if (e != nil) != (j == 2 || j == 4) {
			t.Fatal(j, e)
		}
		if j == 1 && n == 0 {
			t.Fatal("aucune ligne conservée")
		}
		if j == 2 && (!strings.Contains(e.Error(), "permission") || n == 0) {
			t.Fatal(n, e)
		}
	}
	d.Oublier()
	n, e := d.Valider(bon)
	if n != 0 || e != nil {
		t.Fatal(n, e)
	}
	for _, nom := range []string{"../projets/services/achats/principal.sialors", "../projets/controles/relais.sialors", "../compilateur/independant.sialors"} {
		b, e := os.ReadFile(nom)
		if e != nil {
			t.Fatal(e)
		}
		d.Oublier()
		if _, e = d.Valider(string(b)); e != nil {
			t.Fatal(e)
		}
		n, e = d.Valider(string(b) + "\n# commentaire")
		if e != nil || n < 5 {
			t.Fatal(n, e)
		}
		t.Log(n, nom)
	}
}

func TestEditionNeReutilisePasUneAutreImage(t *testing.T) {
	c := amorcer(t)
	img, _, e := c.TraduireProjet("programme essai\nafficher 2\nfin", nil)
	if e != nil {
		t.Fatal(e)
	}
	img.Corps = strings.Replace(img.Corps, "K2", "?Z", 1)
	if _, e = Lier(img); e == nil {
		t.Fatal("édition ignorée")
	}
	img, e = c.TraduireDecision("règle cas\n entrée n : entier\n si n > 2 alors vérifier\n sinon conserver\nfin", nil)
	if e != nil {
		t.Fatal(e)
	}
	img.Corps = strings.Replace(img.Corps, "~B>", "~BQ", 1)
	if _, e = LierDecision(img); e == nil {
		t.Fatal("édition du plan ignorée")
	}
}

func TestDomaineEtSorties(t *testing.T) {
	c := amorcer(t)
	for _, nom := range []string{"autonomie/colis", "autonomie/previsions", "intelligence/anomalies", "intelligence/rythme", "intelligence/derive", "intelligence/seuils", "intelligence/stable", "intelligence/offres"} {
		t.Run(nom, func(t *testing.T) {
			b, e := os.ReadFile("../banc/" + nom + ".sialors")
			if e != nil {
				t.Fatal(e)
			}
			for _, plage := range []string{"0, 10000", "127, 10057", "21021, 31021", "3, 10002", "-2, 10235", "0, 0"} {
				s := strings.Replace(string(b), "0, 10000", plage, 1)
				img, _, e := c.TraduireProjet(s, nil)
				if e != nil {
					t.Fatal(e)
				}
				p, e := Lier(img)
				if e != nil || p.domaine == nil {
					t.Fatal("plan attendu", e)
				}
				v, e := Compiler(s, nil)
				if e != nil {
					t.Fatal(e)
				}
				v.domaine = nil
				for _, o := range []Options{{}, {}, {Budget: 51}, {Budget: 100003}} {
					a, err := p.Executer(o)
					z, h := v.Executer(o)
					if a != z || fmt.Sprint(err) != fmt.Sprint(h) {
						t.Fatalf("plage %s, op %d/%d, mémoire %d/%d, sorties %v, erreurs %v / %v", plage, a.Operations, z.Operations, a.Memoire, z.Memoire, a.Sortie == z.Sortie, err, h)
					}
				}
				if plage == "0, 10000" && p.domaine.taille() == 0 {
					t.Fatal("plan inactif")
				}
			}
		})
	}
}

func TestDomaineSansEffet(t *testing.T) {
	base := "fonction calcul(x : entier) : entier = x + 1\nprogramme essai\n pour chaque i dans intervalle(0, 1000)\n  afficher calcul(i%11)\n fin\nfin"
	for _, v := range []string{
		"utiliser fichiers\n" + strings.Replace(strings.Replace(base, "programme essai", "programme essai\n requiert lecture \"x\"", 1), "afficher calcul", "afficher fichiers.lire(\"x\")\n  afficher calcul", 1),
		strings.Replace(base, "calcul(i%11)", "calcul(i%11)+i", 1),
		strings.Replace(base, "i%11", "i%5000", 1),
		strings.Replace(base, "x + 1", "calcul(x)", 1),
		strings.Replace(strings.Replace(base, "programme essai", "programme essai\n variable z = 0", 1), "afficher calcul", "z devient z + 1\n  afficher calcul", 1),
	} {
		p, e := Compiler(v, nil)
		if e == nil && p.domaine != nil {
			t.Fatal("plan incorrect", v)
		}
	}
	for _, s := range []string{
		strings.Replace(base, "x + 1", "10 / x", 1),
		strings.Replace(strings.Replace(base, "0, 1000", "9223372036854774000, 9223372036854775500", 1), "afficher calcul", "soit inutilise = i * 2\n  afficher calcul", 1),
		strings.Replace(base, "i%11", "(i*1000000)%11", 1),
		strings.Replace(base, "x + 1", "9223372036854775807+x", 1),
		strings.Replace(strings.Replace(base, "i%11", "(i*11)%11", 1), "x + 1", "2 / (x+1)", 1),
		strings.Replace(strings.Replace(base, "0, 1000", "9223372036854774000, 9223372036854775500", 1), "i%11", "(i*2)%11", 1),
	} {
		comparerVM(t, s)
	}
	p, e := Compiler(base, nil)
	if e != nil {
		t.Fatal(e)
	}
	var vu int
	_, e = p.Executer(Options{Observer: func(_ string, _ int, _ map[string]string) { vu++ }})
	if e != nil || vu < 1000 || p.domaine.taille() != 0 {
		t.Fatal("trace perdue", e, vu)
	}
	ctx, stop := context.WithCancel(context.Background())
	stop()
	if _, e = p.Executer(Options{Contexte: ctx}); e == nil || p.domaine.taille() != 0 {
		t.Fatal("annulation ignorée")
	}
	var wg sync.WaitGroup
	for k := 0; k < 12; k++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			r, e := p.Executer(Options{})
			if e != nil || strings.Count(r.Sortie, "\n") != 1000 {
				t.Error("exécution concurrente", e)
			}
		}()
	}
	wg.Wait()
}

func TestSommesConditionnelles(t *testing.T) {
	b, e := os.ReadFile("../banc/programmes/remises.sialors")
	if e != nil {
		t.Fatal(e)
	}
	hasard := rand.New(rand.NewPCG(101, 2))
	for j := 0; j < 220; j++ {
		a := hasard.IntN(10000) - 100
		hi := a + hasard.IntN(2200)
		expr := fmt.Sprintf("(numero * %d) %% %d + %d", 1+hasard.IntN(32), 4+hasard.IntN(250), hasard.IntN(200))
		if j%6 == 0 {
			expr = "numero + 22"
		}
		cas := strings.NewReplacer("0, 10000", fmt.Sprintf("%d, %d", a, hi), "(numero * 37) % 9700 + 300", expr, ">= 5000", []string{">", "<", "<=", ">="}[j%4]+" "+fmt.Sprint(hasard.IntN(400))).Replace(string(b))
		if j%5 == 0 {
			cas = strings.Replace(cas, "total = 0", "total = 9223372036854775801", 1)
		}
		comparerVM(t, cas)
	}
	p, e := Compiler(string(b), nil)
	if e != nil {
		t.Fatal(e)
	}
	if !sommeActive(p) {
		t.Fatal("réduction absente")
	}
}
func sommeActive(p *Programme) bool {
	for _, i := range p.fonctions[p.main].code {
		if i.iteration != nil && i.iteration.tranches != nil {
			return true
		}
	}
	return false
}
func TestFragments(t *testing.T) {
	for mot, attendu := range map[string]int64{"": 0, "x": 0, "a": 1, "à": 1, "b": 3, "ab": 0, "a à": 0, "=": 4, "<=": 4, "<": 0} {
		if obtenu := groupe(mot, "a à||b|= <="); obtenu != attendu {
			t.Fatal(mot, obtenu)
		}
	}
	for _, q := range []struct {
		ligne string
		mots  []string
	}{
		{` ab_à 20.5 >= "é # ligne" # commentaire`, []string{"ab_à", "20.5", ">=", `"é # ligne"`}},
		{` "avec \"guillemets\""  <= 1`, []string{`"avec \"guillemets\""`, "<=", "1"}},
		{` "début`, []string{"!", "guillemet fermant manquant"}},
	} {
		m := machine{op: Options{Budget: Budget}}
		var obtenu []string
		for _, v := range m.fragments(q.ligne, "<>=.", "<= >=", "#").p.seq {
			obtenu = append(obtenu, v.s)
		}
		if !reflect.DeepEqual(q.mots, obtenu) {
			t.Fatalf("%q / %q", q.mots, obtenu)
		}
	}
}

func TestEntiersCourts(t *testing.T) {
	for _, n := range []int{-10, -9, -1, 0, 9, 10, 99, 100} {
		s := fmt.Sprintf("fonction code(x : entier) : entier = %d + x %% 1\nprogramme nombres\n  pour chaque i dans intervalle(5, 1029)\n    afficher code(i %% 7)\n  fin\nfin", n)
		comparerVM(t, s)
	}
}

func TestRefusAvantAcces(t *testing.T) {
	p, e := Compiler("programme testeur\n requiert arguments\n afficher taille(arguments())\nfin", nil)
	if e != nil {
		t.Fatal(e)
	}
	ctx, stop := context.WithCancel(context.Background())
	stop()
	_, e = p.Executer(Options{Contexte: ctx, Acces: func(string, string) (string, error) { t.Fatal("appel malgré l’annulation"); return "", nil }})
	if e == nil {
		t.Fatal("annulation ignorée")
	}
}

func FuzzPetitsDomaines(f *testing.F) {
	f.Add(uint16(2), uint8(19), uint8(5), uint8(3), uint8(5), false)
	f.Add(uint16(17), uint8(3), uint8(7), uint8(5), uint8(1), true)
	f.Fuzz(func(t *testing.T, offset uint16, p, q, k, l uint8, signe bool) {
		depart := int(offset)
		if signe {
			depart = -depart
		}
		s := fmt.Sprintf(`fonction prix(a : entier, b : entier) : entier
  si a >= b alors
    retourner a - b
  fin
  retourner b * b
fin
programme calcul
  pour chaque i dans intervalle(%d, %d)
    afficher prix(i * %d %% %d, i * %d %% %d)
  fin
fin`, depart, depart+601, 1+int(k), 1+int(p%17), 1+int(l), 1+int(q%13))
		comparerVM(t, s)
	})
}

// Les données de l'hôte changent d'ordre, se répètent puis deviennent
// négatives. La machine ne mémorise ni les arguments ni les sorties.
func TestDomaineListeHostile(t *testing.T) {
	src := `utiliser textes
fonction plafond(x : entier, y : entier) : entier
  si x < y alors
    retourner y
  fin
  retourner x
fin
programme lot
  requiert arguments
  variable dossiers = liste(entier)
  pour chaque v dans arguments()
    ajouter valeur(textes.entier(v)) à dossiers
  fin
  pour chaque n dans dossiers
    afficher plafond(n * 7 % 11, n % 5)
  fin
fin`
	c := amorcer(t)
	img, _, e := c.TraduireProjet(src, nil)
	if e != nil {
		t.Fatal(e)
	}
	p, e := Lier(img)
	if e != nil || p.domaine == nil {
		t.Fatal("plan absent", e)
	}
	ref, e := Reference(src, nil)
	if e != nil {
		t.Fatal(e)
	}
	for j := 0; j < 6; j++ {
		var nombres []string
		for k := 0; k < 1200; k++ {
			n := int64((k*31 + j*13) % 191)
			if j == 3 && k == 1177 {
				n = -1
			}
			if j == 4 && k == 1152 {
				n = 9223372036854775807
			}
			nombres = append(nombres, fmt.Sprintf("\"%d\"", n))
		}
		visites := 0
		options := Options{Acces: func(droit, s string) (string, error) {
			if droit != "arguments" {
				t.Fatalf("accès %s", droit)
			}
			visites++
			return "[" + strings.Join(nombres, ",") + "]", nil
		}}
		a, err := p.Executer(options)
		b, h := ref.Executer(options)
		if visites != 2 || a != b || fmt.Sprint(err) != fmt.Sprint(h) || (err != nil) != (j == 4) || p.domaine.taille() != 55 {
			t.Fatalf("lot %d, %d accès, %d points, erreurs %v / %v, op %d / %d, mémoire %d / %d", j, visites, p.domaine.taille(), err, h, a.Operations, b.Operations, a.Memoire, b.Memoire)
		}
	}
}

func TestEditionTransitions(t *testing.T) {
	c := amorcer(t)
	d := c.Document()
	if d.memoire.ligne < 0 {
		t.Fatal("fonction pure introuvable")
	}
	ed := *c
	ed.edition = &d.memoire
	src := "utiliser fichiers\nprogramme exemple\n  requiert lecture \"jour.csv\"\n  si vrai alors\n    afficher fichiers.lire(\"jour.csv\")\n  fin\n  afficher 1\n  afficher 1\nfin\n"
	for _, s := range []string{src, src, strings.Replace(src, "si vrai alors", "si faux alors", 1), strings.Replace(src, "lecture", "écriture", 1), strings.Replace(src, "si vrai alors", "#", 1), strings.Replace(src, "jour.csv", "jour-été.csv", 1), strings.Replace(src, "afficher 1", "afficher 1+faux", 1), src} {
		_, e := d.Valider(s)
		img, _, h := c.TraduireProjet(s, nil)
		if h == nil {
			_, h = Lier(img)
		}
		if fmt.Sprint(e) != fmt.Sprint(h) {
			t.Fatal(e, h)
		}
		opt := Options{Acces: func(string, string) (string, error) { return s, nil }}
		a, e := c.Executer(opt)
		d.memoire.index = 0
		b, h := ed.Executer(opt)
		if a != b || fmt.Sprint(e) != fmt.Sprint(h) {
			t.Fatal("édition", a, b, e, h)
		}
		for _, n := range []int{1, 50, 900, a.Operations - 1, a.Operations} {
			d.memoire.index = 0
			opt.Budget = n
			a, e := c.Executer(opt)
			b, h := ed.Executer(opt)
			if a != b || fmt.Sprint(e) != fmt.Sprint(h) {
				t.Fatal("budget", n, a, b, e, h)
			}
		}
	}
	d.Oublier()
	if d.memoire.transitions != nil || d.memoire.operandes != nil || d.espace.code != nil {
		t.Fatal("document conservé")
	}
}

func TestDecodeurFrontieres(t *testing.T) {
	var mem memoireEdition
	for _, s := range []string{"SIA2\n1 2:é\n", "SIA2\n1 1:é\n", "SIA2\n1 2:é\n1 2:é\n", "SIA2\n1 3:abc\n", "SIA2\n1 4:abc\n", "SIA2\n1 1:x\n"} {
		a, e := decoderUnite(s, &mem)
		b, h := decoderImage(s)
		if !reflect.DeepEqual(a, b) || fmt.Sprint(e) != fmt.Sprint(h) {
			t.Fatal(s)
		}
		if strings.Contains(s, "1:é") && e == nil {
			t.Fatal("mot tronqué accepté")
		}
	}
}

func TestColonnesConcurrentes(t *testing.T) {
	c := amorcer(t)
	s, e := os.ReadFile("../banc/flux/expeditions.sialors")
	if e != nil {
		t.Fatal(e)
	}
	img, _, e := c.TraduireProjet(string(s), nil)
	if e != nil {
		t.Fatal(e)
	}
	p, e := Lier(img)
	if e != nil || p.domaine == nil || !p.domaine.fichier {
		t.Fatal("colonne indisponible", e)
	}
	var wg sync.WaitGroup
	for j := 0; j < 16; j++ {
		wg.Go(func() {
			n := 512 + 101*j
			brut := strings.Repeat(fmt.Sprintln(3000+j), n)
			attendu := strings.Repeat(fmt.Sprintln(5740+3*j), n)
			for _, fin := range []string{"", "x\n", ""} {
				r, e := p.Executer(Options{Acces: func(string, string) (string, error) { return brut + fin, nil }})
				if fin != "" {
					if e == nil || r.Sortie != "" {
						t.Errorf("échec tardif %d", j)
					}
				} else if e != nil || r.Sortie != attendu {
					t.Errorf("colonne %d, %v", j, e)
				}
			}
		})
	}
	wg.Wait()
}
