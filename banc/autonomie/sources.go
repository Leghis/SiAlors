package main

// Chaque source n'est utilisée qu'une fois par chemin. Le témoin et le
// compilateur SIA2 travaillent sur les mêmes octets, sans document ouvert.
import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"os"
	"runtime"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
	"strings"
)

func sourceTarifs(n, essai int) (string, string) {
	var b, attendu strings.Builder
	for j := 0; j < n; j++ {
		seuil := 1 + (essai*17+j*7)%113
		tarif := 1 + (essai+j*5)%17
		fmt.Fprintf(&b, "fonction atelier_%d(x : entier) : entier\n  si x < %d alors\n    retourner x * %d\n  fin\n  retourner x * %d + %d\nfin\n", j, seuil, tarif, tarif+1, essai+1)
	}
	fmt.Fprintf(&b, "programme commandes_%d\n", essai)
	for j := 0; j < n; j++ {
		x := (essai*73 + j*13) % 151
		fmt.Fprintf(&b, "  afficher atelier_%d(%d)\n", j, x)
		resultat := x * (1 + (essai+j*5)%17)
		if x >= 1+(essai*17+j*7)%113 {
			resultat += x + essai + 1
		}
		fmt.Fprintln(&attendu, resultat)
	}
	b.WriteString("fin\n")
	return b.String(), attendu.String()
}

func testerSources(c *programme.Programme) {
	var jeux []etape
	for _, taille := range []int{1, 16, 128} {
		cas := etape{Nom: strconv.Itoa(taille), Mesures: map[string]*mesure{"Go": {}, "SIA2": {}}}
		h := sha256.New()
		for j := 0; j < tours+4; j++ {
			source, attendu := sourceTarifs(taille, j)
			if j >= 4 {
				fmt.Fprintf(h, "%d:%s%d:%s", len(source), source, len(attendu), attendu)
			}
			goDirect := func() any { return ok(ok(programme.Charger(source, nil)).Compiler()) }
			siac := func() any { return lier(c, source) }
			for k := 0; k < 2; k++ {
				id, fn := "Go", goDirect
				if (j+k)%2 != 0 {
					id, fn = "SIA2", siac
				}
				if j < 4 {
					puits = fn()
				} else {
					runtime.GC()
					cas.Mesures[id].prendre(fn)
				}
				// Tout le programme est exécuté et vérifié hors mesure.
				v := ok(puits.(*programme.Programme).Executer(programme.Options{}))
				if v.Sortie != attendu {
					panic("tarif incorrect")
				}
			}
		}
		for _, m := range cas.Mesures {
			m.finir()
		}
		cas.Empreinte = fmt.Sprintf("%x", h.Sum(nil))
		jeux = append(jeux, cas)
	}
	e := json.NewEncoder(os.Stdout)
	e.SetIndent("", "  ")
	if err := e.Encode(map[string]any{"version": moteur.Version, "cpu": runtime.GOARCH, "tours": tours, "cas": jeux}); err != nil {
		panic(err)
	}
}
