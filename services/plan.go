package services

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"maps"
	"sialors/programme"
	"slices"
	"strings"
)

// Les résumés publics de l'outil ne contiennent ni faits ni identifiants
// de titulaires. Le rapprochement détaillé exige une commande locale dédiée.
type ControleLignes struct {
	Nombre    int64  `json:"nombre"`
	Empreinte string `json:"empreinte"`
}
type EtatDonnees map[string]ControleLignes
type Extension struct {
	Table   string            `json:"table"`
	Avant   int               `json:"colonnesAvant"`
	Ajouter []programme.Champ `json:"ajouter"`
	Index   []string          `json:"index"`
}
type PlanMigration struct {
	Service    string      `json:"service"`
	Numero     int64       `json:"numero"`
	Cible      string      `json:"cible"`
	Extensions []Extension `json:"extensions"`
	Origine    EtatDonnees `json:"origine"`
}

func (p PlanMigration) identifiant() string   { return hash("essai-migration-1\n" + serial(p)) }
func (t *transaction) tablesTriees() []string { return slices.Sorted(maps.Keys(t.b.p.Service.Tables)) }
func (t *transaction) existe(nom string) (bool, error) {
	req := `SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name=?)`
	if t.b.pg {
		req = "SELECT to_regclass(?) IS NOT NULL"
	}
	var existe bool
	e := t.une(req, nom).Scan(&existe)
	return existe, e
}

func (t *transaction) schemaCourant() (map[string]schema, error) {
	r, e := t.lignes("SELECT nom,modele FROM sa_meta ORDER BY nom")
	if e != nil {
		return nil, e
	}
	defer r.Close()
	modele := map[string]schema{}
	for r.Next() {
		var n, s string
		var v schema
		if e = r.Scan(&n, &s); e != nil {
			return nil, e
		}
		if json.Unmarshal([]byte(s), &v) != nil || len(v.Champs) == 0 || v.Cle == "" {
			return nil, fmt.Errorf("métadonnées du schéma invalides")
		}
		modele[n] = v
	}
	return modele, r.Err()
}

func (t *transaction) dernierLot() (string, string, PlanMigration, error) {
	var id, etat, s string
	var plan PlanMigration
	ex, e := t.existe("sa_migrations")
	if e != nil || !ex {
		return "", "", plan, e
	}
	e = t.une("SELECT lot,etat,plan FROM sa_migrations ORDER BY numero DESC LIMIT 1").Scan(&id, &etat, &s)
	if e != nil {
		return "", "", plan, e
	}
	if json.Unmarshal([]byte(s), &plan) != nil || plan.identifiant() != id || plan.Numero < 1 || etat != "appliqué" && etat != "revenu" {
		return "", "", PlanMigration{}, fmt.Errorf("historique de migration incohérent")
	}
	return id, etat, plan, nil
}
func (t *transaction) controlerOuverture() error {
	id, etat, p, e := t.dernierLot()
	if e != nil {
		return e
	}
	schemas, e := t.schemaCourant()
	if e != nil {
		return e
	}
	for n := range schemas {
		if _, ok := t.b.p.Service.Tables[n]; !ok {
			return fmt.Errorf("suppression ou renommage de table interdit sans conservation explicite")
		}
	}
	if etat != "appliqué" {
		return nil
	}
	if e = t.verifierCible(p); e != nil {
		return e
	}
	if !maps.EqualFunc(schemas, t.modeles(p, true), identiqueSchema) {
		return fmt.Errorf("schéma incomplet lors de la reprise")
	}
	t.b.migration = id
	return nil
}
func identiqueSchema(a, b schema) bool {
	return a.Cle == b.Cle && a.Privee == b.Privee && slices.Equal(a.Champs, b.Champs)
}
func (t *transaction) modeles(p PlanMigration, apres bool) map[string]schema {
	m := map[string]schema{}
	for n, tab := range t.b.p.Service.Tables {
		m[n] = schema{tab.Champs, tab.Cle, tab.Privee}
	}
	if !apres {
		for _, ch := range p.Extensions {
			s := m[ch.Table]
			s.Champs = s.Champs[:ch.Avant]
			m[ch.Table] = s
		}
	}
	return m
}
func (t *transaction) verifierCible(p PlanMigration) error {
	s := t.b.p.Service
	if len(p.Extensions) == 0 || p.Service != s.Nom || p.Cible != hash(serial(s.Tables)) {
		return fmt.Errorf("ce plan appartient à un autre schéma de service")
	}
	dernier := ""
	for _, ch := range p.Extensions {
		tab := s.Tables[ch.Table]
		if ch.Table <= dernier || tab == nil || ch.Avant < 1 || ch.Avant >= len(tab.Champs) || !slices.Equal(tab.Champs[ch.Avant:], ch.Ajouter) || !slices.Equal(ch.Index, tab.Index) {
			return fmt.Errorf("extension incompatible")
		}
		for _, c := range ch.Ajouter {
			if !strings.HasPrefix(c.Type, "option(") || c.Nom == tab.Cle {
				return fmt.Errorf("seuls les ajouts facultatifs sont réversibles")
			}
		}
		dernier = ch.Table
	}
	return nil
}

// Lire progressivement dans un ordre total explicite. La représentation
// JSON de chaque ligne garde les entiers SQL exacts, sans passage par float64.
func (t *transaction) empreinte(req string) (ControleLignes, error) {
	var v ControleLignes
	rows, e := t.lignes(req)
	if e != nil {
		return v, e
	}
	defer rows.Close()
	cols, e := rows.Columns()
	if e != nil {
		return v, e
	}
	x, dest := make([]any, len(cols)), make([]any, len(cols))
	for j := range x {
		dest[j] = &x[j]
	}
	h := sha256.New()
	enc := json.NewEncoder(h)
	for rows.Next() {
		if e = rows.Scan(dest...); e != nil {
			return v, e
		}
		if e = enc.Encode(x); e != nil {
			return v, e
		}
		v.Nombre++
	}
	v.Empreinte = hex.EncodeToString(h.Sum(nil))
	return v, rows.Err()
}
func (t *transaction) contenuTable(n string, s schema) (ControleLignes, error) {
	return t.empreinte("SELECT titulaire," + colonnes(s.Champs, "") + " FROM " + n + " ORDER BY " + t.ordre("titulaire") + "," + t.ordre(colonne(s.Cle)))
}
func (t *transaction) inventaire(schemas map[string]schema) (EtatDonnees, error) {
	etat := EtatDonnees{}
	for _, spec := range []struct{ n, ordre string }{
		{"sa_requetes", t.ordre("cle")}, {"sa_messages", "seq"}, {"sa_capacite", t.ordre("nom")},
		{"sa_avis", t.ordre("service") + "," + t.ordre("titulaire") + "," + t.ordre("regle") + "," + t.ordre("reference")},
		{"sa_politiques", t.ordre("service") + "," + t.ordre("empreinte")},
	} {
		if spec.n == "sa_avis" || spec.n == "sa_politiques" {
			ok, e := t.existe(spec.n)
			if e != nil {
				return nil, e
			}
			if !ok {
				if t.b.p.ConsigneAvis() {
					return nil, fmt.Errorf("preuve absente dans la base source")
				}
				continue
			}
		}
		v, e := t.empreinte("SELECT * FROM " + spec.n + " ORDER BY " + spec.ordre)
		if e != nil {
			return nil, e
		}
		etat[spec.n] = v
	}
	for _, n := range t.tablesTriees() {
		v, e := t.contenuTable(table(n), schemas[n])
		if e != nil {
			return nil, e
		}
		etat["metier_"+n] = v
	}
	return etat, nil
}
func (t *transaction) planifier() (PlanMigration, error) {
	s := t.b.p.Service
	p := PlanMigration{Service: s.Nom, Cible: hash(serial(s.Tables))}
	_, etat, dernier, e := t.dernierLot()
	if e != nil {
		return p, e
	}
	if etat == "appliqué" {
		return p, fmt.Errorf("une migration est active, consultez son état avant de continuer")
	}
	p.Numero = dernier.Numero + 1
	schemas, e := t.schemaCourant()
	if e != nil {
		return p, e
	}
	if len(schemas) != len(s.Tables) {
		return p, fmt.Errorf("changement de tables sans conservation explicite refusé")
	}
	for _, n := range t.tablesTriees() {
		tab := s.Tables[n]
		avant, ok := schemas[n]
		k := len(avant.Champs)
		if !ok || avant.Cle != tab.Cle || avant.Privee != tab.Privee || k > len(tab.Champs) || !slices.Equal(avant.Champs, tab.Champs[:k]) {
			return p, fmt.Errorf("migration irréversible sur %s, préservez la clé, la visibilité, les noms, les types et l’ordre des champs", n)
		}
		if k < len(tab.Champs) {
			p.Extensions = append(p.Extensions, Extension{n, k, tab.Champs[k:], tab.Index})
		}
	}
	if len(p.Extensions) == 0 {
		return p, fmt.Errorf("aucune colonne à ajouter")
	}
	if e = t.verifierCible(p); e != nil {
		return p, e
	}
	p.Origine, e = t.inventaire(schemas)
	return p, e
}
func (t *transaction) essai(p PlanMigration) error {
	// L'essai s'exécute dans une transaction annulable et sur de véritables
	// copies temporaires dans le pilote choisi. La base du service reste intacte.
	avant := t.modeles(p, false)
	for j, x := range p.Extensions {
		origine := table(x.Table)
		copie := fmt.Sprintf("sa_essai_%d", j)
		s := avant[x.Table]
		defs := []string{"titulaire TEXT NOT NULL"}
		for _, c := range s.Champs {
			defs = append(defs, definition(c))
		}
		defs = append(defs, "PRIMARY KEY(titulaire,"+colonne(s.Cle)+")")
		if _, e := t.exec("CREATE TEMP TABLE " + copie + " (" + strings.Join(defs, ",") + ")"); e != nil {
			return e
		}
		if _, e := t.exec("INSERT INTO " + copie + " SELECT * FROM " + origine); e != nil {
			return e
		}
		for _, c := range x.Ajouter {
			if _, e := t.exec("ALTER TABLE " + copie + " ADD COLUMN " + definition(c)); e != nil {
				return e
			}
		}
		tab := t.b.p.Service.Tables[x.Table]
		for k, col := range x.Index {
			if _, e := t.exec(fmt.Sprintf("CREATE INDEX sa_essai_%d_%d ON %s(titulaire,%s,%s)", j, k, copie, colonne(col), t.ordre(colonne(tab.Cle)))); e != nil {
				return e
			}
		}
		v, e := t.contenuTable(copie, avant[x.Table])
		if e != nil {
			return e
		}
		if v != p.Origine["metier_"+x.Table] {
			return fmt.Errorf("copie différente de la source")
		}
	}
	return nil
}
func (t *transaction) verifierInventaire(p PlanMigration, apres, incluantAjouts bool, attendu EtatDonnees) error {
	actuel, e := t.schemaCourant()
	if e != nil {
		return e
	}
	if !maps.EqualFunc(actuel, t.modeles(p, apres), identiqueSchema) {
		return fmt.Errorf("état des colonnes inattendu")
	}
	donnees, e := t.inventaire(t.modeles(p, incluantAjouts))
	if e != nil {
		return e
	}
	if !maps.Equal(donnees, attendu) {
		return fmt.Errorf("lignes, reçus ou événements modifiés durant la migration")
	}
	return nil
}
