package programme

import (
	"strings"
	"testing"
)

const contratEnvoi = `type Grammes = entier
type Numero = entier
variante Statut = Attente ou Expedie(Numero) ou Refus(texte)

fonction lire(s : Statut) : texte
  selon s
    cas Expedie(code) alors
      retourner "numéro " + texte(code.valeur)
    cas Refus(raison) alors
      retourner raison
    cas Attente() alors
      retourner "en préparation"
  fin
fin
`

func TestVariantes(t *testing.T) {
	deuxMachines(t, contratEnvoi+`programme exemple
  soit statut = Expedie(Numero(7))
  pour chaque envoi dans [statut, Refus("adresse"), Attente()]
    afficher lire(envoi)
  fin
fin`, "numéro 7\nadresse\nen préparation\n")
	deuxMachines(t, `variante Sortie = Privee ou Publique(texte)
variante Acces = Autorise(Sortie) ou Inconnu
fonction decrire(r : Acces) : texte
  selon r
    cas Autorise(info) alors
      selon info
        cas Publique(nom) alors
          retourner nom
        sinon
          retourner "privé"
      fin
    cas Inconnu() alors
      retourner "absent"
  fin
fin
programme nom
  afficher decrire(Autorise(Publique("ok")))
  afficher decrire(Autorise(Privee()))
  afficher decrire(Inconnu())
fin`, "ok\nprivé\nabsent\n")
}

const contraintes3 = `fonction moindre[A: ordonné](x:A, y:A):A
  si x < y alors
    retourner x
  sinon
    retourner y
  fin
fin
fonction reste[A: nombre](x:A, y:A):A = x - y
fonction sommeDe[T: nombre](x:T, y:T):T = x + y
fonction minimumCompte[N: nombre](x:N, y:N):N = moindre(x, y)
fonction minCle[K: clé](x:K, y:K):K = moindre(x, y)
`

func TestContraintes3(t *testing.T) {
	deuxMachines(t, contraintes3+`programme exemple
  afficher sommeDe(10,15)
  afficher reste(5.25,4.10)
  afficher minimumCompte(-1.50, 2.00)
  afficher moindre(5,2)
  afficher moindre("z","a")
  afficher minCle("a","")
fin`, "25\n1.150000\n-1.500000\n2\na\n\n")
	c := amorcer(t)
	a, b, e, f := deuxTypes(t, c, contraintes3+"programme refus\n afficher sommeDe(9223372036854775807,1)\nfin", nil)
	if e != nil || f != nil {
		t.Fatal(e, f)
	}
	for _, p := range []*Programme{a, b} {
		if r, e := p.Executer(Options{}); e == nil || r.Sortie != "" {
			t.Fatal(e, r)
		}
	}
}
func TestRefusContrats3(t *testing.T) {
	c := amorcer(t)
	ok := contratEnvoi + contraintes3 + "programme p\n afficher lire(Attente())\nfin"
	for _, s := range []string{
		strings.Replace(ok, "cas Attente()", "cas Refus(raison)", 1),
		strings.Replace(ok, "cas Refus(raison) alors\n      retourner raison", "", 1),
		strings.Replace(ok, "Expedie(code)", "Expedie()", 1),
		strings.Replace(ok, "cas Attente()", "cas Attente(code)", 1),
		strings.Replace(ok, "retourner raison", "retourner texte(code.valeur)", 1),
		strings.Replace(ok, "Expedie(code)", "Expedie(s)", 1),
		strings.Replace(ok, "variante Statut", "type Grammes = texte\nvariante Statut", 1),
		strings.Replace(ok, "type Numero = entier", "type Numero = liste(entier)", 1),
		strings.Replace(ok, "variante Statut", "type Attente = texte\nvariante Statut", 1),
		"variante Episode = Debut\nprogramme p\n afficher 1\nfin",
		"variante Etat = M ou M\nprogramme p\n afficher 1\nfin",
		"variante Objet = R(Objet) ou F\nprogramme p\n afficher 1\nfin",
		"variante Etat = Ouvert ou Ferme ou\nprogramme p\n afficher 1\nfin",
		"fonction somme[X: ordonné](a:X, b:X):X=a+b\nprogramme p\n afficher 1\nfin",
		"fonction multi[X: nombre](a:X, b:X):X=a*b\nprogramme p\n afficher 1\nfin",
		contraintes3 + "fonction attente[T](x:T):T=moindre(x,x)\nprogramme p\n afficher 1\nfin",
	} {
		_, _, e, f := deuxTypes(t, c, s, nil)
		if e == nil || f == nil {
			t.Fatal(s, e, f)
		}
	}
	for _, expr := range []string{"Expedie(Grammes(8))", "Expedie(7)", "Refus()", "Statut()", "Attente().valeur", "sommeDe(\"A\",\"B\")", "moindre(vrai,faux)", "moindre(1,1.00)", "sommeDe(Grammes(1),Grammes(2))", "reste(4,2.00)"} {
		_, _, e, f := deuxTypes(t, c, strings.Replace(ok, "lire(Attente())", expr, 1), nil)
		if e == nil || f == nil {
			t.Fatal(expr, e, f)
		}
	}
}
func TestVariantesModule(t *testing.T) {
	c := amorcer(t)
	m := map[string]string{"tri": `module tri
 type Code = entier
 variante Reponse = Lu(Code) ou Vide
 privé variante Interne = Oui ou Non
fin`}
	src := `utiliser tri
programme p
  selon tri.Lu(tri.Code(3))
    cas tri.Lu(code) alors
      afficher code.valeur
    cas tri.Vide() alors
      afficher 0
  fin
fin`
	a, b, e, f := deuxTypes(t, c, src, m)
	if e != nil || f != nil {
		t.Fatal(e, f)
	}
	for _, p := range []*Programme{a, b} {
		r, e := p.Executer(Options{})
		if e != nil || r.Sortie != "3\n" || !p.typeJSON("tri.Reponse") || p.typeJSON("tri.Interne") {
			t.Fatal(r, e)
		}
	}
	_, _, e, f = deuxTypes(t, c, "utiliser tri\nprogramme p\n afficher tri.Oui()\nfin", m)
	if e == nil || f == nil {
		t.Fatal(e, f)
	}
}
