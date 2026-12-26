// Package moteur compile et applique les règles SiAlors. Aucune opération du
// langage ne dépend du système de fichiers, du réseau ou de l'horloge.
package moteur

import (
	"fmt"
	"math"
	"strconv"
	"strings"
	"sync"
	"unicode"
	"unicode/utf8"
)

const (
	Version       = "2.0.0-dev.7"
	MaxSource     = 64 * 1024
	MaxLigne      = 2048
	MaxValeur     = 1024
	maxEntrees    = 32
	maxLocaux     = 32
	maxBranches   = 128
	maxExemples   = 128
	maxProfondeur = 24
	maxJetons     = 192
)

type Decision struct {
	Action      string `json:"action"`
	Proposition string `json:"proposition,omitempty"`
	Ligne       int    `json:"ligne"`
}

func (d Decision) String() string {
	if d.Action == "erreur" {
		return "erreur " + d.Proposition
	}
	if d.Action == "proposer" {
		return "proposer " + strconv.Quote(d.Proposition)
	}
	return d.Action
}
func (d Decision) Identique(b Decision) bool {
	return d.Action == b.Action && d.Proposition == b.Proposition
}

type ResultatTest struct {
	Nom     string   `json:"nom"`
	Attendu Decision `json:"attendu"`
	Obtenu  Decision `json:"obtenu"`
	OK      bool     `json:"ok"`
	Erreur  string   `json:"erreur,omitempty"`
}
type valeur struct {
	n     int64
	s     string
	liste *serie
}
type domaine struct {
	typeNom string
	element string
	valeurs []string
}
type champ struct {
	nom string
	dom domaine
}
type predicat func([]valeur) bool
type branche struct {
	condition expression
	decision  Decision
}
type exemple struct {
	nom     string
	donnees []valeur
	attendu Decision
}

// Programme est immuable après compilation et peut être partagé entre goroutines.
type Programme struct {
	flux          *parcours
	directs       []comparaisonNombre
	origine       *sourcesProgramme
	verrous       []verrou
	controles     []controle
	lignesLocales []int
	nom           string
	champs        []champ
	locaux        []expression
	cout          int
	calculs       bool
	branches      []branche
	defaut        Decision
	tests         []exemple
}

func (p *Programme) Nom() string { return p.nom }
func (p *Programme) Entrees() []string {
	noms := make([]string, len(p.champs))
	for i, c := range p.champs {
		noms[i] = c.nom
	}
	return noms
}
func (p *Programme) Tester() []ResultatTest {
	r := make([]ResultatTest, 0, len(p.tests))
	x := contexte(p.calculs)
	if x != nil {
		defer x.liberer()
	}
	var v zone
	for _, t := range p.tests {
		if x != nil {
			x.utilisees = 0
		}
		copy(v[:], t.donnees)
		d, err := p.decider(x, v[:])
		ligne := ResultatTest{Nom: t.nom, Attendu: t.attendu, Obtenu: d, OK: err == nil && d.Identique(t.attendu)}
		if t.attendu.Action == "erreur" && err != nil {
			if metier, ok := err.(*ErreurMetier); ok {
				ligne.Obtenu = Decision{Action: "erreur", Proposition: metier.Code, Ligne: metier.Ligne}
				ligne.OK = ligne.Obtenu.Identique(t.attendu)
			}
		}
		if err != nil && ligne.Obtenu.Action != "erreur" {
			ligne.Erreur = err.Error()
		}
		r = append(r, ligne)
	}
	return r
}
func (p *Programme) decision(i int) *Decision {
	if i == len(p.branches) {
		return &p.defaut
	}
	if i > len(p.branches) {
		return &p.flux.arrets[i-len(p.branches)-1]
	}
	return &p.branches[i].decision
}
func (p *Programme) decider(x *execution, v []valeur) (Decision, error) {
	i, err := p.choisir(x, v)
	if err != nil {
		return Decision{}, err
	}
	return *p.decision(i), nil
}
func (p *Programme) choisir(x *execution, v []valeur) (int, error) {
	return p.depuis(x, v, 0)
}
func (p *Programme) depuis(x *execution, v []valeur, debut int) (int, error) {
	if x == nil && len(p.directs) > 0 {
		for i, f := range p.directs {
			if f.tester(v[f.i].n) {
				return i, nil
			}
		}
		return len(p.directs), nil
	}
	var tr *Trace
	if x != nil {
		tr = x.trace
	}
	if debut == 0 {
		for i := range p.controles {
			c := &p.controles[i]
			var conforme bool
			if c.expr.rapide != nil {
				conforme = c.expr.rapide(v)
			} else if op := c.expr.direct; op.op != 0 {
				conforme = op.tester(v[op.i].n)
			} else {
				z, e := c.expr.eval(x, v)
				if e != nil {
					return 0, e
				}
				conforme = z.n == 1
			}
			if !conforme {
				if tr != nil {
					tr.ajouter("précondition", c.ligne, "échec", c.code)
				}
				return 0, &ErreurMetier{c.ligne, c.code, c.message}
			}
			if tr != nil {
				tr.ajouter("précondition", c.ligne, "validée", c.code)
			}
		}
	}
	for i := max(0, debut); i < len(p.locaux); i++ {
		l := &p.locaux[i]
		if tr == nil && l.direct.op != 0 {
			v[len(p.champs)+i] = booleen(l.direct.tester(v[l.direct.i].n))
			continue
		}
		z, err := l.eval(x, v)
		if err == errAbstention {
			if tr != nil {
				tr.ajouter("étape", p.lignesLocales[i], "suspendue", p.flux.noms[i])
			}
			return len(p.branches) + 1 + i, nil
		}
		if err != nil {
			return 0, err
		}
		v[len(p.champs)+i] = z
		if tr != nil {
			if p.flux != nil {
				tr.ajouter("étape", p.lignesLocales[i], "terminée", p.flux.noms[i])
			} else {
				tr.ajouter("variable", p.lignesLocales[i], "calculée", "")
			}
		}
	}
	for i := range p.branches {
		e := &p.branches[i].condition
		var oui bool
		if e.rapide != nil {
			oui = e.rapide(v)
		} else if op := e.direct; op.op != 0 {
			oui = op.tester(v[op.i].n)
		} else {
			z, err := e.eval(x, v)
			if err != nil {
				return 0, err
			}
			oui = z.n == 1
		}
		if tr != nil {
			etat := "fausse"
			if oui {
				etat = "vraie"
			}
			tr.ajouter("condition", p.branches[i].decision.Ligne, etat, "")
		}
		if oui {
			return i, nil
		}
	}
	if tr != nil {
		tr.ajouter("sinon", p.defaut.Ligne, "retenu", "")
	}
	return len(p.branches), nil
}

// Une zone de calcul est propre à chaque appel. On efface les références
// aux textes de l’appelant avant de rendre la zone au pool.
type zone [maxEntrees + maxLocaux]valeur

var zones = sync.Pool{New: func() any { return new(zone) }}

// Evaluer reçoit toutes les entrées sous leur forme textuelle, unités comprises.
func (p *Programme) Evaluer(m map[string]string) (Decision, error) {
	if p != nil && len(p.directs) > 0 {
		return p.evaluerNombres(m)
	}
	return p.evaluer(m, nil)
}
func (p *Programme) evaluer(m map[string]string, tr *Trace) (Decision, error) {
	return p.evaluerAvecFiltre(m, tr, nil)
}
func (p *Programme) evaluerAvecFiltre(m map[string]string, tr *Trace, filtre FiltreAgent) (Decision, error) {
	if p == nil || len(p.champs) == 0 {
		return Decision{}, fmt.Errorf("règle non compilée")
	}
	x := contexte(p.calculs || tr != nil)
	if x != nil {
		x.trace = tr
		x.filtre = filtre
		defer x.liberer()
	}
	v := zones.Get().(*zone)
	defer func() { clear(v[:len(p.champs)+len(p.locaux)]); zones.Put(v) }()
	for i := range p.champs {
		c := &p.champs[i]
		s, ok := m[c.nom]
		if !ok {
			return Decision{}, fmt.Errorf("entrée manquante « %s »", c.nom)
		}
		a, err := c.dom.decoder(x, s)
		if err != nil {
			return Decision{}, fmt.Errorf("entrée « %s » : %w", c.nom, err)
		}
		v[i] = a
	}
	if len(m) != len(p.champs) {
		return Decision{}, fmt.Errorf("entrée supplémentaire non déclarée")
	}
	return p.decider(x, v[:])
}

// Chaque octet ASCII imprimable est valide. Les autres valeurs passent
// par le décodeur UTF-8 et les mêmes exclusions Unicode que dans la 0.1.
func valide(s string) bool { return caracteresValides(s, false) }
func caracteresValides(s string, tab bool) bool {
	for i := 0; i < len(s); {
		c := s[i]
		if c < utf8.RuneSelf {
			if c < ' ' && !(tab && c == '\t') || c == 0x7f {
				return false
			}
			i++
			continue
		}
		r, n := utf8.DecodeRuneInString(s[i:])
		if (r == utf8.RuneError && n == 1) || unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || r == '\u2028' || r == '\u2029' {
			return false
		}
		i += n
	}
	return true
}

func entier(s string) (int64, error) {
	n, err := strconv.ParseInt(s, 10, 64)
	if err != nil || s[0] == '+' {
		return 0, fmt.Errorf("entier signé sur 64 bits attendu")
	}
	return n, nil
}
func unite(s string) int64 {
	switch s {
	case "s":
		return 1
	case "min":
		return 60
	case "h":
		return 3600
	case "j":
		return 86400
	}
	return 0
}

// La forme canonique d'un choix a déjà été vérifiée par le compilateur.
// La forme courte d'une durée ne reconnaît que des chiffres ASCII, des
// espaces ordinaires et une unité exacte. Toute autre forme est soumise
// au lecteur complet (bornes, contrôles Unicode, espaces périphériques).
func (d *domaine) decoder(x *execution, s string) (valeur, error) {
	switch d.typeNom {
	case "date":
		return jourCivil(s)
	case "liste":
		if d.element == "décimal" || d.element == "entier" {
			if v, ok := d.listeNumerique(x, s); ok {
				return v, nil
			}
		}
		return d.lireListe(x, s)
	case "entier", "décimal":
		if len(s) <= MaxValeur {
			if n, ok := nombreCanonique(s, d.typeNom == "décimal"); ok {
				return valeur{n: n}, nil
			}
		}
	case "choix":
		for i, nom := range d.valeurs {
			if s == nom {
				return valeur{n: int64(i)}, nil
			}
		}
	case "booléen":
		if s == "vrai" {
			return valeur{n: 1}, nil
		}
		if s == "faux" {
			return valeur{}, nil
		}
	case "durée":
		// Avec neuf chiffres et la plus grande unité, le produit reste
		// strictement inférieur à MaxInt64. Les autres formes repassent
		// par les contrôles complets, y compris les espaces Unicode.
		if len(s) >= 3 && len(s) <= 11 {
			i, n := 0, int64(0)
			for i < len(s) && s[i]-'0' < 10 {
				n = n*10 + int64(s[i]-'0')
				i++
			}
			if i > 0 && i < len(s) && s[i] == ' ' {
				if k := unite(s[i+1:]); k > 0 {
					return valeur{n: n * k}, nil
				}
			}
		}
		if len(s) <= MaxValeur {
			n, i, ok := chiffres(s, math.MaxInt64)
			if ok {
				for i < len(s) && s[i] == ' ' {
					i++
				}
				k := unite(s[i:])
				if k != 0 && n <= math.MaxInt64/uint64(k) {
					return valeur{n: int64(n) * k}, nil
				}
			}
		}
	}
	return d.lire(s)
}
func (d domaine) lire(s string) (valeur, error) {
	var v valeur
	if d.typeNom == "date" {
		return jourCivil(s)
	}
	if len(s) > MaxValeur || !valide(s) {
		return v, fmt.Errorf("valeur trop longue ou caractères interdits")
	}
	if d.typeNom == "texte" {
		return valeur{s: s}, nil
	}
	s = strings.TrimSpace(s)
	switch d.typeNom {
	case "booléen":
		if s == "vrai" {
			v.n = 1
		} else if s != "faux" {
			return v, fmt.Errorf("vrai ou faux attendu")
		}
	case "entier":
		n, err := entier(s)
		if err != nil {
			return v, err
		}
		v.n = n
	case "décimal":
		n, ok := decimal(s)
		if !ok {
			return v, fmt.Errorf("décimal hors limites ou invalide, par exemple 12.50 (six décimales maximum)")
		}
		v.n = n
	case "durée":
		n, i, ok := chiffres(s, math.MaxInt64)
		k := unite(strings.TrimSpace(s[i:]))
		if !ok || k == 0 || n > math.MaxInt64/uint64(k) {
			return v, fmt.Errorf("durée invalide, précisez une unité, par exemple 2 h (s, min, h, j)")
		}
		v.n = int64(n) * k
	case "choix":
		for i, a := range d.valeurs {
			if s == a {
				return valeur{n: int64(i)}, nil
			}
		}
		return v, fmt.Errorf("choix attendu parmi %s", strings.Join(d.valeurs, ", "))
	default:
		return v, fmt.Errorf("type inconnu")
	}
	return v, nil
}
