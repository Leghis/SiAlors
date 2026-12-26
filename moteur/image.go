package moteur

import (
	"fmt"
	"slices"
	"strconv"
	"strings"
	"unicode/utf8"
)

// InstructionDecision est indépendante du scanner source. Les expressions
// préfixées ont déjà leur ordre d'évaluation, y compris les intervalles.
type InstructionDecision struct {
	Ligne     int
	Operandes []string
}

var operationsPlan = [...]string{"règle", "workflow", "entrée", "si", "sinon", "soit", "étape", "exiger", "fonction", "utiliser", "module", "modèle", "classe", "séparer", "écarter", "agent", "outil", "structure", "champ", "exemple", "avec", "alors", "fin"}

func champImage(s string) bool {
	if s == "" || len(s) > MaxLigne || !valide(s) {
		return false
	}
	if strings.HasPrefix(s, "~B") {
		return priorite(s[2:]) != 0
	}
	switch s {
	case "~M", "~Unon", "~U-", ":", ",", "=", "(", ")", "$", "-", ".", "[", "]":
		return true
	}
	if nombre(s) {
		_, _, dot := strings.Cut(s, ".")
		for _, r := range s {
			if r == '.' && dot {
				dot = false
				continue
			}
			if r < '0' || r > '9' {
				return false
			}
		}
		return true
	}
	for j, r := range s {
		if !latin(r) && !(j > 0 && r >= '0' && r <= '9') {
			return false
		}
	}
	return true
}
func planImage(inst []InstructionDecision, t *tamponLexical) ([]*ligne, string, error) {
	var b strings.Builder
	if len(inst) > MaxSource {
		return nil, "", fmt.Errorf("plan trop long")
	}
	var ls []*ligne
	var jetons []jeton
	var lignes []ligne
	nb := 0
	for _, pas := range inst {
		if len(pas.Operandes) > maxJetons {
			return nil, "", fmt.Errorf("trop de jetons")
		}
		nb += len(pas.Operandes)
	}
	if t != nil && len(inst) <= len(t.lignes) && nb <= len(t.mots) {
		lignes = t.lignes[:len(inst)]
		jetons = t.mots[:0]
		ls = t.index[:0]
	} else {
		lignes = make([]ligne, len(inst))
		jetons = make([]jeton, 0, min(nb, 32768))
		ls = make([]*ligne, 0, len(inst))
	}
	b.Grow(min(1<<20, 11*nb))
	dernier := 0
	for _, pas := range inst {
		mots := pas.Operandes
		if pas.Ligne <= dernier || pas.Ligne > MaxSource || len(mots) == 0 || len(mots) > maxJetons || !strings.HasPrefix(mots[0], "D") {
			return nil, "", fmt.Errorf("instruction de décision incorrecte")
		}
		id, e := strconv.Atoi(mots[0][1:])
		if e != nil || id < 0 || id >= len(operationsPlan) {
			return nil, "", fmt.Errorf("opération de décision inconnue")
		}
		if cap(jetons)-len(jetons) < len(mots) {
			jetons = make([]jeton, 0, 1024)
		}
		i := len(jetons)
		jetons = jetons[:i+len(mots)]
		l := &lignes[len(ls)]
		*l = ligne{numero: pas.Ligne, image: true, mots: jetons[i:len(jetons):len(jetons)]}
		for ; dernier < pas.Ligne-1; dernier++ {
			b.WriteByte('\n')
		}
		col := 1
		for i, x := range mots {
			if len(x) > MaxLigne || b.Len() > 1<<20 || strings.ContainsAny(x, "\r\n") {
				return nil, "", l.erreur("opérande hors limites")
			}
			b.WriteString(strconv.Itoa(len(x)))
			b.WriteByte(58)
			b.WriteString(x)
			j := jeton{colonne: col, texte: x}
			col += utf8.RuneCountInString(x) + 1
			if i == 0 {
				j.texte = operationsPlan[id]
			} else if strings.HasPrefix(x, "\"") {
				j.chaine = true
				j.texte, e = strconv.Unquote(x)
				if e != nil || len(j.texte) > MaxValeur || !valide(j.texte) {
					return nil, "", l.erreur("valeur textuelle invalide")
				}
			} else if !champImage(x) {
				return nil, "", l.erreur("opérande de décision interdit")
			}
			l.mots[i] = j
		}
		ls = append(ls, l)
		b.WriteByte('\n')
		dernier = pas.Ligne
	}
	return ls, b.String(), nil
}

// LierDecision réutilise les contrôles de types, de capacités, de coût et
// les primitives du moteur. L'empreinte désigne les instructions et modules.
func LierDecision(principal []InstructionDecision, modules map[string][]InstructionDecision) (*Programme, error) {
	if len(modules) > MaxModules {
		return nil, fmt.Errorf("trop de modules")
	}
	var pr projet
	var noms []string
	for n := range modules {
		noms = append(noms, n)
	}
	slices.Sort(noms)
	dep := map[string]string{}
	for _, n := range noms {
		if len(n) > 80 || !champImage(n) {
			return nil, fmt.Errorf("nom de module interdit")
		}
		ls, s, e := planImage(modules[n], nil)
		if e != nil {
			return nil, e
		}
		reste, e := pr.ajouter(ls, n)
		if e != nil {
			return nil, fmt.Errorf("module %s : %w", n, e)
		}
		if len(reste) > 0 {
			return nil, fmt.Errorf("module superflu")
		}
		dep[n] = s
	}
	var t *tamponLexical
	if len(principal) <= 64 {
		t = tampons.Get().(*tamponLexical)
		defer t.liberer()
	}
	ls, s, e := planImage(principal, t)
	if e != nil {
		return nil, e
	}
	return pr.lier(ls, s, dep)
}

func (a *analyse) lierNoeud(prof int, attendu domaine) (expression, error) {
	if prof > maxProfondeur {
		return expression{}, a.erreur("imbrication excessive")
	}
	x := a.voir()
	var e expression
	var err error
	if x == "~M" {
		return expression{}, a.erreur("ensemble mal placé")
	}
	if strings.HasPrefix(x, "~") {
		if x[1] == 'B' && prof < maxProfondeur && attendu.typeNom != "choix" {
			if cmp, ok := a.comparaisonFixe(x[2:]); ok {
				return cmp, nil
			}
		}
		pos := a.ici()
		a.pos++
		op := x[2:]
		if x[1] == 'U' {
			var v expression
			v, err = a.lierNoeud(prof+1, attendu)
			if err == nil {
				e, err = a.unaire(v, op, pos)
			}
		} else {
			var g, d expression
			g, err = a.lierNoeud(prof+1, attendu)
			if err != nil {
				return expression{}, err
			}
			if op == "entre" || op == "dans" {
				if err = a.exige("~M"); err != nil {
					return expression{}, err
				}
				e, err = a.ensemble(g, op)
			} else {
				t := domaine{}
				if prec := priorite(op); prec == 4 || prec == 5 && g.dom.typeNom == "décimal" {
					t = g.dom
				}
				d, err = a.lierNoeud(prof+1, t)
				if err == nil {
					e, err = a.binaire(g, d, op, pos)
				}
			}
		}
	} else {
		if x == "(" || x == "non" || x == "-" && !nombre(a.suivant(1)) {
			return expression{}, a.erreur("nœud de décision incomplet")
		}
		// Les champs sans qualification sont déjà typés. Un choix
		// peut donner un autre sens au même nom.
		if x != "" && attendu.typeNom != "choix" && x != "vrai" && x != "faux" && a.suivant(1) != "(" && a.suivant(1) != "." {
			if sym, ok := a.noms[x]; ok {
				a.pos++
				e = expression{dom: sym.dom, champ: sym.indice + 1, cout: 1}
			} else {
				e, err = a.atome(prof, attendu)
			}
		} else {
			e, err = a.atome(prof, attendu)
		}
	}
	if err != nil {
		return expression{}, err
	}
	if e.cout > limiteCalcul(a.espace) || e.profondeur > maxAppels {
		return expression{}, a.erreur("coût ou profondeur de décision excessif")
	}
	return e, nil
}

// Lier en une fois un champ et une constante. Un appel de fonction, une
// unité, un choix inconnu ou une valeur hors bornes reprend le lieur complet.
// Les trois nœuds sont facturés comme dans binaire et les deux atomes.
func (a *analyse) comparaisonFixe(op string) (expression, bool) {
	switch op {
	case "=", "!=", "<", "<=", ">", ">=":
	default:
		return expression{}, false
	}
	nom, x := a.suivant(1), a.suivant(2)
	if nom == "" || x == "" || nom == "vrai" || nom == "faux" {
		return expression{}, false
	}
	sym, ok := a.noms[nom]
	if !ok {
		return expression{}, false
	}
	suivant := a.suivant(3)
	if suivant == "(" || suivant == "." || unite(suivant) != 0 {
		return expression{}, false
	}
	var n int64
	switch sym.dom.typeNom {
	case "entier":
		if len(x) > 18 || !nombre(x) {
			return expression{}, false
		}
		for i := 0; i < len(x); i++ {
			c := x[i] - '0'
			if c > 9 {
				return expression{}, false
			}
			n = n*10 + int64(c)
		}
	case "choix":
		if op != "=" && op != "!=" {
			return expression{}, false
		}
		v, e := sym.dom.lire(x)
		if e != nil {
			return expression{}, false
		}
		n = v.n
	default:
		return expression{}, false
	}
	a.pos += 3
	return expression{dom: typeBooleen, cout: 3, direct: conditionNombre(sym.indice, op, n)}, true
}
