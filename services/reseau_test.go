package services

import (
	"bytes"
	"context"
	"crypto/tls"
	"crypto/x509"
	"encoding/pem"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http/httptest"
	"os"
	"sialors/programme"
	"strings"
	"testing"
	"time"
)

func libre(t *testing.T) string {
	t.Helper()
	l, e := net.Listen("tcp4", "127.0.0.1:0")
	if e != nil {
		t.Fatal(e)
	}
	defer l.Close()
	return l.Addr().String()
}
func demarrer(t *testing.T, p *programme.Programme, cfg Config) func() {
	t.Helper()
	ctx, cancel := context.WithCancel(context.Background())
	pret := make(chan struct{})
	cfg.Pret = func() { close(pret) }
	done := make(chan error, 1)
	go func() { done <- Lancer(ctx, p, cfg) }()
	select {
	case e := <-done:
		cancel()
		t.Fatal(e)
	case <-pret:
	case <-time.After(8 * time.Second):
		cancel()
		t.Fatal("démarrage trop long")
	}
	return func() {
		cancel()
		select {
		case e := <-done:
			if e != nil {
				t.Error(e)
			}
		case <-time.After(5 * time.Second):
			t.Error("arrêt bloqué")
		}
	}
}
func TestConnexions(t *testing.T) {
	tcp, udp, web := libre(t), libre(t), libre(t)
	s := strings.NewReplacer("127.0.0.1:9082", tcp, "127.0.0.1:9083", udp, "127.0.0.1:9084", web).Replace(exemple(t, "echo"))
	ctx := context.Background()
	stop := demarrer(t, compiler(t, s), Config{})
	defer stop()
	for _, test := range []struct{ url, op, entree, sortie string }{
		{"tcp://" + tcp, "envoyer", "stock", "Reçu : stock"},
		{"udp://" + udp, "octets", "\x00\xff", "\x00\xff"},
		{"ws://" + web + "/direct", "envoyer", "ticket", "Reçu : ticket"},
		{"http://" + web + "/_statut", "obtenir", "", "{\"pret\":true}"},
	} {
		c := Client{Accords: map[string]bool{"connexion:" + test.url: true}}
		x, e := c.Appel(ctx, "réseau."+test.op, []any{test.url, test.entree})
		if e != nil || x != test.sortie {
			t.Errorf("%s : %v %v", test.op, x, e)
		}
		if _, e = c.Appel(ctx, "réseau.envoyer", []any{"tcp://127.0.0.1:9", "refus"}); !errors.Is(e, ErrRefus) {
			t.Error(e)
		}
	}
	// Une connexion partiellement écrite ne doit pas monopoliser les autres.
	conn, e := net.Dial("tcp4", tcp)
	if e != nil {
		t.Fatal(e)
	}
	defer conn.Close()
	conn.Write([]byte{0, 0, 0, 40, 'a'})
	conn.SetReadDeadline(time.Now().Add(7 * time.Second))
	var b [1]byte
	if _, e = conn.Read(b[:]); !errors.Is(e, io.EOF) {
		t.Fatal("déconnexion du client lent attendue", e)
	}
}
func TestCertificatLocal(t *testing.T) {
	tmp := httptest.NewTLSServer(nil)
	defer tmp.Close()
	cert := tmp.TLS.Certificates[0]
	key, e := x509.MarshalPKCS8PrivateKey(cert.PrivateKey)
	if e != nil {
		t.Fatal(e)
	}
	dir := t.TempDir()
	for nom, b := range map[string]*pem.Block{"cert": {Type: "CERTIFICATE", Bytes: cert.Certificate[0]}, "prive": {Type: "PRIVATE KEY", Bytes: key}} {
		if e = os.WriteFile(dir+"/"+nom, pem.EncodeToMemory(b), 0600); e != nil {
			t.Fatal(e)
		}
	}
	addr := libre(t)
	p := compiler(t, fmt.Sprintf("fonction rep(x : texte) : texte = x\nservice securise\n écouter tls %q appeler rep\nfin", addr))
	stop := demarrer(t, p, Config{Certificat: dir + "/cert", CleTLS: dir + "/prive"})
	defer stop()
	roots := x509.NewCertPool()
	roots.AddCert(tmp.Certificate())
	c, e := tls.Dial("tcp", addr, &tls.Config{RootCAs: roots, MinVersion: tls.VersionTLS12})
	if e != nil {
		t.Fatal(e)
	}
	defer c.Close()
	if rep, e := echanger(c, "bonjour"); e != nil || rep != "bonjour" {
		t.Fatal(rep, e)
	}
}
func TestTrame(t *testing.T) {
	for _, s := range []string{"x", "\x00\x00\x00\x05ab", "\xff\xff\xff\xff"} {
		if _, e := Lire(strings.NewReader(s)); e == nil {
			t.Fatal("trame incorrecte acceptée")
		}
	}
	var b bytes.Buffer
	if e := Ecrire(&b, strings.Repeat("a", 65537)); e == nil {
		t.Fatal("trame longue acceptée")
	}
}
func TestDurabiliteEtDoute(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	s := strings.Replace(exemple(t, "messagerie"), "  conserver sur disque", "  conserver sur disque\n  livrer \"https://example.invalid/traiter\"", 1)
	p := compiler(t, s)
	b, e := Ouvrir(ctx, p, dir, "")
	if e != nil {
		t.Fatal(e)
	}
	tx, e := b.debut(ctx)
	if e != nil {
		t.Fatal(e)
	}
	q := p.Service.Files["messages"]
	if e = tx.deposer(q, "m", "x"); e != nil {
		t.Fatal(e)
	}
	if e = tx.Commit(); e != nil {
		t.Fatal(e)
	}
	lot, e := b.reclamer(ctx, q)
	if e != nil || len(lot) != 1 {
		t.Fatal(e)
	}
	b.Fermer()
	b, e = Ouvrir(ctx, p, dir, "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	lot, e = b.reclamer(ctx, q)
	if e != nil || len(lot) != 0 {
		t.Fatal("réémission automatique non autorisée")
	}
	var log bytes.Buffer
	b.Journal(ctx, q.Nom, "m", &log)
	if !strings.Contains(log.String(), "incertain") {
		t.Fatal(log.String())
	}
	if e = b.Decider(ctx, q.Nom, "m", "confirmer"); e != nil {
		t.Fatal(e)
	}
}
func TestMigration(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	s := exemple(t, "boutique")
	p := compiler(t, s)
	b, e := Ouvrir(ctx, p, dir, "")
	if e != nil {
		t.Fatal(e)
	}
	b.Fermer()
	s2 := strings.NewReplacer("champ prix_centimes : entier", "champ prix_centimes : entier\n  champ couleur : texte", ", 4500", ", 4500, \"noir\"", ", 1200", ", 1200, \"vert\"", "reste, article.prix_centimes)", "reste, article.prix_centimes, article.couleur)").Replace(s)
	b, e = Ouvrir(ctx, compiler(t, s2), dir, "")
	if e != nil {
		t.Fatal(e)
	}
	k, e := b.Agir(ctx, b.p.Service.Actions["catalogue"], "", "", "", nil)
	if e != nil || !strings.Contains(k, "couleur") {
		t.Fatal(k, e)
	}
	b.Fermer()
	if b, e = Ouvrir(ctx, p, dir, ""); e == nil {
		b.Fermer()
		t.Fatal("suppression silencieuse d’une colonne")
	}
}
func FuzzTrame(f *testing.F) {
	f.Add([]byte{0, 0, 0, 2, 'a', 'b'})
	f.Fuzz(func(t *testing.T, b []byte) {
		if len(b) > MaxTrame+5 {
			return
		}
		x, e := Lire(bytes.NewReader(b))
		if e == nil && (len(x) > MaxTrame || len(x)+4 > len(b)) {
			t.Fatal("taille")
		}
	})
}
