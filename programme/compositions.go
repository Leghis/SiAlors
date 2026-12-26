package programme

// Une forme contient des cadres constants et les positions des seules
// valeurs variables dans la ligne. Aucun texte de programme n'est retenu.
type composition struct {
	pas, memoire, pile int
	fin                int
	ordre              []emplacement
}
type emplacement struct {
	avant          string
	indice, copies int
	atome          bool
}

func indexCompose(v []string) (int, int) {
	if len(v) < 6 {
		return 0, 0
	}
	base := 0
	switch v[0] {
	case "étape":
		base = 10000
	case "soit":
		base = 20000
	case "exiger", "si":
		if len(v) < 9 || (v[0] == "si" && v[8] != "alors") || (v[0] == "exiger" && v[8] != "sinon") {
			return 0, 0
		}
		a, b, c := operateurCourt(v[2]), operateurCourt(v[4]), operateurCourt(v[6])
		if a < 1 || a > 6 || b < 12 || c < 1 || c > 6 {
			return 0, 0
		}
		base = 30000
		if v[0] == "si" {
			base += 10000
		}
		return base + a*256 + b*16 + c, 9
	default:
		return 0, 0
	}
	if v[2] != "=" || v[1] == "=" {
		return 0, 0
	}
	if len(v) == 10 && v[3] == "(" && v[7] == ")" {
		a, b := operateurCourt(v[5]), operateurCourt(v[8])
		if a >= 7 && a <= 11 && b >= 7 && b <= 11 {
			return base + 16*a + b, 10
		}
	}
	if v[4] != "(" || v[len(v)-1] != ")" || len(v) > 13 || len(v)%2 != 1 {
		return 0, 0
	}
	for i := 6; i < len(v)-1; i += 2 {
		if v[i] != "," {
			return 0, 0
		}
	}
	return base + len(v), len(v)
}

func (n *executionNative) composer(v []string) bool {
	id, fin := indexCompose(v)
	if id == 0 {
		return false
	}
	f, ok := compositionsPlan[id]
	if !ok || f.fin != fin {
		return false
	}
	for _, part := range f.ordre {
		if part.indice >= 0 && part.atome && !atomeCourt(v[part.indice]) {
			return false
		}
	}
	n.entree(3, f.pile)
	mem, pas := f.memoire, f.pas
	for _, part := range f.ordre {
		n.courte = append(n.courte, part.avant...)
		if part.indice < 0 {
			continue
		}
		x := v[part.indice]
		debut := len(n.courte)
		n.courte = cadreCourt(n.courte, x)
		mem += part.copies * (len(n.courte) - debut - 3)
		pas += len(x) / 16
		if part.atome {
			pas += (len(x) + 10) / 16
			if x[0]-'0' < 10 {
				pas += surcoutNombrePlan
			}
		}
	}
	debut := len(n.courte)
	for _, x := range v[fin:] {
		n.courte = cadreCourt(n.courte, x)
		pas += 1 + len(x)/16
	}
	n.pas(pas)
	n.reserve(mem + 2*(len(n.courte)-debut))
	return true
}
