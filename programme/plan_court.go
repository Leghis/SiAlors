package programme

import (
	"sialors/moteur"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

// Regrouper les blocs de la boucle extérieure du compilateur officiel.
// La génération verrouille cette optimisation sur une image précise.
// Le coût du mot seul vient de l'exécution de plan([mot]) à la génération.
// Les expressions composées utilisent toujours le code généré de plan.
func planCourt(s string, budget int) (Rapport, bool) { return planDocument(s, budget, nil) }

// Un seul document sous verrou. Une entrée n'est réutilisable qu'à la
// même position, dans le même compilateur et pour les mêmes octets.
type ligneCourteRetenue struct {
	source, code                   string
	debut, fin, pas, memoire, pile int
}
type notesPlan struct {
	lignes []ligneCourteRetenue
	succes int
}

func planDocument(s string, budget int, notes *notesPlan) (r Rapport, ok bool) {
	if notes != nil {
		notes.succes = 0
		defer func() {
			if !ok {
				*notes = notesPlan{}
			}
		}()
	}
	if !fusionPlans || len(s) == 0 || len(s) > 4096 || strings.HasPrefix(s, "\ufeff") {
		return Rapport{}, false
	}
	defer func() {
		if x := recover(); x != nil {
			if _, refus := x.(repliNatif); !refus {
				panic(x)
			}
			r = Rapport{}
			ok = false
		}
	}()
	n := executionNative{budget: budget}
	longueur := len("@SIA2-DECISION\n") + len(s)
	n.entree(0, 43)
	n.reserve(longueur)
	reste := strings.TrimSuffix(s, "\n")
	k := 2 + strings.Count(reste, "\n")
	if k > 129 || k == 129 && len(s) != len(reste) {
		return Rapport{}, false
	}
	n.coutCollection(k)
	if notes != nil {
		notes.lignes = notes.lignes[:min(k-1, len(notes.lignes))]
		if cap(notes.lignes) < k-1 {
			table := make([]ligneCourteRetenue, k-1)
			copy(table, notes.lignes)
			notes.lignes = table
		} else {
			clear(notes.lignes[len(notes.lignes) : k-1])
			clear(notes.lignes[k-1 : cap(notes.lignes)])
			notes.lignes = notes.lignes[:k-1]
		}
	}
	// Entrée, lecture virtuelle, en-tête de décision et sortie de boucle.
	n.pas(16 + 1 + longueur/16 + k + 17 + 1)
	espace := emprunterMots()
	defer func() { rendreMots(espace, len(n.courte)) }()
	n.courte = espace.cadres[:0]
	n.courte = append(n.courte, "SIA2\n"...)
	numero := 0
	for brut := range strings.SplitSeq(reste, "\n") {
		numero++
		// Test de la première ligne du fichier après l'en-tête.
		if numero == 1 {
			n.pas(2)
		}
		n.pas(23 + 6)
		var position, pasAvant, memoireAvant, pileAvant int
		if notes != nil && brut != "" {
			item := &notes.lignes[numero-1]
			position = len(n.courte)
			if item.source == brut {
				n.entree(2, item.pile)
				n.reserve(item.memoire)
				n.pas(item.pas)
				n.courte = append(n.courte, item.code...)
				if len(n.courte) > 8192 {
					return Rapport{}, false
				}
				// Rattacher les tranches au seul texte courant.
				item.source = brut
				item.debut, item.fin = position, len(n.courte)
				notes.succes++
				continue
			}
			pileAvant = n.pile
			n.res.Memoire -= 32 * pileAvant
			n.pile = 0
			pasAvant, memoireAvant = n.res.Operations, n.res.Memoire
		}
		if notes != nil {
			notes.lignes[numero-1] = ligneCourteRetenue{}
		}
		v, bon := n.ligneCourte(brut, &espace.mots)
		if !bon {
			return Rapport{}, false
		}
		n.coutCollection(3)
		if len(v) == 0 {
			n.pas(3)
			if notes != nil && brut != "" {
				n.entree(0, pileAvant)
			}
			continue
		}
		n.pas(1 + 3 + 5 + 6)
		chiffre := lignesNumerotees[numero]
		n.courte = append(n.courte, chiffre...)
		debut := len(n.courte)
		op, pas, memoire, pile := operationPlan(v[0])
		if op != "" {
			if op == "2:D9" || op == "3:D10" {
				return Rapport{}, false
			}
			n.entree(3, pile)
			n.courte = append(n.courte, op...)
			supplement := len(v) - 1
			for _, x := range v[1:] {
				supplement += len(x) / 16
				n.courte = cadreCourt(n.courte, x)
			}
			n.pas(pas + supplement)
			// Les cadres et leur concaténation avec l'opération sont deux
			// allocations logiques distinctes dans le programme de référence.
			n.reserve(memoire + 2*(len(n.courte)-debut-len(op)))
		} else if !n.formuleCourte(v) && !n.composer(v) {
			if n.textes.Cap() == 0 {
				n.textes.Grow(len(s))
			}
			code := n.planLigne(v)
			if len(code) == 0 || code[0] == '!' {
				return Rapport{}, false
			}
			n.courte = append(n.courte, code...)
		}
		n.pas((len(n.courte) - debut) / 16) // textes.initiale du code produit
		n.reserve((len(chiffre)-1)*3 + 2 + len(n.courte) - debut)
		n.courte = append(n.courte, '\n')
		if notes != nil {
			notes.lignes[numero-1] = ligneCourteRetenue{brut, "", position, len(n.courte), n.res.Operations - pasAvant, n.res.Memoire - memoireAvant - 32*n.pile, n.pile}
			n.entree(0, pileAvant)
		}
		if len(n.courte) > 8192 {
			return Rapport{}, false
		}
	}
	if len(n.courte) == 5 {
		return Rapport{}, false
	}
	n.res.Sortie = string(n.courte)
	if notes != nil {
		// Rattacher toutes les vues à une seule image. Après une correction
		// aucune ancienne version du document ne reste retenue par une ligne.
		for j := range notes.lignes {
			l := &notes.lignes[j]
			l.code = n.res.Sortie[l.debut:l.fin]
		}
	}
	return n.res, true
}

// Tampons strictement bornés, sans texte conservé entre deux lectures.
// Les traitements concurrents n'attendent jamais un tampon.
var lignesNumerotees = func() (a [129]string) {
	for j := range a {
		a[j] = strconv.Itoa(j) + " "
	}
	return
}()

type espacePlan struct {
	mots   [192]string
	cadres [8192]byte
}

var motsLibres = make(chan *espacePlan, 8)

func emprunterMots() *espacePlan {
	select {
	case t := <-motsLibres:
		return t
	default:
		return new(espacePlan)
	}
}
func rendreMots(t *espacePlan, n int) {
	clear(t.mots[:])
	clear(t.cadres[:min(n, len(t.cadres))])
	select {
	case motsLibres <- t:
	default:
	}
}

// Ces constantes appartiennent à lire() dans l'image qualifiée. La
// ponctuation non reconnue et les échappements repassent par la machine.
const signesPlan = ":,=()[]$+-*/%.<>!"
const doublesPlan = "<= >= !="

var classesPlan = func() (a [256]byte) {
	for i := range a {
		switch {
		case i >= 'a' && i <= 'z' || i >= 'A' && i <= 'Z' || i == '_':
			a[i] = 'a'
		case i >= '0' && i <= '9':
			a[i] = 'n'
		case i >= 128:
			a[i] = 'u'
		case i == ' ' || i == '\t':
			a[i] = ' '
		case i == '"':
			a[i] = '"'
		}
	}
	for i := range signesPlan {
		a[signesPlan[i]] = '.'
	}
	return
}()

// N'accepter que des caractères contrôlés au moment de leur consommation.
// Tout doute, même après la dernière instruction, invalide le plan entier.
func (n *executionNative) ligneCourte(s string, espace *[192]string) ([]string, bool) {
	if len(s) > moteur.MaxLigne {
		return nil, false
	}
	v := espace[:0]
	for i := 0; i < len(s); {
		debut := i
		x := s[i]
		if x == '#' {
			commentaire := s[i:]
			if !utf8.ValidString(commentaire) {
				return nil, false
			}
			for _, r := range commentaire {
				if r != '\t' && (unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || r == '\u2028' || r == '\u2029') {
					return nil, false
				}
			}
			break
		}
		switch classesPlan[x] {
		case ' ':
			i++
			continue
		case 'n':
			for i < len(s) && s[i]-'0' < 10 {
				i++
			}
			if i < len(s) && s[i] == '.' {
				i++
				for i < len(s) && s[i]-'0' < 10 {
					i++
				}
			}
		case '.':
			i++
			if (x == '!' || x == '>' || x == '<') && i < len(s) && s[i] == '=' {
				i++
			} else if x == '!' {
				return nil, false
			}
		case '"':
			i++
			for i < len(s) && s[i] != '"' {
				c := s[i]
				if c >= 32 && c < 127 && c != '\\' {
					i++
					continue
				}
				if c == 0xc3 && i+1 < len(s) && s[i+1]&0xc0 == 0x80 {
					// U+00C0..U+00FF ne contient ni contrôle ni marque de format.
					i += 2
					continue
				}
				if c < 128 {
					return nil, false
				}
				r, w := utf8.DecodeRuneInString(s[i:])
				if w == 1 || unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || r == '\u2028' || r == '\u2029' {
					return nil, false
				}
				i += w
			}
			if i == len(s) {
				return nil, false
			}
			i++
		case 'a', 'u':
			for i < len(s) {
				typ := classesPlan[s[i]]
				if typ == 'a' || typ == 'n' {
					i++
					continue
				}
				if typ != 'u' {
					break
				}
				if s[i] == 0xc3 && i+1 < len(s) {
					y := s[i+1]
					if y >= 0x80 && y <= 0xbf && y != 0x97 && y != 0xb7 {
						i += 2
						continue
					}
				}
				r, w := utf8.DecodeRuneInString(s[i:])
				if w == 1 || !unicode.IsLetter(r) || !unicode.Is(unicode.Latin, r) {
					return nil, false
				}
				i += w
			}
		default:
			return nil, false
		}
		if len(v) == len(espace) {
			return nil, false
		}
		v = append(v, s[debut:i])
	}
	n.entree(2, pileLecturePlan)
	n.coutCollection(len(v))
	n.pas(5 + (len(s)+len(signesPlan))/16 + len(s) + len(signesPlan) + len(doublesPlan) + len(v))
	return v, true
}
