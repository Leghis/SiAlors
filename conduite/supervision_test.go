package conduite

import (
	"bytes"
	"encoding/json"
	"errors"
	"os"
	"sialors/moteur"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func environnementIA(t *testing.T) (*Pilote, Dossier, PolitiqueIA) {
	t.Helper()
	compiler := func(nom string) *moteur.Programme {
		b, e := os.ReadFile("../projets/intelligence/reclamation/" + nom + ".sialors")
		if e != nil {
			t.Fatal(e)
		}
		p, e := moteur.Compiler(string(b))
		if e != nil {
			t.Fatal(e)
		}
		q, e := p.AvecCapacites("escalade")
		if e != nil {
			t.Fatal(e)
		}
		return q
	}
	p, e := EnMemoire(compiler("local"), bytes.Repeat([]byte{1}, 32), droits)
	if e != nil {
		t.Fatal(e)
	}
	return p, Dossier{ID: "R1", Auteur: "auteur", Revision: "r1", Donnees: map[string]string{"message": "suivi du colis", "numero": "14"}}, PolitiqueIA{Second: compiler("second"), Version: "tri-1", Capacite: "escalade", Minimum: 60, Validite: 60}
}

func aucunOutil(t *testing.T, r Bilan) {
	t.Helper()
	if r.Nouveau {
		t.Fatal("résultat protégé inattendu")
	}
	for _, etape := range r.Trace.Etapes {
		if etape.Type == "outil" {
			t.Fatal("outil exécuté", etape)
		}
	}
}

func TestSupervisionIA(t *testing.T) {
	p, d, c := environnementIA(t)
	appeler := func(op, acteur, etat string, err error) Bilan {
		t.Helper()
		r, e := p.Superviser(op, d, acteur, c)
		if !errors.Is(e, err) || r.Etat != etat {
			t.Fatal(op, acteur, r, e)
		}
		if op != "reprendre" || e != nil {
			aucunOutil(t, r)
		}
		if e == nil {
			if r.Supervision == nil || r.Supervision.Moteur != moteur.Version || r.Supervision.Local.Version == r.Supervision.Second.Version || r.Supervision.Local.Reference != r.Supervision.Second.Reference || r.Supervision.Local.Emis <= 0 {
				t.Fatal(r)
			}
			brut, _ := json.Marshal(r)
			if strings.Contains(string(brut), d.Donnees["message"]) {
				t.Fatal("message dans la trace")
			}
		}
		return r
	}
	r := appeler("lancer", "", "en attente", nil)
	if r.Supervision.Relire || r.Supervision.Outil != "tracer" || r.Avis.Action != "vérifier" {
		t.Fatal(r)
	}
	r.Supervision.Relire = true // le reçu ne doit pas dépendre d'un alias détenu par l'appelant
	appeler("reprendre", "lea", "", ErrEtat)
	appeler("valider", "auteur", "", ErrDroit)
	appeler("valider", "autre", "", ErrDroit)
	appeler("valider", "lea", "validé", nil)
	c.Version = "tri-2"
	appeler("reprendre", "lea", "", ErrPortee)
	c.Version = "tri-1"
	c.Minimum++
	appeler("reprendre", "lea", "", ErrPortee)
	c.Minimum--
	c.Sources[0] = "change"
	appeler("reprendre", "lea", "", ErrPortee)
	c.Sources[0] = ""
	d.Revision = "r2"
	appeler("reprendre", "lea", "", ErrPortee)
	d.Revision = "r1"
	d.Donnees["numero"] = "15"
	appeler("reprendre", "lea", "", ErrPortee)
	d.Donnees["numero"] = "14"
	if _, e := p.Traiter("reprendre", d, "lea"); !errors.Is(e, ErrPortee) {
		t.Fatal(e)
	}
	r = appeler("reprendre", "lea", "terminé", nil)
	n := 0
	for _, etape := range r.Trace.Etapes {
		if etape.Type == "outil" && etape.Nom == "tracer" {
			n++
		}
	}
	if n != 1 || !r.Nouveau || r.Avis.Proposition != "Ouvrir le suivi" {
		t.Fatal(r)
	}
	appeler("reprendre", "lea", "", ErrDoublon)
	z := appeler("etat", "", "terminé", nil)
	if z.Avis != r.Avis || *r.Supervision != *z.Supervision {
		t.Fatal(z)
	}
	for _, b := range p.r.(*memoire).fichiers {
		if bytes.Contains(b, []byte("suivi du colis")) {
			t.Fatal("message dans un reçu")
		}
	}
}

func TestAvisIAEnConflit(t *testing.T) {
	for _, test := range []struct{ message, motif string }{
		{"livraison colis suivi facture", "sujets incompatibles"},
		{"ne concerne pas le colis", "expression à relire"},
		{"ZZZXQQ", "classement incertain"},
		{"suivi du colis", "désaccord entre les avis"},
	} {
		p, d, c := environnementIA(t)
		if test.motif == "désaccord entre les avis" {
			b, _ := os.ReadFile("../projets/intelligence/reclamation/second.sialors")
			s := strings.NewReplacer("classe livraison ", "classe facture ", "classe facture ", "classe livraison ").Replace(string(b))
			// Réordonner les déclarations pour conserver la table des étiquettes.
			lignes := strings.Split(s, "\n")
			for i := 5; i < 9; i++ {
				lignes[i], lignes[i+4] = lignes[i+4], lignes[i]
			}
			var e error
			c.Second, e = moteur.Compiler(strings.Join(lignes, "\n"))
			if e != nil {
				t.Fatal(e)
			}
		}
		d.Donnees["message"] = test.message
		r, e := p.Superviser("lancer", d, "", c)
		if e != nil || r.Etat != "à relire" || r.Supervision.Motif != test.motif || r.Supervision.Outil != "" || r.Capacite != "" || !r.Supervision.Relire {
			t.Fatal(test, r, e, r.Supervision)
		}
		aucunOutil(t, r)
		for _, op := range []string{"valider", "reprendre"} {
			if _, e = p.Superviser(op, d, "lea", c); !errors.Is(e, ErrEtat) {
				t.Fatal(op, e)
			}
		}
	}
}

func TestAvisIATempsEtRetrait(t *testing.T) {
	for _, cas := range []string{"expiration", "futur", "retrait", "apres", "revoquer", "refuser"} {
		p, d, c := environnementIA(t)
		now := time.Unix(1_000, 0)
		p.maintenant = func() time.Time { return now }
		if _, e := p.Superviser("lancer", d, "", c); e != nil {
			t.Fatal(e)
		}
		if cas == "refuser" {
			if _, e := p.Superviser("refuser", d, "lea", c); e != nil {
				t.Fatal(e)
			}
		} else if _, e := p.Superviser("valider", d, "lea", c); e != nil {
			t.Fatal(e)
		}
		attendu := ErrEtat
		switch cas {
		case "expiration":
			now = now.Add(60 * time.Second)
			attendu = ErrExpire
		case "futur":
			now = now.Add(-time.Second)
			attendu = ErrExpire
		case "retrait":
			p.droit = func(string, string) bool { return false }
			attendu = ErrDroit
		case "apres":
			n := 0
			p.droit = func(string, string) bool { n++; return n == 1 }
			attendu = ErrDroit
		case "revoquer":
			if _, e := p.Superviser("revoquer", d, "lea", c); e != nil {
				t.Fatal(e)
			}
		}
		if r, e := p.Superviser("reprendre", d, "lea", c); !errors.Is(e, attendu) || r.Nouveau {
			t.Fatal(cas, e, r)
		}
	}
}

func TestRepriseSupervisionUnique(t *testing.T) {
	p, d, c := environnementIA(t)
	for _, op := range []string{"lancer", "valider"} {
		if _, e := p.Superviser(op, d, "lea", c); e != nil {
			t.Fatal(e)
		}
	}
	var wg sync.WaitGroup
	var nouveau atomic.Int32
	for range 20 {
		wg.Go(func() {
			r, e := p.Superviser("reprendre", d, "lea", c)
			if e == nil && r.Nouveau {
				nouveau.Add(1)
			} else if !errors.Is(e, ErrDoublon) {
				t.Error(r, e)
			}
		})
	}
	wg.Wait()
	if nouveau.Load() != 1 {
		t.Fatal(nouveau.Load())
	}
}
