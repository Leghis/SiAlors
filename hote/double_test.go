package hote

import (
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestDeuxValidations(t *testing.T) {
	p := programme(t, regle)
	d := dossier()
	var actif atomic.Bool
	actif.Store(true)
	autorise := func(qui, cap string) bool {
		return cap == "partage" && (qui == "Maya" || qui == "Sacha" && actif.Load())
	}
	nouveau := func() DoubleAccord {
		a, e := OuvrirDouble(p, d, time.Minute, autorise)
		if e != nil {
			t.Fatal(e)
		}
		return a
	}
	a := nouveau()
	if _, e := a.Utiliser(p, d); e != ErrIncomplet {
		t.Fatal(e)
	}
	for _, qui := range []string{d.Sujet, "inconnu", ""} {
		if a.Valider(p, d, qui) != ErrRelecteur {
			t.Fatal(qui)
		}
	}
	if a.Valider(p, d, "Maya") != nil || a.Valider(p, d, "Maya") != ErrRelecteur {
		t.Fatal("doublon")
	}
	if _, e := a.Utiliser(p, d); e != ErrIncomplet {
		t.Fatal(e)
	}
	b := a
	if e := b.Valider(p, d, "Sacha"); e != nil {
		t.Fatal(e)
	}
	var wg sync.WaitGroup
	var n atomic.Int32
	for range 64 {
		wg.Go(func() {
			if r, e := a.Utiliser(p, d); e == nil && r.Proposition == "Relecture" {
				n.Add(1)
			}
		})
	}
	wg.Wait()
	if n.Load() != 1 {
		t.Fatal(n.Load())
	}
	if b.Valider(p, d, "Sacha") != ErrUtilise {
		t.Fatal()
	}
	a = nouveau()
	a.Valider(p, d, "Sacha")
	a.Valider(p, d, "Maya")
	actif.Store(false)
	if r, e := a.Utiliser(p, d); e != ErrRevoque || r.Action != "vérifier" {
		t.Fatal(r, e)
	}
	actif.Store(true)
	if _, e := a.Utiliser(p, d); e != ErrRevoque {
		t.Fatal(e)
	}
	a = nouveau()
	a.Valider(p, d, "Maya")
	modif := d
	modif.Revision = "v2"
	if e := a.Valider(p, modif, "Sacha"); e != ErrModification {
		t.Fatal(e)
	}
	if e := a.Valider(p, d, "Sacha"); e != ErrUtilise {
		t.Fatal(e)
	}
	a = nouveau()
	a.etat.accord.etat.limite = time.Now().Add(-time.Minute)
	if e := a.Valider(p, d, "Maya"); e != ErrExpire {
		t.Fatal(e)
	}
	a, _ = OuvrirDouble(p, d, time.Minute, func(_, _ string) bool { a.Revoquer(); return true })
	if e := a.Valider(p, d, "Maya"); e != ErrRevoque {
		t.Fatal(e)
	}
	if _, e := OuvrirDouble(p, d, 0, autorise); e == nil {
		t.Fatal()
	}
	if _, e := OuvrirDouble(p, d, time.Minute, nil); e == nil {
		t.Fatal()
	}
	var absent DoubleAccord
	absent.Revoquer()
	if absent.Valider(p, d, "Maya") == nil {
		t.Fatal()
	}
	if _, e := absent.Utiliser(p, d); e == nil {
		t.Fatal()
	}
}
