package programme

import "strconv"

// Une fonction scalaire sans branche arrière peut remplir une table avec
// des registres entiers. Le numéro de l'instruction d'origine donne le coût
// exact des constantes déplacées et des sauts, y compris les courts-circuits.
type pasScalaire struct {
	op, a, b, d                   byte
	suite, autre, cout, coutAutre byte
}

func (d *domaineFini) scalaire(p *Programme, f *fonction) bool {
	if d.branche || d.fin < 2 || d.serie || d.variable {
		return false
	}
	seq := f.code[d.pc+1:]
	appel := seq[d.fin-1]
	if appel.pas != vmAppel || appel.d != seq[d.fin].a || len(appel.args) != 2 {
		return false
	}
	a, b := d.axes[0], d.axes[1]
	if b.instruction < 0 || seq[a.instruction].d != appel.args[0] || seq[b.instruction].d != appel.args[1] {
		return false
	}
	// Seuls les produits déjà bornés par facteurMax peuvent être omis.
	it := f.code[d.pc].d
	for j, i := range seq[:d.fin-1] {
		if i.pas == vmVide || i.pas == vmConst || j == a.instruction || j == b.instruction {
			continue
		}
		if i.pas != vmCalcul || i.k.s != "*" || i.a != it || i.d != seq[a.instruction].a && i.d != seq[b.instruction].a {
			return false
		}
	}
	g := p.fonctions[appel.a]
	if (len(g.code)+d.fin+3)*int(a.modulo*b.modulo) > 800000 {
		return false
	}
	for _, t := range g.types {
		if t != "entier" && t != "booléen" {
			return false
		}
	}
	var r [128]int64
	var fixe [128]bool
	var edits [128]int
	var code [97]pasScalaire
	for j, i := range g.code {
		switch i.pas {
		case vmSaut, vmVrai, vmFaux:
			if i.b <= j || i.b > len(g.code) {
				return false
			}
		case vmVide, vmRetour:
		case vmConst, vmMoins, vmCopie, vmCalcul, vmEgal, vmDifferent, vmInferieur, vmSuperieur, vmPetitEgal, vmGrandEgal:
			edits[i.d]++
		default:
			return false
		}
	}
	for j, i := range g.code {
		t := pasScalaire{op: byte(i.pas), a: byte(i.a), b: byte(i.b), d: byte(i.d), suite: byte(j + 1), cout: 1}
		switch i.pas {
		case vmConst:
			if i.d < 2 || edits[i.d] != 1 || int64(int32(i.k.n)) != i.k.n {
				return false
			}
			r[i.d] = i.k.n
			fixe[i.d] = true
			t.op = 0
		case vmMoins:
			if i.d < 2 || edits[i.d] != 1 || !fixe[i.a] || r[i.a] == -1<<31 {
				return false
			}
			r[i.d] = -r[i.a]
			fixe[i.d] = true
			t.op = 0
		case vmVide:
			t.op = 0
		case vmCalcul:
			switch i.k.s {
			case "+", "-", "*", "%", "/":
				t.op = i.k.s[0] | 128
			default:
				return false
			}
		case vmVrai, vmFaux:
			t.autre = byte(i.b)
			t.coutAutre = 1
		case vmSaut:
			t.suite = byte(i.b)
			t.op = 0
		}
		code[j] = t
	}
	suivant := func(j byte) (byte, byte) {
		n := byte(0)
		for j < byte(len(g.code)) && code[j].op == 0 {
			n++
			j = code[j].suite
		}
		return j, n
	}
	for j := range g.code {
		t := &code[j]
		if t.op == 0 {
			continue
		}
		s, n := suivant(t.suite)
		t.suite = s
		t.cout += n
		if t.autre != 0 {
			s, n = suivant(t.autre)
			t.autre = s
			t.coutAutre += n
		}
	}
	debut, init := suivant(0)
	if 2*(len(g.code)+d.fin+3)*int(a.modulo*b.modulo) <= 800000 && d.classes(&code, &r, &fixe, debut, d.fin+3+int(init)) {
		return true
	}
	// Si une cellule est refusée, la préparation générale doit encore
	// tenir dans le plafond après déduction de cette première tentative.
	d.travail = (len(g.code) + d.fin + 3) * int(a.modulo*b.modulo)
	points := make([]pointFini, int(a.modulo*b.modulo))
	var minV, maxV int64
	haut := 0
	for x := int64(0); x < a.modulo; x++ {
		ligne := points[x*b.modulo : (x+1)*b.modulo]
		for y := int64(0); y < b.modulo; y++ {
			r[0], r[1] = x, y
			pc := debut
			cout := d.fin + 3 + int(init)
		calcul:
			for {
				t := code[pc]
				l, h := r[t.a], r[t.b]
				var v int64
				switch t.op {
				case byte(vmRetour):
					cout++
					haut = max(haut, cout)
					minV = min(minV, l)
					maxV = max(maxV, l)
					ligne[y] = pointFini{valeur: l, operations: uint16(cout)}
					break calcul
				case byte(vmVrai), byte(vmFaux):
					if (t.op == byte(vmVrai)) == (l != 0) {
						cout += int(t.coutAutre)
						pc = t.autre
						continue
					}
					cout += int(t.cout)
					pc = t.suite
					continue
				case byte(vmCopie):
					v = l
				case byte(vmEgal):
					if l == h {
						v = 1
					}
				case byte(vmDifferent):
					if l != h {
						v = 1
					}
				case byte(vmInferieur):
					if l < h {
						v = 1
					}
				case byte(vmSuperieur):
					if l > h {
						v = 1
					}
				case byte(vmPetitEgal):
					if l <= h {
						v = 1
					}
				case byte(vmGrandEgal):
					if l >= h {
						v = 1
					}
				case '+' | 128:
					v = l + h
				case '-' | 128:
					v = l - h
				case '*' | 128:
					v = l * h
				case '%' | 128:
					if h == 0 {
						return false
					}
					v = l % h
				case '/' | 128:
					if h == 0 || l%h != 0 {
						return false
					}
					v = l / h
				default:
					return false
				}
				// Deux entrées signées sur 32 bits ne peuvent déborder en 64 bits.
				if int64(int32(v)) != v {
					return false
				}
				r[t.d] = v
				cout += int(t.cout)
				pc = t.suite
			}
		}
	}
	d.points = points
	d.travail = haut
	d.court = minV >= -9 && maxV <= 99
	d.largeur = 1 + max(len(strconv.FormatInt(minV, 10)), len(strconv.FormatInt(maxV, 10)))
	return true
}
