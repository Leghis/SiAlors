package programme

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"testing"
)

func TestServices(t *testing.T) {
	for _, n := range []string{"boutique", "messagerie", "client", "echo", "parallele"} {
		b, e := os.ReadFile("../projets/services/" + n + "/principal.sialors")
		if e != nil {
			t.Fatal(e)
		}
		p, e := Compiler(string(b), nil)
		if e != nil {
			t.Errorf("%s : %v", n, e)
			continue
		}
		if n == "parallele" {
			r, e := p.Executer(Options{})
			if e != nil || r.Sortie != "30\n" {
				t.Errorf("%+v %v", r, e)
			}
			ctx, cancel := context.WithCancel(context.Background())
			cancel()
			_, e = p.Executer(Options{Contexte: ctx})
			if e == nil {
				t.Error("annulation attendue")
			}
		}
		if n == "boutique" {
			for _, s := range []string{strings.Replace(string(b), "en transaction", "", 1), strings.Replace(string(b), "depuis catalogue", "depuis secret", 1), strings.Replace(string(b), "requiert vente\n  route POST", "requiert public\n  route POST", 1), strings.Replace(string(b), "stock.lister(20, 0)", "stock.supprimer(\"A\")", 1)} {
				if _, e := Compiler(s, nil); e == nil {
					t.Fatal("déclaration non sûre acceptée")
				}
			}
		}
	}
}

// Les descriptions des services existants doivent rester lisibles à l’octet
// près par les outils de la dev.6, y compris les empreintes du comparatif.
func TestServiceSansRelationDev6(t *testing.T) {
	for _, cas := range []struct{ chemin, somme string }{
		{"../projets/services/boutique/principal.sialors", "2003943246d2991e3bffe98da8b38ad72f753bfbeedd864c86172e70d2a87797"},
		{"../banc/autonomie/achats-dev4.sialors", "6794c54b7d39927c366e99756cd351dfeb3357d390ae2c38486252763aba541c"},
	} {
		s, err := os.ReadFile(cas.chemin)
		if err != nil {
			t.Fatal(err)
		}
		p, err := Compiler(string(s), nil)
		if err != nil {
			t.Fatal(err)
		}
		body, err := json.Marshal(p.Service)
		if err != nil {
			t.Fatal(err)
		}
		if somme := fmt.Sprintf("%x", sha256.Sum256(body)); somme != cas.somme {
			t.Errorf("%s : description de service modifiée (%s)", cas.chemin, somme)
		}
	}
	relation := Table{Relations: []Relation{{Champ: "commande", Table: "commandes", Vue: "Rapprochement"}}}
	b, err := json.Marshal(relation)
	var lu Table
	if err != nil || json.Unmarshal(b, &lu) != nil || len(lu.Relations) != 1 || lu.Relations[0] != relation.Relations[0] {
		t.Fatal("la relation explicite doit rester présente")
	}
}
