package historique

import (
	"encoding/json"
	"errors"
	"maps"
	"os"
	"reflect"
	"sialors/moteur"
	"strings"
	"testing"
	"time"
)

func exemple(t *testing.T, chemin string) string {
	t.Helper()
	b, e := os.ReadFile("../" + chemin)
	if e != nil {
		t.Fatal(e)
	}
	return string(b)
}
func TestAtelierV2(t *testing.T) {
	source := Source{Regle: exemple(t, "projets/services/retours/garantie.sialors")}
	origine := []Dossier{{"R1", map[string]string{"jours": "30", "montant": "100.00"}}, {"R2", map[string]string{"jours": "30", "montant": "100.01"}}, {"R3", map[string]string{"jours": "31", "montant": "100"}}}
	atelier, e := OuvrirAtelier(source, origine)
	if e != nil {
		t.Fatal(e)
	}
	origine[0].Faits["jours"] = "31"
	collecte := maps.Clone(atelier.archives)
	r, e := atelier.Examiner("relire", Source{}, false)
	if e != nil || r[0].Recu.Decision.Ligne != 6 || r[0].Recalcul != nil {
		t.Fatal(e)
	}
	s := Source{Regle: exemple(t, "exemples/avis/inclusive.sialors")}
	x, e := atelier.Examiner("simuler", s, false)
	if e != nil {
		t.Fatal(e)
	}
	for i, a := range x {
		if a.Etat != "simulé" || a.Simulation == nil || a.Simulation.Apres.Ligne != []int{5, 5, 4}[i] || a.Simulation.Nature != []string{"action", "identique", "identique"}[i] || !reflect.DeepEqual(a.Recu, r[i].Recu) {
			t.Fatal(a)
		}
	}
	for _, op := range []string{"relire", "recalculer", "simuler"} {
		z, e := atelier.Examiner(op, s, true)
		if e != nil || z[0].Etat != "incomplet" || z[0].Simulation != nil || z[0].Recalcul != nil || z[0].Manques[0] != "faits" {
			t.Fatal(e)
		}
	}
	deverrouiller := Source{Regle: strings.Replace(source.Regle, `sinon proposer "Revue simplifiée"`, `sinon proposer "Revue simplifiée" requiert paiement`, 1)}
	z, e := atelier.Examiner("simuler", deverrouiller, false)
	if e != nil || z[0].Simulation.Apres.Action != "vérifier" {
		t.Fatal(e)
	}
	autre := Source{Regle: exemple(t, "exemples/support/avant.sialors")}
	z, e = atelier.Examiner("simuler", autre, false)
	if e != nil || z[0].Simulation != nil || z[0].Etat != "incomplet" {
		t.Fatal(e)
	}
	if _, e = atelier.Examiner("executer", source, false); e == nil {
		t.Fatal("autorisation implicite")
	}
	if !maps.Equal(collecte, atelier.archives) {
		t.Fatal("archives modifiées")
	}
	if _, e = OuvrirAtelier(source, append(origine, origine[0])); e == nil {
		t.Fatal("doublon")
	}
}

func TestPiecesV2(t *testing.T) {
	s := Source{Regle: exemple(t, "exemples/avis/modules/garantie.sialors"), Modules: map[string]string{"bareme": exemple(t, "exemples/avis/modules/bareme.sialors")}}
	atelier, e := OuvrirAtelier(s, []Dossier{{"m1", map[string]string{"montant": "100", "jours": "30"}}})
	if e != nil {
		t.Fatal(e)
	}
	original := atelier.archives["m1"]
	lecture := func(a Archive, ecart time.Duration) (Rapport, error) {
		var l Lecteur
		return l.Analyser(a, "atelier", "garantie", "m1", atelier.instant.Add(ecart), nil)
	}
	r, e := lecture(original, 90*24*time.Hour-time.Nanosecond)
	if e != nil || r.Etat != "conforme" || len(r.Recu.Politique.Modules["bareme"]) != 64 {
		t.Fatal(e)
	}
	if _, e = lecture(original, 90*24*time.Hour); !errors.Is(e, ErrExpire) {
		t.Fatal(e)
	}
	x := original
	x.Titulaire = "autre"
	if _, e = lecture(x, 0); !errors.Is(e, ErrInvalide) {
		t.Fatal(e)
	}
	x = original
	x.Image += " "
	if r, e = lecture(x, 0); e != nil || r.Manques[0] != "politique" {
		t.Fatal(e)
	}
	x = original
	x.Document = strings.Replace(x.Document, moteur.Version, "edition-inconnue", 1)
	if _, e = lecture(x, 0); !errors.Is(e, ErrInvalide) {
		t.Fatal(e)
	}
	x.Integrite = somme(x.Titulaire + "\x00" + x.Document)
	if r, e = lecture(x, 0); e != nil || r.Recalcul != nil || r.Manques[0] != "moteur" {
		t.Fatal(e)
	}
	x = original
	x.Document = strings.Replace(x.Document, `"ligne":6`, `"ligne":8`, 1)
	x.Integrite = somme(x.Titulaire + "\x00" + x.Document)
	if r, e = lecture(x, 0); e != nil || r.Etat != "divergent" || r.Simulation != nil {
		t.Fatal(e, r.Etat)
	}
	if v, _ := json.Marshal(original); string(v) != "{}" {
		t.Fatal("archive exportée par défaut")
	}
	s.Modules["superflu"] = s.Modules["bareme"]
	if _, e = s.Candidate(); e == nil {
		t.Fatal("module non déclaré")
	}
}
