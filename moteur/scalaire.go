package moteur

// Sous-ensemble scalaire pur. Un échec de ce plan facultatif reprend
// l'évaluation ordinaire avec la position source et le code d'erreur.
type scalaire func([]valeur) (int64, bool)

func (e *expression) lireScalaire() scalaire {
	if e.dom.typeNom != "entier" {
		return nil
	}
	if e.champ != 0 {
		i := e.champ - 1
		return func(v []valeur) (int64, bool) { return v[i].n, true }
	}
	if e.fixe != nil {
		n := e.fixe.n
		return func([]valeur) (int64, bool) { return n, true }
	}
	return e.scalaire
}
func calculEntier(g, d expression, f operation, op string) scalaire {
	i, j := g.champ-1, d.champ-1
	if i >= 0 && j >= 0 {
		return func(v []valeur) (int64, bool) { n, e := f(v[i].n, v[j].n); return n, e == nil }
	}
	if i >= 0 && d.fixe != nil {
		k := d.fixe.n
		if op == "*" && k == int64(int32(k)) {
			return func(v []valeur) (int64, bool) {
				x := v[i].n
				if x == int64(int32(x)) {
					return x * k, true
				}
				n, e := multiplication(x, k)
				return n, e == nil
			}
		}
		return func(v []valeur) (int64, bool) { n, e := f(v[i].n, k); return n, e == nil }
	}
	a, b := g.lireScalaire(), d.lireScalaire()
	if a == nil || b == nil {
		return nil
	}
	return func(v []valeur) (int64, bool) {
		x, ok := a(v)
		if !ok {
			return 0, false
		}
		y, ok := b(v)
		if !ok {
			return 0, false
		}
		n, e := f(x, y)
		return n, e == nil
	}
}

type planScalaire struct {
	// Comparaisons de champs et constantes, après calcul des locaux.
	finales    []comparaisonNombre
	paires     []paireDivision
	dernier    comparaisonNombre
	simples    []comparaisonNombre
	controles  []predicat
	locaux     []scalaire
	conditions []scalaire
}

func (p *Programme) planScalaire() *planScalaire {
	if p == nil || len(p.directs) > 0 {
		return nil
	}
	r := &planScalaire{}
	for i := range p.controles {
		f := p.controles[i].expr.testSimple()
		if f == nil {
			return nil
		}
		r.controles = append(r.controles, f)
	}
	for i := range p.locaux {
		e := &p.locaux[i]
		f := e.lireScalaire()
		if f == nil {
			f = e.booleenScalaire()
		}
		if f == nil {
			return nil
		}
		r.locaux = append(r.locaux, f)
		if i > 0 && e.motif.op == '/' {
			a, b := p.locaux[i-1].motif, e.motif
			if a.op == '%' && a.x == b.x && a.y == b.y && int(b.reste) == len(p.champs)+i-1 {
				r.paires = append(r.paires, paireDivision{i - 1, int(a.x), int(a.y)})
			}
		}
	}
	// Un booléen local utilisé comme premier test se lit directement
	// depuis le registre. Les autres branches doivent aussi être directes.
	if len(p.locaux) > 0 && len(p.branches) > 0 && p.branches[0].condition.champ == len(p.champs)+len(p.locaux) {
		r.dernier = p.locaux[len(p.locaux)-1].direct
		for j := 1; j < len(p.branches) && r.dernier.op != 0; j++ {
			c := p.branches[j].condition.direct
			if c.op == 0 {
				r.dernier.op = 0
				break
			}
			r.simples = append(r.simples, c)
		}
	}
	if r.dernier.op == 0 && len(p.branches) > 0 && p.branches[0].condition.direct.op != 0 {
		r.finales = make([]comparaisonNombre, len(p.branches))
		for i, b := range p.branches {
			if b.condition.direct.op == 0 {
				r.finales = nil
				break
			}
			r.finales[i] = b.condition.direct
		}
	}
	for i := range p.branches {
		f := p.branches[i].condition.booleenScalaire()
		if f == nil {
			return nil
		}
		r.conditions = append(r.conditions, f)
	}
	return r
}
func (e *expression) booleenScalaire() scalaire {
	if e.dom.typeNom != "booléen" {
		return nil
	}
	if e.scalaire != nil {
		return e.scalaire
	}
	if e.champ > 0 {
		i := e.champ - 1
		return func(v []valeur) (int64, bool) { return v[i].n, true }
	}
	if c := e.direct; c.op != 0 {
		return func(v []valeur) (int64, bool) { return booleen(c.tester(v[c.i].n)).n, true }
	}
	if e.rapide == nil {
		return nil
	}
	f := e.rapide
	return func(v []valeur) (int64, bool) { return booleen(f(v)).n, true }
}
func (q *planScalaire) choisir(v []valeur, debut, largeur int) int {
	if debut == 0 {
		for _, f := range q.controles {
			if !f(v) {
				return -1
			}
		}
	}
	// Une seule branche, sans variable locale. L'échec du calcul
	// conserve la reprise séquentielle pour les diagnostics complets.
	if len(q.locaux) == 0 && len(q.conditions) == 1 {
		z, ok := q.conditions[0](v)
		if !ok {
			return -1
		}
		if z == 1 {
			return 0
		}
		return 1
	}
	j := 0
	for j < len(q.paires) && q.paires[j].debut < debut {
		j++
	}
	fin := len(q.locaux)
	if q.dernier.op != 0 {
		fin--
	}
	for i := max(0, debut); i < fin; i++ {
		if j < len(q.paires) && i == q.paires[j].debut {
			paire := q.paires[j]
			x, y := v[paire.x].n, v[paire.y].n
			if y == 0 || y == -1 && x == -1<<63 {
				return -1
			}
			quotient := x / y
			v[i+largeur].n = x - quotient*y
			v[i+largeur+1].n = quotient
			i++
			j++
			continue
		}
		n, ok := q.locaux[i](v)
		if !ok {
			return -1
		}
		v[i+largeur].n = n
	}
	if q.finales != nil {
		for i, c := range q.finales {
			if c.tester(v[c.i].n) {
				return i
			}
		}
		return len(q.finales)
	}
	if c := q.dernier; c.op != 0 {
		if debut <= fin {
			v[largeur+fin].n = booleen(c.tester(v[c.i].n)).n
		}
		if v[largeur+fin].n == 1 {
			return 0
		}
		for i, x := range q.simples {
			if x.tester(v[x.i].n) {
				return i + 1
			}
		}
		return len(q.conditions)
	}
	for i, f := range q.conditions {
		z, ok := f(v)
		if !ok {
			return -1
		}
		if z == 1 {
			return i
		}
	}
	return len(q.conditions)
}
