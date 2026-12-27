package services

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"runtime"
	"sialors/programme"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

const motifCle = `^[A-Za-z0-9_-]{1,96}$`

func identifiant(s string) bool {
	if len(s) == 0 || len(s) > 96 {
		return false
	}
	for i := 0; i < len(s); i++ {
		c := s[i]
		if !(c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9' || c == '_' || c == '-') {
			return false
		}
	}
	return true
}
func (t *transaction) deposer(q *programme.File, cle string, v any) error {
	if !identifiant(cle) {
		return ErrEntree
	}
	data := serial(v)
	if len(data) > 65536 {
		return ErrEntree
	}
	groupe := ""
	if q.Ordre != "" {
		groupe = serial(v.(map[string]any)[q.Ordre])
		if len(groupe) > 256 {
			return ErrEntree
		}
	}
	var ancien string
	e := t.une("SELECT corps FROM sa_messages WHERE file=? AND cle=?", q.Nom, cle).Scan(&ancien)
	if e == nil {
		if ancien != data {
			return ErrConflit
		}
		return nil
	}
	if !errors.Is(e, sql.ErrNoRows) {
		return e
	}
	r, e := t.exec("UPDATE sa_capacite SET utilises=utilises+1 WHERE nom=? AND utilises<?", q.Nom, q.Limite)
	if e != nil {
		return e
	}
	if n, _ := r.RowsAffected(); n != 1 {
		return ErrPlein
	}
	_, e = t.exec("INSERT INTO sa_messages(file,cle,corps,groupe,etat) VALUES(?,?,?,?,'attente')", q.Nom, cle, data, groupe)
	return e
}

type depot struct {
	corps, resultat string
	refus           error
	q               *programme.File
	cle, message    string
	rep             chan error
}

// Une transaction conserve l'ordre d'arrivée. La contrainte unique arbitre
// chaque dépôt. Même à capacité pleine, rejouer la même clé est possible.
func (t *transaction) deposerLot(lot []depot) error {
	insert, e := t.Prepare(t.sql("INSERT INTO sa_messages(file,cle,corps,groupe,etat) VALUES(?,?,?,'','attente') ON CONFLICT(file,cle) DO NOTHING"))
	if e != nil {
		return e
	}
	defer insert.Close()
	var verifier *sql.Stmt
	compte := map[string]int{}
	for i, d := range lot {
		nom := d.q.Nom
		n, ok := compte[nom]
		if !ok {
			if e := t.une("SELECT utilises FROM sa_capacite WHERE nom=?", nom).Scan(&n); e != nil {
				return e
			}
			compte[nom] = n
		}
		data := serial(d.message)
		if len(data) > 65536 || !identifiant(d.cle) || !utf8.ValidString(d.message) {
			lot[i].refus = ErrEntree
			continue
		}
		if n < d.q.Limite {
			r, e := insert.Exec(nom, d.cle, data)
			if e != nil {
				return e
			}
			nb, e := r.RowsAffected()
			if e != nil {
				return e
			}
			if nb == 1 {
				compte[nom]++
				continue
			}
		}
		if verifier == nil {
			verifier, e = t.Prepare(t.sql("SELECT corps FROM sa_messages WHERE file=? AND cle=?"))
			if e != nil {
				return e
			}
			defer verifier.Close()
		}
		var ancien string
		e = verifier.QueryRow(nom, d.cle).Scan(&ancien)
		if errors.Is(e, sql.ErrNoRows) {
			lot[i].refus = ErrPlein
			continue
		}
		if e != nil {
			return e
		}
		if ancien != data {
			lot[i].refus = ErrConflit
		}
	}
	for nom, n := range compte {
		if _, e := t.exec("UPDATE sa_capacite SET utilises=? WHERE nom=?", n, nom); e != nil {
			return e
		}
	}
	return nil
}

// Rassembler uniquement les messages déjà disponibles. Laisser les
// producteurs prêts avancer au plus deux fois. Aucun délai à réarmer
// après une pointe, y compris pour un rejeu ou une file ordonnée.
func grouperPrets(buffer *[128]depot, premier depot, entrees <-chan depot) []depot {
	lot := buffer[:1]
	lot[0] = premier
	taille := len(premier.message)
	for reste := 2; reste > 0; reste-- {
		n := len(entrees)
		if n >= 64 {
			break
		}
		runtime.Gosched()
		if len(entrees) == n {
			break
		}
	}
	for len(lot) < len(buffer) && taille < 1<<20 {
		select {
		case x := <-entrees:
			lot = append(lot, x)
			taille += len(x.message)
		default:
			return lot
		}
	}
	return lot
}

func (b *Base) lots(ctx context.Context, entrees <-chan depot) {
	var buffer [128]depot
	for {
		var premier depot
		select {
		case <-ctx.Done():
			return
		case premier = <-entrees:
		}
		lot := grouperPrets(&buffer, premier, entrees)
		e := b.validerLot(ctx, lot)
		// La réponse suit la transaction, y compris pour les rejeux et conflits.
		for _, x := range lot {
			err := e
			if err == nil {
				err = x.refus
			}
			x.rep <- err
		}
		clear(lot)
	}
}

type Message struct {
	Numero   int64  `json:"numero"`
	Cle      string `json:"cle"`
	Etat     string `json:"etat"`
	Essais   int    `json:"essais"`
	Resultat string `json:"resultat,omitempty"`
	Incident string `json:"incident,omitempty"`
	corps    string
}

func (b *Base) Journal(ctx context.Context, nom, cle string, sortie io.Writer) error {
	q := b.p.Service.Files[nom]
	if q == nil {
		return ErrAbsent
	}
	t, e := b.debut(ctx)
	if e != nil {
		return e
	}
	defer t.Rollback()
	req := "SELECT seq,cle,etat,essais,resultat FROM sa_messages WHERE file=?"
	args := []any{nom}
	if cle != "" {
		req += " AND cle=?"
		args = append(args, cle)
	}
	rows, e := t.lignes(req+" ORDER BY seq", args...)
	if e != nil {
		return e
	}
	defer rows.Close()
	enc := json.NewEncoder(sortie)
	for rows.Next() {
		var m Message
		if e = rows.Scan(&m.Numero, &m.Cle, &m.Etat, &m.Essais, &m.Resultat); e != nil {
			return e
		}
		if m.Etat == "incident" {
			m.Incident = q.Incidents
		}
		if e = enc.Encode(m); e != nil {
			return e
		}
	}
	return rows.Err()
}

// Un bail persistant précède toute tentative extérieure. La sélection ne
// libère qu'une tête par clé. Les autres clés peuvent continuer.
func (b *Base) reclamer(ctx context.Context, q *programme.File) ([]Message, error) {
	t, e := b.debut(ctx)
	if e != nil {
		return nil, e
	}
	defer t.Rollback()
	req := "SELECT seq,cle,essais,corps FROM sa_messages m WHERE file=? AND etat='attente' AND prochain<=?"
	if q.Ordre != "" {
		req += " AND NOT EXISTS (SELECT 1 FROM sa_messages a WHERE a.file=m.file AND a.groupe=m.groupe AND a.seq<m.seq AND a.etat IN ('actif','attente','incertain'))"
	}
	maxLot := 128
	if q.Cible != "" {
		maxLot = q.Taches
	}
	rows, e := t.lignes(req+" ORDER BY seq LIMIT ?", q.Nom, time.Now().UnixMilli(), maxLot)
	if e != nil {
		return nil, e
	}
	var ms []Message
	size := 0
	for rows.Next() {
		var m Message
		if e = rows.Scan(&m.Numero, &m.Cle, &m.Essais, &m.corps); e != nil {
			rows.Close()
			return nil, e
		}
		ms = append(ms, m)
		size += len(m.corps)
		if size >= 1<<20 {
			break
		}
	}
	if e = rows.Close(); e != nil {
		return nil, e
	}
	if e = rows.Err(); e != nil {
		return nil, e
	}
	if len(ms) == 0 {
		return nil, nil
	}
	ids := make([]any, len(ms))
	for j, m := range ms {
		ids[j] = m.Numero
		ms[j].Essais++
	}
	req = "UPDATE sa_messages SET etat='actif',essais=essais+1 WHERE seq IN (" + strings.Repeat("?,", len(ms)-1) + "?)"
	if _, e = t.exec(req, ids...); e != nil {
		return nil, e
	}
	return ms, t.Commit()
}
func (b *Base) preparerMessage(ctx context.Context, q *programme.File, m *Message) {
	var x any
	d := json.NewDecoder(bytes.NewBufferString(m.corps))
	d.UseNumber()
	m.Etat = "incident"
	if d.Decode(&x) != nil {
		return
	}
	r, e := b.p.Invoquer(q.Fonction, programme.Options{Contexte: ctx}, x)
	if e != nil || r == false {
		if m.Essais <= q.Essais {
			m.Etat = "attente"
		}
		return
	}
	m.Resultat = fmt.Sprint(r)
	if len(m.Resultat) > 65536 {
		m.Resultat = ""
		return
	}
	m.Etat = "livré"
}

func (b *Base) traiter(ctx context.Context, q *programme.File, m *Message) {
	b.preparerMessage(ctx, q, m)
	if m.Etat != "livré" {
		return
	}
	if q.Cible != "" {
		m.Etat = "incident"
		req, e := http.NewRequestWithContext(ctx, "POST", q.Cible, bytes.NewBufferString(m.corps))
		if e != nil {
			return
		}
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Idempotency-Key", q.Nom+"-"+m.Cle)
		req.GetBody = nil
		resp, e := clientLivraison.Do(req)
		if resp != nil {
			resp.Body.Close()
		}
		if e != nil || resp.StatusCode < 200 || resp.StatusCode >= 300 {
			m.Resultat = ""
			if !q.Dedoublonne {
				m.Etat = "incertain"
			} else if m.Essais <= q.Essais {
				m.Etat = "attente"
			}
			return
		}
	}
	m.Etat = "livré"
}
func (b *Base) consommer(ctx context.Context, q *programme.File) (int, error) {
	lot, e := b.reclamer(ctx, q)
	if e != nil || len(lot) == 0 {
		return 0, e
	}
	var wg sync.WaitGroup
	n := min(len(lot), q.Taches)
	for j := 0; j < n; j++ {
		wg.Go(func() {
			for k := j; k < len(lot); k += n {
				b.traiter(ctx, q, &lot[k])
			}
		})
	}
	wg.Wait()
	t, e := b.debut(ctx)
	if e != nil {
		return 0, e
	}
	defer t.Rollback()
	update, e := t.Prepare(t.sql("UPDATE sa_messages SET etat=?,resultat=?,prochain=? WHERE seq=?"))
	if e != nil {
		return 0, e
	}
	defer update.Close()
	termines := 0
	for _, m := range lot {
		var prochain int64
		if m.Etat == "attente" {
			prochain = time.Now().Add(100 * time.Millisecond << min(m.Essais-1, 6)).UnixMilli()
		} else if m.Etat != "incertain" {
			termines++
		}
		if _, e := update.Exec(m.Etat, m.Resultat, prochain, m.Numero); e != nil {
			return 0, e
		}
	}
	if _, e := t.exec("UPDATE sa_capacite SET utilises=utilises-? WHERE nom=?", termines, q.Nom); e != nil {
		return 0, e
	}
	return len(lot), t.Commit()
}
func (b *Base) suivre(ctx context.Context, q *programme.File) error {
	if b.relais != nil {
		return b.suivreRelais(ctx, q)
	}
	for ctx.Err() == nil {
		n, e := b.consommer(ctx, q)
		if e != nil {
			return e
		}
		if n == 0 {
			select {
			case <-ctx.Done():
				return nil
			case <-time.After(15 * time.Millisecond):
			}
		}
	}
	return nil
}
func (b *Base) Decider(ctx context.Context, nom, cle, mode string) error {
	if b.p.Service.Files[nom] == nil || !identifiant(cle) {
		return ErrEntree
	}
	t, e := b.debut(ctx)
	if e != nil {
		return e
	}
	defer t.Rollback()
	var etat string
	if e = t.une("SELECT etat FROM sa_messages WHERE file=? AND cle=?", nom, cle).Scan(&etat); e != nil {
		return ErrAbsent
	}
	if etat != "incertain" && etat != "incident" {
		return ErrConflit
	}
	nouveau := "attente"
	if mode == "confirmer" && etat == "incertain" {
		nouveau = "livré"
		if _, e = t.exec("UPDATE sa_capacite SET utilises=utilises-1 WHERE nom=?", nom); e != nil {
			return e
		}
	} else if mode == "reprendre" {
		if etat == "incident" {
			r, e := t.exec("UPDATE sa_capacite SET utilises=utilises+1 WHERE nom=? AND utilises<?", nom, b.p.Service.Files[nom].Limite)
			if e != nil {
				return e
			}
			if x, _ := r.RowsAffected(); x != 1 {
				return ErrPlein
			}
		}
	} else {
		return ErrEntree
	}
	_, e = t.exec("UPDATE sa_messages SET etat=?,prochain=0 WHERE file=? AND cle=?", nouveau, nom, cle)
	if e != nil {
		return e
	}
	return t.Commit()
}

func erreurSimple(e error) string {
	switch {
	case e == nil:
		return "OK"
	case errors.Is(e, ErrPlein):
		return "PLEIN"
	case errors.Is(e, ErrConflit):
		return "CONFLIT"
	case errors.Is(e, ErrEntree):
		return "INVALIDE"
	case errors.Is(e, ErrRefus):
		return "REFUS"
	default:
		return "ERREUR"
	}
}
