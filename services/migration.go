package services

import (
	"context"
	"encoding/json"
	"fmt"
	"sialors/programme"
	"strings"
)

// Une mutation, son identifiant de requête, son reçu et les messages
// éventuels sont validés ensemble. Ne rien ajouter lors d'un rejeu.
func (t *transaction) ecrireSousMigration(tab *programme.Table, op, compte string, args []any, uid string) (any, error) {
	var ligne, avant map[string]any
	if op == "modifier" || op == "supprimer" {
		cle := args[0]
		if op == "modifier" {
			cle = args[0].(map[string]any)[tab.Cle]
		}
		v, e := t.donnees(tab, "lire", compte, []any{cle})
		if e != nil {
			return nil, e
		}
		avant = v.(map[string]any)
	}
	if op == "supprimer" {
		ligne = avant
	} else {
		ligne = args[0].(map[string]any)
	}
	v, e := t.donnees(tab, op, compte, args)
	if e != nil {
		return nil, e
	}
	if !tab.Privee {
		compte = ""
	}
	_, e = t.exec("INSERT INTO sa_ecritures(lot,requete,operation,ressource,titulaire,cle,contenu,avant) VALUES(?,?,?,?,?,?,?,?)",
		t.b.migration, uid, op, tab.Nom, compte, ligne[tab.Cle], serial(ligne), serial(avant))
	if e != nil {
		return nil, e
	}
	// Le compteur indépendant signale une ligne manquante avant le retour.
	r, e := t.exec("UPDATE sa_migrations SET ecritures=ecritures+1 WHERE lot=? AND etat=?", t.b.migration, "appliqué")
	if e != nil {
		return nil, e
	}
	if n, e := r.RowsAffected(); e != nil || n != 1 {
		return nil, fmt.Errorf("lot de migration inactif")
	}
	return v, nil
}

type RapportMigration struct {
	Etat      string        `json:"etat"`
	Plan      PlanMigration `json:"plan"`
	Lot       string        `json:"lot,omitempty"`
	Nouveau   bool          `json:"nouveau"`
	Actuel    EtatDonnees   `json:"actuel,omitempty"`
	Ecritures int64         `json:"ecritures"`
	Requetes  int64         `json:"requetes"`
	AExaminer int64         `json:"aExaminer"`
	Details   []Ecriture    `json:"details,omitempty"`
	Suite     int64         `json:"suite,omitempty"`
}
type Ecriture struct {
	Sequence  int64           `json:"sequence"`
	Operation string          `json:"operation"`
	Table     string          `json:"table"`
	Titulaire string          `json:"titulaire"`
	Cle       string          `json:"cle"`
	Ligne     json.RawMessage `json:"ligne"`
	Avant     json.RawMessage `json:"avant,omitempty"`
	Requete   string          `json:"requete"`
	Recu      json.RawMessage `json:"recu"`
}

func (t *transaction) journalEvolutions() error {
	seq := "INTEGER PRIMARY KEY AUTOINCREMENT"
	if t.b.pg {
		seq = "BIGSERIAL PRIMARY KEY"
	}
	for _, req := range []string{
		"CREATE TABLE IF NOT EXISTS sa_migrations(numero BIGINT NOT NULL UNIQUE, lot TEXT PRIMARY KEY, etat TEXT NOT NULL, plan TEXT NOT NULL, bilan TEXT NOT NULL, ecritures BIGINT NOT NULL DEFAULT 0)",
		"CREATE TABLE IF NOT EXISTS sa_ecritures(seq " + seq + ",lot TEXT NOT NULL,requete TEXT NOT NULL, operation TEXT NOT NULL,ressource TEXT NOT NULL,titulaire TEXT NOT NULL,cle TEXT NOT NULL,contenu TEXT NOT NULL,avant TEXT NOT NULL)",
		"CREATE INDEX IF NOT EXISTS sa_lot_ecritures ON sa_ecritures(lot,seq)",
	} {
		if _, e := t.exec(req); e != nil {
			return e
		}
	}
	return nil
}
func (t *transaction) signaler(x Extension, s schema) error {
	r, e := t.exec("UPDATE sa_meta SET modele=? WHERE nom=?", serial(s), x.Table)
	if e != nil {
		return e
	}
	if n, e := r.RowsAffected(); e != nil || n != 1 {
		return fmt.Errorf("table de migration disparue")
	}
	return nil
}

// Les points d'arrêt sont injectés seulement par les essais du paquet.
// Un processus interrompu avant Commit ne laisse aucune demi-migration.
type etapeMigration func(string) error

func (t *transaction) appliquer(r *RapportMigration, etape etapeMigration) error {
	if e := t.journalEvolutions(); e != nil {
		return e
	}
	p := r.Plan
	modeles := t.modeles(p, true)
	for _, x := range p.Extensions {
		for _, c := range x.Ajouter {
			if _, e := t.exec("ALTER TABLE " + table(x.Table) + " ADD COLUMN " + definition(c)); e != nil {
				return e
			}
			if e := etape("ajout." + x.Table + "." + c.Nom); e != nil {
				return e
			}
		}
		if e := t.indexer(t.b.p.Service.Tables[x.Table]); e != nil {
			return e
		}
		if e := t.signaler(x, modeles[x.Table]); e != nil {
			return e
		}
	}
	if e := etape("schema"); e != nil {
		return e
	}
	if e := t.verifierInventaire(p, true, false, p.Origine); e != nil {
		return e
	}
	r.Etat = "appliqué"
	_, e := t.exec("INSERT INTO sa_migrations(numero,lot,etat,plan,bilan) VALUES(?,?,?,?,?)", p.Numero, r.Lot, r.Etat, serial(p), "")
	return e
}
func archiveMigration(lot, nom string) string { return "sa_conservation_" + hash(lot + "." + nom)[:32] }
func valeursAjoutees(x Extension) string {
	var clauses []string
	for _, c := range x.Ajouter {
		clauses = append(clauses, colonne(c.Nom)+" IS NOT NULL")
	}
	return strings.Join(clauses, " OR ")
}

// Le retour remet l'ancien schéma sur les lignes ACTUELLES. La copie
// initiale n'écrase jamais les écritures arrivées depuis le changement.
func (t *transaction) retourner(r *RapportMigration, etape etapeMigration) error {
	p := r.Plan
	avant, apres := t.modeles(p, false), t.modeles(p, true)
	aGarder, e := t.inventaire(avant)
	if e != nil {
		return e
	}
	for _, x := range p.Extensions {
		n := table(x.Table)
		arch := archiveMigration(r.Lot, x.Table)
		// Conserver la ligne complète, y compris la clé et le titulaire, avant
		// toute projection. Aucune valeur archivée n'est réinjectée automatiquement.
		s := apres[x.Table]
		defs := []string{"titulaire TEXT NOT NULL"}
		for _, c := range s.Champs {
			defs = append(defs, definition(c))
		}
		defs = append(defs, "PRIMARY KEY(titulaire,"+colonne(s.Cle)+")")
		if _, e = t.exec("CREATE TABLE " + arch + " (" + strings.Join(defs, ",") + ")"); e != nil {
			return e
		}
		if _, e = t.exec("INSERT INTO " + arch + " SELECT * FROM " + n); e != nil {
			return e
		}
		controle, e := t.contenuTable(arch, s)
		if e != nil {
			return e
		}
		if controle != r.Actuel["metier_"+x.Table] {
			return fmt.Errorf("conservation incomplète, retour annulé")
		}
		if e = etape("conservation." + x.Table); e != nil {
			return e
		}
		for j := len(x.Ajouter) - 1; j >= 0; j-- {
			c := x.Ajouter[j]
			if _, e = t.exec("DROP INDEX IF EXISTS " + nomIndex(x.Table, c.Nom)); e != nil {
				return e
			}
			if _, e = t.exec("ALTER TABLE " + n + " DROP COLUMN " + colonne(c.Nom)); e != nil {
				return e
			}
			if e = etape("retrait." + x.Table + "." + c.Nom); e != nil {
				return e
			}
		}
		if e = t.signaler(x, avant[x.Table]); e != nil {
			return e
		}
	}
	if e = t.verifierInventaire(p, false, false, aGarder); e != nil {
		return e
	}
	r.Etat = "revenu"
	if _, e = t.exec("UPDATE sa_migrations SET etat=?, bilan=? WHERE lot=?", r.Etat, serial(r.Actuel), r.Lot); e != nil {
		return e
	}
	return nil
}

func (t *transaction) rapprocher(r *RapportMigration) error {
	var sans int64
	if e := t.une("SELECT count(*),count(DISTINCT e.requete),count(*)-count(q.cle) FROM sa_ecritures e LEFT JOIN sa_requetes q ON e.requete=q.cle WHERE e.lot=?", r.Lot).Scan(&r.Ecritures, &r.Requetes, &sans); e != nil {
		return e
	}
	var attendues int64
	if e := t.une("SELECT ecritures FROM sa_migrations WHERE lot=?", r.Lot).Scan(&attendues); e != nil {
		return e
	}
	if attendues != r.Ecritures {
		return fmt.Errorf("écritures du lot incomplètes")
	}
	if sans != 0 {
		return fmt.Errorf("un reçu manque dans les écritures tardives")
	}
	var e error
	apres := t.modeles(r.Plan, true)
	if r.Etat == "appliqué" {
		r.Actuel, e = t.inventaire(apres)
		if e != nil {
			return e
		}
	} else {
		var bilan string
		if e = t.une("SELECT bilan FROM sa_migrations WHERE lot=?", r.Lot).Scan(&bilan); e != nil {
			return e
		}
		if json.Unmarshal([]byte(bilan), &r.Actuel) != nil || r.Actuel == nil {
			return fmt.Errorf("bilan de retour invalide")
		}
	}
	for _, x := range r.Plan.Extensions {
		n := table(x.Table)
		if r.Etat == "revenu" {
			n = archiveMigration(r.Lot, x.Table)
			copie, e := t.contenuTable(n, apres[x.Table])
			if e != nil {
				return e
			}
			if copie != r.Actuel["metier_"+x.Table] {
				return fmt.Errorf("copie conservée incohérente")
			}
		}
		var count int64
		if e = t.une("SELECT count(*) FROM " + n + " WHERE " + valeursAjoutees(x)).Scan(&count); e != nil {
			return e
		}
		r.AExaminer += count
	}
	return nil
}
func (t *transaction) detail(r *RapportMigration, apres int64) error {
	rows, e := t.lignes("SELECT e.seq,e.operation,e.ressource,e.titulaire,e.cle,e.contenu,e.avant,e.requete,q.reponse FROM sa_ecritures e JOIN sa_requetes q ON e.requete=q.cle WHERE e.lot=? AND e.seq>? ORDER BY e.seq LIMIT 51", r.Lot, apres)
	if e != nil {
		return e
	}
	defer rows.Close()
	total := 0
	for rows.Next() {
		var x Ecriture
		var ligne, avant, recu string
		if e = rows.Scan(&x.Sequence, &x.Operation, &x.Table, &x.Titulaire, &x.Cle, &ligne, &avant, &x.Requete, &recu); e != nil {
			return e
		}
		if len(r.Details) == 50 || total+len(ligne)+len(avant)+len(recu) > 1<<20 && len(r.Details) > 0 {
			r.Suite = r.Details[len(r.Details)-1].Sequence
			break
		}
		if !json.Valid([]byte(ligne)) || !json.Valid([]byte(avant)) || !json.Valid([]byte(recu)) {
			return fmt.Errorf("écriture ou reçu invalide")
		}
		total += len(ligne) + len(avant) + len(recu)
		if avant != "null" {
			x.Avant = json.RawMessage(avant)
		}
		x.Ligne = json.RawMessage(ligne)
		x.Recu = json.RawMessage(recu)
		r.Details = append(r.Details, x)
	}
	return rows.Err()
}

// Migrer ne démarre aucun serveur et ne consomme aucun événement.
// plan et essayer ne commettent jamais de transaction.
func Migrer(ctx context.Context, p *programme.Programme, dir, dsn, op, id string, apres int64) (RapportMigration, error) {
	return migrer(ctx, p, dir, dsn, op, id, apres, func(string) error { return nil })
}
func migrer(ctx context.Context, p *programme.Programme, dir, dsn, op, id string, apres int64, etape etapeMigration) (RapportMigration, error) {
	var r RapportMigration
	lecture := false
	switch op {
	case "plan", "essayer", "etat":
		if id != "" {
			return r, ErrEntree
		}
		lecture = op != "essayer"
	case "appliquer", "retour", "rapprocher", "relire":
		if len(id) != 64 {
			return r, fmt.Errorf("identifiant du lot d’essai attendu")
		}
		lecture = op == "rapprocher" || op == "relire"
	default:
		return r, ErrEntree
	}
	if apres < 0 || apres != 0 && op != "relire" {
		return r, ErrEntree
	}
	b, e := connecter(ctx, p, dir, dsn, true, lecture)
	if e != nil {
		return r, e
	}
	defer b.Fermer()
	t, e := b.debut(ctx)
	if e != nil {
		return r, e
	}
	defer t.Rollback()
	if b.pg {
		mode := "SET TRANSACTION ISOLATION LEVEL SERIALIZABLE"
		if lecture {
			mode += " READ ONLY"
		}
		if _, e = t.exec(mode); e != nil {
			return r, e
		}
	}
	precedent, etat, plan, e := t.dernierLot()
	if e != nil {
		return r, e
	}
	if op == "etat" {
		if precedent == "" {
			r.Etat = "initial"
			return r, nil
		}
		id = precedent
	}
	if op == "plan" || op == "essayer" || op == "appliquer" && id != precedent {
		r.Plan, e = t.planifier()
		if e != nil {
			return r, e
		}
		r.Etat = "prévu"
		if op == "plan" {
			return r, nil
		}
		r.Lot = r.Plan.identifiant()
		if op == "appliquer" && r.Lot != id {
			return r, fmt.Errorf("essai périmé, vérifiez le plan et rejouez l’essai")
		}
		if e = t.essai(r.Plan); e != nil {
			return r, e
		}
		if e = etape("copie"); e != nil {
			return r, e
		}
		r.Etat = "essayé"
		if op == "essayer" {
			return r, nil
		}
		if e = t.appliquer(&r, etape); e != nil {
			return r, e
		}
		if e = t.rapprocher(&r); e != nil {
			return r, e
		}
	} else {
		if id != precedent {
			if !lecture || precedent == "" {
				return r, fmt.Errorf("lot inconnu ou antérieur")
			}
			var doc string
			if e = t.une("SELECT plan,etat FROM sa_migrations WHERE lot=?", id).Scan(&doc, &etat); e != nil {
				return r, fmt.Errorf("lot inconnu")
			}
			if json.Unmarshal([]byte(doc), &plan) != nil || plan.identifiant() != id || etat != "revenu" {
				return r, fmt.Errorf("ancien lot incohérent")
			}
		}
		if e = t.verifierCible(plan); e != nil {
			return r, e
		}
		r.Lot, r.Plan, r.Etat = id, plan, etat
		if op == "appliquer" && etat != "appliqué" {
			return r, fmt.Errorf("lot déjà revenu, nouvel essai requis")
		}
		if e = t.rapprocher(&r); e != nil {
			return r, e
		}
		if op == "relire" {
			e = t.detail(&r, apres)
			return r, e
		}
		if op != "retour" || etat == "revenu" {
			return r, nil
		}
		if e = t.verifierInventaire(plan, true, true, r.Actuel); e != nil {
			return r, e
		}
		if e = t.retourner(&r, etape); e != nil {
			return r, e
		}
	}
	if e = etape("avant-validation"); e != nil {
		return r, e
	}
	if e = t.Commit(); e != nil {
		return r, e
	}
	r.Nouveau = true
	return r, etape("apres-validation")
}
