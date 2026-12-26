// Package coeur exécute des instructions SIA1. Aucun analyseur de source,
// compilateur, pilote réseau ou accès au disque dans cette machine.
package coeur

import (
	"fmt"
	"math"
	"strconv"
	"strings"
	"unicode/utf8"
)

const MaxSource = 64 << 10
const MaxImage = 512 << 10

type op struct {
	nom, s string
	n      int
	ligne  int
}
type fonction struct {
	args, places int
	code         []op
}
type Image struct {
	Nom, Lecture string
	fs           map[string]*fonction
	principal    *fonction
}
type Diagnostic struct {
	Ligne int
	Texte string
}

func (d *Diagnostic) Error() string { return fmt.Sprintf("ligne %d · %s", d.Ligne, d.Texte) }
func refuser(s string)              { panic(s) }
func entier(s string, lim int) int {
	n, e := strconv.Atoi(s)
	if e != nil || n < 0 || n > lim {
		refuser("indice invalide")
	}
	return n
}
func scinder(s string) (string, int) {
	a, b, ok := strings.Cut(s, ":")
	if !ok || a == "" {
		refuser("signature invalide")
	}
	return a, entier(b, 64)
}

// Les constantes textuelles sont cadrées par longueur. Une barre verticale
// dans les données ne peut jamais ajouter une instruction.
func extraire(src *string) (string, bool) {
	s := *src
	if len(s) > 1 && s[0] == 't' && s[1] >= '0' && s[1] <= '9' {
		a, t, ok := strings.Cut(s[1:], ":")
		if !ok {
			refuser("texte incomplet")
		}
		n := entier(a, 1024)
		i := 0
		for range n {
			_, l := utf8.DecodeRuneInString(t[i:])
			if l == 0 {
				refuser("constante tronquée")
			}
			i += l
		}
		if i >= len(t) || t[i] != '|' {
			refuser("fin de texte attendue")
		}
		*src = t[i+1:]
		return t[:i], true
	}
	a, b, ok := strings.Cut(s, "|")
	if !ok || a == "" {
		refuser("instruction invalide")
	}
	*src = b
	return a, false
}
func Charger(data string) (img *Image, err error) {
	ligne := 1
	defer func() {
		if v := recover(); v != nil {
			img = nil
			err = &Diagnostic{ligne, fmt.Sprint(v)}
		}
	}()
	data = strings.TrimSuffix(data, "\n")
	if len(data) > MaxImage || !utf8.ValidString(data) || !strings.HasPrefix(data, "SIA1|") {
		refuser("image SIA1 attendue")
	}
	data = data[5:]
	img = &Image{fs: map[string]*fonction{}}
	var f *fonction
	var labels map[string]int
	count := 0
	for len(data) > 0 {
		count++
		if count > 40000 {
			refuser("image trop longue")
		}
		x, txt := extraire(&data)
		if !txt && x[0] == '#' {
			ligne = entier(x[1:], 65536)
			continue
		}
		if f == nil {
			if txt || img.principal != nil || len(img.fs) >= 256 {
				refuser("fonction inattendue")
			}
			f = &fonction{}
			labels = map[string]int{}
			if x[0] == 'P' && len(x) > 1 {
				img.Nom = x[1:]
				img.principal = f
			} else if x[0] == 'F' {
				n, k := scinder(x[1:])
				if img.fs[n] != nil {
					refuser("fonction en double")
				}
				f.args = k
				f.places = k
				img.fs[n] = f
			} else {
				refuser("début de fonction attendu")
			}
			continue
		}
		o := op{nom: x, ligne: ligne}
		switch {
		case txt:
			o.nom = "t"
			o.s = x
		case x == "fin":
			f.code = append(f.code, op{nom: "fin", ligne: ligne})
			for j, v := range f.code {
				if v.nom == "b" || v.nom == "j" || v.nom == "et" || v.nom == "ou" {
					p, ok := labels[v.s]
					if !ok {
						refuser("destination absente")
					}
					f.code[j].n = p
				}
			}
			f = nil
			continue
		case x[0] == ':':
			k := x[1:]
			if strings.HasPrefix(k, "e") {
				k += "/" + strconv.Itoa(ligne)
			}
			if _, ok := labels[k]; ok {
				refuser("destination répétée")
			}
			labels[k] = len(f.code)
			continue
		case x[0] == 'R':
			if f != img.principal || img.Lecture != "" || len(x) < 2 || strings.ContainsAny(x, "/\\\x00") {
				refuser("droit invalide")
			}
			img.Lecture = x[1:]
			continue
		case x == "aff" || x == "r" || x == "test" || x == "vrai" || x == "faux" || x == "lireL" || x == "lireT" || x == "u-" || x == "unon" || x == "L" || x == "D" || x == "index" || x == "+" || x == "-" || x == "*" || x == "%" || x == "=" || x == "!=" || x == "<" || x == ">" || x == "<=" || x == ">=":
			if (x == "aff" || strings.HasPrefix(x, "lire")) && f != img.principal {
				refuser("effet hors programme")
			}
		case strings.HasPrefix(x, "liste"):
			o.nom = "liste"
			o.n = entier(x[5:], 192)
		case x[0] == 'n':
			o.nom = "n"
			n, e := strconv.ParseInt(x[1:], 10, 64)
			if e != nil {
				refuser("entier invalide")
			}
			o.n = int(n)
		case x[0] == 'a':
			o.nom = "a"
			o.s, o.n = scinder(x[1:])
		case strings.HasPrefix(x, "et") || strings.HasPrefix(x, "ou"):
			o.nom = x[:2]
			o.s = "e" + x[2:] + "/" + strconv.Itoa(ligne)
		case x[0] == 'j' || x[0] == 'b':
			o.nom = x[:1]
			o.s = x[1:]
		case strings.ContainsRune("vwpm", rune(x[0])):
			o.nom = x[:1]
			o.n = entier(x[1:], 1023)
			f.places = max(f.places, 1+o.n)
		default:
			refuser("instruction inconnue")
		}
		f.code = append(f.code, o)
	}
	if f != nil || img.principal == nil {
		refuser("image incomplète")
	}
	return img, nil
}

type liste struct {
	xs     []string
	commun bool
}
type dico struct {
	xs     map[string]string
	commun bool
}
type option struct {
	n  int64
	ok bool
}
type vm struct {
	img                     *Image
	reste, mem, ligne, prof int
	entree                  *string
	sortie                  strings.Builder
}

func (m *vm) reserver(n int) {
	if n < 0 || m.mem < n {
		refuser("mémoire épuisée")
	}
	m.mem -= n
}
func (m *vm) payer(n int) {
	if n < 0 || m.reste < n {
		refuser("budget épuisé")
	}
	m.reste -= n
}
func partage(a any) any {
	switch p := a.(type) {
	case *liste:
		p.commun = true
	case *dico:
		p.commun = true
	}
	return a
}
func afficher(v any) string {
	switch x := v.(type) {
	case string:
		return x
	case int64:
		return strconv.FormatInt(x, 10)
	case bool:
		if x {
			return "vrai"
		}
		return "faux"
	}
	refuser("valeur non affichable")
	return ""
}
func (m *vm) decouper(s, sep string) *liste {
	m.payer(len(s) / 16)
	n := strings.Count(s, sep) + 1
	if sep == "" {
		n -= 2
	}
	if n > 100000 {
		refuser("liste trop longue")
	}
	m.reserver(24*n + 48)
	return &liste{xs: strings.Split(s, sep)}
}
func (m *vm) appel(n string, a []any) any {
	if f := m.img.fs[n]; f != nil {
		return m.calcul(f, a)
	}
	switch n {
	case "taille":
		switch p := a[0].(type) {
		case *liste:
			return int64(len(p.xs))
		case *dico:
			return int64(len(p.xs))
		case string:
			m.payer(len(p) / 16)
			return int64(utf8.RuneCountInString(p))
		}
	case "texte":
		s := afficher(a[0])
		m.reserver(len(s))
		return s
	case "textes.contient":
		s := a[0].(string)
		m.payer(len(s) / 16)
		return strings.Contains(s, a[1].(string))
	case "textes.decouper":
		return m.decouper(a[0].(string), a[1].(string))
	case "textes.joindre":
		l, sep := a[0].(*liste).xs, a[1].(string)
		m.payer(len(l))
		m.reserver(max(len(l)-1, 0) * len(sep))
		for _, s := range l {
			m.reserver(len(s))
		}
		return strings.Join(l, sep)
	case "textes.entier":
		v, e := strconv.ParseInt(a[0].(string), 10, 64)
		return option{v, e == nil}
	case "valeur":
		v := a[0].(option)
		if !v.ok {
			refuser("valeur absente")
		}
		return v.n
	case "valide":
		return a[0].(option).ok
	case "contient":
		_, ok := a[0].(*dico).xs[a[1].(string)]
		return ok
	}
	refuser("appel impossible")
	return nil
}
func (m *vm) operation(k string, a, b any) any {
	if x, ok := a.(string); ok && k == "+" {
		y := b.(string)
		m.reserver(len(x) + len(y))
		return x + y
	}
	switch k {
	case "+", "-", "*", "%":
		x, y := a.(int64), b.(int64)
		switch k {
		case "+":
			z := x + y
			if (x^z)&(y^z) < 0 {
				refuser("débordement")
			}
			return z
		case "-":
			z := x - y
			if (x^y)&(x^z) < 0 {
				refuser("débordement")
			}
			return z
		case "*":
			z := x * y
			if x != 0 && (z/x != y || x == -1 && y == math.MinInt64) {
				refuser("débordement")
			}
			return z
		case "%":
			if y == 0 {
				refuser("division par zéro")
			}
			return x % y
		}
	case "=", "!=", "<", "<=", ">", ">=":
		c := 0
		switch x := a.(type) {
		case int64:
			y := b.(int64)
			if x < y {
				c = -1
			} else if x > y {
				c = 1
			}
		case string:
			y := b.(string)
			m.payer(min(len(x), len(y)) / 16)
			c = strings.Compare(x, y)
		case bool:
			if x != b.(bool) {
				c = 1
			}
		default:
			refuser("comparaison impossible")
		}
		return k == "=" && c == 0 || k == "!=" && c != 0 || k == "<" && c < 0 || k == ">" && c > 0 || k == "<=" && c <= 0 || k == ">=" && c >= 0
	}
	refuser("calcul inconnu")
	return nil
}
func (m *vm) calcul(f *fonction, a []any) any {
	m.prof++
	if m.prof > 64 || len(a) != f.args {
		refuser("appel incompatible ou trop profond")
	}
	defer func() { m.prof-- }()
	m.payer(f.places)
	r := make([]any, f.places)
	for j, v := range a {
		r[j] = partage(v)
	}
	var pile [224]any
	h := 0
	pop := func() any {
		if h < 1 {
			refuser("pile vide")
		}
		h--
		return pile[h]
	}
	for pc := 0; pc < len(f.code); pc++ {
		v := f.code[pc]
		m.ligne = v.ligne
		m.payer(1)
		var out any
		switch v.nom {
		case "fin":
			if f != m.img.principal || h > 0 {
				refuser("fin sans valeur")
			}
			return nil
		case "r":
			if h != 1 {
				refuser("retour invalide")
			}
			return partage(pop())
		case "v":
			out = r[v.n]
			if out == nil {
				refuser("valeur absente")
			}
		case "w":
			r[v.n] = partage(pop())
			continue
		case "j":
			pc = v.n - 1
			continue
		case "b":
			if !pop().(bool) {
				pc = v.n - 1
			}
			continue
		case "et", "ou":
			if pile[h-1].(bool) == (v.nom == "ou") {
				pc = v.n - 1
			} else {
				h--
			}
			continue
		case "t":
			out = v.s
		case "n":
			out = int64(v.n)
		case "vrai", "faux":
			out = v.nom == "vrai"
		case "unon":
			out = !pop().(bool)
		case "u-":
			x := pop().(int64)
			if x == math.MinInt64 {
				refuser("débordement")
			}
			out = -x
		case "test":
			if !pop().(bool) {
				refuser("vérification refusée")
			}
			continue
		case "aff":
			s := afficher(pop())
			if m.sortie.Len()+len(s) > MaxImage {
				refuser("affichage trop long")
			}
			m.sortie.WriteString(s)
			m.sortie.WriteByte('\n')
			continue
		case "lireL", "lireT":
			if m.img.Lecture == "" || m.entree == nil {
				refuser("lecture refusée · " + m.img.Lecture)
			}
			out = *m.entree
			if v.nom == "lireL" {
				out = m.decouper(strings.TrimSuffix(strings.ReplaceAll(*m.entree, "\r\n", "\n"), "\n"), "\n")
			}
		case "a":
			h -= v.n
			out = m.appel(v.s, pile[h:h+v.n])
		case "D":
			m.reserver(96)
			out = &dico{xs: map[string]string{}}
		case "L", "liste":
			m.reserver(64 + v.n*24)
			z := make([]string, v.n)
			for j := v.n - 1; j >= 0; j-- {
				z[j] = pop().(string)
			}
			out = &liste{xs: z}
		case "index":
			key, obj := pop(), pop()
			switch b := obj.(type) {
			case *liste:
				k := key.(int64)
				if k < 0 || k >= int64(len(b.xs)) {
					refuser("index hors liste")
				}
				out = b.xs[k]
			case *dico:
				s, ok := b.xs[key.(string)]
				if !ok {
					refuser("clé absente")
				}
				out = s
			default:
				refuser("index invalide")
			}
		case "m", "p":
			el := pop().(string)
			switch b := r[v.n].(type) {
			case *liste:
				if b.commun {
					m.reserver(48 + 24*len(b.xs))
					b = &liste{xs: append([]string{}, b.xs...)}
					r[v.n] = b
				}
				if v.nom == "p" {
					if len(b.xs) >= 100000 {
						refuser("liste trop longue")
					}
					m.reserver(32)
					b.xs = append(b.xs, el)
				} else {
					k := pop().(int64)
					if k < 0 || k >= int64(len(b.xs)) {
						refuser("index hors liste")
					}
					b.xs[k] = el
				}
			case *dico:
				if b.commun {
					m.reserver(96 * len(b.xs))
					copie := &dico{xs: map[string]string{}}
					for k, x := range b.xs {
						copie.xs[k] = x
					}
					b = copie
					r[v.n] = b
				}
				m.reserver(96)
				b.xs[pop().(string)] = el
			default:
				refuser("collection attendue")
			}
			continue
		default:
			y, x := pop(), pop()
			out = m.operation(v.nom, x, y)
		}
		if h >= len(pile) {
			refuser("pile saturée")
		}
		pile[h] = out
		h++
	}
	refuser("fin absente")
	return nil
}
func (img *Image) Executer(entree *string) (s string, err error) {
	m := &vm{img: img, entree: entree, mem: 64 << 20, reste: 10000000}
	defer func() {
		if x := recover(); x != nil {
			s = ""
			msg, ok := x.(string)
			if !ok {
				msg = "image ou types incompatibles"
			}
			err = &Diagnostic{m.ligne, msg}
		}
	}()
	if entree != nil && (!utf8.ValidString(*entree) || len(*entree) > MaxSource) {
		return "", fmt.Errorf("entrée UTF-8 de 64 Kio maximum")
	}
	m.calcul(img.principal, nil)
	return m.sortie.String(), nil
}
func (img *Image) Compiler(source string) (string, error) {
	if img.Nom != "compilateur" || img.Lecture != "source.sialors" {
		return "", fmt.Errorf("compilateur attendu")
	}
	if len(source) > MaxSource {
		return "", fmt.Errorf("source de 64 Kio maximum")
	}
	for i, s := range strings.Split(source, "\n") {
		if len(s) > 2048 {
			return "", &Diagnostic{i + 1, "ligne trop longue"}
		}
	}
	code, e := img.Executer(&source)
	if e != nil {
		return "", e
	}
	if strings.HasPrefix(code, "!") {
		n, s, _ := strings.Cut(strings.TrimSpace(code[1:]), ":")
		i, _ := strconv.Atoi(n)
		return "", &Diagnostic{max(1, i), s}
	}
	if _, e = Charger(code); e != nil {
		return "", e
	}
	return code, nil
}
