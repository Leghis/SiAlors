package services

import (
	"bufio"
	"bytes"
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"testing"
	"time"
)

func TestDepotLocalAtomique(t *testing.T) {
	ctx := context.Background()
	p := compiler(t, strings.Replace(exemple(t, "messagerie"), "= message", "= \"reçu \" + message", 1))
	q := p.Service.Files["messages"]
	d := t.TempDir()
	b, err := Ouvrir(ctx, p, d, "")
	if err != nil {
		t.Fatal(err)
	}
	defer func() { b.Fermer() }()
	if b.ecrivain == nil {
		t.Fatal("lot court non reconnu")
	}
	requete := func(s string) {
		t.Helper()
		if _, e := b.db.Exec(s); e != nil {
			t.Fatal(e)
		}
	}
	lire := func(s string) string {
		t.Helper()
		var x string
		if e := b.db.QueryRow(s).Scan(&x); e != nil {
			t.Fatal(e)
		}
		return x
	}
	cle := func(k, v string) depot { return depot{q: q, cle: k, message: v} }
	valeur := "Zoé \"1\"\t\u0000\n"
	lot := []depot{cle("a", valeur), cle("a", "différent"), cle("a", valeur), cle("b", "test"), cle("a", "autre")}
	if e := b.validerLot(ctx, lot); e != nil {
		t.Fatal(e)
	}
	for j, x := range lot {
		if (j == 1 || j == 4) != errors.Is(x.refus, ErrConflit) {
			t.Fatal(j, x.refus)
		}
	}
	if lire("SELECT resultat FROM sa_messages WHERE cle='a'") != "reçu "+valeur || lire("SELECT count(*) FROM sa_messages WHERE etat='livré' AND essais=1") != "2" || lire("SELECT utilises FROM sa_capacite") != "0" {
		t.Fatal("état inattendu")
	}
	requete("CREATE TRIGGER echec BEFORE INSERT ON sa_messages WHEN NEW.cle='e' BEGIN SELECT RAISE(ABORT,'arrêt'); END")
	if b.validerLot(ctx, []depot{cle("c", "1"), cle("d", "2"), cle("e", "3")}) == nil || lire("SELECT count(*) FROM sa_messages") != "2" {
		t.Fatal("lot partiellement validé")
	}
	annule, stop := context.WithCancel(ctx)
	stop()
	if b.validerLot(annule, []depot{cle("f", "4")}) == nil || lire("SELECT count(*) FROM sa_messages") != "2" {
		t.Fatal("annulation ignorée")
	}
	for _, v := range []struct{ nom, colonnes string }{{"sa_pret", "file,etat,prochain,seq"}, {"sa_ordre", "file,groupe,etat,seq"}} {
		requete("DROP INDEX " + v.nom)
		requete("CREATE INDEX IF NOT EXISTS " + v.nom + " ON sa_messages(" + v.colonnes + ")")
	}
	b.Fermer()
	b, err = Ouvrir(ctx, p, d, "")
	if err != nil {
		b = &Base{}
		t.Fatal(err)
	}
	if lire("SELECT count(*) FROM sqlite_master WHERE name IN ('sa_ordre','sa_pret') AND sql LIKE '% WHERE %'") != "2" {
		t.Fatal("migration des index")
	}
	if e := b.validerLot(ctx, []depot{cle("b", "test")}); e != nil {
		t.Fatal(e)
	}
	q.Limite = 1
	if e := b.validerLot(ctx, []depot{cle("long", strings.Repeat("a", 2049))}); e != nil {
		t.Fatal(e)
	}
	lot = []depot{cle("autre", "ok"), cle("a", valeur), cle("a", "diverge")}
	if e := b.validerLot(ctx, lot); e != nil || lot[0].refus != ErrPlein || lot[1].refus != nil || lot[2].refus != ErrConflit || lire("SELECT utilises FROM sa_capacite") != "1" {
		t.Fatal(e, lot)
	}
	q.Limite = 256
	q.Cible = "https://example.invalid/"
	if b.precalculer(ctx, []depot{cle("a", "texte")}) {
		t.Fatal("effet externe")
	}
	q.Cible = ""
	q.Ordre = "groupe"
	if b.precalculer(ctx, []depot{cle("a", "texte")}) {
		t.Fatal("ordre requis")
	}
	q.Ordre = ""
	lot = make([]depot, 128)
	for i := range lot {
		lot[i] = cle(fmt.Sprint("cle", i), "volume")
	}
	if e := b.validerLot(ctx, lot); e != nil || lire("SELECT count(*) FROM sa_messages") != "131" {
		t.Fatal(e)
	}
}
func TestRefusLocalAsynchrone(t *testing.T) {
	ctx := context.Background()
	p := compiler(t, strings.Replace(exemple(t, "messagerie"), ": texte = message", ": booléen = faux", 1))
	b, e := Ouvrir(ctx, p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	q := p.Service.Files["messages"]
	if e = b.validerLot(ctx, []depot{{q: q, cle: "reprise", message: "essai"}}); e != nil {
		t.Fatal(e)
	}
	var etat string
	if e = b.db.QueryRow("SELECT etat FROM sa_messages").Scan(&etat); e != nil || etat != "attente" {
		t.Fatal(e, etat)
	}
}

func TestFormatsFile(t *testing.T) {
	re := regexp.MustCompile(motifCle)
	for _, s := range []string{"", "a_-003", " ", strings.Repeat("a", 96), strings.Repeat("X", 97), "<a>&", "bonjour", "le\u2028jour"} {
		if identifiant(s) != re.MatchString(s) || serialTexte(s) != serial(s) {
			t.Fatal(s)
		}
	}
	for i := 0; i < 256; i++ {
		s := string([]byte{'A', byte(i), '7'})
		if identifiant(s) != re.MatchString(s) || serialTexte(s) != serial(s) {
			t.Fatal(i)
		}
	}
}

// Une contrainte différée laisse réussir INSERT et échoue seulement à
// COMMIT. Aucune réponse du lot, y compris un rejeu, ne doit partir avant.
func TestConfirmationApresValidation(t *testing.T) {
	ctx, annuler := context.WithTimeout(context.Background(), 5*time.Second)
	defer annuler()
	p := compiler(t, exemple(t, "messagerie"))
	q := p.Service.Files["messages"]
	b, e := Ouvrir(ctx, p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	if e = b.validerLot(ctx, []depot{{q: q, cle: "a", message: "original"}}); e != nil {
		t.Fatal(e)
	}
	for _, req := range []string{
		"CREATE TABLE racine (id INTEGER PRIMARY KEY)",
		"CREATE TABLE lien (id INTEGER REFERENCES racine(id) DEFERRABLE INITIALLY DEFERRED)",
		"CREATE TRIGGER tardif AFTER INSERT ON sa_messages BEGIN INSERT INTO lien VALUES(42); END",
	} {
		if _, e = b.db.Exec(req); e != nil {
			t.Fatal(e)
		}
	}
	entrees := make(chan depot, 3)
	var reponses []chan error
	for _, d := range []depot{{q: q, cle: "a", message: "original"}, {q: q, cle: "a", message: "autre"}, {q: q, cle: "b", message: "nouveau"}} {
		d.rep = make(chan error, 1)
		reponses = append(reponses, d.rep)
		entrees <- d
	}
	fini := make(chan struct{})
	go func() { defer close(fini); b.lots(ctx, entrees) }()
	defer func() { annuler(); <-fini }()
	for _, rep := range reponses {
		select {
		case e := <-rep:
			if e == nil || errors.Is(e, ErrConflit) || !strings.Contains(e.Error(), "FOREIGN KEY") {
				t.Fatalf("réponse prématurée %v", e)
			}
		case <-ctx.Done():
			t.Fatal(ctx.Err())
		}
	}
	var n int
	if err := b.db.QueryRow("SELECT count(*) FROM sa_messages").Scan(&n); err != nil || n != 1 {
		t.Fatal(err, n)
	}
}

func TestTaillesEtRejeuxSQLite(t *testing.T) {
	ctx := context.Background()
	p := compiler(t, exemple(t, "messagerie"))
	b, e := Ouvrir(ctx, p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	q := p.Service.Files["messages"]
	for n := 1; n <= 128; n++ {
		lot := make([]depot, n)
		for i := range lot {
			lot[i] = depot{q: q, cle: fmt.Sprintf("c-%d", i), message: fmt.Sprintf("message %d · \"test\"\n", i)}
			if i%3 == 0 && i < n-1 {
				lot[i].message += "différent"
			}
		}
		if e := b.validerLot(ctx, lot); e != nil {
			t.Fatal(n, e)
		}
		for j, d := range lot {
			if (j%3 == 0 && j < n-1) != errors.Is(d.refus, ErrConflit) {
				t.Fatal("rejeu", n, j, d.refus)
			}
		}
	}
	var n int
	if e := b.db.QueryRow("SELECT count(*) FROM sa_messages WHERE etat='livré' AND essais=1").Scan(&n); e != nil || n != 128 {
		t.Fatal(n, e)
	}
}

func TestTramesGroupees(t *testing.T) {
	var b bytes.Buffer
	var buf [128]byte
	tailles := []int{0, 1, 123, 124, 125, 507, 508, 509, 512, MaxTrame, 7}
	for _, n := range tailles {
		if e := ecrireCourt(&b, strings.Repeat("x", n), buf[:]); e != nil {
			t.Fatal(e)
		}
	}
	var trop [4]byte
	binary.BigEndian.PutUint32(trop[:], MaxTrame+1)
	b.Write(trop[:])
	r := bufio.NewReaderSize(&b, 512)
	for _, n := range tailles {
		s, e := lireGroupe(r)
		if e != nil || s != strings.Repeat("x", n) {
			t.Fatal(n, e)
		}
	}
	if _, e := lireGroupe(r); e != ErrEntree {
		t.Fatal(e)
	}
	for n := 0; n < 12; n++ {
		var trame [12]byte
		binary.BigEndian.PutUint32(trame[:], 8)
		if _, e := lireGroupe(bufio.NewReader(bytes.NewReader(trame[:n]))); e == nil {
			t.Fatal("troncature", n)
		}
	}
}

func TestExpirationDuRecu(t *testing.T) {
	p := compiler(t, exemple(t, "messagerie"))
	s := serveur{p: p, file: make(chan depot, 4)}
	s.cfg.Cle = "essai"
	ctx := context.Background()
	delai := make(chan time.Time, 1)
	delai <- time.Now()
	ancien := make(chan error, 1)
	ecoute := p.Service.Ecoutes[0]
	if _, e := s.deposerTrame(ctx, ecoute, "essai\tcle\tmessage", ancien, delai); e != context.DeadlineExceeded {
		t.Fatal(e)
	}
	d := <-s.file
	d.rep <- nil
	suivant := make(chan error, 1)
	suivant <- ErrConflit
	if _, e := s.deposerTrame(ctx, ecoute, "essai\tcle\tautre", suivant, nil); e != ErrConflit {
		t.Fatal(e)
	}
	if len(ancien) != 1 {
		t.Fatal("reçu tardif consommé sur la mauvaise connexion")
	}
}

func TestRelectureSansNouvelleEcriture(t *testing.T) {
	p := compiler(t, exemple(t, "messagerie"))
	ctx := context.Background()
	b, e := Ouvrir(ctx, p, t.TempDir(), "")
	if e != nil {
		t.Fatal(e)
	}
	defer b.Fermer()
	q := p.Service.Files["messages"]
	ligne := func(k, v string) depot { return depot{q: q, cle: k, message: v} }
	depotInitial := func() []depot { return []depot{ligne("a", "alpha"), ligne("b", "bêta")} }
	for i := 0; i < 2; i++ {
		if e = b.validerLot(ctx, depotInitial()); e != nil {
			t.Fatal(e)
		}
	}
	if !b.ecrivain.lireAvant.Load() {
		t.Fatal("pas de prélecture")
	}
	if _, e = b.db.Exec("CREATE TRIGGER pas_ecrire BEFORE INSERT ON sa_messages BEGIN SELECT RAISE(ABORT,'insertion inattendue'); END"); e != nil {
		t.Fatal(e)
	}
	lot := append(depotInitial(), ligne("a", "ALPHA"), ligne("a", "alpha"))
	if e = b.validerLot(ctx, lot); e != nil || lot[0].refus != nil || lot[1].refus != nil || lot[2].refus != ErrConflit || lot[3].refus != nil {
		t.Fatal(e, lot)
	}
	if _, e = b.db.Exec("DROP TRIGGER pas_ecrire"); e != nil {
		t.Fatal(e)
	}
	lot = []depot{ligne("a", "alpha"), ligne("c", "neuf"), ligne("c", "autre"), ligne("b", "bêta")}
	if e = b.validerLot(ctx, lot); e != nil || lot[1].refus != nil || lot[2].refus != ErrConflit {
		t.Fatal(lot, e)
	}
	var v string
	if e = b.db.QueryRow("SELECT resultat FROM sa_messages WHERE cle='c'").Scan(&v); e != nil || v != "neuf" {
		t.Fatal(v, e)
	}
}

func TestGrouperPrets(t *testing.T) {
	var buf [128]depot
	for _, n := range []int{0, 1, 4, 5, 15, 16, 63, 64, 79, 80, 127, 128, 256} {
		ch := make(chan depot, n)
		for i := range n {
			ch <- depot{cle: fmt.Sprint(i + 1), message: "test"}
		}
		lot := grouperPrets(&buf, depot{cle: "0", message: "test"}, ch)
		if len(lot) != min(n+1, 128) || len(ch) != n+1-len(lot) {
			t.Fatal(n, len(lot), len(ch))
		}
		for i, d := range lot {
			if d.cle != fmt.Sprint(i) {
				t.Fatal("ordre", n, i)
			}
		}
		clear(lot)
	}
	texte := strings.Repeat("X", 65536)
	ch := make(chan depot, 30)
	for range cap(ch) {
		ch <- depot{message: texte}
	}
	if n := len(grouperPrets(&buf, depot{message: texte}, ch)); n != 16 || len(ch) != 15 {
		t.Fatal(n, len(ch))
	}
}

func TestOubliDesParametres(t *testing.T) {
	// Après une réponse complète, aucune valeur SQL ne doit subsister.
	var reserve parametresLot
	for i := range reserve {
		reserve[i] = "contenu"
	}
	reserve.reinitialiser(128)
	for _, v := range reserve {
		if v != nil {
			t.Fatal("valeur conservée")
		}
	}
}

func verifierJournal(t *testing.T, b *Base) {
	t.Helper()
	for requete, attendu := range map[string]string{"PRAGMA wal_autocheckpoint": "128", "PRAGMA synchronous": "2", "PRAGMA journal_mode": "wal", "PRAGMA foreign_keys": "1"} {
		var valeur string
		if err := b.db.QueryRow(requete).Scan(&valeur); err != nil || valeur != attendu {
			t.Fatal(requete, valeur, err)
		}
	}
}

func TestRafalesEtReouverture(t *testing.T) {
	ctx, fin := context.WithTimeout(context.Background(), 10*time.Second)
	defer fin()
	p := compiler(t, exemple(t, "messagerie"))
	q := p.Service.Files["messages"]
	d := t.TempDir()
	b, err := Ouvrir(ctx, p, d, "")
	if err != nil {
		t.Fatal(err)
	}
	verifierJournal(t, b)
	actif, stop := context.WithCancel(ctx)
	entrees := make(chan depot, 256)
	arret := make(chan struct{})
	go func() { defer close(arret); b.lots(actif, entrees) }()
	ferme := false
	defer func() {
		if !ferme {
			stop()
			<-arret
			b.Fermer()
		}
	}()
	nb := 0
	for _, n := range []int{1, 6, 79, 80, 88, 128, 129, 8, 1} {
		lot := make([]depot, n)
		for i := range lot {
			nb++
			lot[i] = depot{q: q, cle: fmt.Sprint("id", nb), message: fmt.Sprintf("élément %d \"test\"\n", nb), rep: make(chan error, 1)}
			entrees <- lot[i]
		}
		for _, x := range lot {
			select {
			case e := <-x.rep:
				if e != nil {
					t.Fatal(e)
				}
			case <-ctx.Done():
				t.Fatal(ctx.Err())
			}
		}
		var compte int
		if e := b.db.QueryRow("SELECT count(*) FROM sa_messages WHERE etat='livré' AND essais=1").Scan(&compte); e != nil || compte != nb {
			t.Fatal(compte, nb, e)
		}
	}
	stop()
	<-arret
	b.Fermer()
	ferme = true
	suite, err := Ouvrir(ctx, p, d, "")
	if err != nil {
		t.Fatal(err)
	}
	defer suite.Fermer()
	verifierJournal(t, suite)
	revus := []depot{{q: q, cle: "id1", message: "élément 1 \"test\"\n"}, {q: q, cle: "id1", message: "changé"}}
	if err = suite.validerLot(ctx, revus); err != nil || revus[0].refus != nil || !errors.Is(revus[1].refus, ErrConflit) {
		t.Fatal(err, revus)
	}
	var compte int
	if e := suite.db.QueryRow("SELECT count(*) FROM sa_messages").Scan(&compte); e != nil || compte != nb {
		t.Fatal(compte, nb, e)
	}
}
