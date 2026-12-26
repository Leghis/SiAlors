package coeur

import (
	"os"
	"testing"
)

func TestReconstruction(t *testing.T) {
	b, _ := os.ReadFile("../compilateur/amorce.sio")
	s, _ := os.ReadFile("../compilateur/compilateur.sialors")
	m, e := Charger(string(b))
	if e != nil {
		t.Fatal(e)
	}
	c, e := m.Compiler(string(s))
	if e != nil {
		t.Fatal(e)
	}
	if c != string(b) {
		t.Fatal("amorce différente", len(c), len(b))
	}
}

func TestRefusEtLimites(t *testing.T) {
	b, e := os.ReadFile("../compilateur/amorce.sio")
	if e != nil {
		t.Fatal(e)
	}
	c, e := Charger(string(b))
	if e != nil {
		t.Fatal(e)
	}
	for _, s := range []string{string(make([]byte, MaxSource+1)), string(make([]byte, 2049)), "\xff", "programme x\n  afficher inconnu\nfin\n", "programme x\n  afficher 4 - \"quatre\"\nfin\n"} {
		if _, e := c.Compiler(s); e == nil {
			t.Fatal("acceptation inattendue")
		}
	}
	for _, ir := range []string{"", "SIA1|", "SIA1|Px|R../f|fin|", "SIA1|Px|jabsent|fin|", "SIA1|Px|Pz|", "SIA1|Px|:d|:d|fin|"} {
		if _, e := Charger(ir); e == nil {
			t.Fatal(ir)
		}
	}
	for _, src := range []string{"programme x\n  afficher 4 / 0\nfin\n", "utiliser fichiers\nprogramme x\n  requiert lecture \"exemple.csv\"\n  afficher fichiers.lire(\"exemple.csv\")\nfin\n"} {
		ir, e := c.Compiler(src)
		if e != nil {
			if src[0] == 'u' {
				t.Fatal(e)
			}
			continue
		}
		p, e := Charger(ir)
		if e != nil {
			t.Fatal(e)
		}
		if out, e := p.Executer(nil); e == nil || out != "" {
			t.Fatal(out, e)
		}
	}
}
func FuzzImage(f *testing.F) {
	for _, s := range []string{"SIA1|Px|fin|", "SIA1|#1|Px|t4:test|aff|fin|", "SIA1|Fplus:2|fin|Ptest|fin|", "SIA1|Px||", "SIA1|Px|Ressai|fin|"} {
		f.Add(s)
	}
	f.Fuzz(func(t *testing.T, s string) {
		if len(s) > 8192 {
			return
		}
		p, e := Charger(s)
		if e == nil && p == nil {
			t.Fatal("image sans code")
		}
	})
}
