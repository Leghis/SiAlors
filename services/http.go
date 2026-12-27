package services

import (
	"crypto/rand"
	"crypto/sha256"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"html/template"
	"io"
	"mime"
	"net/http"
	"net/url"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

type Compte struct {
	Nom   string `json:"nom"`
	Role  string `json:"role"`
	Jeton string `json:"jeton"`
}

func Comptes(s string) ([]Compte, error) {
	var a []Compte
	if json.Unmarshal([]byte(s), &a) != nil || len(a) == 0 || len(a) > 1000 {
		return nil, fmt.Errorf("SIALORS_COMPTES doit contenir une liste de comptes")
	}
	vus := map[string]bool{}
	for _, c := range a {
		if !identifiant(c.Nom) || c.Role == "" || c.Role == "public" || len(c.Jeton) < 32 || len(c.Jeton) > 256 || vus[c.Nom] || vus[c.Jeton] {
			return nil, fmt.Errorf("comptes invalides, rôles et jetons distincts de 32 caractères minimum attendus")
		}
		vus[c.Nom] = true
		vus[c.Jeton] = true
	}
	return a, nil
}

type session struct {
	identite Compte
	fin      time.Time
}
type sessions struct {
	sync.Mutex
	comptes    map[string]Compte
	valides    map[string]session
	periode    time.Time
	tentatives int
}

func nouvellesSessions(cs []Compte) *sessions {
	s := &sessions{comptes: map[string]Compte{}, valides: map[string]session{}}
	for _, c := range cs {
		cle := hash(c.Jeton)
		c.Jeton = ""
		s.comptes[cle] = c
	}
	return s
}
func (s *sessions) identifier(r *http.Request) (Compte, string, bool) {
	cle, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
	if !ok || len(cle) < 32 || len(cle) > 256 {
		return Compte{}, "", false
	}
	h := hash(cle)
	if c, ok := s.comptes[h]; ok {
		return c, h, true
	}
	s.Lock()
	defer s.Unlock()
	v, ok := s.valides[h]
	if !ok || !v.fin.After(time.Now()) {
		delete(s.valides, h)
		return Compte{}, "", false
	}
	return v.identite, h, false
}
func (s *sessions) session(w http.ResponseWriter, r *http.Request) {
	c, h, permanent := s.identifier(r)
	s.Lock()
	defer s.Unlock()
	if r.Method == "DELETE" {
		delete(s.valides, h)
		w.WriteHeader(204)
		return
	}
	if r.Method != "POST" {
		w.WriteHeader(405)
		return
	}
	now := time.Now()
	if now.Sub(s.periode) > time.Minute {
		s.periode = now
		s.tentatives = 0
	}
	if s.tentatives >= 60 {
		w.WriteHeader(429)
		return
	}
	if !permanent {
		s.tentatives++
		w.WriteHeader(401)
		return
	}
	for id, v := range s.valides {
		if !v.fin.After(now) {
			delete(s.valides, id)
		}
	}
	if len(s.valides) >= 1024 {
		w.WriteHeader(429)
		return
	}
	cle := rand.Text() + rand.Text()
	s.valides[hash(cle)] = session{c, now.Add(15 * time.Minute)}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"session": cle, "nom": c.Nom, "role": c.Role})
}
func contrat(p *programme.Programme) string {
	return decrireAPI(p, false)
}

func decrireAPI(p *programme.Programme, partage bool) string {
	paths := map[string]map[string]any{}
	definitions := map[string]any{}
	type description = map[string]any
	var typePublic func(string, bool, bool) description
	schema := func(cs []programme.Champ, nomme, entree bool) description {
		fields := description{}
		required := []string{}
		for _, c := range cs {
			fields[c.Nom] = typePublic(c.Type, nomme, entree)
			if !entree || !strings.HasPrefix(c.Type, "option(") {
				required = append(required, c.Nom)
			}
		}
		return description{"type": "object", "properties": fields, "additionalProperties": false, "required": required}
	}
	etiquette := func(k string, v description) description {
		return description{"type": "object", "properties": description{k: v}, "required": []string{k}, "additionalProperties": false}
	}
	typePublic = func(t string, nomme, entree bool) description {
		switch t {
		case "entier":
			return description{"type": "integer", "format": "int64", "minimum": int64(-1 << 63), "maximum": int64(1<<63 - 1)}
		case "texte":
			if entree {
				return description{"type": "string", "x-max-utf8-bytes": 4096}
			}
			return description{"type": "string"}
		case "booléen":
			return description{"type": "boolean"}
		case "date":
			return description{"type": "string", "format": "date", "pattern": "^[0-9]{4}-[0-9]{2}-[0-9]{2}$", "description": "Jour civil valide, de 0001 à 9999."}
		case "durée":
			motif := "^[0-9]+ s$"
			if entree {
				motif = "^[0-9]+ *(s|min|h|j)$"
			}
			return description{"type": "string", "pattern": motif, "description": "Durée non négative, rendue en secondes entières."}
		case "décimal":
			return description{"type": "number", "multipleOf": json.Number("0.000001"), "x-exposant": false}
		}
		if strings.HasPrefix(t, "liste(") {
			return description{"type": "array", "items": typePublic(t[6:len(t)-1], nomme, entree)}
		}
		if strings.HasPrefix(t, "option(") {
			return description{"anyOf": []any{typePublic(t[7:len(t)-1], nomme, entree), description{"type": "null"}}}
		}
		nom := t
		// Noms ASCII uniques, y compris pour les noms accentués et les
		// spécialisations. Ne jamais partager deux formats d'un même type.
		if strings.IndexFunc(t, func(r rune) bool { return r > 127 || r == '(' }) >= 0 {
			nom = fmt.Sprintf("Type-%x", sha256.Sum256([]byte(t)))
		}
		if nomme {
			nom = "Nomme-" + nom
		}
		if entree {
			nom = "Entree-" + nom
		}
		if _, ok := definitions[nom]; !ok {
			if branches := p.CasJSON(t); len(branches) > 0 {
				cas := make([]description, 0, len(branches))
				for _, b := range branches {
					v := description{"type": "null"}
					if b.Type != "" {
						v = typePublic(b.Type, true, entree)
					}
					cas = append(cas, etiquette(b.Nom, v))
				}
				definitions[nom] = description{"oneOf": cas}
			} else if u := p.UniteJSON(t); nomme && u != "" {
				definitions[nom] = etiquette(t, typePublic(u, true, entree))
			} else {
				definitions[nom] = schema(p.Champs(t), nomme, entree)
			}
		}
		return description{"$ref": "#/components/schemas/" + nom}
	}
	for _, a := range p.Service.Actions {
		retour := typePublic(a.Sortie, a.Nomme, false)
		op := map[string]any{"operationId": a.Nom, "x-role": a.Role, "responses": map[string]any{"200": map[string]any{"description": "Succès", "content": map[string]any{"application/json": map[string]any{"schema": retour}}}, "default": map[string]string{"description": "Erreur, vérifier le statut HTTP"}}}
		if a.Role != "public" {
			op["security"] = []any{map[string]any{"jeton": []string{}}}
		}
		ps := []any{}
		param := a.Parametre()
		if param != "" {
			ps = append(ps, map[string]any{"name": param, "in": "path", "required": true, "schema": map[string]any{"type": "string", "pattern": motifCle}})
		}
		autres := champsRequete(a, param)
		if a.Ecriture() {
			ps = append(ps, map[string]any{"name": "Idempotency-Key", "in": "header", "required": true, "schema": map[string]any{"type": "string", "pattern": motifCle}})
			if param == "" || len(autres) != 0 {
				op["requestBody"] = map[string]any{"required": true, "content": map[string]any{"application/json": map[string]any{"schema": schema(autres, a.Nomme, true)}}}
			}
		} else {
			for _, c := range autres {
				ps = append(ps, map[string]any{"name": c.Nom, "in": "query", "required": !strings.HasPrefix(c.Type, "option("), "schema": typePublic(programme.TypeColonne(c.Type), false, true)})
			}
		}
		op["parameters"] = ps
		if paths[a.Chemin] == nil {
			paths[a.Chemin] = map[string]any{}
		}
		paths[a.Chemin][strings.ToLower(a.Methode)] = op
	}
	if p.ConsigneAvis() {
		contratAvis(paths, definitions)
	}
	securite := map[string]any{"jeton": map[string]string{"type": "http", "scheme": "bearer"}}
	if partage {
		contratRelais(paths, definitions, securite)
	}
	return serial(map[string]any{"openapi": "3.1.0", "info": map[string]string{"title": p.Nom(), "version": moteur.Version}, "paths": paths, "components": map[string]any{"schemas": definitions, "securitySchemes": securite}})
}
func champsRequete(a *programme.Action, param string) []programme.Champ {
	if param == "" {
		return a.Champs
	}
	cs := make([]programme.Champ, 0, len(a.Champs))
	for _, c := range a.Champs {
		if c.Nom != param {
			cs = append(cs, c)
		}
	}
	return cs
}

func parametres(r *http.Request, p *programme.Programme, a *programme.Action) (map[string]any, error) {
	param := a.Parametre()
	id := r.PathValue(param)
	if param != "" && !identifiant(id) {
		return nil, ErrEntree
	}
	cs := champsRequete(a, param)
	obj := map[string]any{}
	if a.Ecriture() {
		if r.URL.RawQuery != "" || len(r.Header.Values("Idempotency-Key")) != 1 {
			return nil, ErrEntree
		}
		b, e := io.ReadAll(io.LimitReader(r.Body, 65537))
		if e != nil || len(b) > 65536 {
			return nil, ErrEntree
		}
		if param != "" && len(cs) == 0 {
			if len(b) != 0 {
				return nil, ErrEntree
			}
		} else {
			mt, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
			if mt != "application/json" {
				return nil, ErrEntree
			}
			if a.Nomme {
				obj, e = p.DecoderAction(a, string(b))
			} else {
				obj, e = programme.Decoder(cs, string(b))
			}
			if e != nil {
				return nil, e
			}
		}
	} else {
		q, e := url.ParseQuery(r.URL.RawQuery)
		if e != nil || len(q) > len(cs) {
			return nil, ErrEntree
		}
		for _, c := range cs {
			v := q[c.Nom]
			delete(q, c.Nom)
			if v == nil && strings.HasPrefix(c.Type, "option(") {
				obj[c.Nom] = nil
				continue
			}
			if len(v) != 1 || len(v[0]) > 4096 || strings.IndexByte(v[0], 0) != -1 {
				return nil, ErrEntree
			}
			switch programme.TypeColonne(c.Type) {
			case "date", "durée":
				z, err := programme.TempsCanonique(programme.TypeColonne(c.Type), v[0])
				if err != nil {
					return nil, ErrEntree
				}
				obj[c.Nom] = z
			case "texte":
				obj[c.Nom] = v[0]
			case "entier":
				n, e := strconv.ParseInt(v[0], 10, 64)
				if e != nil {
					return nil, ErrEntree
				}
				obj[c.Nom] = n
			case "décimal":
				n, e := programme.NombreDecimal(v[0])
				if e != nil {
					return nil, ErrEntree
				}
				obj[c.Nom] = n
			case "booléen":
				if v[0] != "true" && v[0] != "false" {
					return nil, ErrEntree
				}
				obj[c.Nom] = v[0] == "true"
			default:
				return nil, ErrEntree
			}
		}
		if len(q) != 0 {
			return nil, ErrEntree
		}
	}
	if param != "" {
		obj[param] = id
	}
	return obj, nil
}

func (s *serveur) api(w http.ResponseWriter, r *http.Request, a *programme.Action) {
	w.Header().Set("Content-Type", "application/json")
	if r.Method != a.Methode {
		w.WriteHeader(405)
		return
	}
	c, _, _ := s.sessions.identifier(r)
	var demande *demandeRelais
	if s.cfg.Hote != "" {
		demande = accesRelais(r)
		if demande == nil {
			w.WriteHeader(403)
			return
		}
	} else if a.Role != "public" && (c.Nom == "" || c.Role != a.Role) {
		w.WriteHeader(403)
		io.WriteString(w, `{"erreur":"Accès refusé"}`)
		return
	}
	args, e := parametres(r, s.p, a)
	if e != nil {
		w.WriteHeader(400)
		io.WriteString(w, `{"erreur":"Vérifiez les champs et les types"}`)
		return
	}
	ctx, fin := delai(r.Context())
	defer fin()
	rep, e := s.b.agir(ctx, a, c.Nom, c.Role, r.Header.Get("Idempotency-Key"), args, demande)
	if e != nil {
		status, texte := 500, "Traitement interrompu"
		switch {
		case errors.Is(e, ErrPlein):
			status, texte = 503, "File pleine, réessayez plus tard"
		case errors.Is(e, ErrConflit):
			status, texte = 409, "Condition non remplie ou demande en conflit"
		case errors.Is(e, ErrAbsent):
			status, texte = 404, "Objet absent"
		case errors.Is(e, ErrRefus):
			status, texte = 403, "Accès refusé"
		case errors.Is(e, ErrEntree):
			status, texte = 400, "Données ou identifiant invalides"
		case demande != nil:
			status, texte = 503, "Stockage indisponible. Réessayez avec la même clé."
		}
		var refus programme.Refus
		if errors.As(e, &refus) {
			texte = refus.Error()
		}
		w.WriteHeader(status)
		json.NewEncoder(w).Encode(map[string]string{"erreur": texte})
		return
	}
	if demande != nil && demande.suivi != "" {
		w.Header().Set("X-SiAlors-Suivi", demande.suivi)
		s.logMu.Lock()
		fmt.Fprintf(s.cfg.Sortie, "requête %s · suivi %s\n", w.Header().Get("X-Request-Id"), demande.suivi)
		s.logMu.Unlock()
	}
	io.WriteString(w, rep)
}

//go:embed web/*
var assets embed.FS
var page = template.Must(template.New("page.html").Funcs(template.FuncMap{
	"label": func(c programme.Champ, v composant) string {
		if n := v.Libelles[c.Nom]; n != "" {
			return n
		}
		return c.Nom
	},
	"affiche": func(x any, devise string) string {
		if n, ok := x.(float64); devise != "" && ok {
			return strings.Replace(fmt.Sprintf("%.2f %s", n/100, devise), ".", ",", 1)
		}
		return fmt.Sprint(x)
	},
}).ParseFS(assets, "web/page.html"))

type composant struct {
	Role string
	programme.Vue
	URL                string
	Champs, Colonnes   []programme.Champ
	Donnees            []map[string]any
	Signature          string
	Libelles, Monnaies map[string]string
}

func (s *serveur) ecran(w http.ResponseWriter, r *http.Request, e programme.Ecran) {
	var vues []composant
	for _, v := range e.Vues {
		a := s.p.Service.Actions[v.Action]
		c := composant{Role: a.Role, Libelles: e.Libelles, Monnaies: e.Monnaies, Vue: v, URL: a.Chemin, Champs: a.Champs, Signature: serial(a.Champs)}
		if a.Methode == "GET" {
			ty := strings.TrimSuffix(strings.TrimPrefix(a.Sortie, "liste("), ")")
			c.Colonnes = s.p.Champs(ty)
			if a.Role == "public" {
				res, err := s.b.Agir(r.Context(), a, "", "", "", nil)
				if err == nil {
					_ = json.Unmarshal([]byte(res), &c.Donnees)
				}
			}
		}
		vues = append(vues, c)
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	_ = page.Execute(w, struct {
		Titre string
		Vues  []composant
	}{e.Titre, vues})
}
func (s *serveur) handler(ec programme.Ecoute) http.Handler {
	app := s.p.Service
	mux := http.NewServeMux()
	partage := s.cfg.Hote != ""
	spec := decrireAPI(s.p, partage)
	mux.HandleFunc("GET /_contrat", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		io.WriteString(w, spec)
	})
	if s.p.ConsigneAvis() && s.b != nil {
		s.routesAvis(mux)
	}
	if partage {
		mux.HandleFunc("GET /_suivi/{id}", s.suivi)
	} else {
		mux.HandleFunc("/_session", s.sessions.session)
	}
	mux.HandleFunc("GET /_statut", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if partage {
			ctx, fin := delai(r.Context())
			defer fin()
			var ok bool
			if e := s.b.db.QueryRowContext(ctx, "SELECT programme=$1 FROM sa_droits", s.p.EmpreinteService()).Scan(&ok); e != nil || !ok {
				w.WriteHeader(503)
				io.WriteString(w, `{"pret":false}`)
				return
			}
		}
		io.WriteString(w, `{"pret":true}`)
	})
	if !partage {
		mux.Handle("GET /_ui/", http.StripPrefix("/_ui/", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if strings.Contains(r.URL.Path, "/") || r.URL.Path == "page.html" {
				http.NotFound(w, r)
				return
			}
			b, e := assets.ReadFile("web/" + r.URL.Path)
			if e != nil {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", mime.TypeByExtension("."+strings.Split(r.URL.Path, ".")[len(strings.Split(r.URL.Path, "."))-1]))
			if strings.HasSuffix(r.URL.Path, ".bin") {
				w.Header().Set("Content-Type", "application/octet-stream")
			}
			w.Write(b)
		})))
	}
	exact := func(n string) string {
		if n == "/" {
			return "/{$}"
		}
		return n
	}
	for _, a := range app.Actions {
		mux.HandleFunc(a.Methode+" "+exact(a.Chemin), func(w http.ResponseWriter, r *http.Request) { s.api(w, r, a) })
	}
	for _, v := range app.Ecrans {
		mux.HandleFunc("GET "+exact(v.Chemin), func(w http.ResponseWriter, r *http.Request) { s.ecran(w, r, v) })
	}
	for _, v := range app.Ecoutes {
		if v.Protocole == "websocket" {
			mux.HandleFunc("GET "+exact(v.Adresse), func(w http.ResponseWriter, r *http.Request) { s.websocket(w, r, v) })
		}
	}
	var seq atomic.Uint64
	prefix := rand.Text()[:10]
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Cache-Control", "no-store")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Content-Security-Policy", "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; style-src 'self'; worker-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
		id := prefix + "-" + strconv.FormatUint(seq.Add(1), 10)
		h.Set("X-Request-Id", id)
		if partage {
			h.Set("X-SiAlors-Hote", s.cfg.Hote)
		}
		if r.Host != ec.Adresse || r.Header.Get("Origin") != "" && r.Header.Get("Origin") != ec.Protocole+"://"+ec.Adresse || r.Header.Get("Sec-Fetch-Site") == "cross-site" || r.URL.RawPath != "" || len(r.URL.RawQuery) > 8192 {
			w.WriteHeader(403)
			return
		}
		if programme.MethodeEcriture(r.Method) && r.ContentLength > 65536 {
			w.WriteHeader(413)
			return
		}
		select {
		case s.places <- struct{}{}:
			defer func() { <-s.places }()
		default:
			w.WriteHeader(503)
			return
		}
		if !partage && programme.MethodeEcriture(r.Method) && r.URL.Path != "/_session" {
			s.logMu.Lock()
			fmt.Fprintf(s.cfg.Sortie, "requête %s · %s\n", id, r.Method)
			s.logMu.Unlock()
		}
		mux.ServeHTTP(w, r)
	})
}
