package services

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"maps"
	"os"
	"os/exec"
	"path/filepath"
	"sialors/programme"
	"slices"
	"strings"
	"testing"
)

func operationTest(t *testing.T, b *Base, op, compte, cle string, v map[string]any) string {
	t.Helper()
	r, e := b.Agir(context.Background(), b.p.Service.Actions[op], compte, "gestion", cle, v)
	if e != nil {
		t.Fatal(op, e)
	}
	return r
}
func actionRetour(code string) map[string]any {
	return map[string]any{"code": code, "commande": "C", "montant": json.Number("100.000001"), "jours": int64(1)}
}
func preparerSuivi(t *testing.T, b *Base) {
	for _, nom := range []string{"lea", "sam"} {
		operationTest(t, b, "inscrire", nom, "inscrire", map[string]any{"code": "C", "article": "carnet-" + nom})
		operationTest(t, b, "enregistrer", nom, "R1", actionRetour("R1"))
	}
}
func tardivesTest(t *testing.T, b *Base) {
	for _, nom := range []string{"lea", "sam"} {
		for i := 2; i < 5; i++ {
			code := fmt.Sprint("R", i)
			rep := operationTest(t, b, "enregistrer", nom, code, actionRetour(code))
			if r := operationTest(t, b, "enregistrer", nom, code, actionRetour(code)); r != rep {
				t.Fatal("reçu différent")
			}
		}
		operationTest(t, b, "planifier", nom, "dater", map[string]any{"code": "R2", "echeance": "2028-02-29", "attente": "0 s", "frais": json.Number("0.000001")})
	}
}

// Lire la projection initiale sans redémarrer le service. Un redémarrage
// pourrait consommer des messages ou expirer des avis avant la comparaison.
func projectionInitiale(t *testing.T, p *programme.Programme, dir, dsn string, plan PlanMigration) EtatDonnees {
	t.Helper()
	ctx := context.Background()
	b, err := connecter(ctx, p, dir, dsn, true, true)
	if err != nil {
		t.Fatal(err)
	}
	defer b.Fermer()
	tx, err := b.debut(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	d, err := tx.inventaire(tx.modeles(plan, false))
	if err != nil {
		t.Fatal(err)
	}
	return d
}

func TestMigrationSuivieV2(t *testing.T) {
	deuxPilotes(t, func(t *testing.T, dsn string) {
		ctx := context.Background()
		dir := t.TempDir()
		avant, suivant := suiviTest(t, dsn, true), suiviTest(t, dsn, false)
		b := ouvrirSuivi(t, avant, dir, dsn)
		preparerSuivi(t, b)
		if _, e := Migrer(ctx, suivant, dir, dsn, "plan", "", 0); e == nil {
			t.Fatal("plan pendant le service")
		}
		b.Fermer()
		if x, e := Ouvrir(ctx, suivant, dir, dsn); e == nil {
			x.Fermer()
			t.Fatal("ajout sans plan")
		}
		etape := func(op, id string) RapportMigration {
			t.Helper()
			r, e := Migrer(ctx, suivant, dir, dsn, op, id, 0)
			if e != nil {
				t.Fatal(op, e)
			}
			return r
		}
		p := etape("plan", "")
		if len(p.Plan.Extensions) != 1 || p.Plan.Origine["sa_messages"].Nombre != 2 || p.Plan.Origine["sa_avis"].Nombre != 2 || p.Plan.Origine["sa_requetes"].Nombre != 4 {
			t.Fatal(p)
		}
		premier := etape("essayer", "")
		if !maps.Equal(etape("plan", "").Plan.Origine, p.Plan.Origine) {
			t.Fatal("écriture pendant l'essai")
		}
		b = ouvrirSuivi(t, avant, dir, dsn)
		initial := operationTest(t, b, "enregistrer", "lea", "R0", actionRetour("R0"))
		b.Fermer()
		if _, e := Migrer(ctx, suivant, dir, dsn, "appliquer", premier.Lot, 0); e == nil {
			t.Fatal("plan périmé")
		}
		essai := etape("essayer", "")
		lot := essai.Lot
		if lot == premier.Lot {
			t.Fatal("empreinte inchangée")
		}
		attendu := essai.Plan.Origine
		couper := func(op, cible string) {
			t.Helper()
			stop := errors.New("arrêt simulé")
			_, e := migrer(ctx, suivant, dir, dsn, op, lot, 0, func(x string) error {
				if x == cible {
					return stop
				}
				return nil
			})
			if !errors.Is(e, stop) {
				t.Fatal(op, cible, e)
			}
			if !maps.Equal(projectionInitiale(t, suivant, dir, dsn, essai.Plan), attendu) {
				t.Fatal("dossiers, motifs, avis, reçus ou événements différents", op, cible)
			}
		}
		for _, point := range []string{"copie", "ajout.dossiers.echeance", "ajout.dossiers.attente", "ajout.dossiers.frais", "schema", "avant-validation"} {
			couper("appliquer", point)
			if x := etape("essayer", ""); !maps.Equal(x.Plan.Origine, essai.Plan.Origine) || x.Lot != lot {
				t.Fatal("modification partielle", point)
			}
		}
		couper("appliquer", "apres-validation")
		r := etape("appliquer", lot)
		if r.Nouveau || r.Actuel["sa_requetes"] != essai.Plan.Origine["sa_requetes"] || r.Etat != "appliqué" || etape("etat", "").Lot != lot {
			t.Fatal("reprise non idempotente")
		}
		b = ouvrirSuivi(t, suivant, dir, dsn)
		if initial != operationTest(t, b, "enregistrer", "lea", "R0", actionRetour("R0")) {
			t.Fatal("ancien reçu modifié")
		}
		tardivesTest(t, b)
		if _, e := b.Agir(ctx, b.p.Service.Actions["planifier"], "lea", "gestion", "refus", map[string]any{"code": "R2", "frais": json.Number("101")}); e == nil {
			t.Fatal("frais excessifs")
		}
		b.Fermer()
		attendu = projectionInitiale(t, suivant, dir, dsn, essai.Plan)
		r = etape("rapprocher", lot)
		if r.Ecritures != 8 || r.Requetes != 8 || r.AExaminer != 2 || r.Actuel["metier_dossiers"].Nombre != 9 || r.Actuel["sa_messages"].Nombre != 9 || r.Actuel["sa_avis"].Nombre != 9 || r.Actuel["sa_requetes"].Nombre != 13 {
			t.Fatal("écarts", r)
		}
		journal := etape("relire", lot)
		if len(journal.Details) != 8 || !strings.Contains(serial(journal.Details), `"montant":100.000001`) || !strings.Contains(serial(journal.Details), `"frais":0.000001`) {
			t.Fatal("détails", len(journal.Details))
		}
		for _, point := range []string{"conservation.dossiers", "retrait.dossiers.frais", "retrait.dossiers.attente", "retrait.dossiers.echeance", "avant-validation"} {
			couper("retour", point)
			if x := etape("relire", lot); !maps.Equal(x.Actuel, r.Actuel) || serial(x.Details) != serial(journal.Details) || x.Etat != "appliqué" {
				t.Fatal("retour partiel", point)
			}
		}
		couper("retour", "apres-validation")
		retour := etape("retour", lot)
		if retour.Nouveau || retour.Etat != "revenu" || !maps.Equal(retour.Actuel, r.Actuel) {
			t.Fatal("double retour")
		}
		if _, e := Migrer(ctx, suivant, dir, dsn, "appliquer", lot, 0); e == nil {
			t.Fatal("réactivation du lot")
		}
		b = ouvrirSuivi(t, avant, dir, dsn)
		verif, e := b.debut(ctx)
		if e != nil {
			t.Fatal(e)
		}
		etat, e := verif.inventaire(verif.modeles(r.Plan, false))
		if e != nil {
			t.Fatal(e)
		}
		verif.Rollback()
		for _, nom := range []string{"sa_requetes", "sa_avis", "sa_politiques", "sa_messages", "sa_capacite", "metier_commandes"} {
			if etat[nom] != r.Actuel[nom] {
				t.Fatal("perte", nom)
			}
		}
		for _, nom := range []string{"lea", "sam"} {
			for i := 1; i <= 4; i++ {
				code := fmt.Sprint("R", i)
				if v := operationTest(t, b, "consulter", nom, "", map[string]any{"code": code}); !strings.Contains(v, `"montant":100.000001`) || !strings.Contains(v, `"ligne":5`) || strings.Contains(v, "echeance") {
					t.Fatal(v)
				}
			}
		}
		if e = b.db.QueryRow("SELECT count(*) FROM " + archiveMigration(lot, "dossiers") + " WHERE c_frais=1 AND c_echeance=20280229 AND c_attente=0").Scan(&r.AExaminer); e != nil || r.AExaminer != 2 {
			t.Fatal("colonnes tardives", e)
		}
		b.Fermer()
		second := etape("essayer", "")
		if second.Lot == lot || !etape("appliquer", second.Lot).Nouveau || !etape("retour", second.Lot).Nouveau {
			t.Fatal("second lot")
		}
		if x := etape("relire", lot); serial(x.Details) != serial(journal.Details) {
			t.Fatal("premier lot remplacé")
		}
		t.Log("13 interruptions, 9 avis, 9 événements, 13 reçus, 8 écritures tardives, deux titulaires et deux lots vérifiés")
	})
}
func TestMigrationRefusV2(t *testing.T) {
	dir := t.TempDir()
	ctx := context.Background()
	p := suiviTest(t, "", false)
	if _, e := Migrer(ctx, p, dir, "", "plan", "", 0); e == nil {
		t.Fatal("création implicite")
	}
	if _, e := os.Stat(filepath.Join(dir, "retours.db")); !errors.Is(e, os.ErrNotExist) {
		t.Fatal(e)
	}
	b := ouvrirSuivi(t, suiviTest(t, "", true), dir, "")
	b.Fermer()
	for _, modif := range []func(*programme.Table){
		func(x *programme.Table) { x.Champs[0].Nom = "autre" },
		func(x *programme.Table) { x.Champs[1].Type = "entier" },
		func(x *programme.Table) { x.Champs = x.Champs[:3] },
		func(x *programme.Table) { x.Privee = false },
		func(x *programme.Table) { x.Cle = "commande" },
		func(x *programme.Table) { x.Champs[len(x.Champs)-1].Type = "date" },
	} {
		q := suiviTest(t, "", false)
		modif(q.Service.Tables["dossiers"])
		if _, e := Migrer(ctx, q, dir, "", "essayer", "", 0); e == nil {
			t.Fatal("migration destructive acceptée")
		}
	}
	b = ouvrirSuivi(t, suiviTest(t, "", true), dir, "")
	defer b.Fermer()
	var noms []string
	rows, e := b.db.Query("SELECT name FROM sqlite_master WHERE type='table'")
	if e != nil {
		t.Fatal(e)
	}
	defer rows.Close()
	for rows.Next() {
		var nom string
		if e := rows.Scan(&nom); e != nil {
			t.Fatal(e)
		}
		noms = append(noms, nom)
	}
	if slices.Contains(noms, "sa_migrations") {
		t.Fatal("journal créé avant validation")
	}
}

// Le processus fils quitte sans exécuter ses defer. La connexion, les
// verrous et la transaction sont donc récupérés par le pilote et le système.
func TestCoupureMigrationV2(t *testing.T) {
	ctx := context.Background()
	if point := os.Getenv("SIALORS_ESSAI_COUPURE"); point != "" {
		dsn := os.Getenv("SIALORS_ESSAI_CIBLE")
		_, e := migrer(ctx, suiviTest(t, dsn, false), os.Getenv("SIALORS_ESSAI_DOSSIER"), dsn, os.Getenv("SIALORS_ESSAI_ETAPE"), os.Getenv("SIALORS_ESSAI_LOT"), 0, func(n string) error {
			if n == point {
				os.Exit(83)
			}
			return nil
		})
		t.Fatalf("point non atteint %s · %v", point, e)
	}
	deuxPilotes(t, func(t *testing.T, dsn string) {
		dir := t.TempDir()
		avant, apres := suiviTest(t, dsn, true), suiviTest(t, dsn, false)
		b := ouvrirSuivi(t, avant, dir, dsn)
		preparerSuivi(t, b)
		b.Fermer()
		essai, e := Migrer(ctx, apres, dir, dsn, "essayer", "", 0)
		if e != nil {
			t.Fatal(e)
		}
		attendu := essai.Plan.Origine
		var journal RapportMigration
		for _, x := range [][3]string{
			{"appliquer", "ajout.dossiers.attente", "initial"},
			{"appliquer", "apres-validation", "appliqué"},
			{"retour", "retrait.dossiers.attente", "appliqué"},
			{"retour", "apres-validation", "revenu"},
		} {
			cmd := exec.Command(os.Args[0], "-test.run=^TestCoupureMigrationV2$")
			cmd.Env = append(os.Environ(), "SIALORS_ESSAI_COUPURE="+x[1], "SIALORS_ESSAI_CIBLE="+dsn, "SIALORS_ESSAI_DOSSIER="+dir, "SIALORS_ESSAI_ETAPE="+x[0], "SIALORS_ESSAI_LOT="+essai.Lot)
			sortie, e := cmd.CombinedOutput()
			if cmd.ProcessState == nil || cmd.ProcessState.ExitCode() != 83 {
				t.Fatalf("%v %s", e, sortie)
			}
			etat, e := Migrer(ctx, apres, dir, dsn, "etat", "", 0)
			if e != nil || etat.Etat != x[2] {
				t.Fatal(x, etat.Etat, e)
			}
			if !maps.Equal(projectionInitiale(t, apres, dir, dsn, essai.Plan), attendu) {
				t.Fatal("perte ou modification pendant une coupure", x)
			}
			if x[2] == "initial" {
				essai2, e := Migrer(ctx, apres, dir, dsn, "essayer", "", 0)
				if e != nil || essai2.Lot != essai.Lot {
					t.Fatal("essai après arrêt", e)
				}
			} else if x[0] == "appliquer" {
				b := ouvrirSuivi(t, apres, dir, dsn)
				tardivesTest(t, b)
				b.Fermer()
				attendu = projectionInitiale(t, apres, dir, dsn, essai.Plan)
				journal, e = Migrer(ctx, apres, dir, dsn, "relire", essai.Lot, 0)
				if e != nil || len(journal.Details) != 8 || journal.Actuel["sa_messages"].Nombre != 8 || journal.Actuel["sa_avis"].Nombre != 8 {
					t.Fatal("journal initial", e)
				}
			} else {
				relire, err := Migrer(ctx, apres, dir, dsn, "relire", essai.Lot, 0)
				if err != nil || etat.Ecritures != 8 || etat.AExaminer != 2 ||
					!maps.Equal(etat.Actuel, journal.Actuel) || serial(relire.Details) != serial(journal.Details) {
					t.Fatal("écritures tardives", x, etat, err)
				}
			}
		}
		b = ouvrirSuivi(t, avant, dir, dsn)
		defer b.Fermer()
		for _, nom := range []string{"lea", "sam"} {
			for i := 1; i <= 4; i++ {
				code := fmt.Sprint("R", i)
				r := operationTest(t, b, "consulter", nom, "", map[string]any{"code": code})
				if !strings.Contains(r, `"montant":100.000001`) || !strings.Contains(r, `"ligne":5`) {
					t.Fatal(r)
				}
			}
		}
		t.Log("4 arrêts du processus, avant et après validation, 8 écritures tardives conservées")
	})
}

func TestRepriseAvantDemarrageV2(t *testing.T) {
	ctx := context.Background()
	source, copie := t.TempDir(), t.TempDir()
	ancien, suivant := suiviTest(t, "", true), suiviTest(t, "", false)
	b := ouvrirSuivi(t, ancien, source, "")
	preparerSuivi(t, b)
	fichier := filepath.Join(copie, "retours.db")
	if e := b.Sauvegarder(ctx, fichier); e != nil {
		t.Fatal(e)
	}
	b.Fermer()
	lire := func() string {
		d, e := os.ReadFile(fichier)
		if e != nil {
			t.Fatal(e)
		}
		return hash(string(d))
	}
	empreinte := lire()
	faire := func(op, lot string) RapportMigration {
		r, e := Migrer(ctx, suivant, copie, "", op, lot, 0)
		if e != nil {
			t.Fatal(op, e)
		}
		return r
	}
	plan, essai := faire("plan", ""), faire("essayer", "")
	if lire() != empreinte || !maps.Equal(plan.Plan.Origine, essai.Plan.Origine) {
		t.Fatal("copie changée par la préparation")
	}
	r := faire("appliquer", essai.Lot)
	if !r.Nouveau || !maps.Equal(r.Actuel, faire("etat", "").Actuel) {
		t.Fatal("état de la copie")
	}
	if r = faire("retour", essai.Lot); r.Etat != "revenu" || !r.Nouveau {
		t.Fatal("retour sur copie")
	}
	if !maps.Equal(faire("plan", "").Plan.Origine, plan.Plan.Origine) {
		t.Fatal("inventaire différent")
	}
}

func TestSuivreModificationsEtRetraitsV2(t *testing.T) {
	deuxPilotes(t, func(t *testing.T, dsn string) {
		ctx, dir := context.Background(), t.TempDir()
		ancien := suiviTest(t, dsn, true)
		source := strings.Replace(exemple(t, "echeances"), "service suivi", `action retirer(x : Reference) : booléen requiert gestion
  route DELETE "/retours/{code}" en transaction
  retourner dossiers.supprimer(x.code)
fin
service suivi`, 1)
		if dsn != "" {
			source = strings.Replace(source, `sqlite "retours.db"`, `postgres "PG"`, 1)
		}
		suivant, e := compilerRetours(source)
		if e != nil {
			t.Fatal(e)
		}
		b := ouvrirSuivi(t, ancien, dir, dsn)
		preparerSuivi(t, b)
		b.Fermer()
		faire := func(op, lot string) RapportMigration {
			r, e := Migrer(ctx, suivant, dir, dsn, op, lot, 0)
			if e != nil {
				t.Fatal(op, e)
			}
			return r
		}
		lot := faire("essayer", "").Lot
		faire("appliquer", lot)
		b = ouvrirSuivi(t, suivant, dir, dsn)
		initial := operationTest(t, b, "consulter", "lea", "", map[string]any{"code": "R1"})
		premier := operationTest(t, b, "planifier", "lea", "P1", map[string]any{"code": "R1", "echeance": "2028-02-29"})
		second := operationTest(t, b, "planifier", "lea", "P2", map[string]any{"code": "R1", "frais": json.Number("0.000001")})
		for range 2 {
			operationTest(t, b, "retirer", "lea", "P3", map[string]any{"code": "R1"})
		}
		b.Fermer()
		journal := faire("relire", lot)
		if len(journal.Details) != 3 || journal.Requetes != 3 || journal.AExaminer != 0 {
			t.Fatal("journal des modifications")
		}
		for j, attendu := range []string{initial, premier, second} {
			if string(journal.Details[j].Avant) != attendu {
				t.Fatal("état précédent", j)
			}
		}
		if string(journal.Details[2].Ligne) != second || journal.Details[2].Operation != "supprimer" {
			t.Fatal("effacement non tracé")
		}
		faire("retour", lot)
		if apres := faire("relire", lot); serial(apres.Details) != serial(journal.Details) {
			t.Fatal("historique changé")
		}
		b = ouvrirSuivi(t, ancien, dir, dsn)
		defer b.Fermer()
		if _, e := b.Agir(ctx, ancien.Service.Actions["consulter"], "lea", "gestion", "", map[string]any{"code": "R1"}); !errors.Is(e, ErrAbsent) {
			t.Fatal("dossier supprimé rétabli", e)
		}
		operationTest(t, b, "consulter", "sam", "", map[string]any{"code": "R1"})
	})
}

func TestRefuserJournalIncompletV2(t *testing.T) {
	for _, purge := range []string{"DELETE FROM sa_ecritures", "DELETE FROM sa_requetes"} {
		dir := t.TempDir()
		b := ouvrirSuivi(t, suiviTest(t, "", true), dir, "")
		preparerSuivi(t, b)
		b.Fermer()
		p := suiviTest(t, "", false)
		migrer := func(op, lot string) (RapportMigration, error) {
			return Migrer(context.Background(), p, dir, "", op, lot, 0)
		}
		essai, e := migrer("essayer", "")
		if e != nil {
			t.Fatal(e)
		}
		if _, e = migrer("appliquer", essai.Lot); e != nil {
			t.Fatal(e)
		}
		b = ouvrirSuivi(t, p, dir, "")
		tardivesTest(t, b)
		if _, e = b.db.Exec(purge); e != nil {
			t.Fatal(e)
		}
		b.Fermer()
		if _, e = migrer("retour", essai.Lot); e == nil {
			t.Fatal("journal incomplet accepté")
		}
		b = ouvrirSuivi(t, p, dir, "")
		if r := operationTest(t, b, "consulter", "lea", "", map[string]any{"code": "R2"}); !strings.Contains(r, "2028-02-29") {
			t.Fatal("perte inattendue")
		}
		b.Fermer()
	}
}
