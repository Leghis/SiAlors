package moteur

import (
	"fmt"
	"strings"
	"testing"
)

func TestSoixanteQuatre(t *testing.T) {
	for _, mode := range []string{"", " enrichi"} {
		s := "modèle demande" + mode + "\n"
		for j := 0; j < 64; j++ {
			s += fmt.Sprintf("  classe c%d \"mot%d mot%d\"\n", j, j, j)
		}
		suite := `  séparer c0 c63
  écarter "pas ici"
fin
règle tri
  entrée message : texte
  soit sujet = classer(demande, message, 0)
  si sujet = c63 alors proposer "Dernier"
  sinon vérifier
fin`
		p, e := Compiler(s + suite)
		if e != nil {
			t.Fatal(e)
		}
		for texte, ok := range map[string]bool{"mot63": true, "mot63 mot0": false, "pas ici mot63": false} {
			d, tr, e := p.Expliquer(map[string]string{"message": texte})
			if e != nil || (d.Proposition == "Dernier") != ok || !ok && tr.Etapes[0].Type != "prudence" {
				t.Fatal(mode, texte, d, tr, e)
			}
		}
		if _, e = Compiler(s + "  classe autre \"encore\"\n" + suite); e == nil || !strings.Contains(e.Error(), "64 classes") {
			t.Fatal(e)
		}
	}
}
