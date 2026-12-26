package services

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"
)

func TestReponsePerdue(t *testing.T) {
	for _, dedup := range []bool{false, true} {
		t.Run(fmt.Sprint("deduplique-", dedup), func(t *testing.T) {
			ctx := context.Background()
			var mu sync.Mutex
			passages := 0
			recus := map[string]string{}
			cible := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				mu.Lock()
				defer mu.Unlock()
				passages++
				key := r.Header.Get("Idempotency-Key")
				data, err := io.ReadAll(r.Body)
				if err != nil || string(data) != `"colis A"` || key != "messages-depot" || r.Method != "POST" {
					t.Error("contenu ou identifiant non conservé")
				}
				recus[key] = string(data)
				if passages == 1 {
					// L'effet a eu lieu, puis la réponse HTTP s'est perdue.
					panic(http.ErrAbortHandler)
				}
				w.WriteHeader(204)
			}))
			defer cible.Close()
			racines := x509.NewCertPool()
			racines.AddCert(cible.Certificate())
			precedent := clientLivraison
			copie := *precedent
			transport := copie.Transport.(*http.Transport).Clone()
			transport.TLSClientConfig = &tls.Config{RootCAs: racines, MinVersion: tls.VersionTLS12}
			copie.Transport = transport
			clientLivraison = &copie
			defer func() { clientLivraison = precedent; transport.CloseIdleConnections() }()
			directive := "conserver sur disque\n  livrer " + fmt.Sprintf("%q", cible.URL)
			if dedup {
				directive += " dédupliquer"
			}
			p := compiler(t, strings.Replace(exemple(t, "messagerie"), "conserver sur disque", directive, 1))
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
			if e = tx.deposer(q, "depot", "colis A"); e != nil {
				t.Fatal(e)
			}
			if e = tx.Commit(); e != nil {
				t.Fatal(e)
			}
			if n, e := b.consommer(ctx, q); n != 1 || e != nil {
				t.Fatal(n, e)
			}
			attente := "incertain"
			nb := 1
			if dedup {
				attente = "livré"
				nb = 2
			}
			time.Sleep(120 * time.Millisecond)
			if n, e := b.consommer(ctx, q); e != nil || n != nb-1 {
				t.Fatal(n, e)
			}
			var resultat string
			if e := b.db.QueryRow("SELECT etat FROM sa_messages WHERE cle='depot'").Scan(&resultat); e != nil || resultat != attente {
				t.Fatal(resultat, e)
			}
			mu.Lock()
			defer mu.Unlock()
			if passages != nb || len(recus) != 1 {
				t.Fatal(passages, recus)
			}
			t.Logf("%s · %d requête(s), un seul effet", resultat, passages)
		})
	}
}
func TestOrdreParReference(t *testing.T) {
	ctx := context.Background()
	p := compiler(t, exemple(t, "boutique"))
	b, e := Ouvrir(ctx, p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	q := p.Service.Files["expeditions"]
	tx, e := b.debut(ctx)
	if e != nil {
		t.Fatal(e)
	}
	for i, ref := range []string{"A", "A", "B", "A", "B"} {
		key := fmt.Sprint(i)
		if e = tx.deposer(q, key, map[string]any{"reference": ref, "numero": key, "quantite": 1, "montant": 100}); e != nil {
			t.Fatal(e)
		}
	}
	if e = tx.Commit(); e != nil {
		t.Fatal(e)
	}
	for _, attendu := range []int{2, 2, 1, 0} {
		if n, e := b.consommer(ctx, q); e != nil || n != attendu {
			t.Fatal(n, e)
		}
	}
	var actifs int
	if e := b.db.QueryRow("SELECT utilises FROM sa_capacite WHERE nom='expeditions'").Scan(&actifs); e != nil || actifs != 0 {
		t.Fatal(actifs, e)
	}
}
