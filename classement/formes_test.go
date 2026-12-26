package classement

import "testing"

func TestFormes(t *testing.T) {
	base := []Exemple{{"commande", "solde facture 45678 !"}, {"suivi", "livraison du colis demain"}}
	m, e := ApprendreFormes(base)
	if e != nil {
		t.Fatal(e)
	}
	for _, v := range base {
		r, e := m.Orienter(v.Texte, 0, "commande", 0)
		if e != nil || r.Classe != v.Classe {
			t.Fatal(r, e)
		}
	}
	for _, s := range []string{"⚑", "!!", "ҒЯФЬЪ", "€!!??", string([]byte{0xff})} {
		if r, _ := m.Classer(s, 0); r.Indice != 0 {
			t.Fatal(r)
		}
	}
	if _, e := m.Orienter("bonjour", 80, "commande", 10); e == nil {
		t.Fatal("seuil réduit")
	}
	if _, e := m.Orienter("bonjour", 0, "fantome", 55); e == nil {
		t.Fatal("classe absente")
	}
}
