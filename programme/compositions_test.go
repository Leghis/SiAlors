package programme

import (
	"slices"
	"strings"
)

// Faire produire les cadres et le coût de chaque copie par le compilateur
// autohébergé. Les symboles d'un octet permettent d'isoler chaque case.
func genererCompositions(e func(string, ...any), actif bool) {
	e("var compositionsPlan=map[int]composition{")
	if actif {
		profil := func(v []string, libres ...int) {
			id, fin := indexCompose(v)
			if id == 0 || fin != len(v) {
				panic("forme invalide")
			}
			n := executionNative{budget: Budget}
			code := n.planLigne(v)
			if !strings.HasPrefix(code, "2:D") {
				panic(code)
			}
			e("%d:{%d,%d,%d,%d,[]emplacement{", id, n.res.Operations, n.res.Memoire-32*n.pile, n.pile, fin)
			for _, i := range libres {
				gauche, reste, ok := strings.Cut(code, "1:"+v[i])
				if !ok {
					panic("cadre manquant " + code)
				}
				code = reste
				mod := slices.Clone(v)
				mod[i] += "a"
				z := executionNative{budget: Budget}
				z.planLigne(mod)
				if z.res.Operations != n.res.Operations || z.pile != n.pile {
					panic("coût dépendant de la longueur")
				}
				e("{%q,%d,%d,%t},", gauche, i, z.res.Memoire-n.res.Memoire, i != 1 || v[0] == "si" || v[0] == "exiger")
			}
			e("{%q,-1,0,false}}},", code)
		}
		for _, m := range []string{"soit", "étape"} {
			for n := 1; n <= 4; n++ {
				v, ids := []string{m, "u", "=", "v", "("}, []int{1, 3}
				for i := range n {
					if i > 0 {
						v = append(v, ",")
					}
					ids = append(ids, len(v))
					v = append(v, string("xyzw"[i]))
				}
				profil(append(v, ")"), ids...)
			}
			for _, a := range []string{"+", "-", "*", "/", "%"} {
				for _, b := range []string{"+", "-", "*", "/", "%"} {
					profil([]string{m, "u", "=", "(", "x", a, "y", ")", b, "z"}, 1, 4, 6, 9)
				}
			}
		}
		ops := []string{"=", "!=", "<", ">", "<=", ">="}
		for _, a := range ops {
			for _, b := range []string{"et", "ou"} {
				for _, c := range ops {
					profil([]string{"si", "x", a, "y", b, "z", c, "w", "alors"}, 1, 3, 5, 7)
					profil([]string{"exiger", "x", a, "y", b, "z", c, "w", "sinon"}, 1, 3, 5, 7)
				}
			}
		}
	}
	e("}")
}
