package services

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sialors/compilateur"
	"sialors/programme"
	"strings"
	"testing"
	"time"
)

func compilerRetours(s string) (*programme.Programme, error) {
	importer := func(n string) (string, error) {
		if n != "garantie" {
			return "", fmt.Errorf("import inattendu %s", n)
		}
		v, e := os.ReadFile("../projets/services/retours/garantie.sialors")
		return string(v), e
	}
	if os.Getenv("SIALORS_TEST_SIA2") == "1" {
		c, e := programme.Lier(programme.Image{Corps: compilateur.Amorce2()})
		if e != nil {
			return nil, e
		}
		img, _, e := c.TraduireProjet(s, importer)
		if e != nil {
			return nil, e
		}
		return programme.Lier(img)
	}
	proj, e := programme.Charger(s, importer)
	if e != nil {
		return nil, e
	}
	return proj.Compiler()
}

func TestApplicationV2(t *testing.T) {
	for _, nom := range []string{"SQLite", "PostgreSQL"} {
		t.Run(nom, func(t *testing.T) {
			s := exemple(t, "retours")
			dsn := ""
			if nom == "PostgreSQL" {
				dsn = os.Getenv("SIALORS_PG_ESSAI")
				if dsn == "" {
					t.Skip("base de test non fournie")
				}
				db, e := sql.Open("postgres", dsn)
				if e != nil {
					t.Fatal(e)
				}
				defer db.Close()
				sch := fmt.Sprintf("essai_retours_%d", time.Now().UnixNano())
				if _, e = db.Exec("CREATE SCHEMA " + sch); e != nil {
					t.Fatal(e)
				}
				defer db.Exec("DROP SCHEMA " + sch + " CASCADE")
				dsn += "&search_path=" + sch
				s = strings.Replace(s, `sqlite "retours.db"`, `postgres "PG"`, 1)
			}
			// Écritures supplémentaires réservées au test. Les dossiers du projet
			// pédagogique ne sont jamais effacés par son API.
			s = strings.Replace(s, "service retours", `action retirer(x : Reference) : booléen requiert gestion
  route DELETE "/retours/{code}" en transaction
  retourner dossiers.supprimer(x.code)
fin
action remplacer(x : Demande) : Recu requiert gestion
  route PUT "/retours/{code}" en transaction
  soit recu = examiner(x)
  vérifier dossiers.modifier(recu)
  vérifier x.jours >= 0
  retourner recu
fin
action prix(x : Filtre) : liste(Recu) requiert gestion
  route GET "/prix"
  retourner dossiers.chercher("montant", x.minimum, 10, 0)
fin
service retours`, 1)
			p, e := compilerRetours(s)
			if e != nil {
				t.Fatal(e)
			}
			rapport, e := p.Tester()
			if e != nil || rapport.Tests != 5 {
				t.Fatal(e, rapport)
			}
			var doc struct {
				Paths map[string]map[string]struct{ Parameters []struct{ Name, In string } }
			}
			if json.Unmarshal([]byte(contrat(p)), &doc) != nil {
				t.Fatal("OpenAPI")
			}
			path := doc.Paths["/retours/{code}"]
			if len(path) != 4 || path["patch"].Parameters[0].In != "path" {
				t.Fatal(path)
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
			cleA, cleB, cleC := strings.Repeat("a", 36), strings.Repeat("b", 36), strings.Repeat("c", 36)
			srv := serveur{p: p, b: b, cfg: Config{Sortie: io.Discard}, places: make(chan struct{}, 8), sessions: nouvellesSessions([]Compte{{"lea", "gestion", cleA}, {"sam", "gestion", cleB}, {"lea", "lecture", cleC}})}
			ec := p.Service.Ecoutes[0]
			h := srv.handler(ec)
			jouer := func(m, url, token, cle, body string, statut int) string {
				t.Helper()
				req := httptest.NewRequest(m, "http://"+ec.Adresse+url, strings.NewReader(body))
				w := httptest.NewRecorder()
				if token != "" {
					req.Header.Set("Authorization", "Bearer "+token)
				}
				if cle != "" {
					req.Header.Set("Idempotency-Key", cle)
				}
				req.Header.Set("Content-Type", "application/json")
				h.ServeHTTP(w, req)
				if w.Code != statut {
					t.Fatalf("%s %s → %d au lieu de %d · %s", m, url, w.Code, statut, w.Body.String())
				}
				return w.Body.String()
			}
			a := `{"code":"R1","montant":100.00,"jours":30}`
			rep := jouer("POST", "/retours", cleA, "premier", a, 200)
			if !strings.Contains(rep, "Revue simplifiée") || !strings.Contains(rep, `"ligne":6`) || !strings.Contains(rep, `"note":null`) {
				t.Fatal(rep)
			}
			if rep != jouer("POST", "/retours", cleA, "premier", strings.Replace(a, "100.00", "100", 1), 200) {
				t.Fatal("rejeu incohérent")
			}
			jouer("POST", "/retours", cleC, "premier", a, 403)
			jouer("POST", "/retours", cleA, "premier", strings.Replace(a, "100.00", "99.00", 1), 409)
			jouer("POST", "/retours", cleA, "erreur", `{"code":"R2","montant":1.0000001,"jours":1}`, 400)
			jouer("POST", "/retours", cleA, "erreur", `{"code":"R2","montant":1.0,"montant":2,"jours":1}`, 400)
			jouer("GET", "/retours/R1", cleB, "", "", 404)
			jouer("GET", "/retours/R1?code=R2", cleA, "", "", 400)
			jouer("GET", "/retours/R1", "", "", "", 403)
			jouer("PATCH", "/retours/R1", cleA, "x", `{"code":"R2","note":"y"}`, 400)
			jouer("PATCH", "/retours/R1", cleA, "", `{"note":"x"}`, 400)
			jouer("PUT", "/retours/R1", cleA, "premier", `{"montant":0.000001,"jours":-1}`, 409)
			if rep != jouer("GET", "/retours/R1", cleA, "", "", 200) {
				t.Fatal("annulation incomplète")
			}
			if r := jouer("POST", "/retours", cleA, "second", `{"code":"R2","montant":100.000001,"jours":1}`, 200); !strings.Contains(r, "vérifier") {
				t.Fatal(r)
			}
			for _, id := range []string{"R1", "R2"} {
				jouer("PATCH", "/retours/"+id, cleA, "premier", `{"note":"contrôlé"}`, 200)
			}
			jouer("PATCH", "/retours/R1", cleA, "premier", `{"note":"autre"}`, 409)
			if x := jouer("GET", "/total", cleB, "", "", 200); x != "0" {
				t.Fatal(x)
			}
			if x := jouer("GET", "/total", cleA, "", "", 200); x != "2" {
				t.Fatal(x)
			}
			for _, url := range []string{"/retours?apres=R1&limite=1", "/montants?minimum=100.000001&maximum=101", "/prix?minimum=100.000001&maximum=101"} {
				r := jouer("GET", url, cleA, "", "", 200)
				if !strings.Contains(r, "100.000001") || strings.Contains(r, "R1") || !strings.Contains(r, "contrôlé") {
					t.Fatal(r)
				}
				if x := jouer("GET", url, cleB, "", "", 200); x != "[]" {
					t.Fatal(x)
				}
			}
			jouer("GET", "/retours?apres=&limite=201", cleA, "", "", 400)
			jouer("GET", "/montants?minimum=20&maximum=10", cleA, "", "", 400)
			b.Fermer()
			b, e = Ouvrir(ctx, p, dir, dsn)
			if e != nil {
				t.Fatal(e)
			}
			srv.b = b
			if rep != jouer("POST", "/retours", cleA, "premier", a, 200) {
				t.Fatal("rejeu après réouverture")
			}
			jouer("DELETE", "/retours/R1", cleA, "premier", "", 200)
			jouer("DELETE", "/retours/R1", cleA, "premier", "", 200)
			jouer("GET", "/retours/R1", cleA, "", "", 404)
		})
	}
}

func TestContratsV2(t *testing.T) {
	s := exemple(t, "retours")
	for _, paire := range [][2]string{
		{"{code}", "{montant}"}, {"{code}", "{code}/autre"}, {"{code}", "{code...}"}, {"{code}", "{code}/{autre}"}, {"PATCH", "TRACE"}, {"PATCH \"/retours/{code}\" en transaction", "PATCH \"/retours/{code}\""}, {"requiert gestion\n  route PATCH", "requiert public\n  route PATCH"}, {"route PATCH \"/retours/{code}\" en transaction", "route GET \"/autre/{code}\""}, {"dossiers.entre(\"montant\"", "dossiers.entre(\"motif\""}, {"dossiers.entre(\"montant\"", "dossiers.entre(\"inconnu\""},
	} {
		if _, e := compilerRetours(strings.Replace(s, paire[0], paire[1], 1)); e == nil {
			t.Fatalf("accepté %v", paire)
		}
	}
}

func TestMigrationV2(t *testing.T) {
	ctx := context.Background()
	s := exemple(t, "boutique")
	ancien := compiler(t, s)
	dir := t.TempDir()
	b, e := Ouvrir(ctx, ancien, dir, "")
	if e != nil {
		t.Fatal(e)
	}
	sauvegarde := t.TempDir()
	if e = b.Sauvegarder(ctx, filepath.Join(sauvegarde, "boutique.db")); e != nil {
		t.Fatal(e)
	}
	b.Fermer()
	nouveau := *ancien.Service.Tables["stock"]
	nouveau.Champs = append(nouveau.Champs, programme.Champ{Nom: "solde", Type: "décimal"}, programme.Champ{Nom: "attente", Type: "option(entier)"})
	p := compiler(t, s)
	p.Service.Tables["stock"] = &nouveau
	b, e = Ouvrir(ctx, p, dir, "")
	if e != nil {
		t.Fatal(e)
	}
	var count int
	if e = b.db.QueryRow(`SELECT count(*) FROM metier_stock WHERE c_solde=0 AND c_attente IS NULL`).Scan(&count); e != nil || count == 0 {
		t.Fatal(e, count)
	}
	b.Fermer()
	if x, e := Ouvrir(ctx, ancien, dir, ""); e == nil {
		x.Fermer()
		t.Fatal("suppression silencieuse de colonnes")
	}
	b, e = Ouvrir(ctx, ancien, sauvegarde, "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	var n int
	if e = b.db.QueryRow(`SELECT count(*) FROM metier_stock`).Scan(&n); e != nil || n != count {
		t.Fatal(e, n, count)
	}
}

func TestContratParametre(t *testing.T) {
	const src = `structure Etiquette[A,B]
  champ code : A
  champ contenu : B
fin
action peser() : Etiquette(texte,entier) requiert public
  route GET "/poids"
  retourner Etiquette("A17",400)
fin
action lire() : Etiquette(texte,texte) requiert public
  route GET "/code"
  retourner Etiquette("A17","Lyon")
fin
service colis
  écouter http "127.0.0.1:9086"
  base sqlite "colis.db"
fin`
	p, e := compilerRetours(src)
	if e != nil {
		t.Fatal(e)
	}
	var def struct {
		Components struct{ Schemas map[string]map[string]any }
	}
	if e = json.Unmarshal([]byte(contrat(p)), &def); e != nil {
		t.Fatal(e)
	}
	if len(def.Components.Schemas) != 2 {
		t.Fatal(contrat(p))
	}
	for n := range def.Components.Schemas {
		if !strings.HasPrefix(n, "Type-") || strings.ContainsAny(n, "$(),") || !strings.Contains(contrat(p), "#/components/schemas/"+n) {
			t.Fatal(n)
		}
	}
}
