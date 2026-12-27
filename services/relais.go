package services

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"database/sql"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sialors/programme"
	"strconv"
	"strings"
	"time"

	"github.com/lib/pq"
)

// Le mode partagé ne modifie jamais un service existant. L'installateur
// possède le schéma. Les hôtes ne font ni DDL ni reprise globale à l'ouverture.
type relais struct {
	hote               string
	bail               int
	adresse            string
	tls                *tls.Config
	client, persistant *http.Client
}

var nomHote = regexp.MustCompile(`^[a-z][a-z0-9_]{0,30}$`)
var errInstallation = errors.New("installation privée incompatible ou inaccessible")
var errIdentite = errors.New("identité, adresse privée ou autorité TLS invalide")
var errStockage = errors.New("service PostgreSQL privé indisponible")
var errConfiguration = errors.New("le relais exige une seule écoute HTTPS, des actions et tables privées et PostgreSQL, sans écran, minuterie ni registre d’avis")

func prive(ip string) bool {
	a, e := netip.ParseAddr(ip)
	return e == nil && a.Is4() && (a.IsPrivate() || ip == "127.0.0.1")
}

func verifierProfil(p *programme.Programme) error {
	app := p.Service
	if p.EmpreinteService() == "" || app == nil || app.Pilote != "postgres" || len(app.Ecoutes) != 1 || app.Ecoutes[0].Protocole != "https" ||
		len(app.Actions) == 0 || len(app.Ecrans) != 0 || len(app.Minuteries) != 0 || p.ConsigneAvis() {
		return errConfiguration
	}
	for _, a := range app.Actions {
		if a.Role == "public" {
			return errConfiguration
		}
	}
	for _, t := range app.Tables {
		if !t.Privee {
			return errConfiguration
		}
	}
	for _, q := range app.Files {
		if q.Cible == "" {
			continue
		}
		u, e := url.Parse(q.Cible)
		if e != nil || u.Scheme != "https" || !prive(u.Hostname()) || u.RawQuery != "" || u.ForceQuery || u.User != nil || u.Fragment != "" {
			return fmt.Errorf("livraison HTTPS sur adresse privée explicite attendue")
		}
	}
	return nil
}

func autorite(nom string) (*x509.CertPool, error) {
	b, e := os.ReadFile(nom)
	racines := x509.NewCertPool()
	if e != nil || !racines.AppendCertsFromPEM(b) {
		return nil, errIdentite
	}
	return racines, nil
}

func (r *relais) securiser(p *programme.Programme, cfg Config) error {
	if !nomHote.MatchString(cfg.Hote) || r.hote != cfg.Hote || len(cfg.Comptes) != 0 {
		return errIdentite
	}
	r.bail = cfg.BailMS
	if r.bail == 0 {
		r.bail = 15000
	}
	if r.bail < 100 || r.bail > 300000 {
		return fmt.Errorf("bail attendu entre 100 et 300000 ms")
	}
	h, port, err := net.SplitHostPort(p.Service.Ecoutes[0].Adresse)
	if cfg.Interface != "" {
		h = cfg.Interface
	}
	if err != nil || !prive(h) {
		return errIdentite
	}
	r.adresse = net.JoinHostPort(h, port)
	clients, e := autorite(cfg.AutoriteClients)
	if e != nil {
		return e
	}
	serveurs, e := autorite(cfg.Autorite)
	if e != nil {
		return e
	}
	pair, e := tls.LoadX509KeyPair(cfg.Certificat, cfg.CleTLS)
	if e != nil || len(pair.Certificate) == 0 {
		return errIdentite
	}
	feuille, e := x509.ParseCertificate(pair.Certificate[0])
	if e != nil || feuille.Subject.CommonName != cfg.Hote || feuille.VerifyHostname(h) != nil ||
		len(feuille.DNSNames) != 1 || feuille.DNSNames[0] != cfg.Hote {
		return errIdentite
	}
	inter := x509.NewCertPool()
	for _, v := range pair.Certificate[1:] {
		crt, err := x509.ParseCertificate(v)
		if err != nil {
			return errIdentite
		}
		inter.AddCert(crt)
	}
	for _, usage := range []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth, x509.ExtKeyUsageClientAuth} {
		if _, e = feuille.Verify(x509.VerifyOptions{DNSName: r.hote, Roots: serveurs, Intermediates: inter, KeyUsages: []x509.ExtKeyUsage{usage}}); e != nil {
			return errIdentite
		}
	}
	r.tls = &tls.Config{Certificates: []tls.Certificate{pair}, MinVersion: tls.VersionTLS13, ClientCAs: clients, ClientAuth: tls.RequireAndVerifyClientCert, SessionTicketsDisabled: true}
	// Une seule tentative de transport par réservation, sans proxy, ni
	// redirection, ni réémission implicite du POST sur une autre connexion.
	transport := &http.Transport{
		TLSClientConfig:        &tls.Config{Certificates: []tls.Certificate{pair}, RootCAs: serveurs, MinVersion: tls.VersionTLS13},
		MaxResponseHeaderBytes: 16384, MaxIdleConnsPerHost: 16, MaxIdleConns: 32, IdleConnTimeout: 10 * time.Second,
	}
	court := transport.Clone()
	court.DisableKeepAlives = true
	r.client = &http.Client{Transport: court, Timeout: TempsIO, CheckRedirect: clientHTTP.CheckRedirect}
	r.persistant = &http.Client{Transport: transport, Timeout: TempsIO, CheckRedirect: clientHTTP.CheckRedirect}
	return nil
}

// Construire la configuration à partir d'une liste positive. Ni fichier de
// service ni variable PG* n'est autorisé à déplacer la connexion ou à affaiblir
// la vérification du serveur. Les hôtes emploient la même identité des deux côtés.
func configPartagee(dsn string) (pq.Config, error) {
	var c pq.Config
	u, e := url.Parse(dsn)
	if e != nil || !urlPG(dsn) || !prive(u.Hostname()) || u.User == nil || !nomHote.MatchString(u.User.Username()) ||
		!nomHote.MatchString(strings.TrimPrefix(u.Path, "/")) || u.RawPath != "" {
		return c, errIdentite
	}
	port, e := strconv.ParseUint(u.Port(), 10, 16)
	if _, mdp := u.User.Password(); mdp || e != nil || port == 0 {
		return c, errIdentite
	}
	v := u.Query()
	if len(v) != 4 || v.Get("sslmode") != "verify-full" {
		return c, errIdentite
	}
	for _, k := range []string{"sslcert", "sslkey", "sslrootcert"} {
		if !filepath.IsAbs(v.Get(k)) {
			return c, errIdentite
		}
	}
	c = pq.Config{
		Host: u.Hostname(), Port: uint16(port), Database: u.Path[1:], User: u.User.Username(),
		MinProtocolVersion: "3.0", MaxProtocolVersion: "3.0", ClientEncoding: "UTF8", Datestyle: "ISO, MDY",
		SSLMode: pq.SSLModeVerifyFull, SSLMinProtocolVersion: pq.SSLProtocolVersionTLS13,
		SSLCert: v.Get("sslcert"), SSLKey: v.Get("sslkey"), SSLRootCert: v.Get("sslrootcert"),
		ConnectTimeout: 3 * time.Second,
		Runtime:        map[string]string{"search_path": "sialors_relais,pg_catalog", "synchronous_commit": "on", "statement_timeout": "8000", "idle_in_transaction_session_timeout": "10000", "lock_timeout": "6000"},
	}
	return c, nil
}

func baseRelais(p *programme.Programme, dsn string) (*Base, pq.Config, error) {
	c, e := configPartagee(dsn)
	if e != nil {
		return nil, c, e
	}
	if e = verifierProfil(p); e != nil {
		return nil, c, e
	}
	connecteur, e := pq.NewConnectorConfig(c)
	if e != nil {
		return nil, c, errStockage
	}
	db := sql.OpenDB(connecteur)
	db.SetMaxOpenConns(16)
	db.SetMaxIdleConns(12)
	return &Base{p: p, pg: true, db: db, relais: &relais{hote: c.User}}, c, nil
}

func (t *transaction) verifierConnexion() error {
	var ok bool
	// Vérifier aussi ce que le serveur voit sur la session d'installation
	// ou de démarrage. La base dédiée exige hostssl avec authentification cert.
	e := t.une(`SELECT ssl AND version='TLSv1.3' AND client_serial IS NOT NULL
        AND current_user=session_user AND current_user=? AND current_setting('synchronous_commit')='on'
        AND current_setting('fsync')='on' AND NOT pg_is_in_recovery()
        FROM pg_stat_ssl WHERE pid=pg_backend_pid()`, t.b.relais.hote).Scan(&ok)
	if e != nil || !ok {
		return errStockage
	}
	return nil
}

func ouvrirRelais(ctx context.Context, p *programme.Programme, cfg Config) (*Base, error) {
	b, c, e := baseRelais(p, cfg.DSN)
	if e != nil {
		return nil, e
	}
	pret := false
	defer func() {
		if !pret {
			b.Fermer()
		}
	}()
	if cfg.Certificat != c.SSLCert || cfg.CleTLS != c.SSLKey {
		return nil, errIdentite
	}
	if e = b.relais.securiser(p, cfg); e != nil {
		return nil, e
	}
	t, e := b.debut(ctx)
	if e != nil {
		return nil, errStockage
	}
	defer t.Rollback()
	if e = t.verifierConnexion(); e != nil {
		return nil, e
	}
	var ok bool
	e = t.une(`SELECT programme=? AND proprietaire<>current_user
        AND NOT has_table_privilege(current_user,'sa_droits','UPDATE')
        AND NOT has_schema_privilege(current_user,'sialors_relais','CREATE')
        FROM sa_droits`, p.EmpreinteService()).Scan(&ok)
	if e != nil || !ok {
		return nil, errInstallation
	}
	pret = true
	return b, nil
}
