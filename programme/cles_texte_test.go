package programme

import (
	"context"
	"fmt"
	"os"
	"strings"
	"testing"
)

func lotDestinations(n int) string {
	var s strings.Builder
	s.WriteString("code,ville,grammes\r\n")
	for j := range n {
		fmt.Fprintf(&s, "Envoi-📦-0000-%05d,%s,%d\r\n", j, []string{"Québec", "Lyon", "", "Évry", "Lyon"}[j%5], []int{0, 1, 500, 501, 2000, 2001}[j%6])
	}
	return s.String()
}
func comparerDestinations(t *testing.T, programmes []*Programme, s string, opt Options) {
	t.Helper()
	var premier Rapport
	var erreur string
	var nb int
	for j, p := range programmes {
		lectures := 0
		opt.Acces = func(d, x string) (string, error) {
			lectures++
			if d != "lecture:colis.csv" || x != "" {
				t.Fatal("droit imprévu", d)
			}
			return s, nil
		}
		r, e := p.Executer(opt)
		if j == 0 {
			premier, erreur, nb = r, fmt.Sprint(e), lectures
			if e == nil && (!strings.Contains(r.Sortie, "Dakar|0|0\n") || lectures != 1) {
				t.Fatal("groupe absent ou lecture", lectures)
			}
		} else if r != premier || fmt.Sprint(e) != erreur || lectures != nb {
			t.Fatalf("%d · entrée %d, lectures %d/%d, sorties %d/%d, opérations %d/%d, octets %d/%d, %v / %v", j, len(s), lectures, nb, len(r.Sortie), len(premier.Sortie), r.Operations, premier.Operations, r.Memoire, premier.Memoire, e, erreur)
		}
	}
}

func TestDestinationsDev4(t *testing.T) {
	c := amorcer(t)
	src, e := os.ReadFile("../banc/destinations/tri.sialors")
	if e != nil {
		t.Fatal(e)
	}
	q, e := Charger(string(src), nil)
	if e != nil {
		t.Fatal(e)
	}
	ref, e := Reference(q.Source, q.Modules)
	if e != nil {
		t.Fatal(e)
	}
	a, b, e, f := deuxTypes(t, c, q.Source, q.Modules)
	if e != nil || f != nil {
		t.Fatal(e, f)
	}
	pp := []*Programme{ref, a, b}
	for j, p := range pp {
		for nom, mode := range map[string]byte{"indexer": 'i', "regrouper": 'g'} {
			fn := p.fonctions[p.index["series."+nom]]
			it := fn.code[4].iteration
			if j == 0 && it != nil || j > 0 && (it == nil || it.parTexte != mode) {
				t.Fatal(nom, j, it, len(fn.code))
			}
			if j > 0 {
				// Le rappel qualifié est une lecture de champ, dans chacun des deux lecteurs.
				h := p.index[map[byte]string{'i': "identifiant", 'g': "destination"}[mode]]
				m := machine{p: p, op: Options{Budget: Budget}, pile: make([]valeur, len(fn.types))}
				r := m.pile
				r[1].n = int64(h)
				r[fn.code[1].d].p = &objet{partage: true, index: make(map[valeur]valeur)}
				s := objet{}
				for k := range 16 {
					s.seq = append(s.seq, valeur{p: &objet{seq: []valeur{{s: fmt.Sprint(k)}, {s: "Liège"}, {n: 50}}}})
				}
				var ligne int
				if !m.regrouperTexte(fn, 4, r, len(r), &s, &ligne) {
					t.Fatal("repli inattendu", nom, j)
				}
			}
		}
	}
	// Les lecteurs historiques ont un nombre de registres différent pour
	// l'accès au fichier. Le coût se compare avec le même programme lié.
	general := *b
	general.reference = true
	comparer := func(s string, o Options) {
		comparerDestinations(t, []*Programme{ref, a}, s, o)
		comparerDestinations(t, []*Programme{&general, b}, s, o)
	}
	for _, n := range []int{0, 1, 15, 16, 31, 32, 127, 128, 129, 257, 999, 10000} {
		contenu := lotDestinations(n)
		comparer(contenu, Options{})
		simple := strings.ReplaceAll(contenu, "\r", "")
		comparer(simple, Options{})
		comparer(strings.ReplaceAll(simple, "\n", "\n\n"), Options{})
		comparer(simple+"réf,Québec,incorrect\n", Options{})
		comparer(simple+"réf,Québec\n", Options{})
		comparer(simple+"réf,Québec,8,plus\n", Options{})
		comparer(strings.TrimSuffix(simple, "\n"), Options{})
		if n == 0 {
			continue
		}
		for _, s := range []string{
			contenu + "Envoi-📦-0000-00000,Lyon,1\n",
			contenu + "X,Dakar,invalide\n",
			strings.Replace(contenu, "Québec", "\"Québec\"", 1),
			strings.Replace(contenu, "Québec", strings.Repeat("x", 65), 1),
			strings.Replace(contenu, "Envoi-📦-0000-00000", "", 1),
			strings.Replace(contenu, "Envoi-📦-0000-00000", "\"id,\nenvoi\"", 1),
		} {
			comparer(s, Options{})
		}
	}
	s := lotDestinations(60)
	for _, budget := range []int{1, 80, 734, 1280, 2054, 3900, 6000, 9600} {
		comparer(s, Options{Budget: budget})
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	for _, o := range []Options{{Contexte: ctx}, {Contexte: context.Background()}, {Observer: func(string, int, map[string]string) {}}} {
		comparer(s, o)
	}
}

func TestPartageTexteDev4(t *testing.T) {
	deuxMachines(t, `utiliser json
programme test_cles
  variable d = dictionnaire(texte, texte)
  d[""] devient "a"
  d["Été"] devient "b"
  soit avant = d
  d["Été"] devient "c"
  afficher json.ecrire(avant)
  afficher json.ecrire(d)
  variable groupes = dictionnaire(texte,liste(entier))
  ajouter 12 à groupes[""]
  soit ancien = groupes[""]
  ajouter 13 à groupes[""]
  soit copie = groupes
  ajouter 14 à groupes[""]
  ajouter 15 à groupes["près"]
  afficher taille(ancien)
  afficher taille(copie[""])
  afficher taille(groupes[""])
  afficher clés(groupes)[1]
fin`, "{\"\":\"a\",\"Été\":\"b\"}\n{\"\":\"a\",\"Été\":\"c\"}\n1\n2\n3\nprès\n")
}

func FuzzClesTexte(f *testing.F) {
	src, err := os.ReadFile("../banc/destinations/tri.sialors")
	if err != nil {
		f.Fatal(err)
	}
	q, err := Charger(string(src), nil)
	if err != nil {
		f.Fatal(err)
	}
	p, err := q.Compiler()
	if err != nil {
		f.Fatal(err)
	}
	temoin := *p
	temoin.reference = true
	for _, ligne := range []string{"A,Lyon,1", "b,Québec,12", "x,Sion,\r", "x,\"Évry\",9", "a,\n8", "mal,formé", "réf,Québec,faux", ",,0", "Envoi-📦-0000-00000,Lyon,400"} {
		f.Add(ligne, byte(72))
	}
	f.Fuzz(func(t *testing.T, ligne string, n byte) {
		if len(ligne) > 2048 {
			return
		}
		lot := strings.ReplaceAll(lotDestinations(32+int(n)), "\r", "") + ligne + "\n"
		comparerDestinations(t, []*Programme{&temoin, p}, lot, Options{})
	})
}

func TestGroupesEtPagesDev4(t *testing.T) {
	source := `utiliser series
utiliser fichiers
structure Colis
 champ code : texte
 champ ville : texte
 champ grammes : entier
fin
fonction lieu(c:Colis):texte=c.ville
fonction cle(c:Colis):texte=c.code
programme copie
 requiert lecture "colis.csv"
 soit envois=fichiers.lire_csv("colis.csv",Colis)
 variable parcode=series.indexer(envois,cle)
 variable parville=series.regrouper(envois,lieu)
 soit index=parcode
 soit initial=parville
 soit conserve=parville["Lyon"]
 ajouter envois[0] à parville["Lyon"]
 parcode[envois[0].code] devient envois[1]
 vérifier taille(conserve)=taille(initial["Lyon"])
 vérifier taille(parville["Lyon"])=taille(conserve)+1
 vérifier index[envois[0].code].ville="Québec"
 vérifier parcode[envois[0].code].ville="Lyon"
 pour chaque destination dans clés(parville)
  afficher destination
 fin
fin`
	a, b, e, g := deuxLots(t, amorcer(t), source)
	if e != nil || g != nil {
		t.Fatal(e, g)
	}
	lot := strings.ReplaceAll(lotDestinations(260), "\r", "")
	for _, p := range []*Programme{a, b} {
		ref := *p
		ref.reference = true
		for _, m := range []*Programme{&ref, p} {
			r, e := m.Executer(Options{Acces: func(string, string) (string, error) { return lot, nil }})
			if e != nil || r.Sortie != "Québec\nLyon\n\nÉvry\n" {
				t.Fatal(e, r.Sortie)
			}
		}
	}
}
