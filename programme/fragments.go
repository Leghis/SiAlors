package programme

import (
	"slices"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

// Le découpage ne connaît aucun mot du langage. L'appelant fournit ses
// séparateurs ASCII, les signes composés et le début du commentaire. Les
// guillemets et les échappements restent dans la tranche renvoyée.
func (m *machine) fragments(texte, signes, doubles, commentaire string) valeur {
	var mots [192]string
	lignes := decouperMots(texte, signes, doubles, commentaire, mots[:0], nil)
	m.facture(len(texte) + len(signes) + len(doubles))
	return m.chaines(lignes)
}

// Même primitive pour la machine et sa traduction native.
type decoupage struct {
	signes, doubles, commentaire string
	symbole                      [128]bool
	paires                       [32]string
	nombre                       int
	pret                         bool
}

func decouperMots(texte, signes, doubles, commentaire string, mots []string, plan *decoupage) []string {
	if len(texte) > 2048 || len(signes) > 64 || len(doubles) > 64 || len(commentaire) > 1 || !utf8.ValidString(texte) {
		panic("paramètres de découpage hors limites")
	}
	if plan == nil {
		plan = &decoupage{}
	}
	if !plan.pret || plan.signes != signes || plan.doubles != doubles || plan.commentaire != commentaire {
		*plan = decoupage{signes: signes, doubles: doubles, commentaire: commentaire}
		symbole := &plan.symbole
		for _, c := range signes {
			if c >= 128 || c < 33 || c == '"' {
				panic("séparateur invalide")
			}
			symbole[c] = true
		}
		paires := &plan.paires
		couples := paires[:0]
		for s := range strings.FieldsSeq(doubles) {
			if len(s) != 2 || s[0] >= 128 || s[1] >= 128 || !symbole[s[0]] || !symbole[s[1]] {
				panic("paire de signes invalide")
			}
			couples = append(couples, s)
		}
		if len(commentaire) > 0 && (commentaire[0] >= 128 || commentaire[0] < 33 || commentaire[0] == '"') {
			panic("commentaire invalide")
		}

		plan.pret = true
		plan.nombre = len(couples)
	}
	symbole, couples := &plan.symbole, plan.paires[:plan.nombre]
	n := 0
	for i := 0; i < len(texte); {
		x := texte[i]
		if len(commentaire) == 1 && x == commentaire[0] {
			break
		}
		if x == ' ' || x == '\t' {
			i++
			continue
		}
		debut := i
		switch {
		case x == '"':
			i++
			for i < len(texte) && texte[i] != '"' {
				if texte[i] == '\\' {
					i++
				}
				i++
			}
			if i >= len(texte) {
				return []string{"!", "guillemet fermant manquant"}
			}
			i++
		case x >= '0' && x <= '9':
			for i < len(texte) && texte[i] >= '0' && texte[i] <= '9' {
				i++
			}
			if i < len(texte) && texte[i] == '.' && symbole['.'] {
				i++
				for i < len(texte) && texte[i] >= '0' && texte[i] <= '9' {
					i++
				}
			}
		case x < 128 && symbole[x]:
			i++
			if i < len(texte) && slices.Contains(couples, texte[debut:i+1]) {
				i++
			}
		default:
			for i < len(texte) {
				c := texte[i]
				if c >= 128 {
					r, w := utf8.DecodeRuneInString(texte[i:])
					if !unicode.IsLetter(r) || !unicode.Is(unicode.Latin, r) {
						break
					}
					i += w
					continue
				}
				if c != '_' && (c < 'a' || c > 'z') && (c < 'A' || c > 'Z') && (c < '0' || c > '9') {
					break
				}
				i++
			}
			if debut == i {
				return []string{"!", "caractère inattendu"}
			}
		}
		if texte[debut:i] == "!" {
			return []string{"!", "caractère inattendu"}
		}
		if n == 192 {
			return []string{"!", "ligne trop complexe"}
		}
		mots = append(mots, texte[debut:i])
		n++
	}
	return mots[:n:n]
}

// Encodage délimité par la longueur UTF-8. Les éléments restent séparables
// même si les valeurs contiennent le délimiteur.
func (m *machine) encadrer(v []valeur, debut, fin int64) valeur {
	if debut < 0 || fin < debut || fin > int64(len(v)) {
		panic("bornes de texte invalides")
	}
	var b strings.Builder
	m.facture(int(fin - debut))
	for _, x := range v[debut:fin] {
		n := strconv.Itoa(len(x.s))
		m.facture(len(x.s) / 16)
		m.reserve(len(n) + 1 + len(x.s))
		b.WriteString(n)
		b.WriteByte(':')
		b.WriteString(x.s)
	}
	return valeur{s: b.String()}
}

// groupe renvoie le numéro à partir de 1 du premier groupe contenant le
// mot entier. La barre sépare les groupes et les espaces séparent les mots.
func groupe(mot, choix string) int64 {
	if len(choix) > 2048 {
		panic("groupes limités à 2048 octets")
	}
	if len(mot) == 0 || len(mot) > len(choix) {
		return 0
	}
	var k int64 = 1
	debut := 0
	for j := 0; j <= len(choix); j++ {
		if j < len(choix) && choix[j] != ' ' && choix[j] != '|' {
			continue
		}
		if mot == choix[debut:j] {
			return k
		}
		if j < len(choix) && choix[j] == '|' {
			k++
		}
		debut = j + 1
	}
	return 0
}
