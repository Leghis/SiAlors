package moteur

import (
	"math/bits"
	"slices"
	"strings"
)

// Chaque terme occupe un bit de sa séquence, jusqu'à huit fois huit mots.
// Les débuts sont réactivés à chaque mot, y compris après un chevauchement.
type prudence struct {
	mots          map[string]uint64
	debuts, fins  uint64
	incompatibles [maxClasses]uint64
}

func (m *modele) precautions(ls []*ligne, indices map[string]int) ([]*ligne, error) {
	n := 0
	var expressions []string
	for len(ls) > 0 && (ls[0].voir() == "écarter" || ls[0].voir() == "séparer") {
		l := ls[0]
		if m.garde == nil {
			m.garde = &prudence{}
		}
		g := m.garde
		if l.prend("séparer") {
			a, e := l.ident()
			if e != nil {
				return nil, e
			}
			b, e := l.ident()
			if e != nil {
				return nil, e
			}
			u, ok := indices[a]
			v, ok2 := indices[b]
			if !ok || !ok2 || u == v || g.incompatibles[u]&(1<<v) != 0 {
				return nil, l.erreur("deux catégories déclarées et distinctes, une seule fois par paire")
			}
			g.incompatibles[u] |= 1 << v
			g.incompatibles[v] |= 1 << u
		} else {
			l.pos++
			phrase, e := l.citation()
			if e != nil {
				return nil, e
			}
			var mots []string
			nb := termes(phrase, func(mot string) { mots = append(mots, mot) })
			if nb == 0 || nb > 8 || len(expressions) >= 8 {
				return nil, l.erreur("une à huit expressions de un à huit mots")
			}
			cle := strings.Join(mots, " ")
			if slices.Contains(expressions, cle) {
				return nil, l.erreur("expression à écarter répétée")
			}
			expressions = append(expressions, cle)
			if g.mots == nil {
				g.mots = make(map[string]uint64)
			}
			g.debuts |= 1 << n
			for _, mot := range mots {
				g.mots[mot] |= 1 << n
				n++
			}
			g.fins |= 1 << (n - 1)
		}
		if e := l.termine(); e != nil {
			return nil, e
		}
		ls = ls[1:]
	}
	return ls, nil
}

// Un mot partagé pendant l'apprentissage ne distingue pas deux sujets.
func (g *prudence) conflit(classes uint64) bool {
	for classes != 0 {
		if g.incompatibles[bits.TrailingZeros64(classes)]&classes != 0 {
			return true
		}
		classes &= classes - 1
	}
	return false
}

// Un emplacement par modèle. Seuls le score brut et l'indice sont repris.
// Le seuil et la fonction restent ceux de la règle qui fait la demande.
// Les références sont effacées avant le retour du contexte au pool.
type resultatLocal struct {
	indice, score int
	raison        string
}
type dernierCalcul struct {
	raison            string
	principal, second *modele
	identiques        bool
	dernier           *modele
	texte             string
	indice, score     int
}

func (x *execution) predire(m *modele, texte string, ligne int) (int, int, error) {
	r := &x.predictions[m.rang]
	if r.principal == nil {
		r.principal = m
	} else if m != r.principal && m != r.second {
		if r.dernier != r.principal {
			r.dernier = nil
		}
		r.second = m
		r.identiques = m.declaration != "" && m.declaration == r.principal.declaration
	}
	if !((r.dernier == m || r.identiques && r.dernier != nil) && texte == r.texte) {
		var cache map[string]resultatLocal
		if x.lot && (m == r.principal || r.identiques) && len(texte) <= 256 {
			cache = x.dictionnaires[m.rang]
			if cache == nil {
				cache = make(map[string]resultatLocal, 16)
				x.dictionnaires[m.rang] = cache
			}
		}
		v, ok := cache[texte]
		if !ok {
			i, s, raison, e := m.predire(texte)
			if e != nil {
				return 0, 0, e
			}
			v = resultatLocal{i, s, raison}
			if cache != nil && len(cache) < 64 {
				cache[texte] = v
			}
		}
		r.texte, r.indice, r.score, r.dernier, r.raison = texte, v.indice, v.score, m, v.raison
	}
	if x.trace != nil && r.raison != "" {
		x.trace.ajouter("prudence", ligne, r.raison, m.nom)
	}
	return r.indice, r.score, nil
}
