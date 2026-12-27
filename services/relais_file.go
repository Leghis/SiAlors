package services

import (
	"bytes"
	"context"
	"database/sql"
	"errors"
	"io"
	"net/http"
	"sialors/programme"
	"sync"
	"time"

	"github.com/lib/pq"
)

type reservation struct {
	Message
	generation int64
	revision   string
	contact    bool
}

const sansPredecesseur = ` NOT EXISTS (SELECT 1 FROM sa_messages a
    WHERE a.file=m.file AND a.groupe=m.groupe AND a.seq<m.seq
    AND a.etat IN ('actif','attente','incertain','incident'))`

func (t *transaction) revisionCourante() (string, error) {
	var r string
	e := t.une("SELECT revision FROM sa_droits WHERE programme=? FOR SHARE", t.b.p.EmpreinteService()).Scan(&r)
	return r, e
}

func (t *transaction) passage(m *reservation, etape string) error {
	_, e := t.exec("INSERT INTO sa_passages(message,generation,evenement) VALUES(?,?,?)", m.Numero, m.generation, etape)
	return e
}

func (t *transaction) liberer(nom string) error {
	r, e := t.exec("UPDATE sa_capacite SET utilises=utilises-1 WHERE nom=? AND utilises>0", nom)
	if e != nil {
		return e
	}
	return uneModification(r)
}

func (b *Base) reserver(ctx context.Context, q *programme.File) ([]reservation, error) {
	ctx, fin := delai(ctx)
	defer fin()
	t, e := b.debut(ctx)
	if e != nil {
		return nil, e
	}
	defer t.Rollback()
	revision, e := t.revisionCourante()
	if e != nil {
		return nil, e
	}
	req := `SELECT m.seq,m.cle,m.corps,m.etat,m.essais,m.generation,m.contact,s.revision
        FROM sa_messages m JOIN sa_suivi s USING(suivi)
        WHERE m.file=? AND m.etat IN ('attente','actif')
        AND ((m.etat='attente' AND m.prochain<=` + horlogePG + `)
          OR (m.etat='actif' AND m.bail<=` + horlogePG + `))`
	if q.Ordre != "" {
		req += " AND" + sansPredecesseur
	}
	rows, e := t.lignes(req+" ORDER BY m.seq LIMIT ? FOR UPDATE OF m SKIP LOCKED", q.Nom, q.Taches)
	if e != nil {
		return nil, e
	}
	var lot []reservation
	for rows.Next() {
		var m reservation
		if e = rows.Scan(&m.Numero, &m.Cle, &m.corps, &m.Etat, &m.Essais, &m.generation, &m.contact, &m.revision); e != nil {
			rows.Close()
			return nil, e
		}
		lot = append(lot, m)
	}
	if e = rows.Close(); e != nil {
		return nil, e
	}
	if e = rows.Err(); e != nil {
		return nil, e
	}
	if len(lot) == 0 {
		return nil, nil
	}
	actifs := lot[:0]
	var numeros, reprises []int64
	for _, m := range lot {
		// Après une sortie possible, seule une destination qui reconnaît la
		// clé autorise une reprise automatique. Un changement de droits
		// suspend aussi tout envoi qui n'a pas encore commencé.
		if revision != m.revision || (m.contact && (!q.Dedoublonne || m.Essais > q.Essais)) {
			etat := "incertain"
			if !m.contact {
				etat = "suspendu"
				if e = t.liberer(q.Nom); e != nil {
					return nil, e
				}
			}
			if _, e = t.exec("UPDATE sa_messages SET etat=?,bail=0,fin="+horlogePG+" WHERE seq=?", etat, m.Numero); e != nil {
				return nil, e
			}
			if e = t.passage(&m, etat); e != nil {
				return nil, e
			}
			continue
		}
		if m.Etat == "actif" {
			reprises = append(reprises, m.Numero)
		}
		numeros = append(numeros, m.Numero)
		m.Essais++
		m.generation++
		actifs = append(actifs, m)
	}
	if len(actifs) > 0 {
		// Toutes les lignes sont déjà verrouillées. Une seule instruction
		// réserve le lot et journalise chaque génération, même en reprise.
		r, e := t.exec(`WITH prises AS (
            UPDATE sa_messages SET reprises=reprises+CASE WHEN etat='actif' THEN 1 ELSE 0 END,
                hote=current_user,etat='actif',generation=generation+1,essais=essais+1,bail=`+horlogePG+`+?
            WHERE seq=ANY(?::bigint[]) RETURNING seq,generation)
            INSERT INTO sa_passages(message,generation,evenement)
            SELECT seq,generation,CASE WHEN seq=ANY(?::bigint[]) THEN 'reprise' ELSE 'réservation' END FROM prises`,
			b.relais.bail, pq.Array(numeros), pq.Array(reprises))
		if e != nil {
			return nil, e
		}
		if n, e := r.RowsAffected(); e != nil || n != int64(len(actifs)) {
			return nil, ErrConflit
		}
	}
	return actifs, t.Commit()
}

// Acquérir le verrou avant la comparaison avec l'heure réelle. Un délai
// passé à attendre le verrou ne prolonge jamais une réservation.
func (t *transaction) possede(m *reservation) (bool, error) {
	var n int64
	e := t.une(`SELECT seq FROM sa_messages WHERE seq=? AND etat='actif'
        AND generation=? AND hote=current_user FOR UPDATE`, m.Numero, m.generation).Scan(&n)
	if errors.Is(e, sql.ErrNoRows) {
		return false, nil
	}
	return e == nil, e
}

// La décision de sortir et sa trace sont indivisibles. L'heure est relue
// après les éventuelles attentes sur les droits puis sur le message.
func (b *Base) engager(ctx context.Context, m *reservation) (bool, error) {
	ctx, fin := delai(ctx)
	defer fin()
	const req = `WITH droits AS MATERIALIZED (
        SELECT revision FROM sa_droits WHERE programme=$1 FOR SHARE),
      candidat AS MATERIALIZED (
        SELECT seq FROM sa_messages WHERE seq=$2 AND etat='actif' AND generation=$3
          AND hote=current_user AND engagement<generation AND (SELECT revision FROM droits)=$4 FOR UPDATE),
      depart AS (
        UPDATE sa_messages m SET contact=true,engagement=generation FROM candidat c
        WHERE m.seq=c.seq AND m.bail>` + horlogePG + ` RETURNING m.seq,m.generation)
      INSERT INTO sa_passages(message,generation,evenement)
      SELECT seq,generation,'envoi' FROM depart`
	r, e := b.db.ExecContext(ctx, req, b.p.EmpreinteService(), m.Numero, m.generation, m.revision)
	if e != nil {
		return false, e
	}
	n, e := r.RowsAffected()
	if e != nil || n != 1 {
		return false, e
	}
	m.contact = true
	return true, nil
}

// Une réponse confirmée après un envoi déjà autorisé clôt la réservation,
// même si les droits ont changé entre-temps. Elle ne crée aucun nouvel envoi.
// Les transitions moins fréquentes (échec, suspension, travail local sans
// expédition) passent par la transaction détaillée ci-dessous.
func (b *Base) confirmerEnvoi(ctx context.Context, q *programme.File, m *reservation) (bool, error) {
	const req = `WITH candidat AS MATERIALIZED (
        SELECT seq FROM sa_messages WHERE seq=$1 AND file=$2 AND etat='actif' AND generation=$3
          AND hote=current_user AND engagement=generation AND contact FOR UPDATE),
      termine AS (
        UPDATE sa_messages m SET etat='livré',resultat=$4,bail=0,prochain=0,fin=` + horlogePG + ` FROM candidat c
        WHERE m.seq=c.seq AND m.bail>` + horlogePG + ` RETURNING m.seq,m.generation,m.file,m.fin),
      place AS (
        UPDATE sa_capacite c SET utilises=utilises-1 FROM termine t WHERE c.nom=t.file RETURNING t.*)
      INSERT INTO sa_passages(message,generation,evenement,instant)
      SELECT seq,generation,'livré',fin FROM place`
	r, e := b.db.ExecContext(ctx, req, m.Numero, q.Nom, m.generation, m.Resultat)
	if e != nil {
		return false, e
	}
	n, e := r.RowsAffected()
	if e == nil && n == 0 {
		_, e = b.db.ExecContext(ctx, "INSERT INTO sa_passages(message,generation,evenement) VALUES($1,$2,'périmé')", m.Numero, m.generation)
	}
	return n == 1, e
}

func (b *Base) achever(ctx context.Context, q *programme.File, m *reservation) (bool, error) {
	ctx, fin := delai(ctx)
	defer fin()
	if q.Cible != "" && m.Etat == "livré" {
		if !m.contact {
			return false, ErrConflit
		}
		return b.confirmerEnvoi(ctx, q, m)
	}
	t, e := b.debut(ctx)
	if e != nil {
		return false, e
	}
	defer t.Rollback()
	revision, e := t.revisionCourante()
	if e != nil {
		return false, e
	}
	ok, e := t.possede(m)
	if e != nil {
		return false, e
	}
	if ok {
		if revision != m.revision && (m.Etat != "livré" || !m.contact) {
			m.Etat = "suspendu"
			if m.contact {
				m.Etat = "incertain"
			}
		}
		if m.contact && m.Etat == "incident" {
			m.Etat = "incertain"
		}
		if m.Etat != "livré" {
			m.Resultat = ""
		}
		attente := int64(0)
		if m.Etat == "attente" {
			attente = 100 << min(m.Essais-1, 6)
		}
		r, e := t.exec(`UPDATE sa_messages SET etat=?,resultat=?,bail=0,
            prochain=`+horlogePG+`+?,fin=CASE WHEN ?='attente' THEN 0 ELSE `+horlogePG+` END
            WHERE seq=? AND etat='actif' AND generation=? AND hote=current_user AND bail>`+horlogePG,
			m.Etat, m.Resultat, attente, m.Etat, m.Numero, m.generation)
		if e != nil {
			return false, e
		}
		ok = uneModification(r) == nil
	}
	etape := "périmé"
	if ok {
		etape = m.Etat
		if m.Etat == "livré" || m.Etat == "suspendu" {
			if e = t.liberer(q.Nom); e != nil {
				return false, e
			}
		}
	}
	if e = t.passage(m, etape); e != nil {
		return false, e
	}
	return ok, t.Commit()
}

// Un 202 signifie seulement « accepté ». Un corps tronqué ou dépassant
// la taille convenue ne permet pas non plus de conclure à la livraison.
func accuseComplet(rep *http.Response, err error) bool {
	if rep == nil {
		return false
	}
	defer rep.Body.Close()
	if err != nil || rep.StatusCode != http.StatusOK && rep.StatusCode != http.StatusCreated && rep.StatusCode != http.StatusNoContent {
		return false
	}
	n, e := io.Copy(io.Discard, io.LimitReader(rep.Body, 65537))
	return e == nil && n <= 65536 && (rep.ContentLength < 0 || n == rep.ContentLength)
}

func (b *Base) effectuer(ctx context.Context, q *programme.File, m *reservation) error {
	b.preparerMessage(ctx, q, &m.Message)
	if m.Etat == "livré" && q.Cible != "" {
		req, e := http.NewRequestWithContext(ctx, "POST", q.Cible, bytes.NewBufferString(m.corps))
		if e != nil {
			return ErrEntree
		}
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Idempotency-Key", q.Nom+"-"+m.Cle)
		req.GetBody = nil
		// La trace précède l'appel. Une panne entre ces deux étapes reste
		// douteuse. Aucun verrou SQL n'est détenu pendant le POST.
		ok, e := b.engager(ctx, m)
		if e != nil {
			return e
		}
		if !ok {
			return nil
		}
		client := b.relais.client
		if q.Dedoublonne {
			client = b.relais.persistant
		}
		resp, e := client.Do(req)
		if !accuseComplet(resp, e) {
			m.Etat = "incertain"
			if q.Dedoublonne && m.Essais <= q.Essais && (resp == nil || resp.StatusCode != http.StatusAccepted) {
				m.Etat = "attente"
			}
		}
	}
	_, e := b.achever(ctx, q, m)
	return e
}

func (b *Base) suivreRelais(ctx context.Context, q *programme.File) error {
	pause := 15 * time.Millisecond
	for ctx.Err() == nil {
		lot, e := b.reserver(ctx, q)
		if e == nil && len(lot) > 0 {
			var groupe sync.WaitGroup
			echecs := make(chan error, len(lot))
			for i := range lot {
				groupe.Go(func() {
					if err := b.effectuer(ctx, q, &lot[i]); err != nil {
						echecs <- err
					}
				})
			}
			groupe.Wait()
			close(echecs)
			e = <-echecs
			if e == nil {
				pause = 15 * time.Millisecond
				continue
			}
		}
		// Un incident de connexion ne provoque jamais de renvoi direct.
		// La base décidera à la prochaine réservation, après le bail.
		if e != nil {
			pause = min(2*pause, time.Second)
		} else {
			pause = 15 * time.Millisecond
		}
		select {
		case <-ctx.Done():
			return nil
		case <-time.After(pause):
		}
	}
	return nil
}

func (t *transaction) rapprocherLivraison(cmd Administration) error {
	if !identifiant(cmd.Suivi) || cmd.Generation <= 0 || cmd.Rang < 1 {
		return ErrEntree
	}
	revision, e := t.revisionCourante()
	if e != nil {
		return e
	}
	var m reservation
	var file string
	e = t.une(`SELECT m.seq,m.file,m.etat,m.generation,s.revision FROM sa_messages m JOIN sa_suivi s USING(suivi)
          WHERE m.suivi=? AND m.rang=? FOR UPDATE OF m`, cmd.Suivi, cmd.Rang).Scan(&m.Numero, &file, &m.Etat, &m.generation, &m.revision)
	if errors.Is(e, sql.ErrNoRows) {
		return ErrAbsent
	}
	if e != nil {
		return e
	}
	if m.generation != cmd.Generation || (m.Etat != "incertain" && m.Etat != "incident") {
		return ErrConflit
	}
	switch cmd.Operation {
	case "confirmer":
		if m.Etat != "incertain" {
			return ErrConflit
		}
		if _, e = t.exec("UPDATE sa_messages SET etat='livré',fin="+horlogePG+" WHERE seq=?", m.Numero); e != nil {
			return e
		}
		if e = t.liberer(file); e != nil {
			return e
		}
	case "classer":
		if _, e = t.exec("UPDATE sa_messages SET etat='suspendu',fin="+horlogePG+" WHERE seq=?", m.Numero); e != nil {
			return e
		}
		if e = t.liberer(file); e != nil {
			return e
		}
	case "reprendre":
		if m.revision != revision {
			return ErrConflit
		}
		if _, e = t.exec(`UPDATE sa_messages SET etat='attente',prochain=0,essais=0,
            contact=false,fin=0,reprises=reprises+1 WHERE seq=?`, m.Numero); e != nil {
			return e
		}
	default:
		return ErrEntree
	}
	return t.passage(&m, cmd.Operation)
}
