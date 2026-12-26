package programme

import (
	"fmt"
	"os"
	"reflect"
	"sialors/internal/emission"
	"sialors/moteur"
	"strings"
	"testing"
)

func verifierPlan(t *testing.T, s string) {
	t.Helper()
	p, err, pris := moteur.LierPlanCourt(s)
	if !pris {
		return
	}
	lignes, e := decoderImage(s)
	if e != nil {
		t.Fatalf("image invalide utilisée %v", e)
	}
	q, e := moteur.LierDecision(lignes, nil)
	if fmt.Sprint(err) != fmt.Sprint(e) {
		t.Fatalf("diagnostic %v / %v", err, e)
	}
	if err == nil && (p.Empreinte() != q.Empreinte() || !reflect.DeepEqual(p.Tester(), q.Tester()) || !reflect.DeepEqual(p.Entrees(), q.Entrees()) || !reflect.DeepEqual(p.Capacites(), q.Capacites())) {
		t.Fatal("origine, exemples ou contrat différent")
	}
}
func TestFormesCourtes(t *testing.T) {
	for _, mot := range []string{"si", "exiger", "étape", "soit", "fonction", "unaire"} {
		for _, op := range []string{"", "=", "!=", "<", ">", "<=", ">=", "+", "-", "*", "/", "%", "et", "ou"} {
			for _, a := range []string{"q", "3", "zéro", "0123456789", "identifiant_long", "\"très long texte\"", "123456789.5"} {
				for _, b := range []string{"9", "état", "nom_du_destinataire", "30.401"} {
					v := []string{mot}
					if mot == "fonction" {
						v = strings.Fields("fonction seuil ( ) : entier =")
					}
					if mot == "unaire" {
						v = strings.Fields("fonction montant ( quantite : entier ) : entier =")
					}
					if mot == "soit" || mot == "étape" {
						v = append(v, "variable_très_longue", "=")
					}
					v = append(v, a)
					if op != "" {
						v = append(v, op, b)
					}
					if mot == "si" {
						v = append(v, "alors", "proposer", "\"une longue indication\"")
					}
					if mot == "exiger" {
						v = append(v, "sinon", "erreur", "CODE", "\"refus\"")
					}
					s := strings.Join(v, " ")
					r, ok := planCourt(s, Budget)
					ref, pris := traductionNative("@SIA2-DECISION\n"+s, Budget)
					if !ok || !pris || r != ref {
						t.Fatalf("%q : %+v / %+v", s, r, ref)
					}
					if _, ok = planCourt(s, r.Operations-1); ok {
						t.Fatal("budget insuffisant", s)
					}
				}
			}
		}
	}
}
func TestPlanCourt(t *testing.T) {
	for _, nom := range []string{"tri", "relais", "colisage"} {
		b, e := os.ReadFile("../projets/controles/" + nom + ".sialors")
		if e != nil {
			t.Fatal(e)
		}
		r, ok := planCourt(string(b), Budget)
		if !ok {
			t.Fatal("fusion manquante", nom)
		}
		if _, e, pris := moteur.LierPlanCourt(r.Sortie); !pris || e != nil {
			t.Fatal(nom, pris, e)
		}
		verifierPlan(t, r.Sortie)
		for i := range r.Sortie {
			verifierPlan(t, r.Sortie[:i])
			verifierPlan(t, r.Sortie[:i]+"\x00"+r.Sortie[i+1:])
		}
	}
	for _, s := range []string{"règle r\n utiliser module_x\nfin", strings.Repeat(" ", 2049) + "fin", "règle r\r\nfin", "\ufeffrègle r", "règle a\n# \u202e", "#\x7f", "#\x00", "#\xff"} {
		if _, ok := planCourt(s, Budget); ok {
			t.Fatal("voie courte indue")
		}
	}
}
func FuzzPlanCourt(f *testing.F) {
	for _, nom := range []string{"tri", "relais", "colisage"} {
		b, e := os.ReadFile("../projets/controles/" + nom + ".sialors")
		if e != nil {
			f.Fatal(e)
		}
		r, _ := planCourt(string(b), Budget)
		f.Add(r.Sortie)
		f.Add(string(b))
	}
	for _, s := range []string{"règle r\nfin", "règle a\n si v = 0 alors vérifier\n sinon conserver\nfin", "SIA2\n1 2:D01:a\n2 3:D22\n"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 8192 {
			return
		}
		if strings.HasPrefix(s, "SIA2\n") {
			verifierPlan(t, s)
			return
		}
		if r, ok := planCourt(s, Budget); ok {
			ref, ok := traductionNative("@SIA2-DECISION\n"+s, Budget)
			if !ok || r != ref {
				t.Fatalf("écart de production ou de budget avec %q", s)
			}
			verifierPlan(t, r.Sortie)
			a, e, ok := moteur.LierEmission(emission.DepuisLexeurCourt(r.Sortie))
			b, d, ok2 := moteur.LierPlanCourt(r.Sortie)
			if ok != ok2 || fmt.Sprint(e) != fmt.Sprint(d) || ok && e == nil && a.Empreinte() != b.Empreinte() {
				t.Fatal("émission différente", s, e, d)
			}
		}
	})
}

func TestPlanOuvert(t *testing.T) {
	c := amorcer(t)
	d := c.Document()
	defer d.Oublier()
	var m notesPlan
	for _, nom := range []string{"relais", "tri", "colisage"} {
		b, e := os.ReadFile("../projets/controles/" + nom + ".sialors")
		if e != nil {
			t.Fatal(e)
		}
		s := string(b)
		for _, v := range []string{s, s, " \n" + s, s + "\n# texte\n", strings.Replace(s, "alors", "avant", 1), s[:len(s)/2], s, s + "\n# \u202e", s} {
			r, ok := planDocument(v, Budget, &m)
			ref, pris := planCourt(v, Budget)
			if ok != pris || r != ref {
				t.Fatal("traduction ou coûts divergents", nom)
			}
			if ok {
				m2 := notesPlan{lignes: append([]ligneCourteRetenue{}, m.lignes...)}
				if _, bon := planDocument(v, r.Operations-1, &m2); bon || len(m2.lignes) != 0 {
					t.Fatal("budget contourné")
				}
			}
			pr, _, err := d.CompilerDecision(v)
			img, f := c.TraduireDecision(v, nil)
			var temoin *moteur.Programme
			if f == nil {
				temoin, f = LierDecision(img)
			}
			if fmt.Sprint(err) != fmt.Sprint(f) || err == nil && (pr.Empreinte() != temoin.Empreinte() || !reflect.DeepEqual(pr.Tester(), temoin.Tester()) || !reflect.DeepEqual(pr.Capacites(), temoin.Capacites())) {
				t.Fatal(nom, err, f)
			}
		}
		_, n, err := d.CompilerDecision(s)
		if n < 5 || err != nil {
			t.Fatal(nom, n, err)
		}
		d.Oublier()
		if _, n, err = d.CompilerDecision(s); n != 0 || err != nil {
			t.Fatal("mémoire après fermeture", n, err)
		}
	}
}

func TestDroitsDuDocument(t *testing.T) {
	doc := amorcer(t).Document()
	defer doc.Oublier()
	contenu, err := os.ReadFile("../projets/controles/export.sialors")
	if err != nil {
		t.Fatal(err)
	}
	source := string(contenu)
	p, _, err := doc.CompilerDecision(source)
	if err != nil {
		t.Fatal(err)
	}
	accord, err := p.AvecCapacites("partage")
	if err != nil {
		t.Fatal(err)
	}
	verifier := func(plan *moteur.Programme, attendu string) {
		t.Helper()
		d, e := plan.Evaluer(map[string]string{"masque": "vrai", "lignes": "120"})
		if e != nil || d.Action != attendu {
			t.Fatal(d, e, attendu)
		}
	}
	verifier(p, "vérifier")
	verifier(accord, "proposer")
	for _, s := range []string{source, strings.Replace(source, ">= 100", ">= 119", 1), strings.Replace(source, "requiert partage", "requiert diffusion", 1)} {
		plan, n, e := doc.CompilerDecision(s)
		if e != nil || n == 0 {
			t.Fatal(n, e)
		}
		verifier(plan, "vérifier")
		if strings.Contains(s, "requiert diffusion") {
			if _, e = plan.AvecCapacites("partage"); e == nil {
				t.Fatal("ancien droit accepté")
			}
		}
		verifier(accord, "proposer")
	}
	// Une image altérée après traduction ne bénéficie jamais des notes du document.
	img, e := amorcer(t).TraduireDecision(source, nil)
	if e != nil {
		t.Fatal(e)
	}
	img.Corps = strings.Replace(img.Corps, "7:partage", "7:par\x00age", 1)
	if _, e = LierDecision(img); e == nil {
		t.Fatal("opérande altéré admis")
	}
}
