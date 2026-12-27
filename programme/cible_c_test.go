package programme

import (
	"strings"
	"testing"
)

func TestEmissionCalcul(t *testing.T) {
	p, err := Compiler(`fonction doubler(n : entier) : entier = 2 * n

programme calcul
  pour chaque n dans intervalle(0, 10)
    afficher doubler(n)
  fin
fin

test "un seul"
  vérifier doubler(1) = 2 sinon "message réservé au test"
fin`, nil)
	if err != nil {
		t.Fatal(err)
	}
	a, err := p.SourceC()
	if err != nil {
		t.Fatal(err)
	}
	b, err := p.SourceC()
	if err != nil || a != b || len(a) > MaxSourceC || !strings.Contains(a, "int main(") || strings.Contains(a, "message réservé") || strings.Contains(a, "doubler(") {
		t.Fatalf("source non déterministe ou incomplète : %v", err)
	}
	if s := citerC("??/\n\"\\\x00é9"); s != `"\077\077/\012\042\134\000\303\2519"` {
		t.Fatal(s)
	}
	for x := range 256 {
		s := citerC(string([]byte{byte(x)}))
		if len(s) != 3 && len(s) != 6 || strings.ContainsAny(s, "?\r\n\x00") {
			t.Fatalf("octet %d, littéral %q", x, s)
		}
	}
}

func TestRefusCalcul(t *testing.T) {
	if s, e := (*Programme)(nil).SourceC(); e == nil || s != "" {
		t.Fatal("programme absent")
	}
	for _, source := range []string{
		"programme calcul\n  afficher 2\nfin\ntest \"un échec\"\n  vérifier faux\nfin",
		"programme calcul\n  requiert horloge\n  afficher horloge()\nfin",
		"programme calcul\n  afficher flottant(1)\nfin",
		"programme calcul\n  afficher 1\nfin\nfonction ignore(n : entier) : flottant = flottant(n)",
	} {
		p, err := Compiler(source, nil)
		if err != nil {
			t.Errorf("ce témoin doit être valide pour SIA2 : %v", err)
			continue
		}
		if s, e := p.SourceC(); e == nil || s != "" {
			t.Errorf("source émise malgré un refus attendu pour %s", source)
		}
	}
}
