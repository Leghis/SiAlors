package services

import (
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
	"net/url"
	"sialors/historique"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
)

func (s *serveur) routesAvis(mux *http.ServeMux) {
	mux.HandleFunc("GET /_avis/{regle}/{reference}", s.avis("relire", false))
	mux.HandleFunc("GET /_avis/{regle}/{reference}/recalculer", s.avis("recalculer", false))
	mux.HandleFunc("POST /_avis/{regle}/{reference}/simuler", s.avis("simuler", false))
	mux.HandleFunc("POST /_avis/{regle}/simuler", s.avis("simuler", true))
}

func (s *serveur) avis(operation string, lot bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		refuser := func(code int, msg string) {
			w.WriteHeader(code)
			_ = json.NewEncoder(w).Encode(map[string]string{"erreur": msg})
		}
		c, _, ok := s.sessions.identifier(r)
		if !ok || s.b.perimetreAvis(c, operation) == "" {
			refuser(403, "Droit de lecture ou d’analyse requis")
			return
		}
		if (operation == "simuler") != (r.Method == "POST") || r.Method != "POST" && r.Method != "GET" {
			refuser(405, "Méthode refusée")
			return
		}
		if r.Header.Get("Idempotency-Key") != "" || !lot && r.URL.RawQuery != "" || operation != "simuler" && r.ContentLength != 0 {
			refuser(400, "Aucun accord ni écriture admis")
			return
		}
		var apres string
		limite := 50
		if lot {
			params, e := url.ParseQuery(r.URL.RawQuery)
			if e != nil {
				refuser(400, "Page incorrecte")
				return
			}
			for k, vs := range params {
				if (k != "apres" && k != "limite") || len(vs) != 1 {
					refuser(400, "Page incorrecte")
					return
				}
			}
			apres = params.Get("apres")
			if params.Has("limite") {
				limite, e = strconv.Atoi(params.Get("limite"))
				if e != nil || limite < 1 || limite > 100 {
					refuser(400, "Limite de 1 à 100")
					return
				}
			}
		}
		var candidate *historique.Candidate
		if operation == "simuler" {
			mt, _, e := mime.ParseMediaType(r.Header.Get("Content-Type"))
			if e != nil || mt != "application/json" {
				refuser(415, "Document JSON attendu")
				return
			}
			corps, e := io.ReadAll(http.MaxBytesReader(w, r.Body, moteur.MaxSource))
			if e != nil {
				refuser(413, "Document de 64 Kio maximum")
				return
			}
			q, e := programme.DecoderPolitique(string(corps))
			if e != nil {
				refuser(400, "Règle et modules attendus")
				return
			}
			candidate, e = (historique.Source{Regle: q.Source, Modules: q.Modules}).Candidate()
			if e != nil {
				refuser(422, "Règle autonome invalide ou module indisponible")
				return
			}
		}
		l, e := s.b.ouvrirAvis(c, r.PathValue("regle"), operation, candidate)
		if e != nil {
			refuser(400, "Lecture invalide")
			return
		}
		ctx, fin := delai(r.Context())
		defer fin()
		var rep any
		if lot {
			rep, e = l.page(ctx, apres, limite)
		} else {
			rep, e = l.dossier(ctx, r.PathValue("reference"))
		}
		switch {
		case errors.Is(e, ErrAbsent):
			refuser(404, "Aucune preuve conservée pour ce dossier")
		case errors.Is(e, historique.ErrExpire):
			refuser(410, "Durée de conservation dépassée")
		case errors.Is(e, historique.ErrInvalide):
			refuser(409, "Reçu incomplet ou altéré")
		case errors.Is(e, ErrEntree):
			refuser(400, "Référence ou page incorrecte")
		case e != nil:
			refuser(500, "Lecture interrompue")
		default:
			_ = json.NewEncoder(w).Encode(rep)
		}
	}
}
