package services

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestEspaceEpuiseEtReprise(t *testing.T) {
	ctx := context.Background()
	p := compiler(t, exemple(t, "messagerie"))
	b, e := Ouvrir(ctx, p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	q := p.Service.Files["messages"]
	var pages, limite int
	if e = b.db.QueryRow("PRAGMA page_count").Scan(&pages); e != nil {
		t.Fatal(e)
	}
	if e = b.db.QueryRow(fmt.Sprintf("PRAGMA max_page_count=%d", pages)).Scan(&limite); e != nil || limite != pages {
		t.Fatal(e, limite)
	}
	lot := make([]depot, 125)
	for j := range lot {
		lot[j] = depot{q: q, cle: fmt.Sprintf("p-%d", j), message: strings.Repeat("a", 1500)}
	}
	if e = b.validerLot(ctx, lot); e == nil || !strings.Contains(e.Error(), "full") {
		t.Fatalf("échec disque attendu, reçu %v", e)
	}
	var n int
	if e = b.db.QueryRow("SELECT count(*) FROM sa_messages").Scan(&n); e != nil || n != 0 {
		t.Fatal(e, n)
	}
	if _, e = b.db.Exec("PRAGMA max_page_count=10000"); e != nil {
		t.Fatal(e)
	}
	for range 2 {
		if e = b.validerLot(ctx, lot); e != nil {
			t.Fatal(e)
		}
	}
	if e = b.db.QueryRow("SELECT count(*) FROM sa_messages WHERE etat='livré' AND essais=1").Scan(&n); e != nil || n != len(lot) {
		t.Fatal(e, n)
	}
	verifierJournal(t, b)
}
func TestVerbesEtContrat(t *testing.T) {
	p := compiler(t, strings.Replace(exemple(t, "boutique"), `POST "/reservations"`, `POST "/articles"`, 1))
	var v struct{ Paths map[string]map[string]any }
	if json.Unmarshal([]byte(contrat(p)), &v) != nil || len(v.Paths["/articles"]) != 2 {
		t.Fatal("les deux verbes doivent être documentés")
	}
	b, e := Ouvrir(context.Background(), p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	s := serveur{cfg: Config{Sortie: io.Discard}, p: p, b: b, sessions: nouvellesSessions(nil), places: make(chan struct{}, 4)}
	ec := p.Service.Ecoutes[0]
	h := s.handler(ec)
	for method, statut := range map[string]int{"GET": 200, "POST": 403, "DELETE": 405} {
		req := httptest.NewRequest(method, "http://"+ec.Adresse+"/articles", nil)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, req)
		if w.Code != statut {
			t.Fatal(method, w.Code, w.Body.String())
		}
	}
}
func TestParametresVerrouilles(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/ville" || r.URL.Query().Get("nom") != "Liège & rôle=admin" || len(r.URL.Query()) != 2 || r.URL.Query().Get("n") != "1" || r.Header.Get("Authorization") != "" {
			t.Error("paramètre détourné", r.URL)
		}
		w.Write([]byte("ok"))
	}))
	defer srv.Close()
	cible := srv.URL + "/ville?nom={valeur}&n=1"
	c := Client{Accords: map[string]bool{"connexion:" + cible: true}, Jeton: "ne-pas-envoyer", Destination: cible}
	for _, a := range [][]any{{cible, []any{"Liège & rôle=admin"}}, {cible, []any{}}, {cible, []any{"A", "B"}}, {cible + "b", []any{"Paris"}}} {
		v, e := c.Appel(context.Background(), "réseau.interroger", a)
		if len(a[1].([]any)) == 1 && a[0] == cible {
			if e != nil || v != "ok" {
				t.Fatal(e, v)
			}
		} else if e == nil {
			t.Fatal("refus attendu")
		}
	}
}

func TestReponseImbriquee(t *testing.T) {
	p := compiler(t, `structure Ligne
  champ prix : décimal
  champ restant : option(entier)
fin
structure Commande
  champ lignes : liste(Ligne)
fin
action commande() : Commande requiert public
  route GET "/commande"
  retourner Commande([Ligne(6.3,présent(3))])
fin
service caisse
  écouter http "127.0.0.1:9080"
  base sqlite "articles.db"
fin`)
	b, e := Ouvrir(context.Background(), p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	txt, e := b.Agir(context.Background(), p.Service.Actions["commande"], "", "", "", nil)
	if e != nil || txt != `{"lignes":[{"prix":6.300000,"restant":3}]}` {
		t.Fatal(e, txt)
	}
	if s := contrat(p); !strings.Contains(s, `"number"`) || !strings.Contains(s, `"null"`) || !strings.Contains(s, `"array"`) {
		t.Fatal(s)
	}
}
