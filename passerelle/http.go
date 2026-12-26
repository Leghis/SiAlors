package passerelle

import (
	"bytes"
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"mime"
	"net"
	"net/http"
	"net/url"
	"os"
	"sialors/moteur"
	"strings"
	"time"
)

// Une destination explicite, fixe pour la vie du serveur. Aucun en-tête de
// la requête entrante n'est copié. Pas de redirection ni de proxy implicite.
type Webhook struct {
	url, secret string
	client      *http.Client
}

func NouveauWebhook(cible, secret string) (*Webhook, error) {
	u, e := url.Parse(cible)
	if e != nil || u.Hostname() == "" || u.User != nil || u.Fragment != "" || u.Opaque != "" ||
		(u.Scheme != "https" && !(u.Scheme == "http" && net.ParseIP(u.Hostname()).IsLoopback())) {
		return nil, fmt.Errorf("webhook HTTPS requis, sauf adresse IP de boucle locale")
	}
	if secret != "" && !jetonValide(secret) {
		return nil, fmt.Errorf("jeton de webhook invalide")
	}
	client := &http.Client{Timeout: 5 * time.Second, Transport: &http.Transport{DisableKeepAlives: true, MaxResponseHeaderBytes: 16384}, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	return &Webhook{cible, secret, client}, nil
}
func (h *Webhook) Envoyer(ctx context.Context, x Evenement) error {
	if h == nil || h.client == nil {
		return fmt.Errorf("webhook absent")
	}
	if _, e := nom(x.ID); e != nil {
		return e
	}
	b, e := json.Marshal(x)
	if e != nil {
		return e
	}
	req, e := http.NewRequestWithContext(ctx, http.MethodPost, h.url, bytes.NewReader(b))
	if e != nil {
		return fmt.Errorf("destination invalide")
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Idempotency-Key", x.ID)
	if h.secret != "" {
		req.Header.Set("Authorization", "Bearer "+h.secret)
	}
	res, e := h.client.Do(req)
	if e != nil {
		return fmt.Errorf("livraison non confirmée")
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return fmt.Errorf("webhook refusé, HTTP %d", res.StatusCode)
	}
	return nil
}
func jetonValide(s string) bool {
	if len(s) < 32 || len(s) > 256 {
		return false
	}
	for i := range len(s) {
		if s[i] < 33 || s[i] > 126 {
			return false
		}
	}
	return true
}

// Service ne reçoit ni chemin de fichier, ni code, ni droits de l'appelant.
func Service(p *moteur.Programme, dossier *os.Root, jeton string, sortie *Webhook) (http.Handler, error) {
	if p == nil || p.Nom() == "" || dossier == nil || !jetonValide(jeton) {
		return nil, fmt.Errorf("règle, dossier et jeton de 32 à 256 caractères ASCII sans espace requis")
	}
	if sortie != nil && sortie.secret == jeton {
		return nil, fmt.Errorf("utilisez des jetons distincts pour le service et le relais")
	}
	q, e := p.AvecCapacites()
	if e != nil {
		return nil, e
	}
	autorisation := "Bearer " + jeton
	places := make(chan struct{}, 8)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		repondre := func(n int, v any) { w.WriteHeader(n); _ = json.NewEncoder(w).Encode(v) }
		echec := func(n int, code string) { repondre(n, map[string]string{"erreur": code}) }
		if len(r.Header.Values("Authorization")) != 1 || subtle.ConstantTimeCompare([]byte(r.Header.Get("Authorization")), []byte(autorisation)) != 1 {
			w.Header().Set("WWW-Authenticate", "Bearer")
			echec(401, "AUTHENTIFICATION")
			return
		}
		if r.Header.Get("Origin") != "" || r.URL.RawQuery != "" || r.URL.RawPath != "" {
			echec(403, "REQUETE_REFUSEE")
			return
		}
		select {
		case places <- struct{}{}:
			defer func() { <-places }()
		default:
			echec(429, "OCCUPE")
			return
		}
		attendu := "application/json"
		limite := int64(MaxRequete)
		switch r.URL.Path {
		case "/v1/etat":
			if r.Method != "GET" {
				w.Header().Set("Allow", "GET")
				echec(405, "METHODE")
				return
			}
			repondre(200, map[string]any{"version": moteur.Version, "regle": q.Nom(), "empreinte": q.Empreinte(), "entrees": q.Entrees()})
			return
		case "/v1/decider", "/v1/expliquer", "/v1/evenements":
		case "/v1/simuler":
			attendu = "text/csv"
			limite = moteur.MaxCSV
		default:
			echec(404, "ROUTE")
			return
		}
		if r.Method != "POST" {
			w.Header().Set("Allow", "POST")
			echec(405, "METHODE")
			return
		}
		typ, params, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
		if err != nil || len(r.Header.Values("Content-Type")) != 1 || typ != attendu || r.Header.Get("Content-Encoding") != "" || (params["charset"] != "" && !strings.EqualFold(params["charset"], "utf-8")) {
			echec(415, "FORMAT")
			return
		}
		body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, limite))
		if err != nil {
			echec(413, "CORPS_REFUSE")
			return
		}
		if r.URL.Path == "/v1/simuler" {
			b, e := q.Simuler(string(body))
			if e != nil {
				echec(422, moteur.CodeErreur(e))
				return
			}
			repondre(200, b)
			return
		}
		m, e := objet(string(body))
		if e != nil {
			echec(400, "JSON_INVALIDE")
			return
		}
		switch r.URL.Path {
		case "/v1/evenements":
			x, err := classer(q, m)
			if err != nil {
				echec(422, moteur.CodeErreur(err))
				return
			}
			if err = Enregistrer(dossier, x); errors.Is(err, ErrDoublon) {
				echec(409, "DEJA_TRAITE")
				return
			} else if err != nil {
				echec(500, "STOCKAGE")
				return
			}
			if sortie == nil {
				repondre(201, x)
				return
			}
			if sortie.Envoyer(r.Context(), x) != nil {
				repondre(202, map[string]any{"evenement": x, "livraison": "à reprendre"})
				return
			}
			repondre(201, map[string]any{"evenement": x, "livraison": "confirmée"})
		case "/v1/decider":
			d, e := q.Evaluer(m)
			if e != nil {
				echec(422, moteur.CodeErreur(e))
				return
			}
			repondre(200, d)
		case "/v1/expliquer":
			d, t, e := q.Expliquer(m)
			if e != nil {
				echec(422, moteur.CodeErreur(e))
				return
			}
			repondre(200, map[string]any{"decision": d, "trace": t})
		}
	}), nil
}
