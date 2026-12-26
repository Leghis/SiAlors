package programme

import (
	"sialors/compilateur"
	"strings"
	"testing"
)

const fonctionsDev4 = `utiliser series
fonction identite[A](x:A):A=x
fonction addition[N: nombre](total:N,x:N):N=total+x
fonction emballer[B](x:B):liste(B)=[x]
fonction deux[A,B,C](avancer:fonction(A,B),finir:fonction(B,C),x:A):C=finir(avancer(x))
fonction copier[A](xs:liste(A)):liste(A)=series.appliquer(xs,identite)
fonction cumuler[A: nombre](xs:liste(A),depart:A):A=series.reduire(xs,depart,addition)
fonction recevoir(f:fonction(entier,entier)):entier=f(42)
fonction attendre[A](f:fonction(A,A)):entier=0
`

func TestCompositionDev4(t *testing.T) {
	c := amorcer(t)
	series, _ := Standard("series")
	modules := map[string]string{"series": series}
	src := fonctionsDev4 + `programme controle
  soit n = series.appliquer([3,4],identite)
  afficher series.reduire(n,0,addition)
  afficher cumuler([1.25,2.50],0.00)
  afficher copier(["bonjour"])[0]
  afficher deux(identite,emballer,12)[0]
  afficher deux(emballer,identite,"texte")[0]
  afficher recevoir(identite)
  soit operation : fonction(texte,texte) = identite
  afficher operation("lot")
  afficher taille(series.appliquer(liste(entier),identite))
  afficher series.indexer(["A","B"],identite)["B"]
fin`
	a, b, e, f := deuxTypes(t, c, src, modules)
	if e != nil || f != nil {
		t.Fatal(e, f)
	}
	for _, p := range []*Programme{a, b} {
		r, err := p.Executer(Options{})
		if err != nil || r.Sortie != "7\n3.750000\nbonjour\n12\ntexte\n42\nlot\n0\nB\n" {
			t.Fatal(err, r)
		}
	}
	for _, stmt := range []string{
		"soit v = identite", "afficher addition", "soit f : fonction(entier,texte) = identite",
		"soit f : fonction(texte,texte,texte) = addition", "afficher recevoir(addition)",
		"afficher attendre(identite)", "afficher attendre(emballer)",
		"soit x = series.reduire([\"a\"],\"b\",addition)", "soit x = series.appliquer([10],addition)",
		"soit x = series.indexer([vrai],identite)", "soit x = series.reduire([2],1.25,addition)",
		"soit x = [identite]", "afficher identite = identite",
	} {
		_, _, e, f := deuxTypes(t, c, fonctionsDev4+"programme mauvais\n  "+stmt+"\nfin", modules)
		if e == nil || f == nil || strings.Contains(f.Error(), "contrat d’instructions") {
			t.Fatal(stmt, e, f)
		}
	}
	_, _, e, f = deuxTypes(t, c, fonctionsDev4+`fonction total[X](xs:liste(X),nul:X):X=series.reduire(xs,nul,addition)
programme p
 afficher 1
fin`, modules)
	if e == nil || f == nil {
		t.Fatal(e, f)
	}
}
func TestCompositionModuleDev4(t *testing.T) {
	c := amorcer(t)
	module := `module aide
 fonction meme[A](x:A):A=x
 privé fonction interne[T](x:T):T=x
fin`
	src := `utiliser aide
utiliser series
programme lot
 afficher series.appliquer([42],aide.meme)[0]
fin`
	series, _ := Standard("series")
	mods := map[string]string{"series": series, "aide": module}
	a, b, e, f := deuxTypes(t, c, src, mods)
	if e != nil || f != nil {
		t.Fatal(e, f)
	}
	for _, p := range []*Programme{a, b} {
		r, err := p.Executer(Options{})
		if err != nil || r.Sortie != "42\n" {
			t.Fatal(r, err)
		}
	}
	_, _, e, f = deuxTypes(t, c, strings.Replace(src, "aide.meme", "aide.interne", 1), mods)
	if e == nil || f == nil {
		t.Fatal(e, f)
	}
}

func FuzzComposition(f *testing.F) {
	c, e := Lier(Image{Corps: compilateur.Amorce2()})
	if e != nil {
		f.Fatal(e)
	}
	for _, s := range []string{"", "a", "c", "7", "d e", "abcdefgh", "1234567890"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 36 {
			return
		}
		modes := []string{"entier", "texte", "décimal", "liste(entier)", "option(texte)"}
		num := func(j int) int {
			if len(s) == 0 {
				return 0
			}
			return int(s[j%len(s)])
		}
		arg := modes[num(0)%len(modes)]
		res := modes[num(1)%len(modes)]
		for _, ch := range []byte(s) {
			if ch&2 == 0 {
				arg = "liste(" + arg + ")"
			} else {
				res = "liste(" + res + ")"
			}
		}
		op := []string{"meme", "copie", "empiler", "deux"}[num(2)%4]
		corp := "fonction meme[A](v:A):A=v\nfonction copie[T: clé](v:T):T=v\nfonction empiler[B](v:B):liste(B)=[v]\nfonction deux[C](v:C,w:C):C=v\n"
		src := corp + "programme validation\n soit op : fonction(" + arg + "," + res + ") = " + op + "\n afficher 1\nfin"
		a, b, e, g := deuxTypes(t, c, src, nil)
		if (e == nil) != (g == nil) {
			t.Fatal(src, e, g)
		}
		valide := op == "meme" && arg == res || op == "copie" && cle(arg) && arg == res || op == "empiler" && res == "liste("+arg+")"
		if (e == nil) != valide {
			t.Fatal(src, e, g, valide)
		}
		if e == nil {
			for _, p := range []*Programme{a, b} {
				if r, err := p.Executer(Options{}); err != nil || r.Sortie != "1\n" {
					t.Fatal(r, err)
				}
			}
		}
	})
}
