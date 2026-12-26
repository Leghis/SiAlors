package services

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"sialors/programme"
	"slices"
	"sort"
	"strconv"
	"testing"
	"time"
)

// Exercice séparé des micro-bancs. Les insertions et les comparaisons de
// toutes les réponses avec un tri indépendant restent hors chronomètre.
func TestChronoRequetesV2(t *testing.T) {
	sortie := os.Getenv("SIALORS_MESURES_DONNEES")
	if sortie == "" {
		t.Skip("relevé explicite uniquement")
	}
	const parPersonne, profondeur, page = 24000, 18000, 50
	type dossier struct {
		code, jour       string
		montant, attente int64
	}
	type mesure struct {
		Bruts     []int64 `json:"brutsNS"`
		P50       int64   `json:"p50"`
		P95       int64   `json:"p95"`
		P99       int64   `json:"p99"`
		Empreinte string  `json:"empreinte"`
	}
	resultats := map[string]any{}
	deuxPilotes(t, func(t *testing.T, dsn string) {
		contexte := context.Background()
		p := suiviTest(t, dsn, false)
		b := ouvrirSuivi(t, p, t.TempDir(), dsn)
		defer b.Fermer()
		exiger := func(err error) {
			t.Helper()
			if err != nil {
				t.Fatal(err)
			}
		}
		pilote, versionReq := "SQLite", "SELECT sqlite_version()"
		if b.pg {
			pilote, versionReq = "PostgreSQL", "SHOW server_version"
		}
		var version string
		exiger(b.db.QueryRow(versionReq).Scan(&version))
		modele := p.Service.Tables["dossiers"]
		alterer := func(f func(*transaction)) {
			x, e := b.debut(contexte)
			exiger(e)
			defer x.Rollback()
			f(x)
			exiger(x.Commit())
		}
		var selection []dossier
		depart := time.Date(2028, 1, 1, 0, 0, 0, 0, time.UTC)
		alterer(func(x *transaction) {
			req := "INSERT INTO " + table("dossiers") + " VALUES(?,?,?,?,?,?,?,?,?,?,?)"
			stmt, e := x.Prepare(x.sql(req))
			exiger(e)
			defer stmt.Close()
			for _, acteur := range []string{"lea", "sam"} {
				for i := 0; i < parPersonne; i++ {
					j := depart.AddDate(0, 0, (i*37)%366)
					d := dossier{fmt.Sprintf("R%05d", i), j.Format(time.DateOnly), int64(i%13+1)*10000000 + int64(i%7), int64(i * 60)}
					jour, e := strconv.Atoi(j.Format("20060102"))
					exiger(e)
					_, e = stmt.Exec(acteur, d.code, "C", d.montant, "vérifier", "", 5, "suite-"+acteur, jour, d.attente, nil)
					exiger(e)
					if acteur == "lea" && d.montant >= 10000000 && d.montant <= 110000006 {
						selection = append(selection, d)
					}
				}
			}
		})
		sort.Slice(selection, func(i, j int) bool {
			a, c := selection[i], selection[j]
			return a.jour < c.jour || a.jour == c.jour && a.code < c.code
		})
		type cas struct {
			nom               string
			rang              int
			inverse, decalage bool
		}
		casTests := []cas{{"debut", 0, false, false}, {"profonde", profondeur, false, false}, {"inverse", profondeur, true, false}, {"decalage", profondeur, false, true}}
		reponses := map[string]string{}
		entrees := map[string]map[string]any{}
		for _, c := range casTests {
			extrait := slices.Clone(selection)
			if c.inverse {
				slices.Reverse(extrait)
			}
			var date any
			code := ""
			if c.rang > 0 && !c.decalage {
				date, code = extrait[c.rang-1].jour, extrait[c.rang-1].code
			}
			entrees[c.nom] = map[string]any{"debut": "2028-01-01", "finPeriode": "2028-12-31",
				"minimum": json.Number("10.000000"), "maximum": json.Number("110.000006"), "apresDate": date, "apresCode": code,
				"limite": int64(page), "inverse": c.inverse}
			var attendu []map[string]any
			for _, d := range extrait[c.rang : c.rang+page] {
				attendu = append(attendu, map[string]any{"code": d.code, "commande": "C", "montant": programme.DecimalJSON(d.montant),
					"action": "vérifier", "motif": "", "ligne": 5, "empreinte": "suite-lea", "echeance": d.jour, "attente": fmt.Sprint(d.attente, " s"), "frais": nil})
			}
			reponses[c.nom] = serial(attendu)
		}
		// Témoin SQL direct. L'API utilisateur n'accepte aucun décalage ou SQL libre.
		decalage := func() (string, error) {
			x, e := b.debut(contexte)
			if e != nil {
				return "", e
			}
			defer x.Rollback()
			req := "SELECT " + colonnes(modele.Champs, "") + " FROM " + table("dossiers") + " WHERE titulaire=? AND c_echeance BETWEEN ? AND ? AND c_montant BETWEEN ? AND ? ORDER BY c_echeance ASC," + x.ordre("c_code") + " ASC LIMIT ? OFFSET ?"
			lignes, e := x.resultats(modele, nil, false, req, []any{"lea", 20280101, 20281231, 10000000, 110000006, page, profondeur})
			if e != nil {
				return "", e
			}
			resultat := serial(lignes)
			return resultat, x.Commit()
		}
		ordre := []string{"avec", "sans", "sans", "avec", "sans", "avec", "avec", "sans"}
		if os.Getenv("SIALORS_MESURES_RETOUR") == "1" {
			slices.Reverse(ordre)
		}
		temps := map[string]*mesure{}
		nom := nomIndex("dossiers", "echeance")
		for tour, index := range ordre {
			alterer(func(x *transaction) {
				_, e := x.exec("DROP INDEX IF EXISTS " + nom)
				exiger(e)
				if index == "avec" {
					exiger(x.indexer(modele))
				}
				_, e = x.exec("ANALYZE " + table("dossiers"))
				exiger(e)
			})
			for i := -3; i < 15; i++ {
				for j := range casTests {
					c := casTests[(j+tour+i+3)%len(casTests)]
					id := c.nom + "-" + index
					if temps[id] == nil {
						temps[id] = &mesure{Empreinte: hash(reponses[c.nom])}
					}
					entree := entrees[c.nom]
					var reponse string
					var err error
					debut := time.Now()
					if c.decalage {
						reponse, err = decalage()
					} else {
						reponse, err = b.Agir(contexte, p.Service.Actions["filtrer"], "lea", "gestion", "", entree)
					}
					ns := time.Since(debut).Nanoseconds()
					exiger(err)
					if reponse != reponses[c.nom] {
						t.Fatalf("%s : réponse différente, %.255s au lieu de %.255s", id, reponse, reponses[c.nom])
					}
					if i >= 0 {
						temps[id].Bruts = append(temps[id].Bruts, ns)
					}
				}
			}
		}
		for id, m := range temps {
			v := slices.Sorted(slices.Values(m.Bruts))
			if len(v) != 60 {
				t.Fatal(id)
			}
			m.P50 = (v[29] + v[30]) / 2
			m.P95, m.P99 = v[56], v[59]
			t.Logf("%s %s p50 %.3f ms · p95 %.3f ms", pilote, id, float64(m.P50)/1e6, float64(m.P95)/1e6)
		}
		resultats[pilote] = map[string]any{"mesures": temps, "version": version, "admissibles": len(selection), "ordre": ordre}
	})
	if t.Failed() {
		return
	}
	if len(resultats) != 2 {
		t.Fatal("les deux pilotes sont requis pour publier le relevé")
	}
	data := map[string]any{"pilotes": resultats, "lignes": parPersonne * 2, "titulaires": 2, "profondeur": profondeur, "page": page, "chauffe": 3, "repetitions": 15}
	brut, e := json.MarshalIndent(data, "", "  ")
	if e != nil {
		t.Fatal(e)
	}
	if e = os.WriteFile(sortie, append(brut, '\n'), 0644); e != nil {
		t.Fatal(e)
	}
}
