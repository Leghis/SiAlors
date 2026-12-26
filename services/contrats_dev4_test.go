package services

import (
	"context"
	"encoding/json"
	"io"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestContratsJSONV2Dev4(t *testing.T) {
	src := exemple(t, "envois")
	// Le format de la route historique reste valide dans le même service.
	src = strings.Replace(src, "service envois", `structure Limite
 champ valeur_max : option(entier)
fin
action ancien() : Grammes requiert public
 route GET "/ancien"
 retourner Grammes(500)
fin
action borne(x: Limite) : entier requiert public
 route GET "/borne"
 retourner ou_sinon(x.valeur_max, 5)
fin
action reprendre(d:Simulation) : Simulation requiert gestion
 route PUT "/reprendre" en transaction
 retourner d
fin
service envois`, 1)
	p, e := compilerRetours(src)
	if e != nil {
		t.Fatal(e)
	}
	b, e := Ouvrir(context.Background(), p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	cle := strings.Repeat("a", 40)
	srv := serveur{p: p, b: b, cfg: Config{Sortie: io.Discard}, places: make(chan struct{}, 8), sessions: nouvellesSessions([]Compte{{"essai", "gestion", cle}})}
	ec := p.Service.Ecoutes[0]
	h := srv.handler(ec)
	req := func(m, url, contenu, ident, secret string, statut int) string {
		t.Helper()
		r := httptest.NewRequest(m, "http://"+ec.Adresse+url, strings.NewReader(contenu))
		w := httptest.NewRecorder()
		if secret != "" {
			r.Header.Set("Authorization", "Bearer "+secret)
		}
		if ident != "" {
			r.Header.Set("Idempotency-Key", ident)
		}
		r.Header.Set("Content-Type", "application/json")
		h.ServeHTTP(w, r)
		if w.Code != statut {
			t.Fatalf("%s %s : %d au lieu de %d · %s", m, url, w.Code, statut, w.Body.String())
		}
		return strings.TrimSpace(w.Body.String())
	}
	envoyer := func(s, k string, statut int) string {
		t.Helper()
		return req("POST", "/envois/C12", s, k, cle, statut)
	}
	lot := `{"colis":[{"masse":{"Grammes":400}},{"note":null,"masse":{"Grammes":100}}]}`
	req("POST", "/envois/C12", lot, "test", "", 403)
	for _, s := range []string{
		`{}`, `{"colis":[{}]}`, `{"code":"C12","colis":[]}`, `{"colis":[],"inconnu":null}`,
		`{"colis":[{"masse":{"Centimes":400}}]}`, `{"colis":[{"masse":{"valeur":400}}]}`,
		`{"colis":[{"masse":{"Grammes":400},"note":"x","note":"y"}]}`, `{"colis":[],"plafond":{"Centimes":0.1}}`,
		`{"colis":[],"plafond":{"Centimes":2,"Grammes":2}}`, `{"colis":[],"plafond":{"Centimes":2e1}}`,
		`{"colis":[{"masse":{"Grammes":400},"note":"\u0000"}]}`, `{"colis":[{"masse":{"Grammes":400},"note":"` + strings.Repeat("x", 4097) + `"}]}`,
		lot + "{}",
	} {
		envoyer(s, "test", 400)
	}
	envoyer(lot+strings.Repeat(" ", 65536), "test", 413)
	var count int
	if e = b.db.QueryRow("SELECT count(*) FROM sa_requetes").Scan(&count); e != nil || count != 0 {
		t.Fatal("une entrée refusée a produit un reçu", count, e)
	}
	r := envoyer(lot, "test", 200)
	if r != `{"code":"C12","masse":{"Grammes":500},"offre":{"Tarif":{"Centimes":290}}}` {
		t.Fatal(r)
	}
	if envoyer(`{"plafond":null,"colis":[{"note":null,"masse":{"Grammes":400}},{"masse":{"Grammes":100}}]}`, "test", 200) != r {
		t.Fatal("accusé modifié")
	}
	envoyer(strings.Replace(lot, "400", "401", 1), "test", 409)
	if req("PUT", "/reprendre", r, "echo", cle, 200) != r {
		t.Fatal("aller-retour")
	}
	req("PUT", "/reprendre", strings.Replace(r, "Centimes", "Grammes", 1), "mauvais", cle, 400)
	req("PUT", "/reprendre", strings.Replace(r, `"Tarif":`, `"AVerifier":null,"Tarif":`, 1), "mauvais", cle, 400)
	if !strings.Contains(envoyer(`{"colis":[]}`, "vide", 200), `"AVerifier":null`) {
		t.Fatal("cas vide")
	}
	if !strings.Contains(envoyer(`{"colis":[{"masse":{"Grammes":400}}],"plafond":{"Centimes":10}}`, "limite", 200), "Plafond dépassé") {
		t.Fatal("plafond")
	}
	if req("GET", "/ancien", "", "", "", 200) != `{"valeur":500}` {
		t.Fatal("réponse historique")
	}
	if req("GET", "/borne", "", "", "", 200) != "5" || req("GET", "/borne?valeur_max=0", "", "", "", 200) != "0" {
		t.Fatal("paramètre facultatif")
	}
	for _, q := range []string{"?absent=3", "?valeur_max=1&valeur_max=1", "?valeur_max="} {
		req("GET", "/borne"+q, "", "", "", 400)
	}
	spec := req("GET", "/_contrat", "", "", "", 200)
	var api struct {
		Components struct{ Schemas map[string]map[string]any }
	}
	if e = json.Unmarshal([]byte(spec), &api); e != nil {
		t.Fatal(e)
	}
	defs := api.Components.Schemas
	for _, n := range []string{"Nomme-Offre", "Entree-Nomme-Offre"} {
		branches, ok := defs[n]["oneOf"].([]any)
		if !ok || len(branches) != 3 {
			t.Fatal(n, spec)
		}
	}
	if len(defs["Entree-Nomme-Colis"]["required"].([]any)) != 1 || !strings.Contains(spec, `"required":["Grammes"]`) || !strings.Contains(spec, `"required":["valeur"]`) {
		t.Fatal(spec)
	}
}
