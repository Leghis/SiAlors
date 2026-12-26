package passerelle

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"reflect"
	"sialors/moteur"
	"strings"
	"sync"
	"testing"
)

const cle = "jeton-fictif-local-pour-les-tests-06"

func config(t *testing.T) (*moteur.Programme, *os.Root) {
	t.Helper()
	src, e := os.ReadFile("../projets/controles/tri.sialors")
	if e != nil {
		t.Fatal(e)
	}
	p, e := moteur.Compiler(string(src))
	if e != nil {
		t.Fatal(e)
	}
	r, e := os.OpenRoot(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() { r.Close() })
	return p, r
}
func TestFichiers(t *testing.T) {
	p, r := config(t)
	var csv, lignes strings.Builder
	csv.WriteString("id,message,urgent\n")
	for i := 0; i < MaxEvenements; i++ {
		fmt.Fprintf(&csv, "%d,mon colis en retard,faux\n", i)
		fmt.Fprintf(&lignes, "{\"id\":\"%d\",\"message\":\"mon colis en retard\",\"urgent\":\"faux\"}\n", i)
	}
	a, e := Preparer(p, "csv", csv.String())
	b, err := Preparer(p, "jsonl", lignes.String())
	if e != nil || err != nil || len(a) != MaxEvenements || !reflect.DeepEqual(a, b) {
		t.Fatal(e, err, len(a), len(b))
	}
	for _, tc := range [][2]string{{"jsonl", lignes.String() + "{}\n"}, {"csv", csv.String() + "X,message,vrai\n"}, {"jsonl", "{\"id\":\"1\",\"message\":\"x\",\"urgent\":\"faux\"}\n{}"}, {"csv", "id,message,urgent\nx,a,faux\nx,b,faux"}, {"jsonl", ""}, {"xml", ""}, {"csv", "id,message,urgent\nA,inconnu,1"}, {"jsonl", `{"id":"../x","message":"x","urgent":"faux"}`}} {
		if x, err := Preparer(p, tc[0], tc[1]); x != nil || err == nil {
			t.Fatal(tc[0])
		}
	}
	var wg sync.WaitGroup
	ok := make(chan int, 24)
	for i := range 24 {
		wg.Go(func() {
			if e := Enregistrer(r, a[0]); e == nil {
				ok <- i
			} else if e != ErrDoublon {
				t.Error(e)
			}
		})
	}
	wg.Wait()
	if len(ok) != 1 {
		t.Fatal("écritures", len(ok))
	}
	x, e := Lire(r, "0")
	if e != nil || x != a[0] {
		t.Fatal(e, x)
	}
	path, _ := nom("0")
	st, e := r.Stat(path)
	if e != nil || st.Mode().Perm() != 0600 {
		t.Fatal(e, st)
	}
	if _, e = Lire(r, "../0"); e == nil {
		t.Fatal()
	}
	if e = r.Symlink(path, "decision-41.json"); e != nil {
		t.Fatal(e)
	}
	if _, e = Lire(r, "A"); e == nil {
		t.Fatal("lien suivi")
	}
}
func TestObjet(t *testing.T) {
	for _, s := range []string{`null`, `{}{}`, `{"x":"1","\u0078":"2"}`, `{"x":false}`, `{"x":12}`, `{"x":null}`, `{"x":[]}`, `{"x":"\uD800"}`, `{"x":"ok"}true`, `{"":"x"}`, "{", "\xff", strings.Repeat(" ", MaxRequete+1)} {
		if _, e := objet(s); e == nil {
			t.Fatal(s)
		}
	}
}
func TestService(t *testing.T) {
	p, d := config(t)
	if _, e := Service(p, d, "court", nil); e == nil {
		t.Fatal()
	}
	h, e := Service(p, d, cle, nil)
	if e != nil {
		t.Fatal(e)
	}
	req := func(method, path, typ, body, auth string) (int, string) {
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		r.Header.Set("Content-Type", typ)
		if auth == "origine" {
			r.Header.Set("Origin", "https://example.invalid")
			auth = cle
		}
		r.Header.Set("Authorization", "Bearer "+auth)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if !json.Valid(w.Body.Bytes()) || w.Header().Get("Cache-Control") != "no-store" {
			t.Error(w.Body.String())
		}
		return w.Code, w.Body.String()
	}
	const obj = `{"message":"mon colis en retard","urgent":"faux"}`
	const ev = `{"message":"mon colis en retard","id":"evt-001","urgent":"faux"}`
	for _, c := range []struct {
		m, path, typ, body, token string
		code                      int
	}{
		{"GET", "etat", "", "", cle, 200}, {"GET", "etat", "", "", "", 401}, {"GET", "etat", "", "", "origine", 403}, {"POST", "etat", "", "", cle, 405},
		{"GET", "decider", "", "", cle, 405}, {"POST", "decider", "application/json", obj, cle, 200}, {"POST", "expliquer", "application/json", obj, cle, 200},
		{"POST", "decider", "application/json", obj + "{}", cle, 400}, {"POST", "decider", "text/plain", obj, cle, 415}, {"POST", "decider", "application/json", strings.Repeat("_", MaxRequete+1), cle, 413},
		{"POST", "decider", "application/json", `{"source":"texte","autoriser":"partage"}`, cle, 422},
		{"POST", "simuler", "text/csv", "id,message,urgent\n1,livraison retard,vrai", cle, 200},
		{"POST", "simuler", "text/csv", "id,invalid\nxx,o", cle, 422}, {"POST", "evenements", "application/json", ev, cle, 201},
		{"POST", "evenements", "application/json", ev, cle, 409}, {"POST", "evenements", "application/json", obj, cle, 422},
		{"POST", "code", "application/json", obj, cle, 404}, {"POST", "decider?droits=x", "application/json", obj, cle, 403},
	} {
		code, body := req(c.m, "/v1/"+c.path, c.typ, c.body, c.token)
		if code != c.code || strings.Contains(body, "mon colis en retard") || strings.Contains(body, cle) {
			t.Fatal(c.path, code, body)
		}
	}
}
func TestWebhook(t *testing.T) {
	p, d := config(t)
	for _, u := range []string{"http://example.invalid", "ftp://127.0.0.1", "https://u:p@exemple.fr", "https://example.invalid/#frag", ""} {
		if _, e := NouveauWebhook(u, ""); e == nil {
			t.Fatal(u)
		}
	}
	recu := make(chan string, 4)
	recepteur := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		recu <- string(body)
		if r.Header.Get("Authorization") != "Bearer "+cle || r.Header.Get("Idempotency-Key") != "A" || r.Method != "POST" {
			t.Error("livraison")
		}
		if r.URL.Path == "/temp" {
			http.Redirect(w, r, "/ok", 307)
			return
		}
		w.WriteHeader(204)
	}))
	defer recepteur.Close()
	h, e := NouveauWebhook(recepteur.URL+"/temp", cle)
	if e != nil {
		t.Fatal(e)
	}
	if _, e = Service(p, d, cle, h); e == nil {
		t.Fatal("les jetons identiques doivent être refusés")
	}
	const entree = cle + "-entrant"
	handler, e := Service(p, d, entree, h)
	if e != nil {
		t.Fatal(e)
	}
	r := httptest.NewRequest("POST", "/v1/evenements", strings.NewReader(`{"id":"A","message":"colis en retard confidentiel","urgent":"faux"}`))
	r.Header.Set("Authorization", "Bearer "+entree)
	r.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handler.ServeHTTP(w, r)
	if w.Code != 202 || len(recu) != 1 {
		t.Fatal(w.Code, len(recu))
	}
	x, e := Lire(d, "A")
	if e != nil {
		t.Fatal(e)
	}
	h, _ = NouveauWebhook(recepteur.URL+"/ok", cle)
	if e = h.Envoyer(context.Background(), x); e != nil {
		t.Fatal(e)
	}
	a, b := <-recu, <-recu
	if a != b || strings.Contains(a, "confidentiel") || !strings.Contains(a, "Logistique") {
		t.Fatal(a, b)
	}
}
