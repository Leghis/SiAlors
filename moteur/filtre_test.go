package moteur

import (
	"strings"
	"testing"
)

func TestFiltreOutil(t *testing.T) {
	source := exempleFlux(t, "recours")
	p, e := Compiler(strings.Replace(source, "message, heures)", "message, 1 / heures)", 1))
	if e != nil {
		t.Fatal(e)
	}
	m := map[string]string{"message": "colis livraison", "heures": "0"}
	if _, _, e = p.Expliquer(m); e == nil {
		t.Fatal("argument de contrôle inoffensif")
	}
	if _, _, e = p.ExpliquerSousControle(m, nil); e == nil {
		t.Fatal("filtre absent")
	}
	appele := 0
	for range 3 {
		d, tr, e := p.ExpliquerSousControle(m, func(v AvisAgent) bool {
			appele++
			if v.Agent != "accueil" || v.Outil != "suivi" || v.Classe != "livraison" || v.Classes[0] != "livraison" || v.Ligne != 18 {
				t.Fatal(v)
			}
			v.Classes[0] = "autre"
			return false
		})
		if e != nil || d.Action != "vérifier" || d.Ligne != 18 {
			t.Fatal(d, e)
		}
		for _, v := range tr.Etapes {
			if v.Type == "outil" {
				t.Fatal(v)
			}
		}
		if _, _, e = p.Expliquer(m); e == nil {
			t.Fatal("filtre conservé par le contexte")
		}
	}
	if appele != 3 {
		t.Fatal(appele)
	}
	m["message"] = "texte sans indice"
	d, tr, e := p.ExpliquerSousControle(m, func(v AvisAgent) bool { return true })
	if e != nil || d.Action != "vérifier" {
		t.Fatal(d, tr, e)
	}
	for _, v := range tr.Etapes {
		if v.Type == "outil" {
			t.Fatal(v)
		}
	}
}
