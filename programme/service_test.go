package programme

import (
	"context"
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
