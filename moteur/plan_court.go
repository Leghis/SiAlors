package moteur

import (
	"sialors/internal/emission"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

// LierPlanCourt fusionne décodage des cadres SIA2, création des jetons et
// constitution de l'origine canonique. Ne reçoit jamais le texte source.
// Une représentation non canonique, trop grande ou inconnue revient au
// décodeur complet. Aucun programme partiellement lié ne sort du tampon.
func LierPlanCourt(ir string) (*Programme, error, bool) {
	return lierCadres(ir, false)
}

// LierEmission reçoit uniquement des cadres immuables émis dans ce
// processus. Les images exportées et modifiées suivent LierPlanCourt.
func LierEmission(plan emission.Plan) (*Programme, error, bool) {
	return lierCadres(plan.Corps(), true)
}
func lierCadres(ir string, emis bool) (*Programme, error, bool) {
	if len(ir) < 6 || len(ir) > 8192 || !strings.HasPrefix(ir, "SIA2\n") || ir[len(ir)-1] != '\n' {
		return nil, nil, false
	}
	t := tampons.Get().(*tamponLexical)
	defer t.liberer()
	ls := t.index[:0]
	mots := t.mots[:0]
	modele, finModeles := false, 0
	dernier := 0
	for reste := ir[5:]; len(reste) > 0; {
		if len(ls) == len(t.index) {
			return nil, nil, false
		}
		numero := 0
		for len(reste) > 0 && reste[0] >= '0' && reste[0] <= '9' {
			numero = numero*10 + int(reste[0]-'0')
			if numero > 128 {
				return nil, nil, false
			}
			reste = reste[1:]
		}
		if numero <= dernier || len(reste) < 6 || reste[0] != ' ' {
			return nil, nil, false
		}
		reste = reste[1:]
		// L'opération est un indice D0..D22 de la table commune des plans.
		if reste[1] != ':' || reste[2] != 'D' || reste[3] < '0' || reste[3] > '9' {
			return nil, nil, false
		}
		debut := reste
		id := int(reste[3] - '0')
		switch reste[0] {
		case '2':
			reste = reste[4:]
		case '3':
			if reste[4] < '0' || reste[4] > '9' || id == 0 {
				return nil, nil, false
			}
			id = id*10 + int(reste[4]-'0')
			reste = reste[5:]
		default:
			return nil, nil, false
		}
		if id >= len(operationsPlan) || id == 9 || id == 10 || len(mots) == cap(mots) {
			return nil, nil, false
		}
		if id == 11 {
			modele = true
		}
		base := len(mots)
		mots = append(mots, jeton{colonne: 1, texte: operationsPlan[id]})
		col := int(debut[0]-'0') + 2
		for len(reste) > 0 && reste[0] != '\n' {
			if len(reste) < 4 || reste[0] < '1' || reste[0] > '9' || len(mots) == cap(mots) || len(mots)-base >= maxJetons {
				return nil, nil, false
			}
			n := int(reste[0] - '0')
			reste = reste[1:]
			if reste[0] != ':' {
				for len(reste) > 0 && reste[0] >= '0' && reste[0] <= '9' {
					n = 10*n + int(reste[0]-'0')
					if n > MaxLigne {
						return nil, nil, false
					}
					reste = reste[1:]
				}
			}
			if len(reste) < n+2 || reste[0] != ':' {
				return nil, nil, false
			}
			x := reste[1 : 1+n]
			reste = reste[1+n:]
			j := jeton{texte: x, colonne: col}
			if emis {
				// La source courte a déjà vérifié les caractères des noms,
				// chiffres et chaînes, sans séquences échappées. Les signes
				// bruts restent à contrôler dans un plan même issu du lexeur.
				if x[0] == '"' {
					if len(x) < 2 || len(x) > MaxValeur+2 || x[len(x)-1] != '"' {
						return nil, nil, false
					}
					j.chaine, j.texte = true, x[1:len(x)-1]
				} else if c := x[0]; c < 128 && asciiPlan[c] == 0 && !champImage(x) {
					return nil, nil, false
				}
				if len(x) == 1 {
					col += 2
				} else {
					col += utf8.RuneCountInString(x) + 1
				}
			} else if x[0] == '"' {
				contenu, largeur := chainePlan(x)
				if largeur == 0 {
					return nil, nil, false
				}
				j.chaine = true
				j.texte = contenu
				col += largeur + 1
			} else if largeur := largeurPlan(x); largeur > 0 {
				col += largeur + 1
			} else {
				return nil, nil, false
			}
			mots = append(mots, j)
		}
		if len(reste) == 0 {
			return nil, nil, false
		}

		reste = reste[1:]
		dernier = numero
		if modele && operationsPlan[id] == "fin" {
			finModeles = len(ir) - len(reste)
			modele = false
		}
		l := &t.lignes[len(ls)]
		*l = ligne{numero: numero, image: true, mots: mots[base:len(mots):len(mots)]}
		ls = append(ls, l)
	}
	var pr projet
	// Seules les déclarations de modèles ont besoin des lignes canoniques
	// pendant la liaison. Les contrôles d'identité et les audits lisent
	// toujours l'intégralité de l'image immuable au premier accès.
	origine := ""
	if finModeles > 0 {
		origine = origineCourte(ir[:finModeles])
	}
	p, e := pr.lier(ls, origine, nil)
	if e == nil {
		p.origine.principal = ""
		p.origine.plan = ir
	}
	return p, e, true
}

// Un nom ASCII valide ne peut contenir de contrôle. Pour les autres
// opérandes, conserver exactement le contrôle du lecteur d'images général.
var asciiPlan = func() (a [256]byte) {
	for c := 'a'; c <= 'z'; c++ {
		a[c] = 1
		a[c-'a'+'A'] = 1
	}
	a['_'] = 1
	for _, c := range "0123456789" {
		a[c] = 2
	}
	for _, c := range ":,=()$-.[]" {
		a[c] = 3
	}
	return
}()

func largeurPlan(s string) int {
	if len(s) == 1 && asciiPlan[s[0]] != 0 {
		return 1
	}
	if s[0]-'0' <= 9 {
		for i := 1; i < len(s); i++ {
			if s[i]-'0' > 9 {
				if champImage(s) {
					return len(s)
				}
				return 0
			}
		}
		return len(s)
	}
	if len(s) > 2 && s[0] == '~' && s[1] == 'B' && priorite(s[2:]) != 0 {
		return utf8.RuneCountInString(s)
	}
	largeur := len(s)
	for i := 0; i < len(s); i++ {
		c := s[i]
		if typ := asciiPlan[c]; typ == 1 || i > 0 && typ == 2 {
			continue
		}
		if c == 0xc3 && i+1 < len(s) {
			y := s[i+1]
			if y >= 0x80 && y <= 0xbf && y != 0x97 && y != 0xb7 {
				largeur--
				i++
				continue
			}
		}
		if !champImage(s) {
			return 0
		}
		return utf8.RuneCountInString(s)
	}
	return largeur
}

// Vérifier les guillemets, les contrôles, l'UTF-8 et la colonne dans
// un seul parcours. Les séquences échappées suivent le décodeur standard.
func chainePlan(x string) (string, int) {
	if len(x) < 2 || x[len(x)-1] != '"' {
		return "", 0
	}
	interieur := x[1 : len(x)-1]
	largeur := 2
	for i := 0; i < len(interieur); {
		c := interieur[i]
		if c == '\\' {
			if !utf8.ValidString(x) || strings.ContainsAny(x, "\n\r") {
				return "", 0
			}
			s, e := strconv.Unquote(x)
			if e != nil || len(s) > MaxValeur || !valide(s) {
				return "", 0
			}
			return s, utf8.RuneCountInString(x)
		}
		if c < 32 || c == 127 || c == '"' {
			return "", 0
		}
		if c == 0xc3 && i+1 < len(interieur) && interieur[i+1]&0xc0 == 0x80 {
			i += 2
		} else if c >= 128 {
			r, w := utf8.DecodeRuneInString(interieur[i:])
			if w == 1 || unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || r == '\u2028' || r == '\u2029' {
				return "", 0
			}
			i += w
		} else {
			i++
		}
		largeur++
	}
	if len(interieur) > MaxValeur {
		return "", 0
	}
	return interieur, largeur
}

// L'entrée a déjà été contrôlée intégralement par lierCadres. La
// représentation canonique conserve les sauts et chaque octet des cadres.
func origineCourte(ir string) string {
	var b strings.Builder
	b.Grow(len(ir))
	precedent := 0
	for reste := ir[5:]; len(reste) > 0; {
		num, s, _ := strings.Cut(reste, " ")
		ligne, _ := strconv.Atoi(num)
		for j := precedent + 1; j < ligne; j++ {
			b.WriteByte('\n')
		}
		pos := strings.IndexByte(s, '\n')
		b.WriteString(s[:pos+1])
		reste = s[pos+1:]
		precedent = ligne
	}
	return b.String()
}

func (o *sourcesProgramme) source() string {
	if o.plan != "" {
		o.normaliser.Do(func() { o.principal = origineCourte(o.plan) })
	}
	return o.principal
}
