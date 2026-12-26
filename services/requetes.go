package services

import (
	"sialors/moteur"
	"sialors/programme"
	"slices"
	"strings"
)

// Une clé texte se trie comme les octets UTF-8, même si la base PostgreSQL
// utilise par défaut une autre collation que la machine SQLite.
func (t *transaction) ordre(cle string) string {
	if t.b.pg {
		return cle + ` COLLATE "C"`
	}
	return cle + " COLLATE BINARY"
}
func (t *transaction) indexer(tab *programme.Table) error {
	for _, champ := range tab.Index {
		cols := "titulaire," + colonne(champ)
		for _, c := range tab.Champs {
			if c.Nom == champ && programme.TypeColonne(c.Type) == "date" {
				cols += "," + t.ordre(colonne(tab.Cle))
			}
		}
		if _, e := t.exec("CREATE INDEX IF NOT EXISTS " + nomIndex(tab.Nom, champ) + " ON " + table(tab.Nom) + "(" + cols + ")"); e != nil {
			return e
		}
	}
	return nil
}
func nomIndex(tab, champ string) string { return "sa_" + hash(tab + "." + champ)[:24] }
func colonnes(champs []programme.Champ, prefixe string) string {
	v := make([]string, len(champs))
	for j, c := range champs {
		v[j] = prefixe + colonne(c.Nom)
	}
	return strings.Join(v, ",")
}

func (t *transaction) filtrer(tab *programme.Table, acteur string, a []any) (any, error) {
	if len(a) != 9 {
		return nil, ErrEntree
	}
	noms, ok := a[0].(string)
	if !ok {
		return nil, ErrEntree
	}
	date, montant, ok := strings.Cut(noms, ",")
	if !ok {
		return nil, ErrEntree
	}
	chercher := func(nom, typ string) bool {
		return slices.ContainsFunc(tab.Champs, func(c programme.Champ) bool { return c.Nom == nom && programme.TypeColonne(c.Type) == typ })
	}
	if !chercher(date, "date") || !chercher(montant, "décimal") {
		return nil, ErrEntree
	}
	var bornes [4]int64
	for j, typ := range []string{"date", "date", "décimal", "décimal"} {
		v, e := valeurSQL(programme.Champ{Type: typ}, a[j+1])
		n, ok := v.(int64)
		if e != nil || !ok {
			return nil, ErrEntree
		}
		bornes[j] = n
	}
	cle, ok1 := a[6].(string)
	limite, ok2 := a[7].(int64)
	inverse, ok3 := a[8].(bool)
	if !ok1 || !ok2 || !ok3 || bornes[0] > bornes[1] || bornes[2] > bornes[3] || limite < 1 || limite > 200 || (a[5] == nil) != (cle == "") {
		return nil, ErrEntree
	}
	sens, cmp := " ASC", ">"
	if inverse {
		sens, cmp = " DESC", "<"
	}
	jour, prix, code := colonne(date), colonne(montant), t.ordre(colonne(tab.Cle))
	req := "SELECT " + colonnes(tab.Champs, "") + " FROM " + table(tab.Nom) + " WHERE titulaire=? AND " + jour + " BETWEEN ? AND ? AND " + prix + " BETWEEN ? AND ?"
	vals := []any{acteur, bornes[0], bornes[1], bornes[2], bornes[3]}
	if cle != "" {
		v, e := valeurSQL(programme.Champ{Type: "date"}, a[5])
		if e != nil || v.(int64) < bornes[0] || v.(int64) > bornes[1] {
			return nil, ErrEntree
		}
		// Donner aussi la borne de recherche au pilote. SQLite peut sinon
		// partir du début de la période pour vérifier la paire date et clé.
		if inverse {
			vals[2] = v
		} else {
			vals[1] = v
		}
		req += " AND (" + jour + "," + code + ")" + cmp + "(?,?)"
		vals = append(vals, v, cle)
	}
	req += " ORDER BY " + jour + sens + "," + code + sens + " LIMIT ?"
	return t.resultats(tab, nil, false, req, append(vals, limite))
}

// La seule relation disponible est celle déclarée dans la table. Le
// titulaire est imposé des deux côtés, sans argument fourni par le client.
func (t *transaction) joindre(tab *programme.Table, acteur string, a []any) (any, error) {
	if len(a) != 3 || acteur == "" || !tab.Privee {
		return nil, ErrRefus
	}
	champ, ok := a[0].(string)
	apres, ok2 := a[1].(string)
	lim, ok3 := a[2].(int64)
	if !ok || !ok2 || !ok3 || lim < 1 || lim > 200 {
		return nil, ErrEntree
	}
	j := slices.IndexFunc(tab.Relations, func(r programme.Relation) bool { return r.Champ == champ })
	if j < 0 {
		return nil, ErrRefus
	}
	cible := t.b.p.Service.Tables[tab.Relations[j].Table]
	if cible == nil || !cible.Privee || cible == tab {
		return nil, ErrRefus
	}
	cle := t.ordre("s." + colonne(tab.Cle))
	req := "SELECT " + colonnes(tab.Champs, "s.") + "," + colonnes(cible.Champs, "c.") + " FROM " + table(tab.Nom) + " s JOIN " + table(cible.Nom) + " c ON c.titulaire=s.titulaire AND c." + colonne(cible.Cle) + "=s." + colonne(champ) + " WHERE s.titulaire=? AND " + cle + ">? ORDER BY " + cle + " LIMIT ?"
	return t.resultats(tab, cible, false, req, []any{acteur, apres, lim})
}

func selonColonne(c programme.Champ, v any) (any, error) {
	typ := programme.TypeColonne(c.Type)
	if v == nil && c.Type != typ {
		return nil, nil
	}
	if typ == "décimal" || programme.Temporel(typ) {
		n, ok := v.(int64)
		if !ok {
			return nil, ErrEntree
		}
		if typ == "décimal" {
			return programme.DecimalJSON(n), nil
		}
		s, ok := moteur.EcrireTemps(typ, n)
		if !ok {
			return nil, ErrEntree
		}
		return s, nil
	}
	return v, nil
}
func ligneDonnees(ch []programme.Champ, x []any, taille *int) (map[string]any, error) {
	r := make(map[string]any, len(ch))
	for j, c := range ch {
		v, e := selonColonne(c, x[j])
		if e != nil {
			return nil, e
		}
		r[c.Nom] = v
		if s, ok := v.(string); ok {
			*taille += len(s)
		}
	}
	if *taille > 1<<20 {
		return nil, ErrEntree
	}
	return r, nil
}
func (t *transaction) resultats(tab, cible *programme.Table, un bool, req string, vals []any) (any, error) {
	rows, e := t.lignes(req, vals...)
	if e != nil {
		return nil, e
	}
	defer rows.Close()
	data := []any{}
	taille, n := 0, len(tab.Champs)
	if cible != nil {
		n += len(cible.Champs)
	}
	x, dest := make([]any, n), make([]any, n)
	for j := range dest {
		dest[j] = &x[j]
	}
	for rows.Next() {
		if e = rows.Scan(dest...); e != nil {
			return nil, e
		}
		v, e := ligneDonnees(tab.Champs, x, &taille)
		if e != nil {
			return nil, e
		}
		if un {
			return v, nil
		}
		if cible != nil {
			c, e := ligneDonnees(cible.Champs, x[len(tab.Champs):], &taille)
			if e != nil {
				return nil, e
			}
			v = map[string]any{"source": v, "cible": c}
		}
		data = append(data, v)
	}
	if e = rows.Err(); e != nil {
		return nil, e
	}
	if un {
		return nil, ErrAbsent
	}
	return data, nil
}
