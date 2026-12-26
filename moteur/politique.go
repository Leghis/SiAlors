package moteur

import (
	"errors"
	"fmt"
	"slices"
	"strings"
)

type verrou struct {
	indice   int
	nom      string
	original Decision
}

func (p *Programme) verdict(l *ligne, indice int) (Decision, error) {
	fin := len(l.mots)
	if fin-l.pos < 4 || l.mots[fin-2].chaine || l.mots[fin-2].texte != "requiert" {
		return l.decision()
	}
	entier := l.mots
	l.mots = entier[:fin-2]
	d, err := l.decision()
	l.mots = entier
	if err != nil {
		return Decision{}, err
	}
	if d.Action != "proposer" {
		return Decision{}, l.erreur("seule une proposition peut exiger une capacité")
	}
	l.pos++
	nom, err := l.ident()
	if err != nil {
		return Decision{}, err
	}
	p.verrous = append(p.verrous, verrou{indice, nom, d})
	return Decision{Action: "vérifier", Ligne: d.Ligne}, nil
}

// Capacites retourne les noms exigés par les branches protégées.
func (p *Programme) Capacites() []string {
	var noms []string
	for _, c := range p.verrous {
		if !slices.Contains(noms, c.nom) {
			noms = append(noms, c.nom)
		}
	}
	return noms
}

// AvecCapacites remplace toutes les autorisations de cette vue. L'original
// reste immuable. Même un droit accordé ne déclenche aucune action externe.
func (p *Programme) AvecCapacites(noms ...string) (*Programme, error) {
	if p == nil || len(p.champs) == 0 {
		return nil, fmt.Errorf("règle non compilée")
	}
	if len(noms) > maxBranches+1 {
		return nil, fmt.Errorf("trop de capacités")
	}
	presentes := p.Capacites()
	for i, n := range noms {
		if !slices.Contains(presentes, n) {
			return nil, fmt.Errorf("capacité non déclarée")
		}
		if slices.Contains(noms[:i], n) {
			return nil, fmt.Errorf("capacité répétée")
		}
	}
	q := *p
	q.branches = slices.Clone(p.branches)
	for _, v := range p.verrous {
		d := Decision{Action: "vérifier", Ligne: v.original.Ligne}
		if slices.Contains(noms, v.nom) {
			d = v.original
		}
		*q.decision(v.indice) = d
	}
	return &q, nil
}

type controle struct {
	expr          expression
	ligne         int
	code, message string
}
type ErreurMetier struct {
	Ligne   int    `json:"ligne"`
	Code    string `json:"code"`
	Message string `json:"message"`
}

func (e *ErreurMetier) Error() string {
	return fmt.Sprintf("ligne %d, %s : %s", e.Ligne, e.Code, e.Message)
}
func (p *Programme) exiger(l *ligne, t table, env *espace) error {
	if len(p.controles) >= 32 {
		return l.erreur("limite de 32 préconditions")
	}
	e, err := p.expression(l, t, env, true)
	if err != nil {
		return err
	}
	if !l.image {
		if err = l.exige("sinon"); err != nil {
			return err
		}
	}
	if err = l.exige("erreur"); err != nil {
		return err
	}
	code, err := l.ident()
	if err != nil {
		return err
	}
	for _, c := range p.controles {
		if c.code == code {
			return l.erreur("code d’erreur répété")
		}
	}
	msg, err := l.citation()
	if err != nil {
		return err
	}
	if strings.TrimSpace(msg) == "" || len(msg) > 256 {
		return l.erreur("message vide ou trop long")
	}
	if err = l.termine(); err != nil {
		return err
	}
	p.controles = append(p.controles, controle{e, l.numero, code, msg})
	return nil
}

func erreurCalcul(err error) string {
	switch {
	case errors.Is(err, errZero):
		return "DIVISION_ZERO"
	case errors.Is(err, errPrecision):
		return "PRECISION"
	case errors.Is(err, errLimite):
		return "DEPASSEMENT"
	case errors.Is(err, errDuree):
		return "DUREE_NEGATIVE"
	}
	return ""
}
func CodeErreur(err error) string {
	if err == nil {
		return ""
	}
	if errors.Is(err, errDateLimite) {
		return "DATE_LIMITE"
	}
	if code := erreurCalcul(err); code != "" {
		return code
	}
	var metier *ErreurMetier
	if errors.As(err, &metier) {
		return "METIER." + metier.Code
	}
	return "INVALIDE"
}
func (a *analyse) essayer(prof int) (expression, error) {
	pos := a.ici()
	a.pos += 2
	normal, err := a.lire(1, prof+1, domaine{})
	if err != nil {
		return expression{}, err
	}
	if err = a.exige(","); err != nil {
		return expression{}, err
	}
	repli, err := a.lire(1, prof+1, normal.dom)
	if err != nil {
		return expression{}, err
	}
	if !normal.dom.identique(repli.dom) {
		return expression{}, a.erreur("le repli doit être du même type que le calcul")
	}
	if err = a.exige(")"); err != nil {
		return expression{}, err
	}
	r := expression{dom: normal.dom, cout: normal.cout + repli.cout + 1, profondeur: max(normal.profondeur, repli.profondeur)}
	if f, g := normal.lireScalaire(), repli.lireScalaire(); f != nil && g != nil {
		r.scalaire = func(v []valeur) (int64, bool) {
			n, ok := f(v)
			if ok {
				return n, true
			}
			return g(v)
		}
	}
	r.calcul = func(x *execution, v []valeur) (valeur, error) {
		x.repli++
		z, err := normal.eval(x, v)
		x.repli--
		if err == nil {
			return z, nil
		}
		code := erreurCalcul(err)
		if code == "" {
			return valeur{}, err
		}
		if x.trace != nil {
			x.trace.ajouter("repli", pos.ligne, code, pos.module)
		}
		return repli.eval(x, v)
	}
	return r, nil
}
