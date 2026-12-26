package moteur

import (
	"fmt"
	"os"
	"reflect"
	"strings"
	"sync"
	"testing"
	"time"
)

func TestTousLesJoursCivils(t *testing.T) {
	// Un oracle grégorien
	// indépendant couvre ici chacune des dates acceptées par le langage.
	d := time.Date(1, 1, 1, 0, 0, 0, 0, time.UTC)
	for i := int64(0); i <= 3652058; i++ {
		a, m, j := d.Date()
		code := int64(a*10000 + int(m)*100 + j)
		if z := ordinal(code); z != 306+i {
			t.Fatal("rang", code, z)
		}
		if v, e := avancer(10101, i); e != nil || v != code {
			t.Fatal("date", code, v, e)
		}
		d = d.AddDate(0, 0, 1)
	}
}
func TestDecoupage(t *testing.T) {
	for _, id := range []string{"recours", "colisage", "relais", "achats", "diffusion", "reserve", "rendement", "location", "entretien", "echeance", "export", "qualite", "tri"} {
		t.Run(id, func(t *testing.T) {
			s := exempleFlux(t, id)
			p, e := Compiler(s)
			if e != nil {
				t.Fatal(e)
			}
			q, e := p.AvecCapacites(p.Capacites()...)
			if e != nil {
				t.Fatal(e)
			}
			f, e := os.ReadFile("../exemples/" + id + "/lot.csv")
			if e != nil {
				t.Fatal(e)
			}
			h, corps, _ := strings.Cut(string(f), "\n")
			lignes := strings.Split(strings.TrimSpace(corps), "\n")
			var b strings.Builder
			b.WriteString(h)
			for i := range 2841 {
				_, donnees, _ := strings.Cut(lignes[i%len(lignes)], ",")
				fmt.Fprintf(&b, "\nLOT-%05d,%s", i, donnees)
			}
			csv := b.String()
			// La version avec marque UTF-8 emprunte le lecteur de référence.
			attendu, e := p.Comparer(q, "\ufeff"+csv)
			reel, err := p.Comparer(q, csv)
			if fmt.Sprint(e) != fmt.Sprint(err) || !reflect.DeepEqual(reel, attendu) {
				t.Fatal(e, err)
			}
			if e == nil && !strings.Contains(csv, "\"") {
				if rapide := tentativeLot(p, q, csv, MaxDetails, 2841); !reflect.DeepEqual(rapide, reel) {
					t.Fatal("voie parallèle inattendue")
				}
			}
		})
	}
}

func TestFusionTranches(t *testing.T) {
	p := compilerTest(t, "entrée x : entier\nentrée y : entier\nsi x + y >= 10 alors vérifier")
	var b strings.Builder
	b.WriteString("id,x,y\n")
	for i := range 3001 {
		fmt.Fprintf(&b, "L-%05d,%d,4\n", i, i%10)
	}
	s := b.String()
	controle := func(c string) {
		t.Helper()
		reel, e := p.Simuler(c)
		ref, r := p.Simuler("\ufeff" + c)
		if fmt.Sprint(e) != fmt.Sprint(r) || !reflect.DeepEqual(reel, ref) {
			t.Fatalf("écart entre lecteurs %v / %v", e, r)
		}
	}
	controle(s)
	for _, x := range []string{"L-00005,5,4", " L-00005 ,5,4", "école,0,1\nécole,2,4", "L-05000,9223372036854775807,1", "L-04000,4,6,0", "L-03001,x,0", "A\x00,1,2", "L-03001,2,4\n\n", "L-03001,2,4\r\n", "L-03001,-9,3", "L-03001,2,4\xff", "L-03001,1,\u00a03"} {
		controle(s + x)
	}
	controle(strings.ReplaceAll(s, "L-", " LOT-"))
	controle(strings.ReplaceAll(s, "L-", "ÉTÉ-"))
	controle(strings.ReplaceAll(s, "L-", ""))
	controle(strings.ReplaceAll(s, ",4\n", ",000000000000000004\n"))
	controle(strings.ReplaceAll(s, "x,y", "y,x"))
	controle(strings.Replace(s, "x,y", "x,x", 1))
	controle(strings.Replace(s, "x,y", "x,\xff", 1))
	controle(strings.Replace(s, "id,", "id,id,", 1))
	controle(strings.ReplaceAll(s, "\n", "\r\n"))
	ref, _ := p.Simuler("\ufeff" + s)
	var g sync.WaitGroup
	for range 16 {
		g.Go(func() {
			d, e := p.Simuler(s)
			if e != nil || !reflect.DeepEqual(d, ref) {
				t.Error("données croisées", e)
			}
		})
	}
	g.Wait()
}
func TestComparerUnLotEnrichi(t *testing.T) {
	s := exempleFlux(t, "tri")
	// L'ordre des catégories et l'apprentissage peuvent changer sans
	// modifier la définition des entrées ni les messages.
	a, e := Compiler(s)
	if e != nil {
		t.Fatal(e)
	}
	b, e := Compiler(strings.NewReplacer("classe livraison", "classe facture", "classe facture", "classe livraison").Replace(s))
	if e != nil {
		t.Fatal(e)
	}
	var sb strings.Builder
	sb.WriteString("id,message,urgent\n")
	for i := range 3333 {
		fmt.Fprintf(&sb, "%d,%s,faux\n", i, []string{"colis en retard", "paiement reçu", "rien"}[i%3])
	}
	csv := sb.String()
	x, e := a.Comparer(b, csv)
	y, f := a.Comparer(b, "\ufeff"+csv)
	if e != nil || f != nil || !reflect.DeepEqual(x, y) || x.Changements == 0 {
		t.Fatal(e, f)
	}
}
func FuzzColonnes(f *testing.F) {
	for _, s := range []string{"12,003,0", "01,4,6", "13,2,3\r\n", "12,000000000000000000,7", "1,1,9999999999999999999", "0,6,000\n1,4,4", "11,4,-7", "12,0,2,3", "1,2,3\xff"} {
		f.Add(s)
	}
	p, e := Compiler("règle r\nentrée a : entier\nentrée b : entier\nsi a < $b alors vérifier\nsinon conserver\nfin")
	if e != nil {
		f.Fatal(e)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 1024 || strings.Contains(s, "\"") {
			return
		}
		src := "id,a,b\n" + s
		if r := tentativeLot(nil, p, src, MaxDetails, 2048); r != nil {
			ref, e := p.Simuler("\ufeff" + src)
			if e != nil || !reflect.DeepEqual(r, ref) {
				t.Fatal(e, r, ref)
			}
		}
	})
}

func TestLotSousPression(t *testing.T) {
	p := compilerTest(t, "entrée feu : booléen\nentrée n : entier\nsi feu et n * 100 > 300 alors vérifier")
	var b strings.Builder
	b.WriteString("id,feu,n\n")
	for i := range 10000 {
		fmt.Fprintf(&b, "ET-%05d,vrai,%d\n", i, i%10)
	}
	s := b.String()
	ref, err := p.Simuler("\ufeff" + s)
	if err != nil {
		t.Fatal(err)
	}
	for places := 0; places <= cap(assistants); places++ {
		func() {
			for range places {
				assistants <- struct{}{}
			}
			defer func() {
				for range places {
					<-assistants
				}
			}()
			if r := tentativeLot(nil, p, s, MaxDetails, -1); !reflect.DeepEqual(r, ref) {
				t.Fatal("résultat sous contention", places)
			}
		}()
	}
	for _, fin := range []string{"ET-00007,vrai,1", "ET-99999,vrai,92233720368547759", "ET-99999,faux,92233720368547759", "ET-90000,\"vrai\",3", "ET-90000,faux,4\xff", "ET-99999,vraix,4"} {
		obtenu, e := p.Simuler(s + fin)
		attendu, a := p.Simuler("\ufeff" + s + fin)
		if fmt.Sprint(e) != fmt.Sprint(a) || !reflect.DeepEqual(obtenu, attendu) {
			t.Fatal(fin, e, a)
		}
	}
	// Le premier et le dernier bit du tableau doivent également être effacés après un échec.
	for range 3 {
		r, e := p.Simuler(s + "ET-99999,vrai,1")
		if e != nil || r.Total != 10001 {
			t.Fatal(e)
		}
	}
}
func TestProduitEntierBorne(t *testing.T) {
	for _, a := range []int64{-1 << 63, -1<<31 - 1, -1 << 31, -1, 0, 1, 1<<31 - 1, 1 << 31, 1<<63 - 1} {
		for _, b := range []int64{-1 << 63, -1 << 31, -1, 0, 1, 1<<31 - 1, 1 << 31, 1<<63 - 1} {
			n, e := multiplication(a, b)
			m, f := produitExact(a, b, 1)
			if e != f || n != m {
				t.Fatal(a, b, n, e, m, f)
			}
		}
	}
}

// À partir de 64 Kio, la tentative ne connaît plus le nombre de lignes.
// Le plafond de travail doit s'appliquer avant le calcul de chaque tranche.
func TestLimiteTravailParTranche(t *testing.T) {
	p := compilerTest(t, "entrée x : entier\nentrée y : entier\nsi x + y >= 10 alors vérifier")
	p.cout = maxCout
	var b strings.Builder
	b.WriteString("id,x,y\n")
	for i := 0; i <= maxCoutLot/maxCout; i++ {
		fmt.Fprintf(&b, "SERIE-LONGUE-%05d,%d,4\n", i, i%10)
		if i != 4096 && i != 8192 {
			continue
		}
		src := b.String()
		if len(src) < 64<<10 {
			t.Fatal("volume")
		}
		if tentativeLot(nil, p, src, MaxDetails, -1) != nil {
			t.Fatal("dépassement du budget de tentative", i)
		}
		reel, e := p.Simuler(src)
		ref, r := p.Simuler("\ufeff" + src)
		if !reflect.DeepEqual(reel, ref) || fmt.Sprint(e) != fmt.Sprint(r) || (i == 8192) != (e != nil) {
			t.Fatal(i, e, r)
		}
	}
}

func TestCitationsEntreTranches(t *testing.T) {
	p := compilerTest(t, "entrée x : entier\nentrée y : entier\nsi x + y >= 10 alors vérifier")
	var b strings.Builder
	b.WriteString("id,x,y\n")
	for i := range 5000 {
		fmt.Fprintf(&b, "SÉRIE-%05d,4,7\n", i)
	}
	src := b.String()
	for _, cas := range []string{
		strings.ReplaceAll(src, "SÉRIE-", `SÉ"RIE-`),
		strings.Replace(src, "SÉRIE-02500", `"SÉRIE-00001"`, 1),
		strings.Replace(src, "04999,4,7", "04999,4,\"7\"", 1),
		strings.Replace(src, "id,x,y", `"id",x,y`, 1),
	} {
		x, e := p.Simuler(cas)
		y, r := p.Simuler("\ufeff" + cas)
		if !reflect.DeepEqual(x, y) || fmt.Sprint(e) != fmt.Sprint(r) {
			t.Fatal(e, r)
		}
	}
}
