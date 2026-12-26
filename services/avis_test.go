package services

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http/httptest"
	"os"
	"sialors/historique"
	"strings"
	"testing"
	"time"
)

func TestHistoriqueV2(t *testing.T) {
	for _, pilote := range []string{"sqlite", "postgres"} {
		t.Run(pilote, func(t *testing.T) {
			dsn := ""
			src := exemple(t, "retours")
			if pilote == "postgres" {
				dsn = os.Getenv("SIALORS_PG_ESSAI")
				if dsn == "" {
					t.Skip("base distincte non fournie")
				}
				db, e := sql.Open("postgres", dsn)
				if e != nil {
					t.Fatal(e)
				}
				defer db.Close()
				nom := fmt.Sprintf("essai_avis_%d", time.Now().UnixNano())
				if _, e = db.Exec("CREATE SCHEMA " + nom); e != nil {
					t.Fatal(e)
				}
				defer db.Exec("DROP SCHEMA " + nom + " CASCADE")
				dsn += "&search_path=" + nom
				src = strings.Replace(src, `sqlite "retours.db"`, `postgres "PG"`, 1)
			}
			src = strings.Replace(src, "vérifier dossiers.creer(recu)", "vérifier dossiers.creer(recu)\n  vérifier x.code != \"REFUS\"", 1)
			p, e := compilerRetours(src)
			if e != nil {
				t.Fatal(e)
			}
			ctx := context.Background()
			dir := t.TempDir()
			b, e := Ouvrir(ctx, p, dir, dsn)
			if e != nil {
				t.Fatal(e)
			}
			defer func() {
				if b != nil {
					b.Fermer()
				}
			}()
			roles := []string{"gestion", "gestion", "lecture_avis:auteur0", "analyse_avis:auteur0", "analyse_avis:auteur1", "analyse_avis", "lecture_avis:autre"}
			cs := []Compte{}
			b.roles = map[string]string{}
			for i, role := range roles {
				n := fmt.Sprintf("auteur%d", i)
				cs = append(cs, Compte{n, role, strings.Repeat(string(rune('a'+i)), 40)})
				b.roles[n] = role
			}
			srv := serveur{p: p, b: b, cfg: Config{Sortie: io.Discard}, places: make(chan struct{}, 8), sessions: nouvellesSessions(cs)}
			ec := p.Service.Ecoutes[0]
			h := srv.handler(ec)
			demander := func(m, url string, who int, corps, cle string, code int) string {
				t.Helper()
				req := httptest.NewRequest(m, "http://"+ec.Adresse+url, strings.NewReader(corps))
				w := httptest.NewRecorder()
				if who >= 0 {
					req.Header.Set("Authorization", "Bearer "+cs[who].Jeton)
				}
				req.Header.Set("Content-Type", "application/json")
				if cle != "" {
					req.Header.Set("Idempotency-Key", cle)
				}
				h.ServeHTTP(w, req)
				if w.Code != code {
					t.Fatalf("%s %s a donné %d, attendu %d · %s", m, url, w.Code, code, w.Body.String())
				}
				if strings.HasPrefix(url, "/_avis/") {
					if w.Header().Get("Cache-Control") != "no-store" {
						t.Fatal("cache du reçu non interdit")
					}
					for _, x := range []string{"auteur0", "100.000000", "SIA2", "auteur1", `"jours":30`, cs[0].Jeton} {
						if strings.Contains(w.Body.String(), x) {
							t.Fatal("divulgation")
						}
					}
				}
				return w.Body.String()
			}
			const route = "/_avis/garantie"
			const cle = route + "/R1"
			const achat = `{"code":"R1","jours":30,"montant":100}`
			r1 := demander("POST", "/retours", 0, achat, "a", 200)
			if r1 != demander("POST", "/retours", 0, achat, "a", 200) {
				t.Fatal("reprise différente")
			}
			demander("POST", "/retours", 0, achat, "unique", 409)
			demander("POST", "/retours", 1, strings.Replace(achat, "100", "101", 1), "a", 200)
			demander("POST", "/retours", 0, strings.Replace(achat, "R1", "R2", 1), "b", 200)
			demander("POST", "/retours", 0, strings.Replace(achat, "R1", "REFUS", 1), "c", 409)
			demander("GET", route+"/REFUS", 3, "", "", 404)
			compter := func(tab string) int {
				var n int
				if e := b.db.QueryRow("SELECT count(*) FROM " + tab).Scan(&n); e != nil {
					t.Fatal(e)
				}
				return n
			}
			bilan := func() []int {
				return []int{compter("sa_avis"), compter("sa_politiques"), compter("sa_requetes"), compter("sa_messages"), compter("metier_dossiers")}
			}
			if serial(bilan()) != "[3,1,3,0,3]" {
				t.Fatal(bilan())
			}
			for _, qui := range []int{-1, 0, 1} {
				demander("GET", cle, qui, "", "", 403)
			}
			for _, qui := range []int{5, 6} {
				demander("GET", cle, qui, "", "", 404)
			}
			avant := demander("GET", cle, 2, "", "", 200)
			if !strings.Contains(avant, "Revue simplifiée") || !strings.Contains(demander("GET", cle, 4, "", "", 200), "vérifier") {
				t.Fatal("mélange de titulaires")
			}
			demander("GET", cle+"/recalculer", 2, "", "", 403)
			if !strings.Contains(demander("GET", cle+"/recalculer", 3, "", "", 200), `"etat":"conforme"`) {
				t.Fatal("recalcul différent")
			}
			proposition := serial(historique.Source{Regle: `règle garantie
entrée montant : décimal
entrée jours : entier
si jours > 30 alors proposer "Hors délai"
si montant >= 100.00 alors vérifier
sinon proposer "Revue simplifiée"
fin`})
			demander("POST", cle+"/simuler", 2, proposition, "", 403)
			demander("POST", cle+"/simuler", 3, proposition, "accord", 400)
			for _, bad := range []string{`{"regle":"x","regle":"y"}`, `{"regle":"x","accord":true}`, `{"regle":"x","modules":{"z":"z","z":"z"}}`, `{"regle":"\ud800"}`, `{"regle":"z"}[]`} {
				demander("POST", cle+"/simuler", 3, bad, "", 400)
			}
			demander("POST", cle+"/simuler", 3, `{"regle":"programme application\nfin"}`, "", 422)
			var rapport historique.Rapport
			si := demander("POST", cle+"/simuler", 3, proposition, "", 200)
			if json.Unmarshal([]byte(si), &rapport) != nil || rapport.Simulation == nil || rapport.Simulation.Avant.Ligne != 6 || rapport.Simulation.Apres.Ligne != 5 || rapport.Simulation.Nature != "action" {
				t.Fatal(si)
			}
			var page pageAvis
			for _, apres := range []string{"", "R1"} {
				s := demander("POST", route+"/simuler?limite=1&apres="+apres, 3, proposition, "", 200)
				page = pageAvis{}
				if json.Unmarshal([]byte(s), &page) != nil || len(page.Avis) != 1 || apres == "" && (page.Suite != "R1" || page.Avis[0].Recu.Reference != "R1") || apres != "" && (page.Suite != "" || page.Avis[0].Recu.Reference != "R2") {
					t.Fatal(s)
				}
			}
			for _, q := range []string{"limite=101", "limite=0", "compte=auteur1", "limite=1&limite=2"} {
				demander("POST", route+"/simuler?"+q, 3, proposition, "", 400)
			}
			if avant != demander("GET", cle, 3, "", "", 200) || serial(bilan()) != "[3,1,3,0,3]" || r1 != demander("GET", "/retours/R1", 0, "", "", 200) {
				t.Fatal("lecture ou simulation avec effet")
			}
			b.roles[cs[3].Nom] = "visite"
			demander("GET", cle, 3, "", "", 403)
			demander("POST", cle+"/simuler", 3, proposition, "", 403)
			b.roles[cs[3].Nom] = cs[3].Role
			exec := func(q string) {
				if _, e := b.db.Exec(q); e != nil {
					t.Fatal(e)
				}
			}
			exec("UPDATE sa_avis SET faits='{}' WHERE reference='R2'")
			if !strings.Contains(demander("POST", route+"/R2/simuler", 3, proposition, "", 200), `"manques":["faits"]`) {
				t.Fatal("faits altérés non signalés")
			}
			exec("UPDATE sa_avis SET integrite='invalide' WHERE reference='R2'")
			demander("GET", route+"/R2", 3, "", "", 409)
			exec("DELETE FROM sa_politiques")
			if !strings.Contains(demander("GET", cle, 3, "", "", 200), `"manques":["politique"]`) {
				t.Fatal("politique manquante")
			}
			exec("UPDATE sa_avis SET echeance=1")
			demander("GET", cle, 3, "", "", 410)
			if compter("sa_avis") != 3 {
				t.Fatal("purge pendant une lecture")
			}
			b.Fermer()
			b, e = Ouvrir(ctx, p, dir, dsn)
			if e != nil {
				t.Fatal(e)
			}
			if serial(bilan()) != "[0,0,3,0,3]" {
				t.Fatal("purge", bilan())
			}
		})
	}
}
