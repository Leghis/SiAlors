package programme

import "math/bits"

// Pour une fonction entière à deux arguments, calculer jusqu'à 64 chemins
// en parallèle. Le bit i représente l'entrée (base+i, y). Le masque actif
// garantit qu'un calcul refusé, même sur une seule entrée, invalide le plan.
// Les constantes et les coûts des sauts viennent du validateur scalaire.
type classesEntieres struct {
	code    *[97]pasScalaire
	valeurs *[128]int64
	pas     []uint32
	x, y    []int
	haut    int
}

type registresClasse struct {
	nature [128]byte // x, y, reste, multiple, quotient, constante ou prédicat
	test   [128]uint64
}

// Les indices sont non négatifs et le seuil est issu d'une constante int32.
func inferieurs(k int64) uint64 {
	if k <= 0 {
		return 0
	}
	if k >= 64 {
		return ^uint64(0)
	}
	return uint64(1)<<k - 1
}

func (c *classesEntieres) evaluer(reg *registresClasse, pc byte, cout int, base, y int64, actifs uint64) bool {
	for actifs != 0 {
		t := c.code[pc]
		a, b := reg.nature[t.a], reg.nature[t.b]
		switch t.op {
		case byte(vmRetour):
			v := c.valeurs[t.a]
			if a != 'c' || v < -9 || v > 99 || cout+1 > 127 {
				return false
			}
			c.haut = max(c.haut, cout+1)
			code := petitsEntiers[v+9] | uint32(cout+1)<<24
			if v < 0 || v >= 10 {
				code |= 1 << 31
			}
			for actifs != 0 {
				i := bits.TrailingZeros64(actifs)
				j := c.x[int(base)+i] + c.y[y]
				if j >= len(c.pas) {
					j -= len(c.pas)
				}
				c.pas[j] = code
				actifs &= actifs - 1
			}
			return true
		case byte(vmVrai), byte(vmFaux):
			if a != '?' {
				return false
			}
			oui := actifs & reg.test[t.a]
			if t.op == byte(vmFaux) {
				oui = actifs ^ oui
			}
			if oui == actifs {
				pc = t.autre
				cout += int(t.coutAutre)
				continue
			}
			if oui != 0 {
				// Les changements d'un chemin restent privés après un branchement.
				copie := *reg
				if !c.evaluer(&copie, t.autre, cout+int(t.coutAutre), base, y, oui) {
					return false
				}
				actifs ^= oui
			}
		case byte(vmCopie):
			// Ne jamais transporter de constante sans son registre d'origine.
			if a == 'c' || a == 0 {
				return false
			}
			reg.nature[t.d], reg.test[t.d] = a, reg.test[t.a]
		case '%' | 128:
			if a != 'x' || b != 'y' || y == 0 {
				return false
			}
			reg.nature[t.d] = 'r'
		case '-' | 128:
			if a != 'x' || b != 'r' {
				return false
			}
			reg.nature[t.d] = 'm'
		case '/' | 128:
			// Le multiple x - x % y est divisible par y sans arrondi.
			if a != 'm' || b != 'y' || y == 0 {
				return false
			}
			reg.nature[t.d] = 'q'
		case byte(vmEgal), byte(vmDifferent), byte(vmPetitEgal), byte(vmGrandEgal), byte(vmInferieur), byte(vmSuperieur):
			if b != 'c' {
				return false
			}
			k := c.valeurs[t.b]
			var lt, le uint64
			switch a {
			case 'x':
				lt, le = inferieurs(k-base), inferieurs(k+1-base)
			case 'y':
				if y < k {
					lt = ^uint64(0)
				}
				if y <= k {
					le = ^uint64(0)
				}
			case 'q':
				lt, le = inferieurs(k*y-base), inferieurs((k+1)*y-base)
			case 'r':
				if k != 0 || y == 0 {
					return false
				}
				for i := (y - base%y) % y; i < 64; i += y {
					le |= uint64(1) << i
				}
			default:
				return false
			}
			var test uint64
			switch t.op {
			case byte(vmEgal):
				test = le ^ lt
			case byte(vmDifferent):
				test = ^(le ^ lt)
			case byte(vmInferieur):
				test = lt
			case byte(vmPetitEgal):
				test = le
			case byte(vmSuperieur):
				test = ^le
			case byte(vmGrandEgal):
				test = ^lt
			}
			reg.nature[t.d], reg.test[t.d] = '?', test
		default:
			return false
		}
		pc = t.suite
		cout += int(t.cout)
	}
	return true
}

func (d *domaineFini) classes(code *[97]pasScalaire, vals *[128]int64, fixes *[128]bool, debut byte, init int) bool {
	nx, ny := d.axes[0].modulo, d.axes[1].modulo
	if nx < 32 || ny <= 0 || nx*ny > maxCases {
		return false
	}
	// Si chaque axe est parcouru en entier quand l'autre vaut zéro,
	// leur somme donne directement le rang de chaque paire dans la période.
	rangs := make([]int, nx+ny)
	for j, axe := range d.axes {
		vec := rangs[:nx]
		if j == 1 {
			vec = rangs[nx:]
		}
		pas := d.axes[1-j].modulo
		delta := axe.facteur * pas % axe.modulo
		x := int64(0)
		for i := range vec {
			if i != 0 && x == 0 {
				return false
			}
			vec[x] = i * int(pas)
			x += delta
			if x >= axe.modulo {
				x -= axe.modulo
			}
		}
	}
	c := classesEntieres{code: code, valeurs: vals, x: rangs[:nx], y: rangs[nx:], pas: make([]uint32, int(nx*ny))}
	var modele registresClasse
	for j, fixe := range fixes {
		if fixe {
			modele.nature[j] = 'c'
		}
	}
	modele.nature[0], modele.nature[1] = 'x', 'y'
	for y := int64(0); y < ny; y++ {
		for base := int64(0); base < nx; base += 64 {
			reg := modele
			if !c.evaluer(&reg, debut, init, base, y, inferieurs(nx-base)) {
				return false
			}
		}
	}
	d.travail, d.largeur, d.court, d.courts = c.haut, 3, true, c.pas
	return true
}
