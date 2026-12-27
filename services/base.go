// Package services héberge exclusivement les effets déclarés par le programme.
package services

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"database/sql/driver"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"sialors/moteur"
	"sialors/programme"
	"slices"
	"strconv"
	"strings"
	"sync/atomic"
	"syscall"
	"time"

	"github.com/lib/pq"
	_ "github.com/mattn/go-sqlite3"
)

var (
	ErrAbsent  = errors.New("objet introuvable")
	ErrConflit = errors.New("conflit de réservation ou de clé")
	ErrPlein   = errors.New("file pleine, réessayez plus tard")
	ErrEntree  = errors.New("entrée invalide")
	ErrRefus   = errors.New("accès refusé")
)

// Le verrou consultatif appartient à la session PostgreSQL. Une reconnexion
// automatique de database/sql pourrait écrire sans ce verrou. Après une
// coupure, il faut rouvrir le service et refaire la récupération du journal.
type sessionUnique struct {
	driver.Connector
	ouverte atomic.Bool
}

func (s *sessionUnique) Connect(ctx context.Context) (driver.Conn, error) {
	if !s.ouverte.CompareAndSwap(false, true) {
		return nil, errors.New("session PostgreSQL perdue, redémarrez le service")
	}
	return s.Connector.Connect(ctx)
}
func urlPG(dsn string) bool {
	u, e := url.Parse(dsn)
	if e != nil || (u.Scheme != "postgres" && u.Scheme != "postgresql") || u.Fragment != "" {
		return false
	}
	opts, e := url.ParseQuery(u.RawQuery)
	if e != nil {
		return false
	}
	for k, vals := range opts {
		if len(vals) != 1 || strings.ToLower(k) != k {
			return false
		}
	}
	if opts.Get("sslmode") == "verify-full" {
		return u.Hostname() != "" && opts.Get("host") == ""
	}
	host := opts.Get("host")
	if opts.Get("sslmode") != "disable" || u.Host != "" || !filepath.IsAbs(host) || strings.Contains(host, ",") {
		return false
	}
	st, e := os.Lstat(host)
	return e == nil && st.IsDir() && st.Mode().Perm()&0077 == 0 && st.Sys().(*syscall.Stat_t).Uid == uint32(os.Geteuid())
}

type Base struct {
	relais    *relais
	migration string
	joursAvis int
	ecrivain  *ecrivainLocal
	revision  string
	roles     map[string]string
	db        *sql.DB
	p         *programme.Programme
	pg        bool
	verrou    *os.File
	file      string
}

func (b *Base) Fermer() {
	if b.relais != nil && b.relais.client != nil {
		b.relais.client.CloseIdleConnections()
		b.relais.persistant.CloseIdleConnections()
	}
	if b.ecrivain != nil {
		b.ecrivain.fermer()
	}
	if b.db != nil {
		b.db.Close()
	}
	if b.verrou != nil {
		b.verrou.Close()
	}
}

type transaction struct {
	*sql.Tx
	b   *Base
	ctx context.Context
}

func (b *Base) debut(ctx context.Context) (*transaction, error) {
	t, e := b.db.BeginTx(ctx, nil)
	if e != nil {
		return nil, e
	}
	return &transaction{t, b, ctx}, nil
}
func (t *transaction) sql(s string) string {
	if !t.b.pg {
		return s
	}
	var r strings.Builder
	j := 0
	for _, c := range s {
		if c == '?' {
			j++
			r.WriteByte('$')
			r.WriteString(strconv.Itoa(j))
		} else {
			r.WriteRune(c)
		}
	}
	return r.String()
}
func (t *transaction) exec(s string, args ...any) (sql.Result, error) {
	return t.ExecContext(t.ctx, t.sql(s), args...)
}
func (t *transaction) une(s string, args ...any) *sql.Row {
	return t.QueryRowContext(t.ctx, t.sql(s), args...)
}
func (t *transaction) lignes(s string, args ...any) (*sql.Rows, error) {
	return t.QueryContext(t.ctx, t.sql(s), args...)
}
func hash(v string) string { return fmt.Sprintf("%x", sha256.Sum256([]byte(v))) }
func serial(v any) string {
	b, e := json.Marshal(v)
	if e != nil {
		panic(e)
	}
	return string(b)
}

// connecter isole la prise du verrou. L’inspection ne lance ni migration,
// ni expiration des preuves, ni reprise de la file.
func connecter(ctx context.Context, p *programme.Programme, dir, dsn string, existant, lecture bool) (b *Base, err error) {
	s := p.Service
	if s == nil || s.Base == "" {
		return nil, fmt.Errorf("aucune base déclarée")
	}
	b = &Base{p: p, pg: s.Pilote == "postgres", joursAvis: joursAvisDefaut}
	garde := b
	defer func() {
		if err != nil {
			garde.Fermer()
		}
	}()
	if b.pg {
		if !urlPG(dsn) {
			return nil, fmt.Errorf("URL PostgreSQL avec sslmode=verify-full ou socket Unix privé requise")
		}
		c, e := pq.NewConnector(dsn)
		if e != nil {
			return nil, fmt.Errorf("configuration PostgreSQL refusée")
		}
		b.db = sql.OpenDB(&sessionUnique{Connector: c})
	} else {
		file, e := filepath.Abs(filepath.Join(dir, s.Base))
		if e != nil {
			return nil, e
		}
		b.file = file
		for _, suffix := range []string{"", "-wal", "-shm", "-journal"} {
			st, e := os.Lstat(file + suffix)
			if e == nil && (!st.Mode().IsRegular() || st.Mode().Perm()&0077 != 0 || st.Sys().(*syscall.Stat_t).Nlink != 1) {
				return nil, fmt.Errorf("base privée ordinaire attendue")
			}
			if e != nil && !os.IsNotExist(e) {
				return nil, e
			}
		}
		if existant {
			if st, e := os.Lstat(file); e != nil || st.Size() == 0 {
				return nil, fmt.Errorf("base existante attendue")
			}
		}
		b.verrou, err = os.OpenFile(file+".verrou", os.O_CREATE|os.O_RDWR|syscall.O_NOFOLLOW, 0600)
		if err != nil {
			return nil, err
		}
		if syscall.Flock(int(b.verrou.Fd()), syscall.LOCK_EX|syscall.LOCK_NB) != nil {
			return nil, fmt.Errorf("base déjà en service")
		}
		// Le verrou d'instance ne doit pas interférer avec les verrous SQLite.
		mode := os.O_CREATE | os.O_RDWR
		if existant {
			mode = os.O_RDWR
		}
		if lecture {
			mode = os.O_RDONLY
		}
		fd, e := os.OpenFile(file, mode|syscall.O_NOFOLLOW, 0600)
		if e != nil {
			return nil, e
		}
		fd.Close()
		u := url.URL{Scheme: "file", Path: file}
		dsn = u.String() + "?_journal_mode=WAL&_synchronous=FULL&_busy_timeout=5000&_txlock=immediate&_foreign_keys=on"
		if existant {
			dsn = u.String() + "?mode=rw&_synchronous=FULL&_busy_timeout=5000&_txlock=immediate&_foreign_keys=on"
		}
		if lecture {
			dsn = u.String() + "?mode=ro&_busy_timeout=5000&_query_only=1"
		}
		b.db, err = sql.Open("sqlite3", dsn)
		if err != nil {
			return nil, fmt.Errorf("ouverture de la base impossible")
		}
	}
	// Une file de transactions par instance. Aucun verrou Go pendant le calcul des tâches.
	b.db.SetMaxOpenConns(1)
	b.db.SetMaxIdleConns(1)
	if b.db.PingContext(ctx) != nil {
		return nil, fmt.Errorf("connexion à la base impossible")
	}
	if !b.pg && !lecture {
		var mode string
		var synchro int
		// VACUUM INTO produit une copie autonome en mode DELETE. Une commande
		// de migration hors ligne peut la traiter sans modifier son mode.
		// Le démarrage normal du service exige toujours WAL et FULL.
		if b.db.QueryRowContext(ctx, "PRAGMA journal_mode").Scan(&mode) != nil || (mode != "wal" && !(existant && mode == "delete")) ||
			b.db.QueryRowContext(ctx, "PRAGMA synchronous").Scan(&synchro) != nil || synchro != 2 {
			return nil, fmt.Errorf("journal SQLite ou synchronisation FULL non conforme")
		}
	}
	if b.pg {
		// Le serveur peut mettre quelques millisecondes à libérer le verrou
		// d'une session déjà fermée par le client. Attendre sans jamais
		// travailler hors de la session qui détient réellement le verrou.
		for i := 0; ; i++ {
			var ok bool
			if err := b.db.QueryRowContext(ctx, "SELECT pg_try_advisory_lock(77150991)").Scan(&ok); err != nil || !ok && i == 5 {
				return nil, fmt.Errorf("base PostgreSQL déjà utilisée ou inaccessible")
			}
			if ok {
				var partage bool
				if err := b.db.QueryRowContext(ctx, "SELECT to_regnamespace('sialors_relais') IS NOT NULL").Scan(&partage); err != nil || partage {
					return nil, fmt.Errorf("base réservée au service partagé ou inaccessible")
				}
				break
			}
			select {
			case <-ctx.Done():
				return nil, ctx.Err()
			case <-time.After(10 * time.Millisecond):
			}
		}
	}
	return b, nil
}
func Ouvrir(ctx context.Context, p *programme.Programme, dir, dsn string) (b *Base, err error) {
	b, err = connecter(ctx, p, dir, dsn, false, false)
	if err != nil {
		return nil, err
	}
	garde := b
	defer func() {
		if err != nil {
			garde.Fermer()
		}
	}()
	t, e := b.debut(ctx)
	if e != nil {
		return nil, e
	}
	defer t.Rollback()
	if e = t.preparerSchema(); e != nil {
		return nil, e
	}
	if e = t.Commit(); e != nil {
		return nil, e
	}
	if e = b.preparerLots(ctx); e != nil {
		return nil, e
	}
	// Une connexion privée à SQLite conserve la synchronisation FULL.
	if b.ecrivain != nil {
		var pages int
		if err = b.db.QueryRowContext(ctx, "PRAGMA wal_autocheckpoint=128").Scan(&pages); err != nil || pages != 128 {
			return nil, fmt.Errorf("réglage du journal de la file locale impossible")
		}
	}
	return b, nil
}

// L’installation de l’espace partagé est réservée au propriétaire de
// la base. Un hôte qui rejoint l’espace n’initialise jamais les files.
func (t *transaction) preparerSchema() error {
	b, p := t.b, t.b.p
	s := p.Service
	var e error
	seq := "INTEGER PRIMARY KEY AUTOINCREMENT"
	if b.pg {
		seq = "BIGSERIAL PRIMARY KEY"
	}
	for _, req := range []string{
		"CREATE TABLE IF NOT EXISTS sa_meta (nom TEXT PRIMARY KEY, modele TEXT NOT NULL)",
		"CREATE TABLE IF NOT EXISTS sa_requetes (cle TEXT PRIMARY KEY, contenu TEXT NOT NULL, reponse TEXT NOT NULL)",
		"CREATE TABLE IF NOT EXISTS sa_capacite (nom TEXT PRIMARY KEY, utilises INTEGER NOT NULL)",
		"CREATE TABLE IF NOT EXISTS sa_messages (seq " + seq + ",file TEXT NOT NULL,cle TEXT NOT NULL,corps TEXT NOT NULL,groupe TEXT NOT NULL,etat TEXT NOT NULL,essais INTEGER NOT NULL DEFAULT 0,prochain BIGINT NOT NULL DEFAULT 0,resultat TEXT NOT NULL DEFAULT '',UNIQUE(file,cle))",
	} {
		if _, e = t.exec(req); e != nil {
			return e
		}
	}
	if e = t.controlerOuverture(); e != nil {
		return e
	}
	if p.ConsigneAvis() {
		if e = t.preparerAvis(); e != nil {
			return e
		}
	}
	if e = t.indexFiles(); e != nil {
		return e
	}
	for _, tab := range s.Tables {
		if e := t.migrer(tab); e != nil {
			return e
		}
	}
	for _, q := range s.Files {
		if _, e = t.exec("INSERT INTO sa_capacite(nom,utilises) VALUES(?,0) ON CONFLICT(nom) DO NOTHING", q.Nom); e != nil {
			return e
		}
		if b.relais != nil {
			continue
		}
		etat := "attente"
		if q.Cible != "" && !q.Dedoublonne {
			etat = "incertain"
		}
		if _, e = t.exec("UPDATE sa_messages SET etat=? WHERE file=? AND etat='actif'", etat, q.Nom); e != nil {
			return e
		}
		if _, e = t.exec("UPDATE sa_capacite SET utilises=(SELECT count(*) FROM sa_messages WHERE file=? AND etat IN ('attente','actif','incertain')) WHERE nom=?", q.Nom, q.Nom); e != nil {
			return e
		}
	}
	return nil
}

// Seuls les noms contrôlés par le lecteur SiAlors entrent dans la requête.
// Les valeurs, y compris limites, clés et recherches, sont toujours liées.
func table(n string) string   { return `"metier_` + n + `"` }
func colonne(n string) string { return `"c_` + n + `"` }
func definition(c programme.Champ) string {
	base := programme.TypeColonne(c.Type)
	typ := map[string]string{"texte": "TEXT", "entier": "BIGINT", "décimal": "BIGINT", "date": "BIGINT", "durée": "BIGINT", "booléen": "BOOLEAN"}[base]
	if base == c.Type && programme.Temporel(base) {
		return colonne(c.Nom) + " " + typ + " NOT NULL"
	}
	if base == c.Type {
		def := map[string]string{"texte": "''", "entier": "0", "décimal": "0", "booléen": "FALSE"}[base]
		typ += " NOT NULL DEFAULT " + def
	}
	return colonne(c.Nom) + " " + typ
}

// Les deux pilotes stockent des millionièmes signés. Les options absentes
// deviennent SQL NULL et restent distinctes du nombre zéro.
func valeurSQL(c programme.Champ, v any) (any, error) {
	t := programme.TypeColonne(c.Type)
	if v == nil && t != c.Type {
		return nil, nil
	}
	if programme.Temporel(t) {
		s, ok := v.(string)
		if !ok {
			return nil, ErrEntree
		}
		n, ok := moteur.LireTemps(t, s)
		if !ok {
			return nil, ErrEntree
		}
		return n, nil
	}
	if t == "décimal" {
		n, ok := v.(json.Number)
		if !ok {
			return nil, ErrEntree
		}
		x, ok := moteur.DecimalExact(n.String())
		if !ok {
			return nil, ErrEntree
		}
		return x, nil
	}
	return v, nil
}

type schema struct {
	Champs []programme.Champ
	Cle    string
	Privee bool
}

func (t *transaction) migrer(tab *programme.Table) error {
	n := table(tab.Nom)
	var modele string
	var ancien schema
	e := t.une("SELECT modele FROM sa_meta WHERE nom=?", tab.Nom).Scan(&modele)
	initial := errors.Is(e, sql.ErrNoRows)
	if initial {
		defs := []string{"titulaire TEXT NOT NULL"}
		for _, ch := range tab.Champs {
			defs = append(defs, definition(ch))
		}
		defs = append(defs, "PRIMARY KEY(titulaire,"+colonne(tab.Cle)+")")
		if _, e = t.exec("CREATE TABLE " + n + " (" + strings.Join(defs, ",") + ")"); e != nil {
			return e
		}
	} else {
		if e != nil {
			return e
		}
		if json.Unmarshal([]byte(modele), &ancien) != nil || ancien.Cle != tab.Cle || ancien.Privee != tab.Privee || len(ancien.Champs) > len(tab.Champs) || !slices.Equal(ancien.Champs, tab.Champs[:len(ancien.Champs)]) {
			return fmt.Errorf("migration incompatible de %s, restaurez la déclaration précédente", tab.Nom)
		}
		for _, ch := range tab.Champs[len(ancien.Champs):] {
			if programme.Temporel(programme.TypeColonne(ch.Type)) || t.b.migration != "" {
				return fmt.Errorf("migration explicite requise sur %s, commencez par migration projet plan --base %s", tab.Nom, t.b.p.Service.Base)
			}
			if _, e := t.exec("ALTER TABLE " + n + " ADD COLUMN " + definition(ch)); e != nil {
				return e
			}
		}
	}
	if e := t.indexer(tab); e != nil {
		return e
	}
	if _, e := t.exec("INSERT INTO sa_meta(nom,modele) VALUES(?,?) ON CONFLICT(nom) DO UPDATE SET modele=excluded.modele", tab.Nom, serial(schema{tab.Champs, tab.Cle, tab.Privee})); e != nil {
		return e
	}
	if initial {
		for _, obj := range tab.Initial {
			if _, e := t.donnees(tab, "creer", "", []any{obj}); e != nil {
				return e
			}
		}
	}
	return nil
}
func (t *transaction) donnees(tab *programme.Table, operation, acteur string, args []any) (any, error) {
	if tab.Privee && acteur == "" {
		return nil, ErrRefus
	}
	if !tab.Privee {
		acteur = ""
	}
	n := table(tab.Nom)
	key := colonne(tab.Cle)
	names := make([]string, len(tab.Champs))
	for j, c := range tab.Champs {
		names[j] = colonne(c.Nom)
	}
	switch operation {
	case "creer", "modifier", "supprimer":
		var req string
		var vals []any
		if operation == "supprimer" {
			req = "DELETE FROM " + n + " WHERE titulaire=? AND " + key + "=?"
			vals = []any{acteur, args[0]}
		} else {
			row := args[0].(map[string]any)
			if row[tab.Cle] == "" {
				return nil, ErrEntree
			}
			var affect []string
			for j, c := range tab.Champs {
				v, err := valeurSQL(c, row[c.Nom])
				if err != nil {
					return nil, err
				}
				vals = append(vals, v)
				affect = append(affect, names[j]+"=?")
			}
			vals = append(vals, acteur)
			if operation == "creer" {
				req = "INSERT INTO " + n + "(" + strings.Join(names, ",") + ",titulaire) VALUES(" + strings.Repeat("?,", len(names)) + "?) ON CONFLICT DO NOTHING"
			} else {
				req = "UPDATE " + n + " SET " + strings.Join(affect, ",") + " WHERE titulaire=? AND " + key + "=?"
				vals = append(vals, row[tab.Cle])
			}
		}
		r, e := t.exec(req, vals...)
		if e != nil {
			return false, e
		}
		cnt, e := r.RowsAffected()
		if e != nil {
			return false, e
		}
		if cnt != 1 {
			return false, ErrConflit
		}
		return true, nil
	case "compter":
		var count int64
		e := t.une("SELECT COUNT(*) FROM "+n+" WHERE titulaire=?", acteur).Scan(&count)
		return count, e
	case "lire", "lister", "chercher", "apres", "entre":
		req := "SELECT " + strings.Join(names, ",") + " FROM " + n + " WHERE titulaire=?"
		vals := []any{acteur}
		if operation == "lire" {
			req += " AND " + key + "=?"
			vals = append(vals, args[0])
			if t.b.pg {
				req += " FOR UPDATE"
			}
		} else {
			if operation == "apres" {
				req += " AND " + key + ">?"
				vals = append(vals, args[0])
				args = []any{args[1], int64(0)}
			}
			if operation == "chercher" || operation == "entre" {
				nom := args[0].(string)
				j := slices.IndexFunc(tab.Champs, func(c programme.Champ) bool { return c.Nom == nom })
				if j < 0 {
					return nil, ErrEntree
				}
				v, err := valeurSQL(tab.Champs[j], args[1])
				if err != nil {
					return nil, err
				}
				col := names[j]
				if operation == "entre" {
					fin, err := valeurSQL(tab.Champs[j], args[2])
					if err != nil {
						return nil, err
					}
					lo, ok := v.(int64)
					hi, ok2 := fin.(int64)
					if !ok || !ok2 || lo > hi {
						return nil, ErrEntree
					}
					req += " AND " + col + " BETWEEN ? AND ?"
					vals = append(vals, lo, hi)
					args = args[3:]
				} else {
					req += " AND " + col + "=?"
					vals = append(vals, v)
					args = args[2:]
				}
			}
			lim, pos := args[0].(int64), args[1].(int64)
			if lim < 1 || lim > 200 || pos < 0 || pos > 1000000 {
				return nil, ErrEntree
			}
			req += " ORDER BY " + key + " LIMIT ? OFFSET ?"
			vals = append(vals, lim, pos)
		}
		return t.resultats(tab, nil, operation == "lire", req, vals)
	case "filtrer":
		return t.filtrer(tab, acteur, args)
	case "joindre":
		return t.joindre(tab, acteur, args)
	}
	return nil, ErrRefus
}

func (b *Base) Agir(ctx context.Context, ac *programme.Action, compte, role, cle string, entree map[string]any) (string, error) {
	return b.agir(ctx, ac, compte, role, cle, entree, nil)
}

func (b *Base) agir(ctx context.Context, ac *programme.Action, compte, role, cle string, entree map[string]any, demande *demandeRelais) (string, error) {
	if ac == nil || ac != b.p.Service.Actions[ac.Nom] || (b.relais == nil) != (demande == nil) {
		return "", ErrRefus
	}
	if demande == nil && ac.Role != "public" && (compte == "" || role != ac.Role) {
		return "", ErrRefus
	}
	if ac.Ecriture() && !identifiant(cle) {
		return "", ErrEntree
	}
	t, e := b.debut(ctx)
	if e != nil {
		return "", e
	}
	defer t.Rollback()
	revision := b.revision
	if demande != nil {
		if e = t.autoriser(demande); e != nil {
			return "", e
		}
		if demande.role != ac.Role {
			return "", ErrRefus
		}
		compte, revision = demande.compte, demande.revision
	}
	scope := []string{compte, ac.Chemin, cle}
	// Maintenir les reçus des routes POST de la série 1.0.
	if ac.Ecriture() && (ac.Methode != "POST" || ac.Parametre() != "") {
		scope = append(scope, ac.Methode)
		if k := ac.Parametre(); k != "" {
			id, ok := entree[k].(string)
			if !ok || !identifiant(id) {
				return "", ErrEntree
			}
			scope = append(scope, id)
		}
	}
	uid := hash(serial(scope))
	contenu := hash(serial(entree))
	nb := 0
	if ac.Ecriture() {
		if demande != nil {
			if e = t.reserverRecu(demande, uid); e != nil {
				return "", e
			}
		}
		var old, reponse string
		e = t.une("SELECT contenu,reponse FROM sa_requetes WHERE cle=?", uid).Scan(&old, &reponse)
		if e == nil {
			if old != contenu {
				return "", ErrConflit
			}
			return reponse, nil
		}
		if !errors.Is(e, sql.ErrNoRows) {
			return "", e
		}
	}
	var errEffet error
	effet := func(n string, v []any) (res any, err error) {
		defer func() {
			if err != nil {
				errEffet = err
			}
		}()
		switch n {
		case "consigner":
			if !ac.Ecriture() || ac.Role == "public" || compte == "" || len(v) != 1 {
				return nil, ErrRefus
			}
			preuve, ok := v[0].(programme.Consignation)
			if !ok {
				return nil, ErrRefus
			}
			return true, t.consigner(compte, preuve, time.Now().UTC())
		case "identifiant":
			if demande != nil {
				if demande.suivi == "" {
					return nil, ErrRefus
				}
				return demande.suivi, nil
			}
			return uid[:32], nil
		case "version_droits":
			return revision, nil
		case "habilite":
			nom, role := v[0].(string), v[1].(string)
			if demande != nil {
				var ok bool
				err = t.une("SELECT COALESCE(roles->>CAST(? AS text)=?,false) FROM sa_droits", nom, role).Scan(&ok)
				return ok, err
			}
			return nom != "" && role != "" && b.roles[nom] == role, nil
		case "compte":
			return compte, nil
		}
		nom, op, _ := strings.Cut(n, ".")
		if q := b.p.Service.Files[nom]; q != nil {
			if !ac.Ecriture() || op != "envoyer" {
				return nil, ErrRefus
			}
			nb++
			if demande != nil {
				return true, t.deposerSuivi(q, demande, nb, v[0])
			}
			return true, t.deposer(q, uid+"-"+strconv.Itoa(nb), v[0])
		}
		if tab := b.p.Service.Tables[nom]; tab != nil {
			if b.migration != "" && (op == "creer" || op == "modifier" || op == "supprimer") {
				return t.ecrireSousMigration(tab, op, compte, v, uid)
			}
			return t.donnees(tab, op, compte, v)
		}
		return nil, ErrRefus
	}
	args := []any{}
	if ac.Entree != "" {
		args = append(args, entree)
	} else if len(entree) != 0 {
		return "", ErrEntree
	}
	r, e := b.p.Invoquer(ac.Nom, programme.Options{Contexte: ctx, Effet: effet}, args...)
	if errEffet != nil {
		return "", errEffet
	}
	if e != nil {
		if refus, ok := e.(programme.Refus); ok {
			return "", errors.Join(ErrConflit, refus)
		}
		if strings.Contains(e.Error(), "vérification échouée") {
			return "", ErrConflit
		}
		return "", ErrEntree
	}
	rep := serial(r)
	if len(rep) > 1<<20 {
		return "", ErrEntree
	}
	if ac.Ecriture() {
		if _, e = t.exec("INSERT INTO sa_requetes(cle,contenu,reponse) VALUES(?,?,?)", uid, contenu, rep); e != nil {
			return "", e
		}
	}
	if e = t.Commit(); e != nil {
		return "", e
	}
	return rep, nil
}
func (b *Base) Sauvegarder(ctx context.Context, nom string) error {
	if b.pg {
		return fmt.Errorf("utilisez la sauvegarde du serveur PostgreSQL")
	}
	if _, e := os.Lstat(nom); !os.IsNotExist(e) {
		return fmt.Errorf("destination déjà présente")
	}
	dir, e := os.MkdirTemp(filepath.Dir(nom), ".copie-")
	if e != nil {
		return e
	}
	defer os.RemoveAll(dir)
	cible := filepath.Join(dir, "base.db")
	if _, e = b.db.ExecContext(ctx, "VACUUM INTO ?", cible); e != nil {
		return e
	}
	if e = os.Chmod(cible, 0600); e != nil {
		return e
	}
	return os.Link(cible, nom)
}
func delai(ctx context.Context) (context.Context, context.CancelFunc) {
	return context.WithTimeout(ctx, 8*time.Second)
}
