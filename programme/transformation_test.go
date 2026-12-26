package programme

import (
	"context"
	"fmt"
	"os"
	"strings"
	"testing"
)

func BenchmarkDemarrage(b *testing.B) {
	s, _ := os.ReadFile("../banc/autonomie/colis.sialors")
	p, e := Compiler(string(s), nil)
	if e != nil {
		b.Fatal(e)
	}
	f := p.fonctions[p.main]
	for _, froid := range []bool{true, false} {
		b.Run(fmt.Sprintf("premier=%t", froid), func(b *testing.B) {
			for b.Loop() {
				if froid {
					p.domaine = p.analyserDomaine(f, p.domaine.pc)
				}
				r, e := p.Executer(Options{})
				if e != nil || len(r.Sortie) < 20000 || len(p.domaine.courts) == 0 {
					b.Fatal(e)
				}
			}
		})
	}
}

func TestTransfertGenerique(t *testing.T) {
	c := amorcer(t)
	for _, nom := range []string{"alerte", "franchise"} {
		b, e := os.ReadFile("../banc/flux/" + nom + ".sialors")
		if e != nil {
			t.Fatal(e)
		}
		im, projet, e := c.TraduireProjet(string(b), nil)
		if e != nil {
			t.Fatal(e)
		}
		p, e := Lier(im)
		if e != nil {
			t.Fatal(e)
		}
		q, e := Lier(im)
		if e != nil {
			t.Fatal(e)
		}
		q.domaine = nil
		r, e := projet.Compiler()
		if e != nil {
			t.Fatal(e)
		}
		s, e := projet.Compiler()
		if e != nil {
			t.Fatal(e)
		}
		s.domaine = nil
		for _, l := range [][2]*Programme{{p, q}, {r, s}} {
			d := l[0].domaine
			if d == nil || d.transfert == nil {
				t.Fatal("transformation manquante", nom)
			}
			valeurs := strings.Repeat("0\n44\n45\n46\n999\n1000\n1001\n55555\n", 1250)
			for _, lot := range []string{valeurs, "", "1\n", "45\r\n", valeurs + "incorrect\n", valeurs + "-1\n", valeurs + "9223372036854775807\n", valeurs + "100000001\n", strings.Repeat("5\n", 100000)} {
				for _, o := range []Options{{}, {Budget: 53}, {Observer: func(string, int, map[string]string) {}}, {Contexte: context.Background()}} {
					if len(lot) > 100000 && o.Observer != nil {
						continue
					}
					nb := 0
					o.Acces = func(droit, contenu string) (string, error) {
						nb++
						if droit != "lecture:mesures.txt" {
							t.Fatal(droit)
						}
						return lot, nil
					}
					a, ea := l[0].Executer(o)
					z, ez := l[1].Executer(o)
					if a != z || fmt.Sprint(ea) != fmt.Sprint(ez) || nb != 2 {
						t.Fatalf("%s, taille %d, op %d/%d mémoire %d/%d sorties égales %t erreurs %v %v accès %d", nom, len(lot), a.Operations, z.Operations, a.Memoire, z.Memoire, a.Sortie == z.Sortie, ea, ez, nb)
					}
				}
			}
			if len(d.indexZone) == 0 {
				t.Fatal("aucune zone", nom)
			}
			if _, e = l[0].Executer(Options{}); e == nil {
				t.Fatal("accès sans droit")
			}
		}
		// Changer le contrôle d'une primitive au même nom ne doit pas activer le plan.
		m := projet.Modules["series"]
		m = strings.Replace(m, "ajouter operation(element)", "vérifier faux\n      ajouter operation(element)", 1)
		projet.Modules["series"] = m
		if v, e := projet.Compiler(); e != nil || v.domaine != nil {
			t.Fatal("la forme changée exige la voie ordinaire", e)
		}
	}
}

func TestClassesEntieres(t *testing.T) {
	b, e := os.ReadFile("../banc/autonomie/colis.sialors")
	if e != nil {
		t.Fatal(e)
	}
	for j, s := range []string{string(b),
		strings.NewReplacer("130", "128", "31", "17", ">= 4", "< 2", "reste > 0", "reste = 0", "retourner 1", "retourner 71").Replace(string(b)),
		strings.NewReplacer("130", "65", "31", "23", ">= 4", "!= 11", "reste > 0", "reste <= 0").Replace(string(b)),
		strings.Replace(string(b), "ou limite <= 0", "et limite <= 0", 1),
		strings.Replace(string(b), "31", "26", 1),
		strings.Replace(string(b), "(pieces - reste) / limite", "pieces / limite", 1),
		strings.Replace(string(b), "retourner 1", "retourner 100", 1),
	} {
		for _, plage := range []string{"0, 10000", "7, 10341", "415, 9416"} {
			src := strings.Replace(s, "0, 10000", plage, 1)
			p, e := Compiler(src, nil)
			if e != nil {
				t.Fatal(e)
			}
			temoin, e := Compiler(src, nil)
			if e != nil {
				t.Fatal(e)
			}
			temoin.domaine = nil
			r, x := p.Executer(Options{})
			ref, y := temoin.Executer(Options{})
			if r != ref || fmt.Sprint(x) != fmt.Sprint(y) {
				t.Fatalf("variante %d · op %d/%d mémoire %d/%d erreur %v/%v", j, r.Operations, ref.Operations, r.Memoire, ref.Memoire, x, y)
			}
			if j < 3 && (len(p.domaine.courts) == 0 || p.domaine.coutBase != 0) {
				t.Fatal("classes attendues", j)
			}
		}
	}
}

func FuzzTypesGroupes(f *testing.F) {
	f.Add(uint16(9), uint8(4), true)
	f.Add(uint16(100), uint8(0), false)
	f.Fuzz(func(t *testing.T, n uint16, k uint8, cleTexte bool) {
		cle, tpe := "n % "+fmt.Sprint(1+int(k)), "entier"
		if cleTexte {
			cle = "texte(" + cle + ")"
			tpe = "texte"
		}
		source := fmt.Sprintf(`programme livraison
 variable groupes = dictionnaire(%s,liste(entier))
 pour chaque n dans intervalle(0,%d)
  ajouter n à groupes[%s]
 fin
 variable total = 0
 pour chaque code dans clés(groupes)
  total devient total + somme(groupes[code])
 fin
 afficher total
fin`, tpe, int(n)%1001, cle)
		p, e := Compiler(source, nil)
		if e != nil {
			t.Fatal(e)
		}
		r, e := p.Executer(Options{})
		q := int(n) % 1001
		if e != nil || r.Sortie != fmt.Sprintln(q*(q-1)/2) {
			t.Fatalf("total différent %v %v", r, e)
		}
	})
}
