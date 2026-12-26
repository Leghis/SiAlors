package moteur

import (
	"encoding/csv"
	"os"
	"strings"
	"testing"
)

// Les 54 exemples comprennent des saisies sans aucun mot connu. On retire
// les entrées du fichier avant le chronométrage pour isoler le calcul.
func BenchmarkTriMetier(b *testing.B) {
	source, e := os.ReadFile("../projets/tri/boutique.sialors")
	if e != nil {
		b.Fatal(e)
	}
	p, e := Compiler(string(source))
	if e != nil {
		b.Fatal(e)
	}
	var dossiers []map[string]string
	for _, nom := range []string{"evaluation", "contraste"} {
		src, err := os.ReadFile("../projets/tri/" + nom + ".csv")
		if err != nil {
			b.Fatal(err)
		}
		rows, err := csv.NewReader(strings.NewReader(string(src))).ReadAll()
		if err != nil {
			b.Fatal(err)
		}
		for _, row := range rows[1:] {
			dossiers = append(dossiers, map[string]string{"message": row[1]})
		}
	}
	if len(dossiers) != 54 {
		b.Fatal("corpus incomplet")
	}
	b.ReportAllocs()
	for b.Loop() {
		relire := 0
		for _, m := range dossiers {
			d, err := p.Evaluer(m)
			if err != nil {
				b.Fatal(err)
			}
			if d.Action == "vérifier" {
				relire++
			}
		}
		if relire != 23 {
			b.Fatal("relectures", relire)
		}
	}
}
