package moteur

import (
	"fmt"
	"sync"
)

const (
	MaxModules   = 16
	maxFonctions = 64
	maxArguments = 8
	maxAppels    = 16
	maxCout      = 8192
	maxCoutLot   = 64 << 20
)

var (
	typeEntier  = domaine{typeNom: "entier"}
	typeDecimal = domaine{typeNom: "décimal"}
	typeBooleen = domaine{typeNom: "booléen"}
	typeDuree   = domaine{typeNom: "durée"}
	typeTexte   = domaine{typeNom: "texte"}
)

func (d domaine) String() string {
	if d.typeNom == "liste" {
		return "liste(" + d.element + ")"
	}
	return d.typeNom
}

// Les séquences d'une exécution ne sont jamais rendues au programme
// appelant. Les arguments ont une place réservée par niveau d'appel.
type serie struct {
	source, genre string
	n             int
	elements      [maxListe]valeur
}
type execution struct {
	lot           bool
	dictionnaires [maxModeles]map[string]resultatLocal
	predictions   [maxModeles]dernierCalcul
	repli         int
	trace         *Trace
	filtre        FiltreAgent
	cadres        [maxAppels][maxArguments]valeur
	niveau        int
	series        []*serie
	utilisees     int
}

var executions = sync.Pool{New: func() any { return new(execution) }}

func contexte(actif bool) *execution {
	if !actif {
		return nil
	}
	return executions.Get().(*execution)
}
func (x *execution) nouvelle() *serie {
	if x.utilisees == len(x.series) {
		x.series = append(x.series, new(serie))
	}
	s := x.series[x.utilisees]
	x.utilisees++
	s.source, s.genre = "", ""
	s.n = 0
	return s
}
func (x *execution) liberer() {
	x.trace = nil
	x.filtre = nil
	if x.lot {
		for _, d := range x.dictionnaires {
			clear(d)
		}
		x.lot = false
	}
	clear(x.predictions[:])
	clear(x.cadres[:])
	for _, s := range x.series {
		clear(s.elements[:])
		s.source, s.genre = "", ""
		s.n = 0
	}
	x.utilisees = 0
	if len(x.series) <= 64 {
		executions.Put(x)
	}
}

type calcul func(*execution, []valeur) (valeur, error)
type expression struct {
	scalaire         scalaire
	motif            motifEntier
	dom              domaine
	cout, profondeur int
	champ            int // indice + 1, zéro pour une expression calculée
	fixe             *valeur
	direct           comparaisonNombre
	rapide           predicat
	calcul           calcul
}

func (e *expression) eval(x *execution, v []valeur) (valeur, error) {
	switch {
	case e.champ != 0:
		return v[e.champ-1], nil
	case e.fixe != nil:
		return *e.fixe, nil
	case e.direct.op != 0:
		return booleen(e.direct.tester(v[e.direct.i].n)), nil
	case e.rapide != nil:
		return booleen(e.rapide(v)), nil
	default:
		return e.calcul(x, v)
	}
}
func booleen(b bool) valeur {
	if b {
		return valeur{n: 1}
	}
	return valeur{}
}
func (e expression) testSimple() predicat {
	if e.dom.typeNom != "booléen" {
		return nil
	}
	if e.champ != 0 {
		i := e.champ - 1
		return func(v []valeur) bool { return v[i].n == 1 }
	}
	if c := e.direct; c.op != 0 {
		return func(v []valeur) bool { return c.tester(v[c.i].n) }
	}
	return e.rapide
}

type position struct {
	module     string
	ligne, col int
}

func (a *analyse) ici() position {
	col := 1
	if !a.fin() {
		col = a.mots[a.pos].colonne
	}
	return position{a.espace.nom, a.numero, col}
}
func (p position) erreur(err error) error {
	if p.module != "" {
		return fmt.Errorf("module %s, ligne %d, colonne %d : %w", p.module, p.ligne, p.col, err)
	}
	return fmt.Errorf("ligne %d, colonne %d : %w", p.ligne, p.col, err)
}
