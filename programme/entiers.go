package programme

// Une boucle fermée sur des registres entiers et booléens peut utiliser
// des mots de 64 bits sans transporter de chaîne ou d'objet à chaque étape.
// Tout appel, accès externe ou saut arrière garde le chemin général.
type pasEntier struct {
	k            int64
	a, b, d      uint16
	op           byte
	source, cout uint16
}

func boucleEntiere(f *fonction, debut int) []pasEntier {
	it := &f.code[debut]
	if f.types[it.d] != "entier" {
		return nil
	}
	corps := f.code[debut+1 : it.b-1]
	if len(corps) == 0 || len(corps) > 256 {
		return nil
	}
	num := func(r int) bool { return f.types[r] == "entier" || f.types[r] == "booléen" }
	ops := make([]pasEntier, len(corps))
	for j, i := range corps {
		p := pasEntier{a: uint16(i.a), b: uint16(i.b), d: uint16(i.d)}
		switch i.op {
		case "vide":
			p.op = '_'
		case "const":
			if !num(i.d) {
				return nil
			}
			p.op = 'c'
			p.k = i.k.n
		case "copie":
			if !num(i.d) {
				return nil
			}
			p.op = 'r'
		case "non":
			p.op = '!'
		case "saut", "faux", "vrai":
			dst := i.b - debut - 1
			if dst <= j || dst > len(corps) {
				return nil
			}
			p.op = i.op[0]
			p.b = uint16(dst)
		case "calcul":
			if f.types[i.d] != "entier" || !num(i.a) || !num(i.b) {
				return nil
			}
			p.op = i.k.s[0]
		case "=", "!=", "<", "<=", ">", ">=":
			if !num(i.a) || !num(i.b) {
				return nil
			}
			p.op = map[string]byte{"=": '=', "!=": 'n', "<": '<', "<=": 'l', ">": '>', ">=": 'g'}[i.op]
		default:
			return nil
		}
		ops[j] = p
	}
	return compacter(f, it, ops)
}

// Déplacer les constantes temporaires hors de la boucle. Les adresses, les
// diagnostics et le coût logique de chaque branche restent ceux du code initial.
// Une constante qui initialise ou affecte une variable doit rester à sa place.
func compacter(f *fonction, it *instruction, ops []pasEntier) []pasEntier {
	locaux := make([]bool, len(f.types))
	for _, s := range f.locaux {
		locaux[s.r] = true
	}
	saut := func(code byte) bool { return code == 'v' || code == 'f' || code == 's' }
	ecrit := make([]bool, len(f.types))
	cibles := make([]bool, len(ops)+1)
	for _, x := range ops {
		if saut(x.op) {
			cibles[x.b] = true
		} else if x.op != '_' {
			if ecrit[x.d] {
				locaux[x.d] = true
			}
			ecrit[x.d] = true
		}
	}
	pos := make([]uint16, len(ops)+1)
	code := make([]pasEntier, 0, len(ops))
	// Une instruction sans effet est facturée à son successeur, sauf si
	// celui-ci peut être la cible d’un saut (deux chemins de coûts différents).
	attente := uint16(0)
	for j, x := range ops {
		pos[j] = uint16(len(code))
		x.source = uint16(j)
		if j+1 < len(ops) && !cibles[j+1] && (x.op == '_' || x.op == 'c' && !locaux[x.d]) {
			if x.op == 'c' {
				it.iteration.fixes = append(it.iteration.fixes, x)
			}
			attente++
			continue
		}
		x.cout = 1 + attente
		attente = 0
		code = append(code, x)
	}
	pos[len(ops)] = uint16(len(code))
	for j := range code {
		if saut(code[j].op) {
			code[j].b = pos[code[j].b]
		}
	}
	// Fusionner une comparaison immédiatement suivie du branchement.
	entrees := map[uint16]bool{}
	for _, x := range code {
		if saut(x.op) {
			entrees[x.b] = true
		}
	}
	for j := 0; j+1 < len(code); j++ {
		x, y := &code[j], code[j+1]
		if y.op != 'f' || y.a != x.d || entrees[uint16(j+1)] {
			continue
		}
		if x.op == 'g' || x.op == 'l' || x.op == '<' || x.op == '>' || x.op == '=' || x.op == 'n' {
			x.k = int64(y.b)
			x.cout += y.cout
			x.op |= 128
		}
	}
	return code
}
func (m *machine) entiers(f *fonction, pc int, r []valeur, src *objet, n int, ligne *int) {
	it := &f.code[pc]
	if len(m.nombres) < len(r) {
		m.reserve((len(r) - len(m.nombres)) * 8)
		m.nombres = make([]int64, len(r))
	}
	z := m.nombres[:len(r)]
	for i, v := range r {
		z[i] = v.n
	}
	for _, x := range it.iteration.fixes {
		z[x.d] = x.k
	}
	cout := 0
	const limite = "dépassement de capacité sur 64 bits"
	for k := 0; k < n; k++ {
		if src.plage {
			z[it.d] = src.debut + int64(k)
		} else {
			z[it.d] = src.seq[k].n
		}
		cout += 2
		for j := 0; j < len(it.iteration.boucle); j++ {
			op := it.iteration.boucle[j]
			cout += int(op.cout)
			switch op.op {
			case '_':
				continue
			case 'c':
				z[op.d] = op.k
			case 'r':
				z[op.d] = z[op.a]
			case 's':
				j = int(op.b) - 1
			case 'v', 'f':
				if (z[op.a] != 0) == (op.op == 'v') {
					j = int(op.b) - 1
				}
			case '+':
				x, y := z[op.a], z[op.b]
				v := x + y
				if (x^v)&(y^v) < 0 {
					*ligne = f.code[pc+1+int(op.source)].n
					panic(limite)
				}
				z[op.d] = v
			case '-':
				x, y := z[op.a], z[op.b]
				v := x - y
				if (x^y)&(x^v) < 0 {
					*ligne = f.code[pc+1+int(op.source)].n
					panic(limite)
				}
				z[op.d] = v
			case '%':
				if z[op.b] == 0 {
					*ligne = f.code[pc+1+int(op.source)].n
					panic("division par zéro")
				}
				z[op.d] = z[op.a] % z[op.b]
			case '*', '/':
				x, y := z[op.a], z[op.b]
				if op.op == '*' && x == int64(int32(x)) && y == int64(int32(y)) {
					z[op.d] = x * y
					continue
				}
				v, e := f.code[pc+1+int(op.source)].calcul(x, y)
				if e != nil {
					*ligne = f.code[pc+1+int(op.source)].n
					panic(e.Error())
				}
				z[op.d] = v
			case '!':
				z[op.d] = 1 - z[op.a]
			default:
				x, y := z[op.a], z[op.b]
				q := op.op & 127
				ok := q == '=' && x == y || q == 'n' && x != y || q == 'l' && x <= y || q == 'g' && x >= y || q == '<' && x < y || q == '>' && x > y
				if ok {
					z[op.d] = 1
					if op.op >= 128 {
						j++
					}
				} else {
					z[op.d] = 0
					if op.op >= 128 {
						j = int(op.k) - 1
					}
				}
			}
		}
	}
	m.facture(cout)
	for i, x := range z {
		r[i].n = x
	}
}

// intervalleSomme calcule les sommes de termes ou de carrés sans parcourir
// la plage. Dans cette fenêtre, chaque produit intermédiaire tient sur int64.
// Une plage qui traverse zéro peut déborder avant de retrouver une somme
// représentable. Tester son minimum aussi et sinon reprendre le chemin usuel.
func intervalleSomme(debut, fin, total int64, carre bool) (int64, bool) {
	if debut < -1000000 || fin > 1000000 || fin < debut {
		return 0, false
	}
	somme := func(x int64) int64 {
		if carre {
			return x * (x - 1) * (2*x - 1) / 6
		}
		return x * (x - 1) / 2
	}
	delta := somme(fin) - somme(debut)
	if !carre && debut < 0 && fin > 0 && total-somme(debut) > total {
		return 0, false
	}
	z := total + delta
	return z, (total^z)&(delta^z) >= 0
}
