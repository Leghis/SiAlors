package programme

import (
	"math"
	"strconv"
	"strings"
	"unicode/utf8"
)

// La seule entrée du traducteur natif est un texte déjà contrôlé par
// traduireUnite. Il ne reçoit ni fichier, ni fonction hôte, ni permission.
// Les refus repassent dans la machine pour restituer le diagnostic source.
type executionNative struct {
	plan         decoupage
	mots         []string
	source       string
	res          Rapport
	courte       []byte
	sortie       strings.Builder
	textes       strings.Builder
	pile, budget int
}

type repliNatif struct{}

func traductionNative(source string, budget int) (r Rapport, ok bool) {
	defer func() {
		if x := recover(); x != nil {
			if _, refus := x.(repliNatif); !refus {
				panic(x)
			}
			r = Rapport{}
			ok = false
		}
	}()
	n := executionNative{source: source, budget: budget}
	// Dimensionner le tampon de chaînes intermédiaires. Aucune de ces
	// tranches ne quitte l'appel. Seule la sortie finale est conservée.
	facteur := 10
	if len(source) <= 512 {
		facteur = 16
	}
	if strings.HasPrefix(source, "@SIA2-DECISION\n") {
		facteur = 5
	}
	n.textes.Grow(min(facteur*len(source), MaxSource))
	n.lancer()
	n.res.Sortie = n.sortie.String()
	return n.res, true
}
func (n *executionNative) entree(prof, fin int) {
	if prof >= 64 {
		panic(repliNatif{})
	}
	if fin > n.pile {
		n.reserve((fin - n.pile) * 32)
		n.pile = fin
	}
}
func (n *executionNative) pas(k int) {
	if k < 0 || k > n.budget-n.res.Operations {
		panic(repliNatif{})
	}
	n.res.Operations += k
}
func (n *executionNative) reserve(o int) {
	if o < 0 || o > 64<<20-n.res.Memoire {
		panic(repliNatif{})
	}
	n.res.Memoire += o
}
func (n *executionNative) coutCollection(k int) {
	if k < 0 || k > MaxEntrees {
		panic(repliNatif{})
	}
	n.reserve(96 + k*40)
}
func (n *executionNative) lignes(nom string) []string {
	if nom != "source.sialors" {
		panic(repliNatif{})
	}
	s := n.source
	n.reserve(len(s))
	n.pas(1 + len(s)/16)
	if len(s) <= MaxSource {
		n.sortie.Grow(len(s) * 2)
	}
	s = strings.TrimSuffix(strings.ReplaceAll(s, "\r\n", "\n"), "\n")
	if s == "" {
		n.coutCollection(0)
		return nil
	}
	k := 1 + strings.Count(s, "\n")
	n.coutCollection(k)
	n.pas(k)
	return strings.Split(s, "\n")
}
func (n *executionNative) afficher(s string) {
	if n.sortie.Len()+len(s)+1 > MaxImage {
		panic(repliNatif{})
	}
	n.sortie.WriteString(s)
	n.sortie.WriteByte('\n')
}
func (n *executionNative) fragments(a, b, c, d string) []string {
	n.pas((len(a) + len(b)) / 16)
	n.pas(len(a) + len(b) + len(c))
	if n.mots == nil {
		n.mots = make([]string, 0, min(8192, len(n.source)/4+12))
	}
	mots := decouperMots(a, b, c, d, n.mots[:0], &n.plan)
	if len(mots) <= cap(n.mots) {
		n.mots = n.mots[len(mots):len(mots)]
	}
	n.coutCollection(len(mots))
	n.pas(len(mots))
	return mots
}
func (n *executionNative) texte(x int64) string {
	s := strconv.FormatInt(x, 10)
	n.reserve(len(s))
	return s
}
func (n *executionNative) concat(a, b string) string {
	n.reserve(len(a) + len(b))
	if a == "" {
		return b
	}
	if b == "" {
		return a
	}
	debut := n.textes.Len()
	n.textes.WriteString(a)
	n.textes.WriteString(b)
	return n.textes.String()[debut:]
}
func (n *executionNative) cadre(a string) string {
	n.pas(len(a) / 16)
	nombre := strconv.Itoa(len(a))
	n.reserve(len(nombre) + 1 + len(a))
	debut := n.textes.Len()
	n.textes.WriteString(nombre)
	n.textes.WriteByte(':')
	n.textes.WriteString(a)
	return n.textes.String()[debut:]
}
func (n *executionNative) encadrer(v []string, debut, fin int64) string {
	if debut < 0 || fin < debut || fin > int64(len(v)) {
		panic(repliNatif{})
	}
	n.pas(int(fin - debut))
	if debut == fin {
		return ""
	}
	b := &n.textes
	pos := b.Len()
	for _, s := range v[debut:fin] {
		nombre := strconv.Itoa(len(s))
		n.pas(len(s) / 16)
		n.reserve(len(nombre) + 1 + len(s))
		b.WriteString(nombre)
		b.WriteByte(':')
		b.WriteString(s)
	}
	return b.String()[pos:]
}
func (n *executionNative) position(v []string, mot string) int64 {
	n.pas(len(mot) / 16)
	for j, x := range v {
		n.pas(1 + min(len(x), len(mot))/16)
		if x == mot {
			return int64(j)
		}
	}
	return -1
}
func (n *executionNative) encoder(v string) string {
	n.pas(len(v) / 16)
	if !utf8.ValidString(v) {
		panic(repliNatif{})
	}
	return v
}
func (n *executionNative) initiale(v string) string {
	n.pas(len(v) / 16)
	_, l := utf8.DecodeRuneInString(v)
	return v[:l]
}
func (n *executionNative) debutDans(v, liste string) bool {
	n.pas((len(v) + len(liste)) / 16)
	r, _ := utf8.DecodeRuneInString(v)
	return len(v) != 0 && strings.ContainsRune(liste, r)
}
func (n *executionNative) contient(a, b string) bool {
	n.pas((len(a) + len(b)) / 16)
	return strings.Contains(a, b)
}
func indiceNatif(v []string, k int64) string {
	if k < 0 || k >= int64(len(v)) {
		panic(repliNatif{})
	}
	return v[k]
}
func elementNatif(v []string, k int64) string {
	if k < 0 || k >= int64(len(v)) {
		return ""
	}
	return v[k]
}
func ajouterNatif(a, b int64) int64 {
	r := a + b
	if (a^r)&(b^r) < 0 {
		panic(repliNatif{})
	}
	return r
}
func soustraireNatif(a, b int64) int64 {
	r := a - b
	if (a^b)&(a^r) < 0 {
		panic(repliNatif{})
	}
	return r
}
func opposerNatif(a int64) int64 {
	if a == math.MinInt64 {
		panic(repliNatif{})
	}
	return -a
}
func resteNatif(a, b int64) int64 {
	if b == 0 {
		panic(repliNatif{})
	}
	return a % b
}
