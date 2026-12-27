package services

import (
	"bufio"
	"context"
	"crypto/subtle"
	"crypto/tls"
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"sialors/programme"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/coder/websocket"
)

const MaxTrame = 65536
const TempsIO = 5 * time.Second

func Lire(r io.Reader) (string, error) {
	var entete [4]byte
	if _, e := io.ReadFull(r, entete[:]); e != nil {
		return "", e
	}
	n := binary.BigEndian.Uint32(entete[:])
	if n > MaxTrame {
		return "", ErrEntree
	}
	b := make([]byte, n)
	_, e := io.ReadFull(r, b)
	return string(b), e
}
func Ecrire(w io.Writer, s string) error {
	if len(s) > MaxTrame {
		return ErrEntree
	}
	b := make([]byte, 4+len(s))
	binary.BigEndian.PutUint32(b, uint32(len(s)))
	copy(b[4:], s)
	n, e := w.Write(b)
	if e == nil && n != len(b) {
		return io.ErrShortWrite
	}
	return e
}

type Client struct {
	Accords                 map[string]bool
	Cle, Jeton, Destination string
}

func connexion(ctx context.Context, u *url.URL) (net.Conn, error) {
	d := &net.Dialer{Timeout: TempsIO}
	if u.Scheme == "tls" {
		td := tls.Dialer{NetDialer: d, Config: &tls.Config{MinVersion: tls.VersionTLS12, ServerName: u.Hostname()}}
		return td.DialContext(ctx, "tcp", u.Host)
	}
	return d.DialContext(ctx, u.Scheme, u.Host)
}
func echanger(c net.Conn, donnee string) (string, error) {
	if e := c.SetDeadline(time.Now().Add(TempsIO)); e != nil {
		return "", e
	}
	if e := Ecrire(c, donnee); e != nil {
		return "", e
	}
	return Lire(c)
}
func (c Client) autoriseSecret(u *url.URL) bool {
	return u.String() == c.Destination && (u.Hostname() == "127.0.0.1" || u.Scheme == "tls" || u.Scheme == "https" || u.Scheme == "wss")
}
func (c Client) lot(parent context.Context, u *url.URL, prefix string, xs []any, nb int64) ([]any, error) {
	if nb < 1 || nb > 128 || len(xs) > 10000 || !identifiant(prefix) || len(prefix) > 80 {
		return nil, ErrEntree
	}
	if len(xs) == 0 {
		return []any{}, nil
	}
	n := min(len(xs), int(nb))
	comptes := make([]any, len(xs))
	ctx, cancel := context.WithTimeout(parent, 60*time.Second)
	defer cancel()
	var wg sync.WaitGroup
	var erreur error
	var once sync.Once
	stop := func(e error) { once.Do(func() { erreur = e; cancel() }) }
	// Rendez-vous avant le premier envoi pour que les N connexions soient vivantes ensemble.
	var connectes sync.WaitGroup
	connectes.Add(n)
	for j := 0; j < n; j++ {
		wg.Go(func() {
			conn, e := connexion(ctx, u)
			connectes.Done()
			if e != nil {
				stop(e)
				return
			}
			defer conn.Close()
			arret := context.AfterFunc(ctx, func() { conn.Close() })
			defer arret()
			connectes.Wait()
			for k := j; k < len(xs); k += n {
				key := prefix + "-" + strconv.Itoa(k)
				ack, e := echanger(conn, c.Cle+"\t"+key+"\t"+xs[k].(string))
				if e != nil || ack != "OK "+key {
					stop(fmt.Errorf("lot interrompu, rejouez la même série avec les mêmes clés"))
					return
				}
				comptes[k] = key
			}
		})
	}
	wg.Wait()
	return comptes, erreur
}
func (c Client) Appel(ctx context.Context, n string, args []any) (any, error) {
	if len(args) == 0 {
		return nil, ErrRefus
	}
	cible := args[0].(string)
	if !c.Accords["connexion:"+cible] || !programme.Destination(cible) {
		return nil, ErrRefus
	}
	u, _ := url.Parse(cible)
	args = args[1:]
	if n == "réseau.interroger" {
		if len(args) != 1 {
			return nil, ErrEntree
		}
		vals, ok := args[0].([]any)
		if !ok || len(vals) == 0 {
			return nil, ErrEntree
		}
		cible, ok = programme.AdresseParametree(cible, vals)
		if !ok {
			return nil, ErrEntree
		}
	}
	if n == "réseau.lot" || n == "réseau.publier" {
		if !c.autoriseSecret(u) || len(c.Cle) < 32 {
			return nil, ErrRefus
		}
		if n == "réseau.lot" {
			return c.lot(ctx, u, args[0].(string), args[1].([]any), args[2].(int64))
		}
	}
	ctx, cancel := context.WithTimeout(ctx, TempsIO)
	defer cancel()
	if u.Scheme == "dns" {
		xs, e := net.DefaultResolver.LookupHost(ctx, u.Hostname())
		if e != nil {
			return nil, e
		}
		result := make([]any, len(xs))
		for i, x := range xs {
			result[i] = x
		}
		return result, nil
	}
	if u.Scheme == "https" || u.Scheme == "http" {
		method, body := "GET", ""
		if n == "réseau.poster" {
			method = "POST"
			body = args[0].(string)
			if len(body) > MaxTrame || !identifiant(args[1].(string)) {
				return nil, ErrEntree
			}
		}
		req, e := http.NewRequestWithContext(ctx, method, cible, strings.NewReader(body))
		if e != nil {
			return nil, ErrEntree
		}
		if method == "POST" {
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("Idempotency-Key", args[1].(string))
		}
		if n != "réseau.interroger" && c.Jeton != "" && c.autoriseSecret(u) {
			req.Header.Set("Authorization", "Bearer "+c.Jeton)
		}
		resp, e := clientHTTP.Do(req)
		if e != nil {
			return nil, fmt.Errorf("requête HTTP interrompue")
		}
		defer resp.Body.Close()
		if resp.StatusCode < 200 || resp.StatusCode > 299 {
			return nil, fmt.Errorf("réponse HTTP %d", resp.StatusCode)
		}
		b, e := io.ReadAll(io.LimitReader(resp.Body, MaxTrame+1))
		if e != nil || len(b) > MaxTrame {
			return nil, ErrEntree
		}
		return string(b), nil
	}
	msg := args[0].(string)
	if n == "réseau.publier" {
		if !identifiant(msg) {
			return nil, ErrEntree
		}
		msg = c.Cle + "\t" + msg + "\t" + args[1].(string)
	}
	if len(msg) > MaxTrame {
		return nil, ErrEntree
	}
	if u.Scheme == "ws" || u.Scheme == "wss" {
		conn, resp, e := websocket.Dial(ctx, cible, &websocket.DialOptions{HTTPClient: clientHTTP})
		if e != nil {
			if resp != nil {
				resp.Body.Close()
			}
			return nil, fmt.Errorf("connexion WebSocket refusée")
		}
		defer conn.CloseNow()
		conn.SetReadLimit(MaxTrame)
		typ := websocket.MessageText
		if n == "réseau.octets" {
			typ = websocket.MessageBinary
		}
		if e = conn.Write(ctx, typ, []byte(msg)); e != nil {
			return nil, e
		}
		_, b, e := conn.Read(ctx)
		return string(b), e
	}
	conn, e := connexion(ctx, u)
	if e != nil {
		return nil, e
	}
	defer conn.Close()
	arret := context.AfterFunc(ctx, func() { conn.Close() })
	defer arret()
	if u.Scheme == "udp" {
		if len(msg) > 60000 {
			return nil, ErrEntree
		}
		conn.SetDeadline(time.Now().Add(TempsIO))
		if _, e = conn.Write([]byte(msg)); e != nil {
			return nil, e
		}
		data := make([]byte, MaxTrame)
		l, e := conn.Read(data)
		return string(data[:l]), e
	}
	return echanger(conn, msg)
}

type Config struct {
	Hote, Interface, Autorite, AutoriteClients string
	BailMS                                     int
	JoursAvis                                  int
	Dossier, DSN, Cle, Certificat, CleTLS      string
	Comptes                                    []Compte
	Sortie                                     io.Writer
	Pret                                       func()
}
type serveur struct {
	logMu    sync.Mutex
	p        *programme.Programme
	b        *Base
	file     chan depot
	places   chan struct{}
	cfg      Config
	sessions *sessions
}

func (s *serveur) traiter(ctx context.Context, e programme.Ecoute, trame string) (string, error) {
	if !e.File {
		out, err := s.p.Invoquer(e.Cible, programme.Options{Contexte: ctx}, trame)
		if err != nil {
			return "", ErrEntree
		}
		v := out.(string)
		if len(v) > MaxTrame {
			return "", ErrEntree
		}
		return v, nil
	}
	return s.deposerTrame(ctx, e, trame, make(chan error, 1), nil)
}

// Sur un flux, une seule demande est en vol. En cas d'annulation ou
// d'expiration, le canal est abandonné avec la connexion. Un reçu tardif
// ne peut donc jamais être attribué à la trame suivante.
func (s *serveur) deposerTrame(ctx context.Context, e programme.Ecoute, trame string, rep chan error, delai <-chan time.Time) (string, error) {
	if ctx.Err() != nil {
		return "", ctx.Err()
	}
	token, reste, ok := strings.Cut(trame, "\t")
	if !ok || subtle.ConstantTimeCompare([]byte(token), []byte(s.cfg.Cle)) != 1 {
		return "", ErrRefus
	}
	id, msg, ok := strings.Cut(reste, "\t")
	if !ok || !identifiant(id) || !utf8.ValidString(msg) {
		return "", ErrEntree
	}
	d := depot{q: s.p.Service.Files[e.Cible], cle: id, message: msg, rep: rep}
	select {
	case <-ctx.Done():
		return "", ctx.Err()
	case s.file <- d:
	default:
		return "", ErrPlein
	}
	select {
	case <-ctx.Done():
		return "", ctx.Err()
	case <-delai:
		return "", context.DeadlineExceeded
	case err := <-d.rep:
		if err != nil {
			return "", err
		}
		return "OK " + id, nil
	}
}
func (s *serveur) flux(ctx context.Context, l net.Listener, e programme.Ecoute) error {
	var wg sync.WaitGroup
	defer wg.Wait()
	for {
		c, err := l.Accept()
		if err != nil {
			return err
		}
		select {
		case s.places <- struct{}{}:
		default:
			c.Close()
			continue
		}
		wg.Go(func() {
			defer func() { c.Close(); <-s.places }()
			stop := context.AfterFunc(ctx, func() { c.Close() })
			defer stop()
			var repFile chan error
			var lecteur *bufio.Reader
			var envoi [128]byte
			var minuteur *time.Timer
			if e.File {
				lecteur = bufio.NewReaderSize(c, 512)
				repFile = make(chan error, 1)
				minuteur = time.NewTimer(TempsIO)
				defer minuteur.Stop()
			}
			for ctx.Err() == nil {
				c.SetReadDeadline(time.Now().Add(TempsIO))
				var x string
				var err error
				if lecteur != nil {
					x, err = lireGroupe(lecteur)
				} else {
					x, err = Lire(c)
				}
				if err != nil {
					return
				}
				var rep string
				if e.File {
					minuteur.Reset(TempsIO)
					rep, err = s.deposerTrame(ctx, e, x, repFile, minuteur.C)
					minuteur.Stop()
					if errors.Is(err, context.DeadlineExceeded) || ctx.Err() != nil {
						return
					}
				} else {
					op, fin := context.WithTimeout(ctx, TempsIO)
					rep, err = s.traiter(op, e, x)
					fin()
				}
				if err != nil {
					rep = erreurSimple(err)
				}
				c.SetWriteDeadline(time.Now().Add(TempsIO))
				if ecrireCourt(c, rep, envoi[:]) != nil || errors.Is(err, ErrRefus) {
					return
				}
			}
		})
	}
}
func (s *serveur) udp(ctx context.Context, c net.PacketConn, e programme.Ecoute) error {
	var wg sync.WaitGroup
	defer wg.Wait()
	buf := make([]byte, MaxTrame)
	for {
		n, addr, err := c.ReadFrom(buf)
		if err != nil {
			return err
		}
		select {
		case s.places <- struct{}{}:
		default:
			continue
		}
		msg := string(buf[:n])
		wg.Go(func() {
			defer func() { <-s.places }()
			op, fin := context.WithTimeout(ctx, TempsIO)
			defer fin()
			rep, err := s.traiter(op, e, msg)
			if err != nil {
				rep = erreurSimple(err)
			}
			if len(rep) <= 60000 {
				c.WriteTo([]byte(rep), addr)
			}
		})
	}
}
func (s *serveur) websocket(w http.ResponseWriter, r *http.Request, e programme.Ecoute) {
	c, err := websocket.Accept(w, r, nil)
	if err != nil {
		return
	}
	defer c.CloseNow()
	c.SetReadLimit(MaxTrame)
	for {
		ctx, cancel := context.WithTimeout(r.Context(), 15*time.Second)
		typ, b, err := c.Read(ctx)
		if err != nil {
			cancel()
			return
		}
		resp, err := s.traiter(ctx, e, string(b))
		if err != nil {
			resp = erreurSimple(err)
		}
		err = c.Write(ctx, typ, []byte(resp))
		cancel()
		if err != nil {
			return
		}
	}
}
func Lancer(parent context.Context, p *programme.Programme, cfg Config) error {
	ctx, cancel := context.WithCancel(parent)
	defer cancel()
	if cfg.Sortie == nil {
		cfg.Sortie = io.Discard
	}
	app := p.Service
	if cfg.JoursAvis < 0 || cfg.JoursAvis > 3650 {
		return fmt.Errorf("durée de conservation invalide")
	}
	s := &serveur{p: p, cfg: cfg, file: make(chan depot, 256), places: make(chan struct{}, app.Limite), sessions: nouvellesSessions(cfg.Comptes)}
	if cfg.Hote != "" {
		b, e := ouvrirRelais(ctx, p, cfg)
		if e != nil {
			return e
		}
		defer b.Fermer()
		s.b = b
	} else if cfg.Interface != "" || cfg.BailMS != 0 {
		return fmt.Errorf("hôte privé requis")
	} else if app.Base != "" {
		b, e := Ouvrir(ctx, p, cfg.Dossier, cfg.DSN)
		if e != nil {
			return e
		}
		defer b.Fermer()
		if cfg.JoursAvis > 0 {
			b.joursAvis = cfg.JoursAvis
		}
		b.roles = map[string]string{}
		b.revision = hash(serial(cfg.Comptes))
		for _, c := range cfg.Comptes {
			b.roles[c.Nom] = c.Role
		}
		s.b = b
	}
	for _, e := range app.Ecoutes {
		if e.File && len(cfg.Cle) < 32 {
			return fmt.Errorf("clé de réseau de 32 caractères minimum requise")
		}
	}
	var wg sync.WaitGroup
	errCh := make(chan error, 1)
	lancer := func(fn func() error) {
		wg.Go(func() {
			if e := fn(); e != nil && ctx.Err() == nil {
				select {
				case errCh <- e:
				default:
				}
				cancel()
			}
		})
	}
	var fermetures []io.Closer
	var serveurs []*http.Server
	defer func() {
		cancel()
		for _, h := range serveurs {
			arret, fin := context.WithTimeout(context.Background(), 2*time.Second)
			h.Shutdown(arret)
			fin()
			h.Close()
		}
		for _, l := range fermetures {
			l.Close()
		}
		wg.Wait()
	}()
	for _, e := range app.Ecoutes {
		if e.Protocole == "websocket" {
			continue
		}
		if e.Protocole == "udp" {
			c, err := net.ListenPacket("udp4", e.Adresse)
			if err != nil {
				return err
			}
			fermetures = append(fermetures, c)
			lancer(func() error { return s.udp(ctx, c, e) })
			continue
		}
		if cfg.Hote != "" {
			e.Adresse = s.b.relais.adresse
		}
		l, err := net.Listen("tcp4", e.Adresse)
		if err != nil {
			return err
		}
		fermetures = append(fermetures, l)
		if cfg.Hote != "" {
			l = tls.NewListener(l, s.b.relais.tls)
		} else if e.Protocole == "tls" || e.Protocole == "https" {
			pair, er := tls.LoadX509KeyPair(cfg.Certificat, cfg.CleTLS)
			if er != nil {
				return fmt.Errorf("certificat et clé TLS requis")
			}
			l = tls.NewListener(l, &tls.Config{Certificates: []tls.Certificate{pair}, MinVersion: tls.VersionTLS12})
		}
		if e.Protocole == "http" || e.Protocole == "https" {
			h := &http.Server{Handler: s.handler(e), ReadHeaderTimeout: 3 * time.Second, ReadTimeout: TempsIO, WriteTimeout: 10 * time.Second, IdleTimeout: 15 * time.Second, MaxHeaderBytes: 16384, BaseContext: func(net.Listener) context.Context { return ctx }}
			if cfg.Hote != "" {
				h.ErrorLog = log.New(io.Discard, "", 0)
			}
			serveurs = append(serveurs, h)
			lancer(func() error { return h.Serve(l) })
		} else {
			lancer(func() error { return s.flux(ctx, l, e) })
		}
	}
	if len(app.Files) > 0 {
		if cfg.Hote == "" {
			lancer(func() error { s.b.lots(ctx, s.file); return nil })
		}
		for _, q := range app.Files {
			lancer(func() error { return s.b.suivre(ctx, q) })
		}
	}

	for _, tm := range app.Minuteries {
		lancer(func() error {
			tick := time.NewTicker(time.Duration(tm.Secondes) * time.Second)
			defer tick.Stop()
			for {
				select {
				case <-ctx.Done():
					return nil
				case x := <-tick.C:
					v, e := p.Invoquer(tm.Fonction, programme.Options{Contexte: ctx}, x.Unix())
					if e != nil {
						return e
					}
					s.logMu.Lock()
					fmt.Fprintln(cfg.Sortie, serial(v))
					s.logMu.Unlock()
				}
			}
		})
	}
	if cfg.Pret != nil {
		cfg.Pret()
	}
	<-ctx.Done()
	select {
	case e := <-errCh:
		return e
	default:
		return nil
	}
}

// Les trames courtes peuvent déjà tenir dans les octets reçus en même
// temps que la longueur. Garder intact le début de la prochaine trame.
func lireGroupe(r *bufio.Reader) (string, error) {
	h, e := r.Peek(4)
	if e != nil {
		return "", e
	}
	n := binary.BigEndian.Uint32(h)
	if n > MaxTrame {
		return "", ErrEntree
	}
	total := 4 + int(n)
	if total > r.Size() {
		return Lire(r)
	}
	b, e := r.Peek(total)
	if e != nil {
		return "", e
	}
	s := string(b[4:])
	_, e = r.Discard(total)
	return s, e
}
func ecrireCourt(w io.Writer, s string, b []byte) error {
	if len(s)+4 > len(b) {
		return Ecrire(w, s)
	}
	binary.BigEndian.PutUint32(b, uint32(len(s)))
	copy(b[4:], s)
	n, e := w.Write(b[:4+len(s)])
	if e == nil && n != len(s)+4 {
		return io.ErrShortWrite
	}
	return e
}
