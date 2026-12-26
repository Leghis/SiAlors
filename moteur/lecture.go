package moteur

import (
	"fmt"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

type jeton struct {
	texte   string
	colonne int
	chaine  bool
}
type ligne struct {
	image  bool
	numero int
	mots   []jeton
	pos    int
}

// Conserver la position sans imposer aux éditeurs de relire le texte affiché.
type erreurLecture struct {
	ligne, colonne int
	message        string
}

func (e *erreurLecture) Error() string {
	return "ligne " + strconv.Itoa(e.ligne) + ", colonne " + strconv.Itoa(e.colonne) + " : " + e.message
}
func (e *erreurLecture) PositionSource() (int, int, string) { return e.ligne, e.colonne, e.message }
func (l *ligne) erreur(format string, v ...any) error {
	col := 1
	if l.pos < len(l.mots) {
		col = l.mots[l.pos].colonne
	} else if len(l.mots) > 0 {
		j := l.mots[len(l.mots)-1]
		col = j.colonne + utf8.RuneCountInString(j.texte)
	}
	return &erreurLecture{l.numero, col, fmt.Sprintf(format, v...)}
}
func (l *ligne) fin() bool { return l.pos >= len(l.mots) }
func (l *ligne) voir() string {
	if l.fin() || l.mots[l.pos].chaine {
		return ""
	}
	return l.mots[l.pos].texte
}
func (l *ligne) prend(m string) bool {
	if m != "" && l.voir() == m {
		l.pos++
		return true
	}
	return false
}
func (l *ligne) exige(m string) error {
	if l.prend(m) {
		return nil
	}
	return l.erreur("« %s » attendu", m)
}
func (l *ligne) termine() error {
	if l.fin() {
		return nil
	}
	return l.erreur("fin de ligne attendue")
}
func (l *ligne) citation() (string, error) {
	if l.fin() || !l.mots[l.pos].chaine {
		return "", l.erreur("texte entre guillemets attendu")
	}
	s := l.mots[l.pos].texte
	l.pos++
	return s, nil
}
func latin(r rune) bool {
	if r < utf8.RuneSelf {
		return r == '_' || 'a' <= r && r <= 'z' || 'A' <= r && r <= 'Z'
	}
	return unicode.IsLetter(r) && unicode.In(r, unicode.Latin)
}
func (l *ligne) ident() (string, error) {
	s := l.voir()
	r, _ := utf8.DecodeRuneInString(s)
	if !latin(r) || len(s) > 80 {
		return "", l.erreur("nom attendu (80 octets au plus)")
	}
	switch s {
	case "règle", "entrée", "si", "alors", "sinon", "fin", "soit", "avec", "exemple", "et", "ou", "non", "proposer", "vérifier", "conserver", "vrai", "faux":
		return "", l.erreur("« %s » est réservé", s)
	}
	l.pos++
	return s, nil
}
func decouper(l *ligne, brut string) error {
	n := l.numero
	if len(brut) > MaxLigne {
		return l.erreur("ligne trop longue (%d octets maximum)", MaxLigne)
	}
	if !caracteresValides(brut, true) {
		return l.erreur("caractère de contrôle interdit")
	}
	// Les jetons pointent vers la source immuable déjà bornée et validée.
	// Les indices sont en octets, les colonnes du diagnostic en caractères.
	col := 1
	for i := 0; i < len(brut); {
		c, nc := rune(brut[i]), 1
		if c >= utf8.RuneSelf {
			c, nc = utf8.DecodeRuneInString(brut[i:])
		}
		if c == '#' {
			break
		}
		if c == ' ' || c == '\t' || c >= utf8.RuneSelf && unicode.IsSpace(c) {
			i += nc
			col++
			continue
		}
		if len(l.mots) >= maxJetons {
			return l.erreur("expression trop longue")
		}
		j := i
		largeur := 1
		i += nc
		switch {
		case latin(c):
			for i < len(brut) {
				b := brut[i]
				if b < utf8.RuneSelf {
					if !(b == '_' || b >= 'a' && b <= 'z' || b >= 'A' && b <= 'Z' || b >= '0' && b <= '9') {
						break
					}
					i++
					largeur++
					continue
				}
				r, n := utf8.DecodeRuneInString(brut[i:])
				if !latin(r) && (r < '0' || r > '9') {
					break
				}
				i += n
				largeur++
			}
		case c >= '0' && c <= '9':
			for i < len(brut) && brut[i] >= '0' && brut[i] <= '9' {
				i++
			}
			if i < len(brut) && brut[i] == '.' {
				i++
				for i < len(brut) && brut[i] >= '0' && brut[i] <= '9' {
					i++
				}
			}
			largeur = i - j
		case c == '"':
			for i < len(brut) && brut[i] != '"' {
				if brut[i] == '\\' {
					i++
				}
				i++
			}
			if i >= len(brut) {
				return &erreurLecture{n, col, "guillemet fermant manquant"}
			}
			i++
			largeur = utf8.RuneCountInString(brut[j:i])
		case c == '<' || c == '>' || c == '!':
			if i < len(brut) && brut[i] == '=' {
				i++
				largeur++
			}
		case strings.ContainsRune(":,=()$+-*/%.[]", c):
		default:
			return &erreurLecture{n, col, fmt.Sprintf("caractère %q inattendu", c)}
		}
		mot := jeton{texte: brut[j:i], colonne: col, chaine: c == '"'}
		col += largeur
		if mot.chaine {
			t, err := strconv.Unquote(mot.texte)
			if err != nil || len(t) > MaxValeur || !valide(t) {
				return &erreurLecture{n, mot.colonne, "texte invalide ou trop long"}
			}
			mot.texte = t
		}
		l.mots = append(l.mots, mot)
	}
	return nil
}

func (l *ligne) constante(d domaine) (valeur, error) {
	if l.fin() {
		return valeur{}, l.erreur("valeur de type %s attendue", d.typeNom)
	}
	if d.typeNom == "liste" {
		return l.literalListe(d)
	}
	at := l.pos
	neg := l.prend("-")
	if l.fin() || neg && d.typeNom != "entier" && d.typeNom != "décimal" {
		return valeur{}, l.erreur("signe incorrect pour %s", d.typeNom)
	}
	t := l.mots[l.pos]
	if t.chaine != (d.typeNom == "texte" || d.typeNom == "date") {
		return valeur{}, l.erreur("valeur de type %s attendue", d.typeNom)
	}
	s := t.texte
	if neg {
		s = "-" + s
	}
	l.pos++
	if d.typeNom == "durée" && unite(l.voir()) != 0 {
		s += " " + l.voir()
		l.pos++
	}
	v, err := d.lire(s)
	if err != nil {
		l.pos = at
		return valeur{}, l.erreur("%s", err)
	}
	return v, nil
}
func (l *ligne) decision() (Decision, error) {
	d := Decision{Ligne: l.numero, Action: l.voir()}
	switch d.Action {
	case "proposer":
		l.pos++
		s, err := l.citation()
		if err != nil {
			return d, err
		}
		if strings.TrimSpace(s) == "" || len(s) > 256 {
			return d, l.erreur("proposition vide ou trop longue")
		}
		d.Proposition = s
	case "conserver", "vérifier":
		l.pos++
	default:
		return d, l.erreur("décision attendue (proposer, conserver ou vérifier)")
	}
	return d, l.termine()
}
