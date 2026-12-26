package programme

import (
	"strconv"
)

// Coût déduit du plan SiAlors exécuté sur des atomes d'un octet.
// Les tailles des cadres sont ajustées à chaque nouvelle expression.
type formePlan struct {
	op, binaire        string
	pas, memoire, pile int
}

// Une opération binaire ou un seul atome. Si la grammaire peut lire plus
// d'un mot par opérande, la fonction condition de l'image prend le relais.
func operateurCourt(x string) int {
	switch x {
	case "":
		return 0
	case "=":
		return 1
	case "!=":
		return 2
	case "<":
		return 3
	case ">":
		return 4
	case "<=":
		return 5
	case ">=":
		return 6
	case "+":
		return 7
	case "-":
		return 8
	case "*":
		return 9
	case "/":
		return 10
	case "%":
		return 11
	case "et":
		return 12
	case "ou":
		return 13
	}
	return -1
}
func atomeCourt(x string) bool {
	if x == "" || x == "non" {
		return false
	}
	c := x[0]
	return c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c == '_' || c >= '0' && c <= '9' || c >= 128 || c == '"'
}

func cadreCourt(b []byte, x string) []byte {
	if len(x) < 10 {
		b = append(b, '0'+byte(len(x)), ':')
	} else if len(x) < 100 {
		b = append(b, '0'+byte(len(x)/10), '0'+byte(len(x)%10), ':')
	} else {
		b = append(strconv.AppendInt(b, int64(len(x)), 10), ':')
	}
	return append(b, x...)
}

// Aucun texte extérieur n'entre dans les profils générés. Les marqueurs
// "alors", "sinon", "=" et la fin bornent strictement les opérandes.
func (n *executionNative) formuleCourte(v []string) bool {
	var forme int
	i, fin := 1, len(v)
	marque := ""
	switch v[0] {
	case "si":
		marque = "alors"
	case "exiger":
		forme = 1
		marque = "sinon"
	case "fonction":
		// La recherche du premier égal est identique à plan(v).
		for i < len(v) && v[i] != "=" {
			i++
		}
		if i == 6 {
			forme = 4
		} else if i == 9 {
			forme = 5
		} else {
			return false
		}
		i++
	case "soit", "étape":
		if len(v) < 4 || v[2] != "=" || v[1] == "=" {
			return false
		}
		i = 3
		forme = 2
		if v[0] == "étape" {
			forme = 3
		}
	default:
		return false
	}
	if marque != "" {
		switch {
		case len(v) > 2 && v[2] == marque:
			fin = 2
		case len(v) > 4 && v[4] == marque:
			fin = 4
		default:
			return false
		}
	}
	if fin-i != 1 && fin-i != 3 || !atomeCourt(v[i]) {
		return false
	}
	k := 0
	if fin-i == 3 {
		k = operateurCourt(v[i+1])
		if k <= 0 || !atomeCourt(v[i+2]) {
			return false
		}
	}
	f := &formesPlan[forme][k]
	if f.op == "" {
		return false
	}
	n.entree(3, f.pile)
	n.courte = append(n.courte, f.op...)
	mem, pas := f.memoire, f.pas
	// Le préfixe est encadré, puis recopié deux fois par plan.
	if i > 1 {
		depart := len(n.courte)
		for _, x := range v[1:i] {
			n.courte = cadreCourt(n.courte, x)
			pas += len(x) / 16
		}
		mem += 3 * (len(n.courte) - depart - 3*(i-1))
	}
	n.courte = append(n.courte, f.binaire...)
	// condition réserve le cadre de chaque atome. Pour une opération
	// binaire elle forme aussi (op+gauche), puis (op+gauche+droite).
	// plan concatène une fois de plus s'il y a une conséquence.
	copies := 2
	if marque != "" {
		copies++
	}
	for j := i; j < fin; j += 2 {
		x := v[j]
		debut := len(n.courte)
		n.courte = cadreCourt(n.courte, x)
		m := copies
		if k != 0 {
			m++
			if j == i {
				m++
			}
		}
		mem += m * (len(n.courte) - debut - 3)
		pas += len(x)/16 + (len(x)+10)/16
		if x[0]-'0' < 10 {
			pas += surcoutNombrePlan
		}
	}
	if marque != "" {
		debut := len(n.courte)
		for _, x := range v[fin+1:] {
			n.courte = cadreCourt(n.courte, x)
			pas += 1 + len(x)/16
		}
		mem += 2 * (len(n.courte) - debut)
	}
	n.pas(pas)
	n.reserve(mem)
	return true
}
