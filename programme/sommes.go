package programme

import "math"

// Une réduction affine additionne à un accumulateur la valeur courante
// et/ou un décalage fixe. L'analyse exige deux branches sans effet et un
// seul seuil. En cas de doute, la boucle ordinaire conserve ses diagnostics.
type ajoutTranche struct {
	registre        int
	pente, decalage int64
}
type sommeTranches struct {
	facteur, modulo, seuil int64
	bas, haut              []ajoutTranche
	coutBas, coutHaut      int
}

type terme struct {
	// zéro indique une constante, 'i' l'indice, 'x' son reste périodique.
	genre byte
	k, b  int64
	acc   int // registre augmenté de 1, zéro si pas d'accumulateur
}

func sommePossible(f *fonction, pc int) *sommeTranches {
	it := f.code[pc]
	if len(it.iteration.boucle) == 0 || it.b-pc < 8 || it.b-pc > 128 {
		return nil
	}
	code := f.code[pc+1 : it.b-1]
	j := 0
	for j < len(code) && code[j].op != "faux" {
		j++
	}
	if j < 1 || j+2 >= len(code) {
		return nil
	}
	cmp, saut := code[j-1], code[j]
	debutSinon := saut.b - pc - 1
	if cmp.d <= it.d || saut.a != cmp.d || debutSinon <= j+1 || debutSinon >= len(code) || code[debutSinon-1].op != "saut" || code[debutSinon-1].b != it.b-1 {
		return nil
	}
	switch cmp.op {
	case "<", "<=", ">", ">=":
	default:
		return nil
	}
	var z sommeTranches
	z.facteur = 1
	base := make(map[int]terme)
	base[it.d] = terme{genre: 'i', k: 1}
	// Les bornes d'environ un milliard garantissent des produits et des
	// sommes représentables pour les 100 000 tours maximum d'une plage.
	const borne = int64(1_000_000_000)
	lire := func(env map[int]terme, r int) (terme, bool) {
		if r < it.d && f.types[r] == "entier" {
			return terme{acc: r + 1}, true
		}
		v, ok := env[r]
		return v, ok
	}
	var lus []int
	analyser := func(seq []instruction, env map[int]terme, branche bool, sortie *[]ajoutTranche) bool {
		for _, i := range seq {
			if i.op == "vide" {
				continue
			}
			if i.d == it.d || f.types[i.d] != "entier" {
				return false
			}
			var v terme
			switch i.op {
			case "const":
				v.b = i.k.n
			case "calcul":
				a, ok := lire(env, i.a)
				if !ok {
					return false
				}
				b, ok := lire(env, i.b)
				if !ok {
					return false
				}
				if a.acc != 0 && b.acc != 0 || a.genre != 0 && b.genre != 0 {
					return false
				}
				switch i.k.s {
				case "*":
					if branche || a.genre != 'i' || a.b != 0 || a.acc != 0 || b.acc != 0 || a.k != 1 || b.b < 1 {
						return false
					}
					v = terme{genre: 'i', k: b.b}
				case "%":
					if branche || a.genre != 'i' || a.b != 0 || a.acc != 0 || b.acc != 0 || b.b <= 0 || z.modulo != 0 {
						return false
					}
					z.facteur, z.modulo = a.k, b.b
					v = terme{genre: 'x', k: 1}
				case "+", "-":
					if i.k.s == "-" {
						if b.acc != 0 || b.genre != 0 {
							return false
						}
						b.b = -b.b
					}
					v = terme{genre: a.genre | b.genre, k: a.k + b.k, b: a.b + b.b, acc: a.acc + b.acc}
				default:
					return false
				}
			case "copie":
				var ok bool
				v, ok = lire(env, i.a)
				if !ok {
					return false
				}
			default:
				return false
			}
			if v.acc != 0 {
				lus = append(lus, v.acc-1)
				if !branche || v.k > 1 || v.genre == 'i' && z.modulo != 0 {
					return false
				}
				for _, a := range *sortie {
					if a.registre == v.acc-1 {
						return false
					}
				}
			}
			if v.b < -borne || v.b > borne || v.k > borne || (!branche && v.acc != 0) {
				return false
			}
			if i.d > it.d {
				if _, exists := env[i.d]; exists {
					return false
				}
				env[i.d] = v
				continue
			}
			if !branche || v.acc != i.d+1 || v.k > 1 || v.genre == 'i' && z.modulo != 0 || v.genre == 'x' && z.modulo == 0 {
				return false
			}
			for _, a := range *sortie {
				if a.registre == i.d {
					return false
				}
			}
			*sortie = append(*sortie, ajoutTranche{i.d, v.k, v.b})
		}
		return true
	}
	if !analyser(code[:j-1], base, false, nil) {
		return nil
	}
	a, ok := base[cmp.a]
	if !ok {
		return nil
	}
	b, ok := base[cmp.b]
	if !ok || b.genre != 0 || a.k != 1 || a.acc != 0 || b.acc != 0 {
		return nil
	}
	if a.genre == 'i' && z.modulo != 0 || a.genre == 'x' && z.modulo == 0 {
		return nil
	}
	z.seuil = b.b - a.b
	if cmp.op == "<=" || cmp.op == ">" {
		z.seuil++
	}
	haut := make(map[int]terme, len(base))
	for k, v := range base {
		haut[k] = v
	}
	if !analyser(code[j+1:debutSinon-1], haut, true, &z.haut) || !analyser(code[debutSinon:], base, true, &z.bas) {
		return nil
	}
	if len(z.haut)+len(z.bas) == 0 {
		return nil
	}
	z.coutBas = j + 1 + len(code) - debutSinon + 2
	z.coutHaut = debutSinon + 2
	if cmp.op == "<" || cmp.op == "<=" {
		z.haut, z.bas = z.bas, z.haut
		z.coutHaut, z.coutBas = z.coutBas, z.coutHaut
	}
	for _, r := range lus {
		verifie := false
		for _, liste := range [][]ajoutTranche{z.bas, z.haut} {
			for _, a := range liste {
				if a.registre == r {
					verifie = true
				}
			}
		}
		if !verifie {
			return nil
		}
	}
	return &z
}

func (z *sommeTranches) appliquer(r []valeur, p *objet, n int) (int, bool) {
	if !p.plage || n < 16 || p.debut < 0 || p.debut > 1_000_000_000-int64(n) {
		return 0, false
	}
	if z.modulo > 0 && z.facteur > z.modulo/4 {
		return 0, false
	}
	// Même des calculs intermédiaires non retenus peuvent déborder.
	// Écarter la transformation en bloc si une addition peut s'approcher de la limite.
	for _, seq := range [][]ajoutTranche{z.bas, z.haut} {
		for _, a := range seq {
			v := r[a.registre].n
			if v < math.MinInt64+400_000_000_000_000 || v > math.MaxInt64-400_000_000_000_000 {
				return 0, false
			}
		}
	}
	var nb, na, sb, sa int64
	x := p.debut * z.facteur
	if z.modulo > 0 {
		x %= z.modulo
	}
	somme := func(x, k int64) int64 { return k * (2*x + (k-1)*z.facteur) / 2 }
	for reste := int64(n); reste > 0; {
		k := reste
		if z.modulo != 0 {
			k = min(k, (z.modulo-1-x)/z.facteur+1)
		}
		petit := int64(0)
		if z.seuil > x {
			petit = min(k, (z.seuil-1-x)/z.facteur+1)
		}
		bas := somme(x, petit)
		nb += petit
		na += k - petit
		sb += bas
		sa += somme(x, k) - bas
		reste -= k
		x += k*z.facteur - z.modulo
	}
	for _, a := range z.bas {
		r[a.registre].n += a.pente*sb + a.decalage*nb
	}
	for _, a := range z.haut {
		r[a.registre].n += a.pente*sa + a.decalage*na
	}
	return int(nb)*z.coutBas + int(na)*z.coutHaut, true
}
