package moteur

import (
	"encoding/csv"
	"os"
	"strings"
	"testing"
)

func BenchmarkAssistance(b *testing.B) {
	prog, err := os.ReadFile("../projets/assistance/tri.sialors")
	if err != nil {
		b.Fatal(err)
	}
	data, err := os.ReadFile("../projets/assistance/controle.csv")
	if err != nil {
		b.Fatal(err)
	}
	rows, e := csv.NewReader(strings.NewReader(string(data))).ReadAll()
	if e != nil || len(rows) != 37 {
		b.Fatal(e)
	}
	var lot []map[string]string
	for _, r := range rows[1:] {
		lot = append(lot, map[string]string{"message": r[1]})
	}
	for _, c := range []struct {
		nom, programme string
		relire         int
	}{
		{"classique", strings.Replace(string(prog), "demande enrichi", "demande", 1), 29},
		{"enrichi", string(prog), 21},
	} {
		p, e := Compiler(c.programme)
		if e != nil {
			b.Fatal(e)
		}
		b.Run(c.nom, func(b *testing.B) {
			b.ReportAllocs()
			for b.Loop() {
				relire := 0
				for _, m := range lot {
					d, e := p.Evaluer(m)
					if e != nil {
						b.Fatal(e)
					}
					if d.Action == "vérifier" {
						relire++
					}
				}
				if relire != c.relire {
					b.Fatal(relire)
				}
			}
		})
	}
}
