package services

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"sialors/programme"
	"strconv"
	"strings"

	"github.com/lib/pq"
)

// Les échéances se comparent exclusivement sur le serveur PostgreSQL.
// clock_timestamp avance aussi pendant l'attente d'un verrou.
const horlogePG = "(floor(extract(epoch FROM clock_timestamp())*1000)::bigint)"

type Administration struct {
	Apres      int64
	Operation  string
	Hotes      []string
	Comptes    []Compte
	Suivi      string
	Rang       int
	Generation int64
}

// Administrer n'est jamais exposé en HTTP. Le rôle de la base possède le
// schéma. Il doit être distinct des rôles affectés aux hôtes applicatifs.
func Administrer(ctx context.Context, p *programme.Programme, dsn string, cmd Administration) (any, error) {
	b, _, e := baseRelais(p, dsn)
	if e != nil {
		return nil, e
	}
	defer b.Fermer()
	t, e := b.debut(ctx)
	if e != nil {
		return nil, errStockage
	}
	defer t.Rollback()
	if e = t.verifierConnexion(); e != nil {
		return nil, e
	}
	if cmd.Operation == "initialiser" {
		if e = t.installer(cmd.Hotes); e != nil {
			return nil, errInstallation
		}
	} else {
		var ok bool
		e = t.une("SELECT programme=? AND proprietaire=current_user FROM sa_droits", p.EmpreinteService()).Scan(&ok)
		if e != nil || !ok {
			return nil, errInstallation
		}
	}
	switch cmd.Operation {
	case "initialiser", "droits":
		if e = t.remplacerDroits(cmd.Comptes); e != nil {
			return nil, errInstallation
		}
	case "etat":
		r, err := t.etatRelais()
		if err != nil {
			return nil, errStockage
		}
		return r, nil
	case "incidents":
		r, err := t.incidentsRelais(cmd.Apres)
		if err != nil {
			return nil, errStockage
		}
		return r, nil
	case "confirmer", "reprendre", "classer":
		if e = t.rapprocherLivraison(cmd); e != nil {
			if errors.Is(e, ErrEntree) || errors.Is(e, ErrConflit) || errors.Is(e, ErrAbsent) || errors.Is(e, ErrPlein) {
				return nil, e
			}
			return nil, errStockage
		}
	default:
		return nil, ErrEntree
	}
	if t.Commit() != nil {
		return nil, errStockage
	}
	return map[string]any{"operation": cmd.Operation, "valide": true}, nil
}

func (t *transaction) installer(hotes []string) error {
	if len(hotes) < 2 || len(hotes) > 16 {
		return ErrEntree
	}
	var ok bool
	// Même verrou que le mode historique pour exclure une ouverture
	// concurrente. Ensuite le schéma dédié empêche de confondre les modes.
	if e := t.une("SELECT pg_try_advisory_xact_lock(77150991)").Scan(&ok); e != nil || !ok {
		return ErrConflit
	}
	if e := t.une(`SELECT to_regnamespace('sialors_relais') IS NULL AND
        NOT EXISTS(SELECT 1 FROM pg_class WHERE relname='sa_meta')
        AND NOT (SELECT rolsuper FROM pg_roles WHERE rolname=current_user)`).Scan(&ok); e != nil || !ok {
		return ErrConflit
	}
	if _, e := t.exec("CREATE SCHEMA sialors_relais"); e != nil {
		return e
	}
	if e := t.preparerRelais(); e != nil {
		return e
	}
	vus := map[string]bool{}
	for _, h := range hotes {
		if !nomHote.MatchString(h) || vus[h] || h == "public" || strings.HasPrefix(h, "pg_") {
			return ErrEntree
		}
		vus[h] = true
		e := t.une(`SELECT rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
            AND NOT has_database_privilege(rolname,current_database(),'CREATE')
            AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid)
            FROM pg_roles r WHERE rolname=? AND rolname<>current_user`, h).Scan(&ok)
		if e != nil || !ok {
			return ErrRefus
		}
		// FOR SHARE nécessite un droit UPDATE sur au moins une colonne.
		// La seule colonne modifiable de sa_droits n'a aucune valeur métier.
		droits := []string{
			"USAGE ON SCHEMA sialors_relais",
			"SELECT,UPDATE(verrou) ON sa_droits",
			"SELECT,INSERT ON sa_suivi,sa_requetes,sa_passages",
			"SELECT,INSERT,UPDATE ON sa_messages",
			"SELECT,UPDATE(utilises) ON sa_capacite",
			"USAGE ON ALL SEQUENCES IN SCHEMA sialors_relais",
		}
		for _, n := range t.tablesTriees() {
			droits = append(droits, "SELECT,INSERT,UPDATE,DELETE ON "+table(n))
		}
		for _, d := range droits {
			if _, e = t.exec("GRANT " + d + " TO " + pq.QuoteIdentifier(h)); e != nil {
				return e
			}
		}
	}
	return nil
}

func (t *transaction) preparerRelais() error {
	if e := t.preparerSchema(); e != nil {
		return e
	}
	for _, requete := range []string{
		`CREATE TABLE sa_droits (unique_ligne boolean PRIMARY KEY DEFAULT true CHECK(unique_ligne), programme text NOT NULL,
            proprietaire name NOT NULL, revision text NOT NULL, comptes jsonb NOT NULL, roles jsonb NOT NULL,
            verrou boolean NOT NULL DEFAULT false)`,
		`CREATE TABLE sa_suivi (suivi text PRIMARY KEY,cle text NOT NULL UNIQUE,
            titulaire text NOT NULL,role text NOT NULL,revision text NOT NULL,
            depot bigint NOT NULL DEFAULT ` + horlogePG + `,origine name NOT NULL DEFAULT current_user)`,
		`ALTER TABLE sa_capacite ADD CHECK(utilises>=0)`,
		`ALTER TABLE sa_messages ADD FOREIGN KEY(file) REFERENCES sa_capacite(nom), ADD suivi text NOT NULL REFERENCES sa_suivi(suivi),
            ADD rang int NOT NULL CHECK(rang>0), ADD generation bigint NOT NULL DEFAULT 0,
            ADD hote text NOT NULL DEFAULT '', ADD bail bigint NOT NULL DEFAULT 0,
            ADD engagement bigint NOT NULL DEFAULT 0, ADD contact boolean NOT NULL DEFAULT false, ADD fin bigint NOT NULL DEFAULT 0,
            ADD reprises int NOT NULL DEFAULT 0, ADD UNIQUE(suivi,rang)`,
		`CREATE INDEX sa_a_servir ON sa_messages(file,seq) WHERE etat IN ('attente','actif')`,
		`CREATE INDEX sa_en_cours ON sa_messages(file,groupe,seq) WHERE etat IN ('attente','actif','incertain','incident')`,
		`CREATE TABLE sa_passages (numero bigserial PRIMARY KEY, message bigint NOT NULL REFERENCES sa_messages(seq),
            generation bigint NOT NULL, evenement text NOT NULL, instant bigint NOT NULL DEFAULT ` + horlogePG + `, hote name NOT NULL DEFAULT current_user)`,
		`CREATE INDEX sa_par_message ON sa_passages(message,numero)`,
	} {
		if _, e := t.exec(requete); e != nil {
			return e
		}
	}
	if _, e := t.exec(`INSERT INTO sa_droits(programme,proprietaire,revision,comptes,roles) VALUES(?,current_user,'','{}','{}')`, t.b.p.EmpreinteService()); e != nil {
		return e
	}
	return nil
}

func (t *transaction) remplacerDroits(cs []Compte) error {
	if cs == nil {
		return ErrEntree
	}
	// [] retire aussi le dernier compte. Aucun jeton en clair dans la base.
	if len(cs) > 0 {
		if _, e := Comptes(serial(cs)); e != nil {
			return ErrEntree
		}
	}
	comptes := map[string]Compte{}
	roles := map[string]string{}
	for _, c := range cs {
		if !identifiant(c.Role) {
			return ErrEntree
		}
		cle := hash(c.Jeton)
		c.Jeton = ""
		comptes[cle] = c
		roles[c.Nom] = c.Role
	}
	r, e := t.exec("UPDATE sa_droits SET revision=?,comptes=?::jsonb,roles=?::jsonb WHERE proprietaire=current_user",
		rand.Text(), serial(comptes), serial(roles))
	if e != nil {
		return e
	}
	return uneModification(r)
}

type demandeRelais struct {
	acces, compte, role, revision, suivi string
}

func (t *transaction) autoriser(d *demandeRelais) error {
	if d.acces == "" {
		return ErrRefus
	}
	var c []byte
	// Le retrait attend les opérations déjà autorisées. L'appel suivant
	// relit la nouvelle version même si la connexion HTTP est réutilisée.
	e := t.une(`SELECT revision,comptes->CAST(? AS text) FROM sa_droits WHERE programme=? FOR SHARE`,
		d.acces, t.b.p.EmpreinteService()).Scan(&d.revision, &c)
	if e != nil {
		return e
	}
	var compte Compte
	if len(c) == 0 || json.Unmarshal(c, &compte) != nil || compte.Nom == "" {
		return ErrRefus
	}
	d.compte, d.role = compte.Nom, compte.Role
	return nil
}

func (t *transaction) reserverRecu(d *demandeRelais, uid string) error {
	// La contrainte unique fait attendre le concurrent jusqu'au COMMIT ou
	// au ROLLBACK. Une nouvelle instruction lit ensuite le reçu validé.
	d.suivi = rand.Text()
	r, e := t.exec(`INSERT INTO sa_suivi(suivi,cle,titulaire,role,revision)
        VALUES(?,?,?,?,?) ON CONFLICT(cle) DO NOTHING`, d.suivi, uid, hash(d.compte), d.role, d.revision)
	if e != nil {
		return e
	}
	n, e := r.RowsAffected()
	if e != nil || n == 1 {
		return e
	}
	e = t.une(`SELECT s.suivi FROM sa_suivi s JOIN sa_requetes r USING(cle)
        WHERE s.cle=? AND s.titulaire=? AND s.role=?`, uid, hash(d.compte), d.role).Scan(&d.suivi)
	if errors.Is(e, sql.ErrNoRows) {
		return ErrConflit
	}
	return e
}

func uneModification(r sql.Result) error {
	n, e := r.RowsAffected()
	if e != nil {
		return e
	}
	if n != 1 {
		return ErrConflit
	}
	return nil
}

func (t *transaction) deposerSuivi(q *programme.File, d *demandeRelais, rang int, v any) error {
	corps := serial(v)
	if len(corps) > 65536 || d.suivi == "" {
		return ErrEntree
	}
	groupe := ""
	if q.Ordre != "" {
		valeur := serial(v.(map[string]any)[q.Ordre])
		if len(valeur) > 256 {
			return ErrEntree
		}
		groupe = hash(serial([]string{d.compte, valeur}))
	}
	r, e := t.exec("UPDATE sa_capacite SET utilises=utilises+1 WHERE nom=? AND utilises<?", q.Nom, q.Limite)
	if e != nil {
		return e
	}
	if e = uneModification(r); e != nil {
		return ErrPlein
	}
	// Le destinataire ne reçoit ni la clé choisie par le client ni le
	// titulaire. Le rang est stable si une action dépose plusieurs messages.
	cle := d.suivi + "-" + strconv.Itoa(rang)
	_, e = t.exec(`INSERT INTO sa_messages(file,cle,corps,groupe,etat,suivi,rang)
          VALUES(?,?,?,?,'attente',?,?)`, q.Nom, cle, corps, groupe, d.suivi, rang)
	return e
}
