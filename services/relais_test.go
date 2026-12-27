package services

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"
	"time"
)

func TestReglesDuRelais(t *testing.T) {
	const dsn = "postgres://atlas@10.0.2.55:5432/service?sslmode=verify-full&sslcert=/cles/a&sslkey=/cles/b&sslrootcert=/cles/c"
	t.Setenv("PGOPTIONS", "-csearch_path=ailleurs")
	t.Setenv("PGHOSTADDR", "192.0.2.1")
	c, e := configPartagee(dsn)
	if e != nil || c.Options != "" || c.Hostaddr.IsValid() || c.User != "atlas" || c.Runtime["synchronous_commit"] != "on" {
		t.Fatal("paramètres de la connexion privée")
	}
	for _, essai := range []string{
		dsn + "&hostaddr=10.0.2.56", dsn + "&service=local", dsn + "&sslmode=verify-full", dsn + "&options=x",
		strings.Replace(dsn, "atlas", "atlas:mot", 1), strings.Replace(dsn, "verify-full", "require", 1),
		strings.Replace(dsn, "10.0.2.55", "localhost", 1), strings.Replace(dsn, "10.0.2.55", "192.0.2.1", 1),
		strings.Replace(dsn, "5432", "0", 1), strings.Replace(dsn, "/cles/c", "relatif", 1),
		"postgres:///local?host=/tmp&sslmode=disable",
	} {
		if _, e = configPartagee(essai); e == nil {
			t.Error("configuration non isolée acceptée")
		}
	}
	source := exemple(t, "relais")
	p := compiler(t, source)
	if verifierProfil(p) != nil || p.EmpreinteService() == "" || p.EmpreinteService() != compiler(t, source).EmpreinteService() {
		t.Fatal("profil privé non reproductible")
	}
	if p.EmpreinteService() == compiler(t, strings.Replace(source, "<= 32", "<= 16", 1)).EmpreinteService() {
		t.Fatal("corps modifié sans changer l’empreinte")
	}
	for _, essai := range []string{
		strings.Replace(source, "https \"127", "http \"127", 1),
		strings.Replace(source, " privée", "", 1),
		strings.Replace(source, "10.0.2.56", "192.0.2.1", 1),
		strings.Replace(source, "/bulletins", "/bulletins?x=1", 1),
		strings.Replace(source, `postgres "BASE_PRIVEE"`, `sqlite "local.db"`, 1),
	} {
		if verifierProfil(compiler(t, essai)) == nil {
			t.Error("profil non isolé accepté")
		}
	}
	r := httptest.NewRequest("GET", "https://127.0.0.1/", nil)
	r.Header.Add("Authorization", "Bearer "+rand.Text()+rand.Text())
	if accesRelais(r) == nil {
		t.Error("identité absente")
	}
	r.Header.Add("Authorization", "Bearer "+rand.Text()+rand.Text())
	if accesRelais(r) != nil {
		t.Error("double identité")
	}
	var contrat map[string]any
	if json.Unmarshal([]byte(decrireAPI(p, true)), &contrat) != nil || contrat["paths"].(map[string]any)["/_suivi/{id}"] == nil ||
		strings.Contains(decrireAPI(p, false), "/_suivi/") {
		t.Error("contrat partagé confondu avec le mode local")
	}
}

func TestAccuseRelais(t *testing.T) {
	for _, test := range []struct {
		code, taille, annonce int
		ok                    bool
	}{
		{200, 4, 4, true}, {201, 5, -1, true}, {204, 0, 0, true}, {202, 0, 0, false}, {206, 7, 7, false},
		{200, 8, 32, false}, {200, 65536, -1, true}, {200, 65537, -1, false}, {301, 0, 0, false}, {409, 0, 0, false},
	} {
		r := &http.Response{StatusCode: test.code, ContentLength: int64(test.annonce), Body: io.NopCloser(strings.NewReader(strings.Repeat("a", test.taille)))}
		if accuseComplet(r, nil) != test.ok {
			t.Error(test)
		}
	}
	if accuseComplet(nil, io.ErrUnexpectedEOF) {
		t.Fatal("absence de réponse")
	}
}

// Schéma éphémère du banc SQL. Les décisions de bail sont déterministes,
// y compris à la frontière. L'essai sur deux machines couvre en plus le
// certificat de chaque hôte, son rôle PostgreSQL et les coupures réelles.
func baseEssaiRelais(t *testing.T, source string) (*Base, Compte) {
	t.Helper()
	dsn := os.Getenv("SIALORS_PG_ESSAI")
	if dsn == "" {
		t.Skip("base PostgreSQL jetable non fournie")
	}
	if !urlPG(dsn) {
		t.Fatal("base privée attendue")
	}
	racine, e := sql.Open("postgres", dsn)
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() { racine.Close() })
	schema := "ephemere_" + hash(rand.Text())[:16]
	if _, e = racine.Exec("CREATE SCHEMA " + schema); e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() {
		if _, e := racine.Exec("DROP SCHEMA " + schema + " CASCADE"); e != nil {
			t.Error(e)
		}
	})
	db, e := sql.Open("postgres", dsn+"&search_path="+schema)
	if e != nil {
		t.Fatal(e)
	}
	b := &Base{db: db, p: compiler(t, source), pg: true, relais: &relais{bail: 10000}}
	t.Cleanup(b.Fermer)
	tr, e := b.debut(t.Context())
	if e != nil {
		t.Fatal(e)
	}
	defer tr.Rollback()
	if e = tr.preparerRelais(); e != nil {
		t.Fatal(e)
	}
	c := Compte{Nom: "station_test", Role: "observation", Jeton: rand.Text() + rand.Text()}
	if e = tr.remplacerDroits([]Compte{c}); e != nil {
		t.Fatal(e)
	}
	if e = tr.Commit(); e != nil {
		t.Fatal(e)
	}
	return b, c
}

func envoyerTest(ctx context.Context, b *Base, c Compte, cle, code string) (string, error) {
	d := demandeRelais{acces: hash(c.Jeton)}
	_, e := b.agir(ctx, b.p.Service.Actions["enregistrer"], "", "", cle, map[string]any{"code": code, "station": "Nord", "pluie": json.Number("1.25")}, &d)
	return d.suivi, e
}

func TestRelaisPostgres(t *testing.T) {
	b, c := baseEssaiRelais(t, strings.Replace(exemple(t, "relais"), "10000 messages", "1 messages", 1))
	q := b.p.Service.Files["bulletins"]
	ctx, fin := context.WithTimeout(t.Context(), 20*time.Second)
	defer fin()
	var groupe sync.WaitGroup
	reponses := make(chan string, 12)
	for range cap(reponses) {
		groupe.Go(func() {
			ref, e := envoyerTest(ctx, b, c, "releve", "A")
			if e != nil {
				t.Error(e)
				return
			}
			reponses <- ref
		})
	}
	groupe.Wait()
	if len(reponses) != cap(reponses) {
		t.Fatal("relecture concurrente")
	}
	close(reponses)
	ref := <-reponses
	for v := range reponses {
		if v == "" || v != ref {
			t.Fatal("référence divergente")
		}
	}
	if _, e := envoyerTest(ctx, b, c, "releve", "B"); !errors.Is(e, ErrConflit) {
		t.Fatalf("conflit attendu · %v", e)
	}
	if _, e := envoyerTest(ctx, b, c, "suivant", "B"); !errors.Is(e, ErrPlein) {
		t.Fatalf("capacité · %v", e)
	}
	var n int
	if e := b.db.QueryRow("SELECT count(*) FROM metier_releves").Scan(&n); e != nil || n != 1 {
		t.Fatal("écriture partielle")
	}
	if _, e := b.Agir(ctx, b.p.Service.Actions["consulter"], c.Nom, c.Role, "", map[string]any{"code": "A"}); !errors.Is(e, ErrRefus) {
		t.Fatal("contournement des droits")
	}
	prendre := func() reservation {
		t.Helper()
		lot, e := b.reserver(ctx, q)
		if e != nil || len(lot) != 1 {
			t.Fatalf("réservation · %v · %d", e, len(lot))
		}
		return lot[0]
	}
	ancien := prendre()
	if lot, e := b.reserver(ctx, q); e != nil || len(lot) > 0 {
		t.Error("message déjà actif")
	}
	if ok, e := b.engager(ctx, &ancien); e != nil || !ok {
		t.Fatal("départ refusé", e)
	}
	if ok, e := b.engager(ctx, &ancien); e != nil || ok {
		t.Fatal("deuxième départ", e)
	}
	ancien.Etat = "livré"
	if _, e := b.db.Exec("UPDATE sa_messages SET bail=" + horlogePG); e != nil {
		t.Fatal(e)
	}
	if ok, e := b.achever(ctx, q, &ancien); e != nil || ok {
		t.Fatal("bail expiré encore valide", e)
	}
	actuel := prendre()
	if actuel.generation != ancien.generation+1 || ancien.Cle != actuel.Cle {
		t.Fatal("perte de la génération ou de la clé")
	}
	if ok, e := b.achever(ctx, q, &ancien); e != nil || ok {
		t.Fatal("ancienne génération validée", e)
	}
	if ok, e := b.engager(ctx, &actuel); e != nil || !ok {
		t.Fatal("nouveau départ refusé", e)
	}
	actuel.Etat = "livré"
	if ok, e := b.achever(ctx, q, &actuel); e != nil || !ok {
		t.Fatal("fin refusée", e)
	}
	if ok, e := b.achever(ctx, q, &actuel); e != nil || ok {
		t.Fatal("double validation", e)
	}
	if _, e := envoyerTest(ctx, b, c, "suivant", "B"); e != nil {
		t.Fatal("la place n'a pas été libérée", e)
	}
	actif := prendre()
	tr, e := b.debut(ctx)
	if e != nil {
		t.Fatal(e)
	}
	defer tr.Rollback()
	if e = tr.remplacerDroits([]Compte{c}); e != nil {
		t.Fatal(e)
	}
	if e = tr.Commit(); e != nil {
		t.Fatal(e)
	}
	if ok, e := b.engager(ctx, &actif); e != nil || ok {
		t.Fatal("départ sur un accord périmé", e)
	}
	if _, e := b.db.Exec("UPDATE sa_messages SET bail=0 WHERE etat='actif'"); e != nil {
		t.Fatal(e)
	}
	if lot, e := b.reserver(ctx, q); e != nil || len(lot) != 0 {
		t.Fatal("révision périmée")
	}
	tr, e = b.debut(ctx)
	if e != nil {
		t.Fatal(e)
	}
	defer tr.Rollback()
	etats, e := tr.etatRelais()
	if e != nil || len(etats) != 1 || etats[0].Livres != 1 || etats[0].Suspendus != 1 || etats[0].Utilises != 0 || etats[0].Reprises != 1 {
		t.Fatalf("état de la file · %v · %v", etats, e)
	}
}

// Les rangs restent stables à la relecture. Un incident bloque le groupe
// concerné, sans retenir les dépôts d'un autre titulaire de même station.
func TestRelaisPlusieursMessages(t *testing.T) {
	const envoi = "vérifier bulletins.envoyer(recu)"
	b, a := baseEssaiRelais(t, strings.Replace(exemple(t, "relais"), envoi, envoi+"\n  "+envoi, 1))
	z := Compte{Nom: "station_autre", Role: a.Role, Jeton: rand.Text() + rand.Text()}
	ctx := t.Context()
	transactionEssai := func(f func(*transaction) error) error {
		t.Helper()
		tx, e := b.debut(ctx)
		if e != nil {
			t.Fatal(e)
		}
		defer tx.Rollback()
		if e = f(tx); e != nil {
			return e
		}
		return tx.Commit()
	}
	if err := transactionEssai(func(tx *transaction) error { return tx.remplacerDroits([]Compte{a, z}) }); err != nil {
		t.Fatal(err)
	}
	refs := map[string]string{}
	for _, c := range []Compte{a, z, a, z} {
		ref, e := envoyerTest(ctx, b, c, "jour1", "S1")
		if e != nil || ref == "" || (refs[c.Nom] != "" && refs[c.Nom] != ref) {
			t.Fatal("référence du dépôt", e)
		}
		refs[c.Nom] = ref
	}
	if refs[a.Nom] == refs[z.Nom] {
		t.Fatal("référence commune entre titulaires")
	}
	q := b.p.Service.Files["bulletins"]
	lot, err := b.reserver(ctx, q)
	if err != nil || len(lot) != 2 {
		t.Fatalf("deux titulaires attendus · %d, %v", len(lot), err)
	}
	for j, c := range []Compte{a, z} {
		if lot[j].Cle != refs[c.Nom]+"-1" {
			t.Fatal("ordre ou rang initial")
		}
		if j == 0 {
			lot[j].Etat = "incident"
		} else {
			if ok, e := b.engager(ctx, &lot[j]); e != nil || !ok {
				t.Fatal("envoi refusé", e)
			}
			lot[j].Etat = "livré"
		}
		if ok, e := b.achever(ctx, q, &lot[j]); e != nil || !ok {
			t.Fatal("fin refusée", e)
		}
	}
	suite, err := b.reserver(ctx, q)
	if err != nil || len(suite) != 1 || suite[0].Cle != refs[z.Nom]+"-2" {
		t.Fatal("le deuxième titulaire doit avancer", err)
	}
	var etat suiviRelais
	err = transactionEssai(func(tx *transaction) error {
		var e error
		etat, e = tx.suivreDemande(&demandeRelais{acces: hash(a.Jeton)}, refs[a.Nom])
		return e
	})
	if err != nil || len(etat.Messages) != 2 || etat.Messages[0].Etat != "incident" || etat.Messages[1].Rang != 2 || !etat.Messages[1].Bloque {
		t.Fatal("rang ou blocage incorrect", err)
	}
	op := Administration{Operation: "confirmer", Suivi: refs[a.Nom], Rang: 1, Generation: 1}
	agir := func(tx *transaction) error { return tx.rapprocherLivraison(op) }
	if e := transactionEssai(agir); !errors.Is(e, ErrConflit) {
		t.Fatal("confirmer un incident sans envoi", e)
	}
	op.Operation = "classer"
	if e := transactionEssai(agir); e != nil {
		t.Fatal(e)
	}
	if e := transactionEssai(agir); !errors.Is(e, ErrConflit) {
		t.Fatal("double classement", e)
	}
	suite, err = b.reserver(ctx, q)
	if err != nil || len(suite) != 1 || suite[0].Cle != refs[a.Nom]+"-2" {
		t.Fatal("le second rang n’a pas été libéré", err)
	}
}
