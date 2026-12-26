package programme

import (
	"context"
	"encoding/binary"
	"fmt"
	"math/rand/v2"
	"os"
	"strconv"
	"strings"
	"sync"
	"testing"
)

func TestHuitChiffres(t *testing.T) {
	for i := 0; i < 8; i++ {
		for v := range 256 {
			s := []byte("93457208")
			s[i] = byte(v)
			x, ok := huitChiffres(binary.BigEndian.Uint64(s))
			if ok != (v >= '0' && v <= '9') {
				t.Fatal(i, v, ok)
			}
			if ok && fmt.Sprintf("%08d", x) != string(s) {
				t.Fatal(i, string(s), x)
			}
		}
	}
}

func fluxTest(t *testing.T, nom string) string {
	t.Helper()
	b, e := os.ReadFile("../banc/v2/" + nom + ".sialors")
	if e != nil {
		t.Fatal(e)
	}
	return string(b)
}
func echantillon(n, div int) string {
	var buf strings.Builder
	rng := rand.New(rand.NewPCG(931, 18))
	for _, j := range rng.Perm(n) {
		fmt.Fprintln(&buf, int64(j)*int64(div)+int64(rng.IntN(div)))
	}
	return buf.String()
}
func comparaisonRepartition(t *testing.T, p *Programme, s string, opt Options) {
	t.Helper()
	lectures := 0
	opt.Acces = func(d, v string) (string, error) {
		if d != "lecture:mesures.txt" || v != "" {
			t.Fatal(d, v)
		}
		lectures++
		return s, nil
	}
	sans := *p
	sans.repartition = nil
	sans.choix = nil
	a, e := p.Executer(opt)
	nb := lectures
	b, f := sans.Executer(opt)
	if a != b || fmt.Sprint(e) != fmt.Sprint(f) || nb > 1 || lectures != nb*2 {
		t.Fatalf("lot %d, contrôles %d, sorties %d/%d, opérations %d/%d, octets %d/%d, erreurs %v / %v", len(s), lectures, len(a.Sortie), len(b.Sortie), a.Operations, b.Operations, a.Memoire, b.Memoire, e, f)
	}
}
func deuxLots(t *testing.T, c *Programme, s string) (*Programme, *Programme, error, error) {
	var m map[string]string
	if strings.Contains(s, "utiliser series") {
		src, _ := Standard("series")
		m = map[string]string{"series": src}
	}
	return deuxTypes(t, c, s, m)
}
func TestRepartition(t *testing.T) {
	c := amorcer(t)
	for _, nom := range []string{"quais", "quais-direct"} {
		origine := fluxTest(t, nom)
		for _, dims := range [][2]int{{8, 100000}, {3, 97}, {15, 1000000000}, {2, 2}, {64, 505}} {
			g, d := dims[0], dims[1]
			s := strings.NewReplacer("100000", strconv.Itoa(d), "% 8", "% "+strconv.Itoa(g), "0, 8)", "0, "+strconv.Itoa(g)+")", "[0, 0, 0, 0, 0, 0, 0, 0]", "["+strings.Repeat("0, ", g-1)+"0]").Replace(origine)
			a, b, e, f := deuxLots(t, c, s)
			if e != nil || f != nil {
				t.Fatal(e, f)
			}
			for _, p := range []*Programme{a, b} {
				if p.repartition == nil || p.repartition.groupes != g {
					t.Fatal(nom, dims, p.repartition)
				}
				for _, n := range []int{256, 513, 1009} {
					x := echantillon(n, d)
					m := machine{p: p, profondeur: 1, op: Options{Budget: Budget}}
					if !p.repartition.executer(&m, x) {
						t.Fatal("repli inattendu", nom, n, dims)
					}
					comparaisonRepartition(t, p, x, Options{})
				}
				if g != 8 {
					continue
				}
				x := echantillon(512, d)
				for _, v := range []string{"", x + "1\n", x + "1x\n", x + "-5\n", x + " \n", x + "10000200000\n", x + "9223372036854775807\n", x + "18446744073709551616\n", x + "+1\n", x + "00099900000\n", strings.TrimSuffix(x, "\n"), strings.ReplaceAll(x, "\n", "\r\n"), x + "\n", echantillon(16385, d)} {
					comparaisonRepartition(t, p, v, Options{})
				}
				// Même case pour des valeurs différentes, y compris après
				// débordement dans le dictionnaire de secours.
				var melange strings.Builder
				for j := range 600 {
					k := int64(1_000_000 + (j/8)*len(grandsNumeros{}) + j%8)
					if j < 16 {
						k = int64(j)
					}
					fmt.Fprintln(&melange, k*100000+int64(j))
				}
				melange.WriteString("999999999999999999\n")
				large := melange.String()
				m := machine{p: p, profondeur: 1, op: Options{Budget: Budget}}
				if !p.repartition.executer(&m, large) {
					t.Fatal("repli sur grands numéros")
				}
				comparaisonRepartition(t, p, large, Options{})
				for _, k := range []int64{4, 1_000_000 + 2*int64(len(grandsNumeros{})), 1_000_000 + 55*int64(len(grandsNumeros{})), 9_999_999_999_999} {
					doublon := large + strconv.FormatInt(k*100000+5, 10) + "\n"
					comparaisonRepartition(t, p, doublon, Options{})
					m := machine{p: p, profondeur: 1, op: Options{Budget: Budget}}
					if p.repartition.executer(&m, doublon) || m.sortie.Len() != 0 {
						t.Fatal("doublon", k)
					}
				}
				var incomplet strings.Builder
				for k := range 700 {
					fmt.Fprintln(&incomplet, k*200000)
				}
				comparaisonRepartition(t, p, incomplet.String(), Options{})
				for _, budget := range []int{1, 55, 3500, 20000, 80000} {
					comparaisonRepartition(t, p, x, Options{Budget: budget})
				}
				comparaisonRepartition(t, p, x, Options{Observer: func(string, int, map[string]string) {}})
				ctx, stop := context.WithCancel(context.Background())
				stop()
				comparaisonRepartition(t, p, x, Options{Contexte: ctx})
				if rep, err := p.Executer(Options{}); err == nil || rep.Sortie != "" {
					t.Fatal("autorisation de lecture manquante")
				}
				var wg sync.WaitGroup
				for k := range 6 {
					lot := echantillon(513+k, d)
					wg.Go(func() {
						opt := Options{Acces: func(string, string) (string, error) { return lot, nil }}
						r, err := p.Executer(opt)
						if err != nil || strings.Count(r.Sortie, "\n") != 521+k {
							t.Error(err, len(r.Sortie))
						}
					})
				}
				wg.Wait()
			}
		}
	}
}
func TestRepartitionNonEligible(t *testing.T) {
	c := amorcer(t)
	for _, nom := range []string{"quais", "quais-direct"} {
		src := fluxTest(t, nom)
		for _, change := range [][2]string{
			{"% 100000", "% 99999"}, {"* 100000", "* 100001"}, {"% 8", "% 7"},
			{"total + c.masse", "total - c.masse"}, {"totaux[quai] + masse", "totaux[quai] - masse"},

			{"afficher trouve.numero", "afficher 0\n      afficher trouve.numero"},
			{"fin\nfin\n", "fin\n  afficher 7\nfin\n"},
		} {
			autre := strings.Replace(src, change[0], change[1], 1)
			if autre == src {
				continue
			}
			a, b, e, f := deuxLots(t, c, autre)
			if (e == nil) != (f == nil) {
				t.Fatal(e, f)
			}
			if e == nil && (a.repartition != nil || b.repartition != nil) {
				t.Fatal(nom, change)
			}
		}
	}
}
