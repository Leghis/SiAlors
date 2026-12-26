package programme

import (
	"fmt"
	"strings"
	"testing"
)

const paireTypes = `structure Paire[A, B]
 champ premier : A
 champ second : B
fin
fonction inverser[X,Y](p : Paire(X,Y)) : Paire(Y,X)
 retourner Paire(p.second, p.premier)
fin
fonction choisir[A,B](a : A, b : B, op : fonction(A,B,A)) : A = op(a,b)
fonction garder[T](a : T, b : T) : T = a
fonction intitule(n : texte, q : entier) : texte = n + texte(q)
`

func deuxTypes(t *testing.T, c *Programme, s string, modules map[string]string) (*Programme, *Programme, error, error) {
	t.Helper()
	p, e := Compiler(s, modules)
	im, _, err := c.TraduireProjet(s, func(n string) (string, error) {
		v, ok := modules[n]
		if !ok {
			return "", fmt.Errorf("absent")
		}
		return v, nil
	})
	var q *Programme
	if err == nil {
		q, err = Lier(im)
	}
	return p, q, e, err
}

func TestTypesComposes(t *testing.T) {
	deuxMachines(t, paireTypes+`programme visite
  soit p : Paire(texte, entier) = Paire(second: 42, premier: "lot")
  soit r = inverser(inverser(p))
  soit s = choisir(r.premier,r.second,intitule)
  soit d = Paire(présent(inverser(r)),[garder(s,"")])
  afficher d.second[0]
  afficher valeur(d.premier).premier
fin`, "lot42\n42\n")
	deuxMachines(t, `structure A
 champ code : entier
fin
fonction passer[A](val : A) : A = val
fonction permuter[A,B](x : A,y : B) : B = passer(y)
programme controle
 afficher permuter(vrai,A(12)).code
fin`, "12\n")
	deuxMachines(t, `structure Boite[X]
 champ valeur : X
fin
structure Couple[A,B]
 champ valeurs : liste(Boite(A))
 champ note : option(B)
fin
fonction creer[T,U](x : T, y : U) : Couple(T,U) = Couple([Boite(x)], présent(y))
programme chaine
 soit v = creer(13,"lot")
 afficher valeur(v.note) + texte(v.valeurs[0].valeur)
fin`, "lot13\n")
}

func TestTypesModules(t *testing.T) {
	c := amorcer(t)
	mod := `module duo
 structure Paire[G,D]
  champ cle : G
  champ valeur : D
 fin
 privé structure Cache[A]
  champ prix : A
 fin
 fonction associer[T,U](a : T, b : U) : Paire(T,U) = Paire(a,b)
fin`
	src := `utiliser duo
programme p
 soit entree : duo.Paire(texte,entier) = duo.associer("r",5)
 afficher entree.cle + texte(entree.valeur)
fin`
	p, q, e, f := deuxTypes(t, c, src, map[string]string{"duo": mod})
	if e != nil || f != nil {
		t.Fatal(e, f)
	}
	for _, x := range []*Programme{p, q} {
		r, e := x.Executer(Options{})
		if e != nil || r.Sortie != "r5\n" {
			t.Fatal(e, r)
		}
	}
	for _, s := range []string{`soit a = duo.Cache(12)`, `soit a = liste(duo.Cache(entier))`, `soit a = duo.Paire(1)`} {
		_, _, e, f := deuxTypes(t, c, "utiliser duo\nprogramme p\n"+s+"\nfin", map[string]string{"duo": mod})
		if e == nil || f == nil {
			t.Fatal(s, e, f)
		}
	}
}

func TestTypesGroupes(t *testing.T) {
	deuxMachines(t, `programme lots
 variable d = dictionnaire(texte,liste(entier))
 ajouter 1 à d["A"]
 soit ancien = d
 ajouter 2 à d["A"]
 soit photo = chercher(d,"A")
 ajouter 3 à d["A"]
 ajouter 4 à d["B"]
 afficher taille(ancien["A"])
 afficher taille(valeur(photo))
 afficher somme(d["A"])
 afficher clés(d)[1]
fin`, "1\n2\n6\nB\n")
	deuxMachines(t, `fonction grouper[T,K: clé](x : T, k : K) : dictionnaire(K,liste(T))
 variable d = dictionnaire(K,liste(T))
 ajouter x à d[k]
 retourner d
fin
programme reperes
 afficher grouper("ok",7)[7][0]
 afficher grouper(0,"")[""][0]
fin`, "ok\n0\n")
	deuxMachines(t, `programme lots
 variable d = dictionnaire(entier,liste(entier))
 pour chaque n dans intervalle(0, 50000)
  ajouter n à d[1]
 fin
 afficher taille(d[1])
fin`, "50000\n")
}

func TestTypesRefus(t *testing.T) {
	c := amorcer(t)
	for _, src := range []string{
		"fonction a[T,T](x:T):T=x", "fonction a[AA](x:AA):AA=x", "fonction a[A,](x:A):A=x",
		"fonction a[A,B](x:A):B=x", "fonction a[T: texte](x:T):T=x", "fonction a[A,B,C,D,E,F,G,H,I](x:A):A=x",
		"fonction a[K](x:K):ensemble(K)=ensemble(K)", "fonction a[T](x:T):entier = horloge()",
		"fonction a[T](x:T):T = x + x", "structure Cycle[T]\n champ erreur : Cycle(T)\nfin",
		"structure Cache[X,Y]\n champ note : X\nfin", "structure Colis[X]\n champ x : X\nfin\nstructure Colis\n champ id : entier\nfin",
		"fonction a[A](x:A):A=x\nstructure fuite\n champ b : A\nfin",
		"fonction a[A](x:A):A=x\nstructure fuite\n champ b : T\nfin",
		"fonction borne[K: clé](v:K):K=v\nfonction generique[X](x:X):X=borne(x)",
	} {
		_, _, e, f := deuxTypes(t, c, src+"\nprogramme verifier\n afficher 0\nfin", nil)
		if e == nil || f == nil {
			t.Fatal(src, e, f)
		}
	}
	for _, stmt := range []string{
		`soit a = garder("1",1)`, `soit a = choisir("a",vrai,intitule)`, `soit a = Paire(1)`,
		`soit a : Paire(texte,texte) = Paire("abc",1)`, `soit a = liste(Paire)`,
		`soit a = liste(Paire(entier))`, `soit a = liste(Paire(entier,texte,texte))`,
		`soit a = inverser([1,2])`, `soit a = garder`, `soit a = Paire(premier: 1, premier: 2)`,
		"variable d = dictionnaire(entier,liste(texte))\n ajouter 1 à d[1]",
		"variable d = dictionnaire(entier,liste(entier))\n ajouter 1 à d[\"clé\"]",
		"variable d = dictionnaire(entier,entier)\n ajouter 1 à d[2]",
		"soit d = dictionnaire(entier,liste(entier))\n ajouter 1 à d[1]",
		"soit a = liste(" + strings.Repeat("liste(", 49) + "entier" + strings.Repeat(")", 49) + ")",
	} {
		_, _, e, f := deuxTypes(t, c, paireTypes+"programme p\n "+stmt+"\nfin", nil)
		if e == nil || f == nil {
			t.Fatal(stmt, e, f)
		}
	}
}

func TestTypesImagesEtEditeur(t *testing.T) {
	c := amorcer(t)
	src := paireTypes + `programme p
  soit lien = Paire("BX", 42)
  afficher lien.premier
fin`
	im, _, e := c.TraduireProjet(src, nil)
	if e != nil {
		t.Fatal(e)
	}
	if _, e = Lier(im); e != nil {
		t.Fatal(e)
	}
	for _, pair := range [][2]string{
		{"3:A,B", "3:A,A"}, {"3:A,B", "3:A,?"}, {"3:A,B", "3:A,B3:X,Y"},
		{"3:X,Y", "3:X,X"}, {"3:X,Y", "3:X,$"}, {"3:A,B", "3:A,T"},
	} {
		v := strings.Replace(im.Corps, pair[0], pair[1], 1)
		if v == im.Corps {
			t.Fatal("mutation absente", pair)
		}
		if _, err := Lier(Image{Corps: v}); err == nil {
			t.Fatal("cadre accepté", pair)
		}
	}
	const uri = "file:///test.sialors"
	var q requete
	q.Methode = "textDocument/hover"
	q.P.Document.URI = uri
	q.P.Position = curseur{strings.Count(paireTypes, "\n") + 2, 12}
	reponse, e := traiterEditeur(map[string]string{uri: src}, q)
	if e != nil || !strings.Contains(fmt.Sprint(reponse), "Paire(texte,entier)") {
		t.Fatal(reponse, e)
	}
	if _, e := analyseEditeur(map[string]string{uri: strings.Replace(src, "soit lien", "soit lien : Paire(entier,texte)", 1)}, uri); e == nil {
		t.Fatal("annotation fausse")
	}
	formate, e := Formater(src)
	if e != nil {
		t.Fatal(e)
	}
	deuxMachines(t, formate, "BX\n")
}

func TestTypesBudgetEtHote(t *testing.T) {
	c := amorcer(t)
	src := `structure Duo[T]
 champ valeur : T
fin
fonction utiliserFonction(op : fonction(entier, entier)) : entier = op(1)
programme p
 afficher 1
fin`
	p, q, e, f := deuxTypes(t, c, src, nil)
	if e != nil || f != nil {
		t.Fatal(e, f)
	}
	for _, pr := range []*Programme{p, q} {
		if _, e := pr.Invoquer("utiliserFonction", Options{}, map[string]any{}); e == nil {
			t.Fatal("un objet vide n’est pas une fonction")
		}
	}
	var b strings.Builder
	b.WriteString("structure Boite[A]\n champ v : A\nfin\n")
	for i := 0; i <= maxInstances; i++ {
		fmt.Fprintf(&b, "structure Entree%d\n champ code : entier\nfin\nfonction test%d(x : Boite(Entree%d)) : entier = x.v.code\n", i, i, i)
	}
	b.WriteString("programme testlimite\n afficher 0\nfin")
	_, _, e, f = deuxTypes(t, c, b.String(), nil)
	if e == nil || f == nil || !strings.Contains(e.Error(), "trop de structures") || !strings.Contains(f.Error(), "trop de structures") {
		t.Fatal(e, f)
	}
}

func TestTypesIndexEtReductions(t *testing.T) {
	c := amorcer(t)
	module, ok := Standard("series")
	if !ok {
		t.Fatal("module")
	}
	src := `utiliser series
fonction lire(n: entier) : texte = texte(n)
fonction compter(x : texte, n : entier) : texte = x + lire(n)
fonction numero(n : entier) : entier = n
programme colis
 soit xs = [10,20,30]
 soit ns : liste(texte) = series.appliquer(xs,lire)
 afficher ns[1]
 afficher series.reduire(xs,"x",compter)
 afficher series.indexer(xs,numero)[20]
 afficher taille(series.regrouper(liste(entier),numero))
fin`
	for _, double := range []bool{false, true} {
		if double {
			src = strings.Replace(src, "10,20,30", "10,20,10", 1)
		}
		p, q, e, f := deuxTypes(t, c, src, map[string]string{"series": module})
		if e != nil || f != nil {
			t.Fatal(e, f)
		}
		for _, pr := range []*Programme{p, q} {
			r, e := pr.Executer(Options{})
			if double {
				if e == nil || !strings.Contains(e.Error(), "clé répétée") {
					t.Fatal(e)
				}
			} else if e != nil || r.Sortie != "20\nx102030\n20\n0\n" {
				t.Fatal(r, e)
			}
		}
	}
}

func TestTypesRecursifs(t *testing.T) {
	deuxMachines(t, `structure Noeud
  champ n : entier
  champ suite : option(Noeud)
fin
programme chaine
  soit finListe = Noeud(2,option(Noeud))
  soit tete = Noeud(1,présent(finListe))
  afficher valeur(tete.suite).n
fin`, "2\n")
	const arbre = `structure Noeud[T]
  champ n : T
  champ enfants : liste(Noeud(T))
fin
fonction lire(n : Noeud(texte)) : texte = n.n
programme chaine
  soit feuille = Noeud("A17",liste(Noeud(texte)))
  soit racine = Noeud("Lyon",[feuille])
  afficher lire(racine.enfants[0])
fin`
	deuxMachines(t, arbre, "A17\n")
	c := amorcer(t)
	p, q, e, f := deuxTypes(t, c, arbre, nil)
	if e != nil || f != nil {
		t.Fatal(e, f)
	}
	for _, pr := range []*Programme{p, q} {
		if pr.typeJSON("Noeud(texte)") {
			t.Fatal("schéma récursif exposé")
		}
		v := map[string]any{"n": "Lyon"}
		v["enfants"] = []any{v}
		if _, e := pr.Invoquer("lire", Options{}, v); e == nil || !strings.Contains(e.Error(), "profonde") {
			t.Fatal("profondeur hôte", e)
		}
	}
	for _, typ := range []string{"Noeud(T)", "option(Noeud(liste(T)))", "liste(Noeud(entier))", "liste(Noeud(T,T))"} {
		src := "structure Noeud[T]\n champ n : T\n champ enfants : " + typ + "\nfin\nprogramme p\n afficher 1\nfin"
		_, _, e, f := deuxTypes(t, c, src, nil)
		if e == nil || f == nil {
			t.Fatal(typ, e, f)
		}
	}
}
