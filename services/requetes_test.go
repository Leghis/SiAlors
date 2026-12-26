package services

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http/httptest"
	"os"
	"sialors/programme"
	"slices"
	"strings"
	"testing"
	"time"
)

func deuxPilotes(t *testing.T, test func(t *testing.T, dsn string)) {
	t.Helper()
	for _, nom := range []string{"SQLite", "PostgreSQL"} {
		t.Run(nom, func(t *testing.T) {
			dsn := ""
			if nom == "PostgreSQL" {
				dsn = os.Getenv("SIALORS_PG_ESSAI")
				if dsn == "" {
					t.Skip("aucune base jetable PostgreSQL fournie")
				}
				if !urlPG(dsn) {
					t.Fatal("configuration de test non admise")
				}
				db, e := sql.Open("postgres", dsn)
				if e != nil {
					t.Fatal(e)
				}
				defer db.Close()
				n := fmt.Sprintf("essai_donnees_%d", time.Now().UnixNano())
				if _, e = db.Exec("CREATE SCHEMA " + n); e != nil {
					t.Fatal(e)
				}
				defer db.Exec("DROP SCHEMA " + n + " CASCADE")
				dsn += "&search_path=" + n
			}
			test(t, dsn)
		})
	}
}
func suiviTest(t *testing.T, dsn string, avant bool) *programme.Programme {
	t.Helper()
	dir := "echeances"
	if avant {
		dir += "/avant"
	}
	s := exemple(t, dir)
	if dsn != "" {
		s = strings.Replace(s, `sqlite "retours.db"`, `postgres "PG"`, 1)
	}
	p, e := compilerRetours(s)
	if e != nil {
		t.Fatal(e)
	}
	return p
}
func ouvrirSuivi(t *testing.T, p *programme.Programme, dir, dsn string) *Base {
	t.Helper()
	b, e := Ouvrir(context.Background(), p, dir, dsn)
	if e != nil {
		t.Fatal(e)
	}
	return b
}

func TestRequetesV2(t *testing.T) {
	deuxPilotes(t, func(t *testing.T, dsn string) {
		p := suiviTest(t, dsn, false)
		b := ouvrirSuivi(t, p, t.TempDir(), dsn)
		defer b.Fermer()
		a, z, lecture := strings.Repeat("a", 36), strings.Repeat("b", 36), strings.Repeat("c", 36)
		srv := serveur{p: p, b: b, cfg: Config{Sortie: io.Discard}, places: make(chan struct{}, 8), sessions: nouvellesSessions([]Compte{{"lea", "gestion", a}, {"sam", "gestion", z}, {"lea", "lecture", lecture}})}
		ec := p.Service.Ecoutes[0]
		h := srv.handler(ec)
		api := func(m, url, jeton, cle, corps string, statut int) string {
			t.Helper()
			r := httptest.NewRequest(m, "http://"+ec.Adresse+url, strings.NewReader(corps))
			w := httptest.NewRecorder()
			r.Header.Set("Authorization", "Bearer "+jeton)
			r.Header.Set("Content-Type", "application/json")
			if cle != "" {
				r.Header.Set("Idempotency-Key", cle)
			}
			h.ServeHTTP(w, r)
			if w.Code != statut {
				t.Fatalf("%s %s → %d au lieu de %d (%s)", m, url, w.Code, statut, w.Body.String())
			}
			return w.Body.String()
		}
		inserer := func(titulaire, code, jour, montant string) {
			t.Helper()
			api("POST", "/retours", titulaire, code, `{"code":"`+code+`","commande":"C","montant":`+montant+`,"jours":15}`, 200)
			if jour != "" {
				api("PATCH", "/retours/"+code, titulaire, "dater", `{"echeance":"`+jour+`"}`, 200)
			}
		}
		for i, jeton := range []string{a, z} {
			api("POST", "/commandes", jeton, "commande", fmt.Sprintf(`{"code":"C","article":"lot-%d"}`, i), 200)
			inserer(jeton, "R2", "2028-02-29", "100.000001")
		}
		inserer(a, "R3", "2028-02-29", "100.000000")
		inserer(a, "R6", "2028-03-01", "100.000000")
		inserer(a, "R7", "2028-03-01", "100.000002")
		inserer(a, "R8", "", "100.000000")
		inserer(a, "R9", "2028-03-02", "100.000000")
		p1 := api("PATCH", "/retours/R2", a, "deux", `{"frais":0,"attente":"2 h"}`, 200)
		if !strings.Contains(p1, `"frais":0.000000`) || !strings.Contains(p1, `"attente":"7200 s"`) || !strings.Contains(p1, `"echeance":"2028-02-29"`) {
			t.Fatal(p1)
		}
		if p1 != api("PATCH", "/retours/R2", a, "deux", `{"attente":"7200 s","frais":0.000000}`, 200) {
			t.Fatal("reprise")
		}
		api("PATCH", "/retours/R2", a, "deux", `{"attente":"2 h","frais":0,"echeance":null}`, 409)
		p2 := api("PATCH", "/retours/R2", a, "trois", `{"attente":null,"frais":0.000001}`, 200)
		if !strings.Contains(p2, `"attente":null`) || !strings.Contains(p2, `"frais":0.000001`) || !strings.Contains(p2, `"echeance":"2028-02-29"`) {
			t.Fatal(p2)
		}
		for _, corps := range []string{`{"attente":5}`, `{"attente":"-1 s"}`, `{"attente":"9223372036854775808 s"}`, `{"echeance":"2100-02-29"}`, `{"echeance":"2028-02-29T00:00:00Z"}`, `{"echeance":20280229}`, `{"frais":0.0000001}`, `{"frais":0,"frais":1}`} {
			api("PATCH", "/retours/R2", a, "refus", corps, 400)
		}
		api("PATCH", "/retours/R2", a, "vide", "{}", 409)
		api("PATCH", "/retours/R2", a, "trop", `{"frais":101}`, 409)
		if p2 != api("GET", "/retours/R2", a, "", "", 200) {
			t.Fatal("écriture malgré un refus")
		}
		lien := "/echeances?debut=2028-02-29&finPeriode=2028-03-01&minimum=100&maximum=100.000001&apresCode="
		lire := func(jeton, route string, voulus ...string) {
			t.Helper()
			var rep []struct{ Code string }
			if e := json.Unmarshal([]byte(api("GET", route, jeton, "", "", 200)), &rep); e != nil {
				t.Fatal(e)
			}
			var vus []string
			for _, r := range rep {
				vus = append(vus, r.Code)
			}
			if !slices.Equal(vus, voulus) {
				t.Fatal(route, vus, voulus)
			}
		}
		lire(a, lien+"&limite=1&inverse=false", "R2")
		inserer(a, "R1", "2028-02-29", "100")
		inserer(a, "R4", "2028-02-29", "100")
		lire(a, lien+"R2&apresDate=2028-02-29&limite=2&inverse=false", "R3", "R4")
		lire(a, lien+"R4&apresDate=2028-02-29&limite=200&inverse=false", "R6")
		lire(a, lien+"&limite=200&inverse=true", "R6", "R4", "R3", "R2", "R1")
		lire(a, lien+"R3&apresDate=2028-02-29&limite=10&inverse=true", "R2", "R1")
		lire(z, lien+"&limite=200&inverse=false", "R2")
		for _, fin := range []string{"&limite=201", "&limite=0", "&limite=-1", "R2&limite=1", "&limite=1&apresDate=2028-02-29", "R2&limite=1&apresDate=2027-02-28", "R2&limite=1&apresDate=2028-02-30", "&limite=2&limite=5"} {
			api("GET", lien+fin+"&inverse=true", a, "", "", 400)
		}
		for _, bad := range []string{strings.Replace(lien, "minimum=100", "minimum=101", 1), strings.Replace(lien, "2028-03-01", "2027-01-01", 1)} {
			api("GET", bad+"&limite=10&inverse=true", a, "", "", 400)
		}
		chemin := "/rapprochements?apres=&limite=200"
		api("GET", chemin, lecture, "", "", 403)
		for j, jeton := range []string{a, z} {
			joint := api("GET", chemin, jeton, "", "", 200)
			if strings.Count(joint, fmt.Sprintf("lot-%d", j)) != []int{8, 1}[j] || strings.Contains(joint, fmt.Sprintf("lot-%d", 1-j)) {
				t.Fatal("jointure entre titulaires", joint)
			}
		}
		if !strings.Contains(contrat(p), `"format":"date"`) || !strings.Contains(contrat(p), "secondes") {
			t.Fatal("contrat temporel absent")
		}
	})
}
func TestRequetesV2Refus(t *testing.T) {
	src := exemple(t, "echeances")
	for _, pair := range [][2]string{{"vers commandes avec Rapprochement", ""}, {"champ cible : Commande", "champ cible : Retour"}, {"vers commandes", "vers inconnue"}, {"de Commande privée", "de Commande publique"}, {`joindre("commande"`, `joindre("code"`}, {`"echeance,montant"`, `"echeance,code"`}, {`"echeance,montant"`, `"inconnu,montant"`}, {`"echeance,montant"`, `x.apresCode`}, {"liste(Rapprochement) requiert gestion", "liste(Rapprochement) requiert public"}} {
		if _, e := compilerRetours(strings.Replace(src, pair[0], pair[1], 1)); e == nil {
			t.Fatal("accepté", pair)
		}
	}
}
