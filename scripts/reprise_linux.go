//go:build linux && restitution && qualification

// Invité sans réseau, alimenté avec la copie fictive de scripts/echeances.py.
package main

import (
	"context"
	"encoding/json"
	"fmt"
	"maps"
	"os"
	"sialors/programme"
	"sialors/services"
	"strings"
	"time"
)

func init() { reprise = restaurer }

func restaurer() {
	var voulu services.RapportMigration
	verifier(json.Unmarshal(lire("/attendu.json"), &voulu))
	if voulu.Etat != "appliqué" || voulu.Ecritures != 56 || voulu.AExaminer != 28 {
		panic("copie inattendue")
	}
	dir := "/restaure"
	verifier(os.Mkdir(dir, 0700))
	ctx := context.Background()
	preparer := func(nom string) *programme.Programme {
		s, e := programme.Charger(string(lire(nom)), func(module string) (string, error) {
			if module != "garantie" {
				return "", fmt.Errorf("module inattendu")
			}
			return string(lire("/garantie.sialors")), nil
		})
		verifier(e)
		p, e := s.Compiler()
		verifier(e)
		return p
	}
	p := preparer("/principal.sialors")
	ancien := preparer("/avant.sialors")
	verifierAction := func(b *services.Base, pr *programme.Programme, qui string, i int, apres bool) {
		code := fmt.Sprintf("R%02d", i)
		rep, e := b.Agir(ctx, pr.Service.Actions["consulter"], qui, "gestion", "", map[string]any{"code": code})
		verifier(e)
		var v struct {
			Code      string
			Montant   json.Number
			Echeance  string
			Ligne     int
			Empreinte string
			Motif     string
		}
		verifier(json.Unmarshal([]byte(rep), &v))
		if v.Code != code || v.Montant.String() != "100.000001" || len(v.Empreinte) != 64 || (i > 1 && i%2 == 1 && (v.Ligne != 4 || v.Motif != "Hors délai")) || (i == 1 || i%2 == 0) && v.Ligne != 5 || apres && v.Echeance != "2028-02-29" || !apres && strings.Contains(rep, "echeance") {
			panic("lecture non conforme")
		}
	}
	debut := time.Now()
	verifier(os.WriteFile(dir+"/retours.db", lire("/copie.db"), 0600))
	relire := func(op, lot string, curseur int64) services.RapportMigration {
		etat, e := services.Migrer(ctx, p, dir, "", op, lot, curseur)
		verifier(e)
		if etat.Lot != voulu.Lot || !maps.Equal(etat.Actuel, voulu.Actuel) || etat.Ecritures != voulu.Ecritures || etat.Requetes != voulu.Requetes || etat.AExaminer != voulu.AExaminer {
			panic("rapprochement incomplet")
		}
		return etat
	}
	if relire("etat", "", 0).Etat != voulu.Etat {
		panic("état différent")
	}
	b, e := services.Ouvrir(ctx, p, dir, "")
	verifier(e)
	verifierAction(b, p, "lea", 1, true)
	duree := time.Since(debut)
	for _, nom := range []string{"lea", "sam"} {
		for i := 1; i <= 14; i++ {
			verifierAction(b, p, nom, i, true)
		}
	}
	b.Fermer()
	journal := func() string {
		a := relire("relire", voulu.Lot, 0)
		b := relire("relire", voulu.Lot, a.Suite)
		if len(a.Details) != 50 || len(b.Details) != 6 || b.Suite != 0 {
			panic("reçus absents")
		}
		j, e := json.Marshal(append(a.Details, b.Details...))
		verifier(e)
		return string(j)
	}
	avant := journal()
	if r := relire("retour", voulu.Lot, 0); !r.Nouveau || r.Etat != "revenu" || journal() != avant {
		panic("journal modifié")
	}
	b, e = services.Ouvrir(ctx, ancien, dir, "")
	verifier(e)
	for _, nom := range []string{"lea", "sam"} {
		for i := 1; i <= 14; i++ {
			verifierAction(b, ancien, nom, i, false)
		}
	}
	b.Fermer()
	fmt.Printf("REPRISE OK %d ns · 28 dossiers, 28 avis, 28 événements, 60 reçus et 56 écritures\n", duree.Nanoseconds())
}
