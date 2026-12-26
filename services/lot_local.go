package services

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"unicode/utf8"

	"sialors/programme"
)

// Les index de travail ne recopient pas tout le journal des messages
// terminés. En migration, remplacer seulement les index historiques connus.
// La création et la migration partagent la transaction d'ouverture.
func (t *transaction) indexFiles() error {
	for _, idx := range []struct{ nom, avant, apres string }{
		{"sa_pret", "(file,etat,prochain,seq)", "(file,seq,prochain) WHERE etat='attente'"},
		{"sa_ordre", "(file,groupe,etat,seq)", "(file,groupe,seq) WHERE etat IN ('attente','actif','incertain')"},
	} {
		suffixe := idx.avant
		if !t.b.pg {
			suffixe = idx.apres
			var sqlIndex string
			e := t.une("SELECT sql FROM sqlite_master WHERE type='index' AND tbl_name='sa_messages' AND name=?", idx.nom).Scan(&sqlIndex)
			if e != nil && !errors.Is(e, sql.ErrNoRows) {
				return e
			}
			if sqlIndex == "CREATE INDEX "+idx.nom+" ON sa_messages"+idx.avant {
				if _, e = t.exec("DROP INDEX " + idx.nom); e != nil {
					return e
				}
			}
		}
		if _, e := t.exec("CREATE INDEX IF NOT EXISTS " + idx.nom + " ON sa_messages" + suffixe); e != nil {
			return e
		}
	}
	return nil
}

type ecrivainLocal struct {
	// Indication de coût uniquement, sans clé ni contenu en mémoire.
	lireAvant  atomic.Bool
	insertions [23]*sql.Stmt
	directes   [23]*sql.Stmt
	lectures   [23]*sql.Stmt
	capacite   *sql.Stmt
}

func (e *ecrivainLocal) fermer() {
	if e.capacite != nil {
		e.capacite.Close()
	}
	for _, s := range e.lectures {
		if s != nil {
			s.Close()
		}
	}
	for _, s := range e.directes {
		if s != nil {
			s.Close()
		}
	}
	for _, s := range e.insertions {
		if s != nil {
			s.Close()
		}
	}
}
func (b *Base) preparerLots(ctx context.Context) error {
	if b.pg {
		return nil
	}
	identite := false
	for _, q := range b.p.Service.Files {
		if b.courte(q) && b.p.RestitueTexte(q.Fonction) {
			identite = true
			break
		}
	}
	for _, q := range b.p.Service.Files {
		if !b.courte(q) {
			continue
		}
		e := new(ecrivainLocal)
		b.ecrivain = e
		var err error
		e.capacite, err = b.db.PrepareContext(ctx, "SELECT utilises FROM sa_capacite WHERE nom=?")
		if err != nil {
			return err
		}
		for i := range e.insertions {
			taille := i + 1
			if i >= 8 {
				taille = (i - 6) * 8
			}
			req := "INSERT INTO sa_messages(file,cle,corps,groupe,etat,essais,resultat) VALUES " +
				strings.TrimSuffix(strings.Repeat("(?1,?,?,'','livré',1,?),", taille), ",") +
				" ON CONFLICT(file,cle) DO NOTHING"
			e.insertions[i], err = b.db.PrepareContext(ctx, req)
			if err != nil {
				return err
			}
			// Une chaîne ASCII sans échappement peut être encadrée sans
			// transfert d'une seconde copie du contenu au pilote.
			if identite {
				direct := `INSERT INTO sa_messages(file,cle,corps,groupe,etat,essais,resultat)
                SELECT ?1,column1,'"'||column2||'"','','livré',1,column2 FROM (VALUES ` +
					strings.TrimSuffix(strings.Repeat("(?,?),", taille), ",") +
					") WHERE (SELECT utilises FROM sa_capacite WHERE nom=?1) BETWEEN 0 AND ? ON CONFLICT(file,cle) DO NOTHING"
				e.directes[i], err = b.db.PrepareContext(ctx, direct)
				if err != nil {
					return err
				}
			}
			// Les numéros de position sont des constantes internes.
			// Chaque clé et chaque corps est transmis par paramètre.
			var valeurs strings.Builder
			for j := 0; j < taille; j++ {
				if j > 0 {
					valeurs.WriteByte(',')
				}
				valeurs.WriteString("(" + strconv.Itoa(j) + ",?,?)")
			}
			requete := "WITH demandes(pos,cle,corps) AS (VALUES " + valeurs.String() + ") " +
				"SELECT d.pos, m.seq IS NULL FROM demandes d LEFT JOIN sa_messages m " +
				"ON m.file=? AND m.cle=d.cle WHERE m.seq IS NULL OR m.corps COLLATE BINARY <> d.corps"
			e.lectures[i], err = b.db.PrepareContext(ctx, requete)
			if err != nil {
				return err
			}
		}
		break
	}
	return nil
}
func (b *Base) courte(q *programme.File) bool {
	return q.Type == "texte" && q.Ordre == "" && q.Cible == "" && b.p.Service.Files[q.Nom] == q && b.p.TexteLocalCourt(q.Fonction)
}

// Aucune opération externe n'est autorisée pendant cette évaluation.
// Si le traitement échoue ou si le lot est hétérogène, la transaction
// normale conserve la politique de réessais et de mise en incident.
func (b *Base) precalculer(ctx context.Context, lot []depot) bool {
	if b.ecrivain == nil || len(lot) == 0 || len(lot) > 128 || !b.courte(lot[0].q) {
		return false
	}
	volume := 0
	identite := b.p.RestitueTexte(lot[0].q.Fonction)
	for j := range lot {
		if ctx.Err() != nil {
			return false
		}
		d := &lot[j]
		if d.q != lot[0].q || len(d.message) > 2048 || !identifiant(d.cle) || !utf8.ValidString(d.message) {
			return false
		}
		if identite {
			d.resultat = d.message
		} else {
			r, e := b.p.Invoquer(d.q.Fonction, programme.Options{Contexte: ctx}, d.message)
			if e != nil || r == false {
				return false
			}
			if v, ok := r.(string); ok {
				d.resultat = v
			} else {
				d.resultat = fmt.Sprint(r)
			}
		}
		d.corps = serialTexte(d.message)
		volume += len(d.corps) + len(d.resultat)
		if len(d.resultat) > 65536 || len(d.corps) > 65536 || volume > 1<<20 {
			return false
		}
	}
	return true
}

// Conserver exactement la représentation JSON de la file ordinaire.
func serialTexte(s string) string {
	for i := 0; i < len(s); i++ {
		c := s[i]
		if c < 32 || c >= 127 || c == '"' || c == '\\' || c == '<' || c == '>' || c == '&' {
			return serial(s)
		}
	}
	return "\"" + s + "\""
}

// Les arguments sont empruntés par un seul appel synchrone. Effacer
// aussi les valeurs d’une requête précédente plus longue que la dernière.
type parametresLot [1 + 3*128]any

var reserveLots = sync.Pool{New: func() any { return new(parametresLot) }}

func (p *parametresLot) rendre(n int) {
	p.reinitialiser(n)
	reserveLots.Put(p)
}

// serialTexte ne peut raccourcir une chaîne UTF-8 valide. La seule
// longueur ne suffit pas si le traitement a changé le message.
func sansEchappement(lot []depot) bool {
	for j := range lot {
		d := &lot[j]
		if d.message != d.resultat || len(d.corps) != len(d.message)+2 {
			return false
		}
	}
	return true
}

func (t *transaction) deposerCourt(lot []depot) error {
	e := t.b.ecrivain
	q := lot[0].q
	// Avec une livraison directe, contrôler la place pour tout le lot
	// dans la même instruction SQL que le premier INSERT. BEGIN IMMEDIATE
	// garde le compteur stable. Aucun reçu ne sort avant le COMMIT.
	direct := e.directes[0] != nil && sansEchappement(lot)
	plafond := q.Limite - len(lot)
	verifier := func() (bool, error) {
		var n int
		if err := t.StmtContext(t.ctx, e.capacite).QueryRowContext(t.ctx, q.Nom).Scan(&n); err != nil {
			return false, err
		}
		if n < 0 {
			return false, fmt.Errorf("capacité incohérente")
		}
		return n <= plafond, nil
	}
	prelecture := e.lireAvant.Load()
	garde := direct && !prelecture
	if !garde {
		ok, err := verifier()
		if err != nil {
			return err
		}
		if !ok {
			return t.deposerLot(lot)
		}
	}

	// Le résultat et son entrée ont le même point de validation. L'état
	// final n'occupe pas une place dans la file des tâches à traiter.
	tampon := reserveLots.Get().(*parametresLot)
	defer tampon.rendre(len(lot))
	args := tampon[:1]
	for len(lot) > 0 {
		// D’abord les groupes de huit lignes, puis le reliquat. Les tailles
		// 1..8 et les multiples de huit couvrent 128 lignes en deux requêtes.
		taille, niveau := len(lot), len(lot)-1
		if taille > 8 {
			taille -= taille % 8
			niveau = 6 + taille/8
		}
		if prelecture {
			err := t.controlerRejeux(e.lectures[niveau], args, lot[:taille])
			if err == nil {
				lot = lot[taille:]
				continue
			}
			if !errors.Is(err, sql.ErrNoRows) {
				return err
			}
		}
		args = args[:1]
		args[0] = q.Nom
		requete := e.insertions[niveau]
		if direct {
			requete = e.directes[niveau]
			for j := range lot[:taille] {
				d := &lot[j]
				args = append(args, d.cle, d.resultat)
			}
			args = append(args, plafond)
		} else {
			for j := range lot[:taille] {
				d := &lot[j]
				args = append(args, d.cle, d.corps, d.resultat)
			}
		}
		stmt := t.StmtContext(t.ctx, requete)
		r, err := stmt.ExecContext(t.ctx, args...)
		if err != nil {
			return err
		}
		nb, err := r.RowsAffected()
		if err != nil {
			return err
		}
		if nb < 0 || nb > int64(taille) {
			return fmt.Errorf("nombre de dépôts incohérent")
		}
		if garde && nb == 0 {
			// Un lot plein de rejeux et une capacité insuffisante ont le
			// même compteur SQL. En cas de saturation, arbitrer dans l'ordre
			// d'arrivée, y compris pour une clé déjà livrée.
			ok, err := verifier()
			if err != nil {
				return err
			}
			if !ok {
				return t.deposerLot(lot)
			}
		}
		garde = false
		e.lireAvant.Store(nb*2 < int64(taille))
		if nb != int64(taille) {
			if err = t.controlerRejeux(e.lectures[niveau], args, lot[:taille]); err != nil {
				return err
			}
		}
		lot = lot[taille:]
	}
	return nil
}

func (b *Base) validerLot(ctx context.Context, lot []depot) error {
	court := b.precalculer(ctx, lot)
	t, err := b.debut(ctx)
	if err != nil {
		return err
	}
	defer t.Rollback()
	if court {
		err = t.deposerCourt(lot)
	} else {
		err = t.deposerLot(lot)
	}
	if err != nil {
		return err
	}
	return t.Commit()
}

// La base est la seule source de vérité. La jointure compare le texte
// exact et renvoie uniquement les positions absentes ou en conflit.
// En prélecture, une absence déclenche le chemin normal d'insertion.
// Après l'insertion, une absence entraîne l'annulation du lot entier.
func (t *transaction) controlerRejeux(statement *sql.Stmt, args []any, lot []depot) error {
	args = args[:0]
	for _, d := range lot {
		args = append(args, d.cle, d.corps)
	}
	args = append(args, lot[0].q.Nom)
	lignes, err := t.StmtContext(t.ctx, statement).QueryContext(t.ctx, args...)
	if err != nil {
		return err
	}
	defer lignes.Close()
	manque := false
	for lignes.Next() {
		var j int
		var absent bool
		if err = lignes.Scan(&j, &absent); err != nil {
			return err
		}
		if j < 0 || j >= len(lot) {
			return fmt.Errorf("position de dépôt invalide")
		}
		if absent {
			manque = true
		} else {
			lot[j].refus = ErrConflit
		}
	}
	if err = lignes.Err(); err != nil {
		return err
	}
	if manque {
		return sql.ErrNoRows
	}
	return nil
}

func (p *parametresLot) reinitialiser(n int) {
	clear(p[:1+3*n])
}
