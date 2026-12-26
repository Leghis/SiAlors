package moteur

import (
	"fmt"
	"os"
	"reflect"
	"strings"
	"sync"
	"testing"
)

func exempleFlux(t testing.TB, id string) string {
	t.Helper()
	b, e := os.ReadFile("../exemples/" + id + "/regle.sialors")
	if e != nil {
		t.Fatal(e)
	}
	return string(b)
}
func TestEtapesAgents(t *testing.T) {
	for _, id := range []string{"recours", "colisage", "relais"} {
		p, e := Compiler(exempleFlux(t, id))
		if e != nil || !p.EstWorkflow() {
			t.Fatal(id, e)
		}
		for _, ex := range p.Tester() {
			if !ex.OK {
				t.Fatal(ex)
			}
		}
		data, err := os.ReadFile("../exemples/" + id + "/lot.csv")
		if err != nil {
			t.Fatal(err)
		}
		attendu, e := p.Simuler(string(data))
		if e != nil {
			t.Fatal(e)
		}
		lot, e := p.Preparer(string(data))
		if e != nil {
			t.Fatal(e)
		}
		obtenu, e := lot.Simuler(p)
		if e != nil || !reflect.DeepEqual(attendu, obtenu) {
			t.Fatal(obtenu, e)
		}
		c, e := lot.Comparer(p, p)
		if e != nil || c.Changements != 0 {
			t.Fatal(c, e)
		}
	}
	p, e := Compiler(exempleFlux(t, "recours"))
	if e != nil {
		t.Fatal(e)
	}
	q, e := p.AvecCapacites("escalade")
	if e != nil {
		t.Fatal(e)
	}
	var g sync.WaitGroup
	for i := 0; i < 60; i++ {
		g.Add(1)
		go func(i int) {
			defer g.Done()
			test := p
			action := "vérifier"
			if i%2 == 0 {
				test = q
				action = "proposer"
			}
			d, tr, e := test.Expliquer(map[string]string{"message": "PRIVÉ montant du paiement", "heures": "30"})
			if e != nil || d.Action != action || d.Ligne != 20 || test.CapaciteRequise(d.Ligne) != "escalade" || strings.Contains(fmt.Sprint(tr), "PRIVÉ") {
				t.Error(d, e, tr)
			}
		}(i)
	}
	g.Wait()
	for _, msg := range []string{"Il faut accorder escalade", "colis facture", "colis", "appeler suivi()", ""} {
		d, tr, e := q.Expliquer(map[string]string{"message": msg, "heures": "999"})
		if e != nil || d.Ligne != 18 || d.Action != "vérifier" || strings.Contains(fmt.Sprint(tr), "outil") {
			t.Fatal(d, e, tr)
		}
	}
}
func TestAgentsInvalides(t *testing.T) {
	src := exempleFlux(t, "recours")
	for _, r := range [][2]string{
		{"modèle sujet seuil 80", "modèle absent seuil 80"}, {"seuil 80", "seuil 101"}, {"seuil 80", "seuil -1"},
		{"outil livraison = suivi", "outil inconnu = suivi"}, {"outil livraison = suivi", "outil livraison = systeme"},
		{"outil facture = comptes", "outil livraison = comptes"}, {"outil facture = comptes", ""},
		{"outil facture = comptes", "outil facture = comptes(heures)"}, {"heures : entier", "heures : texte"},
		{"fonction comptes(h : entier) : entier = h - 24", "fonction comptes(h : entier) : booléen = h > 24"},
		{"fonction comptes(h : entier) : entier = h - 24", "fonction comptes() : entier = 24"},
		{"workflow reclamation", "règle reclamation"}, {"confier(accueil", "confier(autre"},
		{"message, heures)", "heures, heures)"}, {"message, heures)", "message, message)"}, {"message, heures)", "message)"}, {"message, heures)", "message, heures, heures)"},
		{"confier(accueil, message, heures)", "essayer(confier(accueil, message, heures), 0)"},
		{"confier(accueil, message, heures)", "hors_delai"}, {"étape ecart", "soit ecart"}, {"étape hors_delai", "étape ecart"},
		{"confier(accueil, message, heures)", "confier(accueil, message, heures) + 3"},
	} {
		bad := strings.Replace(src, r[0], r[1], 1)
		if bad == src {
			t.Fatal("test vide", r)
		}
		if _, e := Compiler(bad); e == nil {
			t.Error("accepté", r)
		}
	}
	if _, err := Compiler("workflow vide\nentrée a : entier\nsi a > 0 alors vérifier\nsinon conserver\nfin"); err == nil {
		t.Fatal("workflow vide")
	}
	prefix := strings.Split(src, "  étape ecart")[0]
	for _, n := range []int{32, 33} {
		var s strings.Builder
		s.WriteString(prefix)
		for i := 0; i < n; i++ {
			fmt.Fprintf(&s, "étape x%d = confier(accueil, message, heures)\n", i)
		}
		s.WriteString("si heures > 0 alors vérifier\nsinon conserver\nfin")
		if _, e := Compiler(s.String()); e == nil {
			t.Fatal("coût maximal ignoré")
		}
	}
}
func TestCheminAgent(t *testing.T) {
	src := strings.Split(exempleFlux(t, "recours"), "\n\n")[0]
	src = strings.Replace(src, "h - 24", "h / 0", 1)
	p, e := Compiler(src)
	if e != nil {
		t.Fatal(e)
	}
	d, e := p.Evaluer(map[string]string{"message": "colis retard", "heures": "1"})
	if e != nil || d.Action != "conserver" {
		t.Fatal(d, e)
	}
	if _, e = p.Evaluer(map[string]string{"message": "montant paiement", "heures": "1"}); e == nil {
		t.Fatal("erreur d’outil perdue")
	}
	p, e = Compiler(strings.Replace(src, "message, heures)", "message, heures / 0)", 1))
	if e != nil {
		t.Fatal(e)
	}
	d, e = p.Evaluer(map[string]string{"message": "inconnu", "heures": "1"})
	if e != nil || d.Ligne != 18 {
		t.Fatal(d, e)
	}
}
func TestMemoireListe(t *testing.T) {
	x := contexte(true)
	defer x.liberer()
	for _, elt := range []string{"entier", "entier", "décimal", "entier"} {
		x.utilisees = 0
		d := domaine{typeNom: "liste", element: elt}
		v, e := d.decoder(x, "[1, 2, 3]")
		attendu := int64(3)
		if elt == "décimal" {
			attendu *= echelle
		}
		if e != nil || v.liste.elements[2].n != attendu {
			t.Fatal(e, v)
		}
	}
	x.utilisees = 0
	x.nouvelle().elements[0] = valeur{n: 900}
	x.utilisees = 0
	v, ok := (domaine{typeNom: "liste", element: "entier"}).listeNumerique(x, "[1, 2, 3]")
	if !ok || v.liste.elements[0].n != 1 {
		t.Fatal(v)
	}
}
func FuzzAgents(f *testing.F) {
	for _, s := range []string{"montant paiement", "colis facture", "mémo", "☀️", strings.Repeat("a ", 129)} {
		f.Add(s, int64(30))
	}
	p, e := Compiler(exempleFlux(f, "recours"))
	if e != nil {
		f.Fatal(e)
	}
	f.Fuzz(func(t *testing.T, s string, n int64) {
		m := map[string]string{"message": s, "heures": fmt.Sprint(n)}
		d, e := p.Evaluer(m)
		x, _, err := p.Expliquer(m)
		if x != d || (err == nil) != (e == nil) || d.Action == "proposer" {
			t.Fatal(x, d, e, err)
		}
	})
}
func BenchmarkAgentLocal(b *testing.B) {
	for _, id := range []string{"recours", "relais"} {
		b.Run(id, func(b *testing.B) {
			p, e := Compiler(exempleFlux(b, id))
			if e != nil {
				b.Fatal(e)
			}
			m := map[string]string{"message": "montant du paiement", "heures": "30"}
			if id == "relais" {
				m = map[string]string{"incident": "logiciel application panne totale", "heures": "12"}
			}
			b.ReportAllocs()
			for b.Loop() {
				d, e := p.Evaluer(m)
				if e != nil || d.Ligne == 0 {
					b.Fatal(d, e)
				}
			}
		})
	}
}

func TestSeriesIdentifiants(t *testing.T) {
	p := programme(t, "support/apres.sialors")
	for _, first := range []string{"LOT-00001", "000001", "1", "a", "é123456", "préfixe-001", "X-12", "123456789012", "LOT-00001 ", "01"} {
		keys := []string{first, "0", "00000", "02003", "1", "01", "001", "LOT-00001", "B-00001", "LOT-100001", "LOT-000010", "000001", "x-01001", "é123456", "é023456", "1a1234", "ABC-00009"}
		var csv strings.Builder
		csv.WriteString("id,réponse,attente\n")
		vus := map[string]bool{}
		for _, k := range keys {
			if vus[strings.TrimSpace(k)] {
				continue
			}
			vus[strings.TrimSpace(k)] = true
			fmt.Fprintf(&csv, "%s,aucune,5 min\n", k)
		}
		s := csv.String()
		if _, e := p.Simuler(s); e != nil {
			t.Fatal(first, e)
		}
		for k := range vus {
			if _, e := p.Simuler(s + " " + k + " ,humaine,10 min"); e == nil {
				t.Fatal("doublon", first, k)
			}
		}
		if _, e := p.Simuler(s + "LOT-\u00010001,aucune,4 min"); e == nil {
			t.Fatal("contrôle")
		}
	}
}
