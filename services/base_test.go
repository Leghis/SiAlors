package services

import (
	"bytes"
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"sialors/compilateur"
	"sialors/programme"
	"strings"
	"testing"
	"time"
)

func exemple(t *testing.T, n string) string {
	t.Helper()
	s, e := os.ReadFile("../projets/services/" + n + "/principal.sialors")
	if e != nil {
		t.Fatal(e)
	}
	return string(s)
}
func compiler(t *testing.T, s string) *programme.Programme {
	t.Helper()
	if os.Getenv("SIALORS_TEST_SIA2") == "1" {
		c, e := programme.Lier(programme.Image{Corps: compilateur.Amorce2()})
		if e != nil {
			t.Fatal(e)
		}
		img, _, e := c.TraduireProjet(s, nil)
		if e != nil {
			t.Fatal(e)
		}
		p, e := programme.Lier(img)
		if e != nil {
			t.Fatal(e)
		}
		return p
	}
	p, e := programme.Compiler(s, nil)
	if e != nil {
		t.Fatal(e)
	}
	return p
}
func TestDernier(t *testing.T) {
	for _, pg := range []bool{false, true} {
		label := "SQLite"
		if pg {
			label = "PostgreSQL"
		}
		t.Run(label, func(t *testing.T) {
			ctx := context.Background()
			s := exemple(t, "boutique")
			dsn := ""
			if pg {
				dsn = os.Getenv("SIALORS_PG_ESSAI")
				if dsn == "" {
					t.Skip("base temporaire dédiée non fournie")
				}
				db, e := sql.Open("postgres", dsn)
				if e != nil {
					t.Fatal(e)
				}
				defer db.Close()
				schema := fmt.Sprintf("essai_%d", time.Now().UnixNano())
				if _, e = db.Exec("CREATE SCHEMA " + schema); e != nil {
					t.Fatal(e)
				}
				defer db.Exec("DROP SCHEMA " + schema + " CASCADE")
				dsn += "&search_path=" + schema
				s = strings.Replace(s, `sqlite "boutique.db"`, `postgres "PG"`, 1)
			}
			p := compiler(t, s)
			dir := t.TempDir()
			b, e := Ouvrir(ctx, p, dir, dsn)
			if e != nil {
				t.Fatal(e)
			}
			defer b.Fermer()
			a := p.Service.Actions
			req := map[string]any{"reference": "A", "quantite": 1}
			type rep struct {
				nom, result string
				e           error
			}
			ch := make(chan rep, 2)
			for _, nom := range []string{"lea", "tom"} {
				go func() { r, e := b.Agir(ctx, a["reserver"], nom, "vente", "achat", req); ch <- rep{nom, r, e} }()
			}
			win, lose := <-ch, <-ch
			if win.e != nil {
				win, lose = lose, win
			}
			if win.e != nil || !errors.Is(lose.e, ErrConflit) {
				t.Fatalf("réservation : %+v / %+v", win, lose)
			}
			r, e := b.Agir(ctx, a["reserver"], win.nom, "vente", "achat", req)
			if e != nil || r != win.result || !strings.Contains(r, "4500") {
				t.Fatal(r, e)
			}
			if _, e = b.Agir(ctx, a["reserver"], win.nom, "vente", "achat", map[string]any{"reference": "B", "quantite": 1}); !errors.Is(e, ErrConflit) {
				t.Fatal("collision non détectée")
			}
			r, e = b.Agir(ctx, a["historique"], lose.nom, "vente", "", nil)
			if e != nil || r != "[]" {
				t.Fatal("fuite", r, e)
			}
			r, e = b.Agir(ctx, a["catalogue"], "", "", "", nil)
			if e != nil || !strings.Contains(r, `"disponible":0`) {
				t.Fatal("stock", r, e)
			}
			if _, e = b.Agir(ctx, a["reserver"], "lea", "visite", "k", req); !errors.Is(e, ErrRefus) {
				t.Fatal("droit non vérifié")
			}
			if !pg {
				dir2 := t.TempDir()
				if e = b.Sauvegarder(ctx, dir2+"/boutique.db"); e != nil {
					t.Fatal(e)
				}
				copie, e := Ouvrir(ctx, p, dir2, "")
				if e != nil {
					t.Fatal(e)
				}
				defer copie.Fermer()
				x, e := copie.Agir(ctx, a["historique"], win.nom, "vente", "", nil)
				if e != nil || x != "["+win.result+"]" {
					t.Fatal("restauration", x, e)
				}
				b = copie
			}
			q := p.Service.Files["expeditions"]
			n, e := b.consommer(ctx, q)
			if e != nil || n != 1 {
				t.Fatal(n, e)
			}
			n, e = b.consommer(ctx, q)
			if e != nil || n != 0 {
				t.Fatal(n, e)
			}
			var log bytes.Buffer
			if e = b.Journal(ctx, q.Nom, "", &log); e != nil || strings.Count(log.String(), "livré") != 1 {
				t.Fatal(log.String(), e)
			}
			if pg {
				second, err := Ouvrir(ctx, p, dir, dsn)
				if err == nil {
					second.Fermer()
					t.Fatal("autre service accepté")
				}
				b.db.SetMaxIdleConns(0)
				if err = b.db.PingContext(ctx); err == nil {
					t.Fatal("reconnexion sans verrou")
				}
			}
			t.Log("1 réservation, 1 refus, 1 événement. Rejeu et propriétaire vérifiés")
		})
	}
}
func TestSaturationEtRollback(t *testing.T) {
	ctx := context.Background()
	s := strings.Replace(exemple(t, "boutique"), "10000 messages", "1 messages", 1)
	p := compiler(t, s)
	b, e := Ouvrir(ctx, p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	for i, n := range []string{"A", "B"} {
		_, e = b.Agir(ctx, p.Service.Actions["reserver"], "lea", "vente", n, map[string]any{"reference": n, "quantite": 1})
		if i == 0 && e != nil || i == 1 && !errors.Is(e, ErrPlein) {
			t.Fatal(n, e)
		}
	}
	r, e := b.Agir(ctx, p.Service.Actions["catalogue"], "", "", "", nil)
	if e != nil || !strings.Contains(r, `"disponible":6`) {
		t.Fatal(r, e)
	}
}
func TestIncidents(t *testing.T) {
	ctx := context.Background()
	p := compiler(t, strings.Replace(strings.Replace(exemple(t, "messagerie"), ": texte = message", ": booléen = faux", 1), "3 fois", "1 fois", 1))
	b, e := Ouvrir(ctx, p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	q := p.Service.Files["messages"]
	tx, e := b.debut(ctx)
	if e != nil {
		t.Fatal(e)
	}
	if e = tx.deposer(q, "x", "bonjour"); e != nil {
		t.Fatal(e)
	}
	if e = tx.Commit(); e != nil {
		t.Fatal(e)
	}
	for range 2 {
		if n, e := b.consommer(ctx, q); e != nil || n != 1 {
			t.Fatal(n, e)
		}
		time.Sleep(120 * time.Millisecond)
	}
	var s bytes.Buffer
	b.Journal(ctx, q.Nom, "x", &s)
	if !strings.Contains(s.String(), `"etat":"incident","essais":2`) {
		t.Fatal(s.String())
	}
	if e = b.Decider(ctx, q.Nom, "x", "reprendre"); e != nil {
		t.Fatal(e)
	}
}

func TestAdressePG(t *testing.T) {
	if !urlPG("postgres://hote/base?sslmode=verify-full") {
		t.Fatal("TLS vérifié attendu")
	}
	for _, v := range []string{
		"postgres://hote/base?sslmode=disable",
		"postgres://hote/base?sslmode=verify-full&sslmode=disable",
		"postgres:///base?host=/tmp&sslmode=disable",
		"postgres:///base?host=/tmp&host=serveur&sslmode=disable",
		"postgres:///base?host=/tmp,serveur&sslmode=disable",
	} {
		if urlPG(v) {
			t.Error(v)
		}
	}
}
