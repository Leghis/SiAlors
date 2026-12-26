package moteur

import "fmt"

// Une comparaison d'un champ scalaire avec une constante. Les dates,
// durées, choix, entiers, booléens et décimaux ont une représentation int64.
// Les programmes mixtes et les traces utilisent le chemin général.
type comparaisonNombre struct {
	n  int64
	i  uint8
	op byte
}

func conditionNombre(i int, op string, n int64) comparaisonNombre {
	c := op[0]
	if len(op) == 2 {
		switch c {
		case '>':
			c = 'G'
		case '<':
			c = 'L'
		}
	}
	return comparaisonNombre{n, uint8(i), c}
}

func (c comparaisonNombre) tester(v int64) bool {
	switch c.op {
	case '=':
		return v == c.n
	case '!':
		return v != c.n
	case '>':
		return v > c.n
	case '<':
		return v < c.n
	case 'G':
		return v >= c.n
	case 'L':
		return v <= c.n
	}
	return false
}

func (p *Programme) evaluerNombres(m map[string]string) (Decision, error) {
	var nombres [maxEntrees]int64
	for i := range p.champs {
		c := &p.champs[i]
		s, ok := m[c.nom]
		if !ok {
			return Decision{}, fmt.Errorf("entrée manquante « %s »", c.nom)
		}
		a, err := c.dom.decoder(nil, s)
		if err != nil {
			return Decision{}, fmt.Errorf("entrée « %s » : %w", c.nom, err)
		}
		nombres[i] = a.n
	}
	if len(m) != len(p.champs) {
		return Decision{}, fmt.Errorf("entrée supplémentaire non déclarée")
	}
	for i, test := range p.directs {
		if test.tester(nombres[test.i]) {
			return p.branches[i].decision, nil
		}
	}
	return p.defaut, nil
}

// prefixeCommun ne s'applique qu'après vérification de la compatibilité
// des schémas. Le plan direct exclut les préconditions et calculs à effet
// d'erreur. Les décisions (droits compris) restent propres à chaque règle.
func prefixeCommun(a, b *Programme) int {
	n := min(len(a.directs), len(b.directs))
	for i := 0; i < n; i++ {
		if a.directs[i] != b.directs[i] {
			return i
		}
	}
	return n
}
func (p *Programme) apresPrefixe(v []valeur, commun, indice int) int {
	if indice < commun {
		return indice
	}
	for k := commun; k < len(p.directs); k++ {
		t := p.directs[k]
		if t.tester(v[t.i].n) {
			return k
		}
	}
	return len(p.directs)
}
func (p *Programme) surNombres(v []int64, debut int) int {
	for k := debut; k < len(p.directs); k++ {
		t := p.directs[k]
		if t.tester(v[t.i]) {
			return k
		}
	}
	return len(p.directs)
}
