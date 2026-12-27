package services

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
)

type etapeRelais struct {
	Generation int64  `json:"generation"`
	Hote       string `json:"hote"`
	Evenement  string `json:"evenement"`
	Apres      int64  `json:"apresMs"`
}
type progression struct {
	Rang       int           `json:"rang"`
	File       string        `json:"file"`
	Etat       string        `json:"etat"`
	Generation int64         `json:"generation"`
	Essais     int           `json:"essais"`
	Reprises   int           `json:"reprises"`
	Bloque     bool          `json:"bloque"`
	Duree      int64         `json:"dureeMs"`
	Etapes     []etapeRelais `json:"etapes"`
}
type suiviRelais struct {
	Suivi    string        `json:"suivi"`
	Origine  string        `json:"origine"`
	Messages []progression `json:"messages"`
}

func (t *transaction) suivreDemande(d *demandeRelais, id string) (suiviRelais, error) {
	s := suiviRelais{Suivi: id, Messages: []progression{}}
	if e := t.autoriser(d); e != nil {
		return s, e
	}
	if !identifiant(id) {
		return s, ErrAbsent
	}
	// Les deux tests d'identité sont dans la requête. Un identifiant copié
	// n'accorde pas de droit et un autre titulaire obtient le même 404.
	var depot int64
	e := t.une("SELECT origine,depot FROM sa_suivi WHERE suivi=? AND titulaire=? AND role=?", id, hash(d.compte), d.role).Scan(&s.Origine, &depot)
	if errors.Is(e, sql.ErrNoRows) {
		return s, ErrAbsent
	}
	if e != nil {
		return s, e
	}
	// Une seule photographie pour les états et les étapes. Les noms de rôle
	// de l'exploitant ne sont pas transmis aux demandeurs.
	rows, e := t.lignes(`SELECT m.rang,m.file,m.etat,m.generation,m.essais,m.reprises,
        m.etat='attente' AND m.groupe<>'' AND NOT (`+sansPredecesseur+`),
        GREATEST(0,COALESCE(NULLIF(m.fin,0),`+horlogePG+`)-?),
        p.evenement,CASE WHEN p.evenement IN ('confirmer','reprendre','classer') THEN 'exploitation' ELSE p.hote::text END,
        p.generation,p.instant
        FROM sa_messages m LEFT JOIN sa_passages p ON p.message=m.seq
        WHERE m.suivi=? ORDER BY m.rang,p.numero`, depot, id)
	if e != nil {
		return s, e
	}
	defer rows.Close()
	for rows.Next() {
		var m progression
		var evt, hote sql.NullString
		var gen, instant sql.NullInt64
		if e = rows.Scan(&m.Rang, &m.File, &m.Etat, &m.Generation, &m.Essais, &m.Reprises, &m.Bloque, &m.Duree, &evt, &hote, &gen, &instant); e != nil {
			return s, e
		}
		if len(s.Messages) == 0 || s.Messages[len(s.Messages)-1].Rang != m.Rang {
			m.Etapes = []etapeRelais{}
			s.Messages = append(s.Messages, m)
		}
		if evt.Valid {
			msg := &s.Messages[len(s.Messages)-1]
			msg.Etapes = append(msg.Etapes, etapeRelais{gen.Int64, hote.String, evt.String, max(int64(0), instant.Int64-depot)})
		}
	}
	return s, rows.Err()
}

func accesRelais(r *http.Request) *demandeRelais {
	cle, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
	if len(r.Header.Values("Authorization")) != 1 || !ok || len(cle) < 32 || len(cle) > 256 {
		return nil
	}
	return &demandeRelais{acces: hash(cle)}
}

func (s *serveur) suivi(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	a := accesRelais(r)
	if a == nil || r.URL.RawQuery != "" {
		w.WriteHeader(403)
		return
	}
	ctx, fin := delai(r.Context())
	defer fin()
	t, e := s.b.debut(ctx)
	if e != nil {
		w.WriteHeader(503)
		return
	}
	defer t.Rollback()
	reponse, e := t.suivreDemande(a, r.PathValue("id"))
	if e == nil {
		e = t.Commit()
	}
	switch {
	case errors.Is(e, ErrRefus):
		w.WriteHeader(403)
	case errors.Is(e, ErrAbsent):
		w.WriteHeader(404)
	case e != nil:
		w.WriteHeader(503)
	default:
		json.NewEncoder(w).Encode(reponse)
	}
}

type etatFile struct {
	Nom        string `json:"file"`
	Utilises   int64  `json:"utilises"`
	Attente    int64  `json:"attente"`
	Actifs     int64  `json:"actifs"`
	Expires    int64  `json:"expires"`
	Incertains int64  `json:"incertains"`
	Incidents  int64  `json:"incidents"`
	Suspendus  int64  `json:"suspendus"`
	Livres     int64  `json:"livres"`
	Bloques    int64  `json:"bloques"`
	Reprises   int64  `json:"reprises"`
	PlusAncien int64  `json:"plusAncienMs"`
	P99        int64  `json:"p99LivraisonMs"`
}

func (t *transaction) etatRelais() ([]etatFile, error) {
	rows, e := t.lignes(`SELECT c.nom,c.utilises,
        count(*) FILTER (WHERE m.etat='attente'),count(*) FILTER (WHERE m.etat='actif'),
        count(*) FILTER (WHERE m.etat='actif' AND m.bail<=` + horlogePG + `),
        count(*) FILTER (WHERE m.etat='incertain'),count(*) FILTER (WHERE m.etat='incident'),
        count(*) FILTER (WHERE m.etat='suspendu'),count(*) FILTER (WHERE m.etat='livré'),
        count(*) FILTER (WHERE m.etat='attente' AND m.groupe<>'' AND NOT (` + sansPredecesseur + `)),
        COALESCE(sum(m.reprises),0),
        GREATEST(0,` + horlogePG + `-min(s.depot) FILTER (WHERE m.etat IN ('attente','actif','incertain','incident'))),
        COALESCE(percentile_disc(0.99) WITHIN GROUP(ORDER BY GREATEST(0,m.fin-s.depot)) FILTER (WHERE m.etat='livré'),0)
        FROM sa_capacite c LEFT JOIN sa_messages m ON c.nom=m.file LEFT JOIN sa_suivi s ON m.suivi=s.suivi
        GROUP BY c.nom,c.utilises ORDER BY c.nom`)
	if e != nil {
		return nil, e
	}
	defer rows.Close()
	files := []etatFile{}
	for rows.Next() {
		var f etatFile
		if e = rows.Scan(&f.Nom, &f.Utilises, &f.Attente, &f.Actifs, &f.Expires, &f.Incertains, &f.Incidents, &f.Suspendus, &f.Livres, &f.Bloques, &f.Reprises, &f.PlusAncien, &f.P99); e != nil {
			return nil, e
		}
		if f.Utilises != f.Attente+f.Actifs+f.Incertains+f.Incidents {
			return nil, ErrConflit
		}
		files = append(files, f)
	}
	return files, rows.Err()
}

// Le propriétaire peut retrouver une expédition même si le demandeur est
// hors ligne. Ni le corps, ni la clé initiale, ni le titulaire ne sortent.
type incidentRelais struct {
	Numero        int64  `json:"numero"`
	Suivi         string `json:"suivi"`
	Rang          int    `json:"rang"`
	File          string `json:"file"`
	Generation    int64  `json:"generation"`
	Etat          string `json:"etat"`
	CleDistante   string `json:"cleDistante,omitempty"`
	Age           int64  `json:"ageMs"`
	DroitsActuels bool   `json:"droitsActuels"`
}

func (t *transaction) incidentsRelais(apres int64) ([]incidentRelais, error) {
	rows, e := t.lignes(`SELECT m.seq,m.suivi,m.rang,m.file,m.generation,m.etat,m.cle,
        GREATEST(0,`+horlogePG+`-s.depot),s.revision=d.revision
        FROM sa_messages m JOIN sa_suivi s USING(suivi) CROSS JOIN sa_droits d
        WHERE m.seq>? AND m.etat IN ('incertain','incident') ORDER BY m.seq LIMIT 100`, apres)
	if e != nil {
		return nil, e
	}
	defer rows.Close()
	liste := []incidentRelais{}
	for rows.Next() {
		var r incidentRelais
		var cle string
		if e = rows.Scan(&r.Numero, &r.Suivi, &r.Rang, &r.File, &r.Generation, &r.Etat, &cle, &r.Age, &r.DroitsActuels); e != nil {
			return nil, e
		}
		if t.b.p.Service.Files[r.File].Cible != "" {
			r.CleDistante = r.File + "-" + cle
		}
		liste = append(liste, r)
	}
	return liste, rows.Err()
}
