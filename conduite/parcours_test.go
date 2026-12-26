package conduite

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sialors/moteur"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func config(t *testing.T) (*moteur.Programme, Dossier, []byte) {
	t.Helper()
	src, e := os.ReadFile("../exemples/recours/regle.sialors")
	if e != nil {
		t.Fatal(e)
	}
	p, e := moteur.Compiler(string(src))
	if e != nil {
		t.Fatal(e)
	}
	return p, Dossier{"A12", "r1", "auteur", map[string]string{"message": "privé montant paiement", "heures": "30"}}, []byte(strings.Repeat("x", 32))
}
func droits(qui, nom string) bool { return qui == "lea" && nom == "escalade" }
func essai(t *testing.T, p *Pilote, d Dossier, op, qui, etat string, err error) Bilan {
	t.Helper()
	r, e := p.Traiter(op, d, qui)
	if !errors.Is(e, err) || r.Etat != etat || strings.Contains(fmt.Sprint(r), "privé") {
		t.Fatal(op, r, e)
	}
	return r
}
func TestEtats(t *testing.T) {
	programme, d, cle := config(t)
	if _, e := EnMemoire(programme, cle[:8], droits); e == nil {
		t.Fatal("clé courte")
	}
	if _, e := EnMemoire(programme, cle, nil); e == nil {
		t.Fatal("politique absente")
	}
	if _, e := EnMemoire(nil, cle, droits); e == nil {
		t.Fatal("programme absent")
	}
	for _, action := range []string{"refuser", "revoquer", "reprendre"} {
		p, e := EnMemoire(programme, cle, droits)
		if e != nil {
			t.Fatal(e)
		}
		essai(t, p, d, "etat", "", "", ErrAbsence)
		essai(t, p, d, "lancer", "", "en attente", nil)
		essai(t, p, d, "etat", "", "en attente", nil)
		essai(t, p, d, "lancer", "", "", ErrDoublon)
		essai(t, p, d, "reprendre", "", "", ErrEtat)
		essai(t, p, d, "valider", "auteur", "", ErrDroit)
		essai(t, p, d, "valider", "intrus", "", ErrDroit)
		if action == "refuser" {
			essai(t, p, d, action, "lea", "refusé", nil)
			essai(t, p, d, "etat", "", "refusé", nil)
			essai(t, p, d, "valider", "lea", "", ErrEtat)
			essai(t, p, d, "reprendre", "", "", ErrEtat)
			continue
		}
		essai(t, p, d, "valider", "lea", "validé", nil)
		essai(t, p, d, "refuser", "lea", "", ErrEtat)
		essai(t, p, d, "revoquer", "intrus", "", ErrDroit)
		if action == "revoquer" {
			essai(t, p, d, action, "lea", "révoqué", nil)
			essai(t, p, d, "etat", "", "révoqué", nil)
			essai(t, p, d, "reprendre", "", "", ErrEtat)
			continue
		}
		d2 := d
		d2.Revision = "r2"
		essai(t, p, d2, "reprendre", "", "", ErrPortee)
		d2 = d
		d2.Auteur = "autre"
		essai(t, p, d2, "reprendre", "", "", ErrPortee)
		d2 = d
		d2.Donnees = map[string]string{"message": "autre", "heures": "31"}
		essai(t, p, d2, "reprendre", "", "", ErrPortee)
		p.droit = func(string, string) bool { return false }
		essai(t, p, d, "reprendre", "", "", ErrDroit)
		p.droit = droits
		x := essai(t, p, d, "reprendre", "", "terminé", nil)
		if !x.Nouveau || x.Avis.Proposition != "Ouvrir un dossier" {
			t.Fatal(x)
		}
		essai(t, p, d, "reprendre", "", "", ErrDoublon)
		x = essai(t, p, d, "etat", "", "terminé", nil)
		if x.Nouveau || x.Trace.Action != x.Avis.Action {
			t.Fatal(x)
		}
	}
}
func TestAucuneDelegation(t *testing.T) {
	src, d, cle := config(t)
	for texte, etat := range map[string]string{"colis facture": "à relire", "colis retard": "terminé"} {
		p, e := EnMemoire(src, cle, droits)
		if e != nil {
			t.Fatal(e)
		}
		d.Donnees["message"] = texte
		essai(t, p, d, "lancer", "", etat, nil)
		essai(t, p, d, "etat", "", etat, nil)
		essai(t, p, d, "valider", "lea", "", ErrEtat)
		essai(t, p, d, "modifier", "", "", ErrEtat)
	}
	d.ID = "../mauvais"
	p, _ := EnMemoire(src, cle, droits)
	essai(t, p, d, "lancer", "", "", ErrIdentite)
}
func TestTemps(t *testing.T) {
	src, d, cle := config(t)
	date := time.Now()
	for _, phase := range []string{"valider", "reprendre"} {
		for _, avance := range []time.Duration{15 * time.Minute, -time.Second} {
			maintenant := date
			p, _ := EnMemoire(src, cle, droits)
			p.maintenant = func() time.Time { return maintenant }
			essai(t, p, d, "lancer", "", "en attente", nil)
			if phase == "reprendre" {
				essai(t, p, d, "valider", "lea", "validé", nil)
			}
			p.droit = func(string, string) bool { maintenant = date.Add(avance); return true }
			essai(t, p, d, phase, "lea", "", ErrExpire)
			essai(t, p, d, "etat", "", "", ErrExpire)
		}
	}
}
func TestRepriseDisque(t *testing.T) {
	src, d, cle := config(t)
	dir := t.TempDir()
	root, e := os.OpenRoot(dir)
	if e != nil {
		t.Fatal(e)
	}
	defer root.Close()
	p, e := Ouvrir(src, root, cle, droits)
	if e != nil {
		t.Fatal(e)
	}
	essai(t, p, d, "lancer", "", "en attente", nil)
	p, e = Ouvrir(src, root, cle, droits)
	if e != nil {
		t.Fatal(e)
	}
	essai(t, p, d, "valider", "lea", "validé", nil)
	autre, e := Ouvrir(src, root, []byte(strings.Repeat("y", 32)), droits)
	if e != nil {
		t.Fatal(e)
	}
	essai(t, autre, d, "reprendre", "", "", ErrRecu)
	var wg sync.WaitGroup
	var n atomic.Int32
	for i := 0; i < 32; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			q, e := Ouvrir(src, root, cle, droits)
			if e != nil {
				t.Error(e)
				return
			}
			r, e := q.Traiter("reprendre", d, "")
			if e == nil && r.Nouveau {
				n.Add(1)
			} else if !errors.Is(e, ErrDoublon) {
				t.Error(e)
			}
		}()
	}
	wg.Wait()
	if n.Load() != 1 {
		t.Fatal(n.Load())
	}
	fs, e := os.ReadDir(dir)
	if e != nil || len(fs) != 3 {
		t.Fatal(fs, e)
	}
	for _, f := range fs {
		b, e := os.ReadFile(filepath.Join(dir, f.Name()))
		if e != nil || strings.Contains(string(b), "privé") || strings.Contains(string(b), string(cle)) {
			t.Fatal(e)
		}
	}
	cible := filepath.Join(dir, fs[0].Name())
	if e = os.WriteFile(cible, []byte("{}"), 0600); e != nil {
		t.Fatal(e)
	}
	essai(t, p, d, "etat", "", "", ErrRecu)
	if e = os.Remove(cible); e != nil {
		t.Fatal(e)
	}
	if e = os.Symlink(fs[1].Name(), cible); e != nil {
		t.Fatal(e)
	}
	essai(t, p, d, "etat", "", "", ErrStockage)
}
func TestCourseRevoquer(t *testing.T) {
	src, d, cle := config(t)
	for i := 0; i < 25; i++ {
		p, _ := EnMemoire(src, cle, droits)
		essai(t, p, d, "lancer", "", "en attente", nil)
		essai(t, p, d, "valider", "lea", "validé", nil)
		sorties := make(chan Bilan, 2)
		for _, op := range []string{"reprendre", "revoquer"} {
			go func() { r, _ := p.Traiter(op, d, "lea"); sorties <- r }()
		}
		a, b := <-sorties, <-sorties
		if (a.Etat == "") == (b.Etat == "") {
			t.Fatal(a, b)
		}
	}
}
