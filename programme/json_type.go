package programme

import (
	"encoding/json"
	"fmt"
	"io"
	"strconv"
	"strings"
	"unicode/utf8"
)

const (
	maxJSON        = 1 << 20
	profondeurJSON = 32
	noeudsJSON     = 32768
)

// Le type fait partie de l'instruction liée. Jamais de sélection de
// structure par un texte fourni par un service ou par un fichier.
func (a *analyse) appelJSON(n string, arg int, nom string) int {
	a.check(arg, "texte")
	var t string
	if n == "json.decoderType" {
		t = a.nomJSON(nom, 0)
	} else {
		t = qual(a.mod, nom)
		if !nomImage(nom) || (len(a.p.champs[t]) == 0 && len(a.p.variantes[t]) == 0) {
			a.err("structure ou variante locale compatible avec JSON attendue")
		}
	}
	if !a.p.typeJSON(t) {
		a.err("type incompatible avec JSON")
	}
	return a.produit(typeDe("résultat", t, "texte"), instruction{op: "outil", args: []int{arg}, k: valeur{s: n, p: &objet{nom: t}}})
}

// Partagé par la liaison des deux compilateurs, l'encodeur et les réponses HTTP.
// Rejeter un cycle et borner la profondeur même si le type est utilisé
// plusieurs fois à des niveaux différents.
func (p *Programme) typeJSON(t string) bool {
	vus := map[string]int{}
	var hauteur func(string, int) int
	hauteur = func(t string, d int) int {
		if nom, _, _ := strings.Cut(t, "("); d > profondeurJSON || p.prive[nom] {
			return profondeurJSON + 1
		}
		if simple(t) || t == "décimal" || Temporel(t) {
			return 1
		}
		if h, ok := vus[t]; ok {
			return h
		}
		vus[t] = profondeurJSON + 1
		h := 0
		if est(t, "liste") || est(t, "option") {
			u := parts(t)[0]
			if est(t, "option") && est(u, "option") {
				return profondeurJSON + 1
			}
			h = hauteur(u, d+1)
		} else if branches := p.variantes[t]; len(branches) > 0 {
			h = 1
			for _, b := range branches {
				if b.charge != "" {
					h = max(h, hauteur(b.charge, d+1))
				}
			}
		} else {
			cs := p.champs[t]
			if len(cs) == 0 {
				return profondeurJSON + 1
			}
			for _, c := range cs {
				h = max(h, hauteur(c.t, d+1))
			}
		}
		vus[t] = h + 1
		return h + 1
	}
	return hauteur(t, 1) <= profondeurJSON
}

// Decoder.Token remplace normalement un demi-surrogate isolé. Le refuser
// avant le décodage afin de distinguer une erreur d'un vrai caractère U+FFFD.
func unicodeJSON(s string) bool {
	if !utf8.ValidString(s) {
		return false
	}
	for j := 0; j < len(s); j++ {
		if s[j] != '\\' {
			continue
		}
		j++
		if j >= len(s) {
			return false
		}
		if s[j] != 'u' {
			continue
		}
		if j+5 > len(s) {
			return false
		}
		a, e := strconv.ParseUint(s[j+1:j+5], 16, 16)
		if e != nil || a >= 0xdc00 && a <= 0xdfff {
			return false
		}
		j += 4
		if a < 0xd800 || a > 0xdbff {
			continue
		}
		if j+7 > len(s) || s[j+1:j+3] != "\\u" {
			return false
		}
		b, e := strconv.ParseUint(s[j+3:j+7], 16, 16)
		if e != nil || b < 0xdc00 || b > 0xdfff {
			return false
		}
		j += 6
	}
	return true
}

type lecteurJSON struct {
	m           *machine
	d           *json.Decoder
	projection  bool
	reste       int
	nomme, http bool
}

func (m *machine) lireJSON(s, t string, projection bool) valeur {
	return m.decoderJSON(s, t, projection, false)
}
func (m *machine) decoderJSON(s, t string, projection, nomme bool) valeur {
	p := m.objet(2, false)
	erreur := "JSON invalide ou hors limites"
	if len(s) <= maxJSON && unicodeJSON(s) {
		m.reserve(len(s) * 2)
		l := lecteurJSON{m: m, d: json.NewDecoder(strings.NewReader(s)), projection: projection, reste: noeudsJSON, nomme: nomme}
		l.d.UseNumber()
		v, e := l.lire(t, 1)
		if _, fin := l.d.Token(); e == nil && fin == io.EOF {
			p.seq[0] = v
			return valeur{p: p}
		}
		if e == nil {
			e = fmt.Errorf("données après la fin de l’objet")
		}
		erreur = fmt.Sprintf("JSON vers %s, octet %d · %s", t, l.d.InputOffset()+1, e)
	}
	p.seq[1] = m.chaine(erreur)
	return valeur{n: 1, p: p}
}
func (l *lecteurJSON) lire(t string, n int) (valeur, error) {
	var vide valeur
	if n > profondeurJSON || l.reste <= 0 {
		return vide, fmt.Errorf("structure trop profonde ou trop de valeurs")
	}
	l.reste--
	l.m.facture(8)
	l.m.reserve(96)
	x, e := l.d.Token()
	if e != nil {
		return vide, fmt.Errorf("valeur attendue")
	}
	facultatif := est(t, "option")
	if facultatif {
		if x == nil {
			return l.m.option(vide, false), nil
		}
		t = parts(t)[0]
	}
	v, e := l.valeur(x, t, n)
	if e == nil && facultatif {
		v = l.m.option(v, true)
	}
	return v, e
}
func (l *lecteurJSON) valeur(x json.Token, t string, n int) (valeur, error) {
	var vide valeur
	// Le type vide n'est possible que sous une propriété explicitement ignorée.
	switch x {
	case json.Delim('{'):
		if l.m.p.variantes[t] != nil || l.nomme && l.m.p.unites[t] != "" {
			return l.etiquette(t, n)
		}
		cs := l.m.p.champs[t]
		if t != "" && len(cs) == 0 {
			break
		}
		return l.structure(cs, n)
	case json.Delim('['):
		u := ""
		if t != "" {
			if !est(t, "liste") {
				break
			}
			u = parts(t)[0]
		}
		p := l.m.objet(0, false)
		for i := 0; l.d.More(); i++ {
			v, e := l.lire(u, n+1)
			if e != nil {
				return vide, fmt.Errorf("élément %d · %w", i, e)
			}
			if t != "" {
				l.m.reserve(80)
				p.seq = append(p.seq, v)
			}
		}
		if end, e := l.d.Token(); e != nil || end != json.Delim(']') {
			return vide, fmt.Errorf("fin de liste attendue")
		}
		return valeur{p: p}, nil
	default:
		if t == "" {
			return vide, nil
		}
		switch z := x.(type) {
		case bool:
			if t == "booléen" {
				return vrai(z), nil
			}
		case string:
			if Temporel(t) {
				if v, ok := lireSimple(t, z); ok {
					return v, nil
				}
				return vide, fmt.Errorf("%s invalide", t)
			}
			if t == "texte" {
				if l.http && (len(z) > 4096 || strings.IndexByte(z, 0) >= 0) {
					return vide, fmt.Errorf("texte HTTP incorrect ou trop long")
				}
				return l.m.chaine(z), nil
			}
		case json.Number:
			if t == "décimal" || t == "entier" {
				if v, ok := lireSimple(t, z.String()); ok {
					return v, nil
				}
				return vide, fmt.Errorf("%s exact attendu, sans exposant ni arrondi", t)
			}
		}
	}
	return vide, fmt.Errorf("type attendu · %s", t)
}

func (l *lecteurJSON) structure(cs []symbole, n int) (valeur, error) {
	var vide valeur
	p := l.m.objet(len(cs), false)
	vus := map[string]bool{}
	for l.d.More() {
		k, e := l.d.Token()
		nom, ok := k.(string)
		if e != nil || !ok {
			return vide, fmt.Errorf("nom de champ attendu")
		}
		if vus[nom] {
			return vide, fmt.Errorf("champ en double")
		}
		vus[nom] = true
		l.m.facture(1 + len(cs) + len(nom)/8)
		l.m.reserve(96 + len(nom))
		i, genre := -1, ""
		for j, c := range cs {
			if c.nom == nom {
				i, genre = j, c.t
				break
			}
		}
		if i < 0 && !l.projection {
			return vide, fmt.Errorf("champ inconnu")
		}
		v, e := l.lire(genre, n+1)
		if e != nil {
			if i >= 0 {
				return vide, fmt.Errorf("%s · %w", cs[i].nom, e)
			}
			return vide, e
		}
		if i >= 0 {
			p.seq[i] = v
		}
	}
	if end, e := l.d.Token(); e != nil || end != json.Delim('}') {
		return vide, fmt.Errorf("fin d’objet attendue")
	}
	for j, c := range cs {
		if !vus[c.nom] {
			if !est(c.t, "option") {
				return vide, fmt.Errorf("champ %s absent", c.nom)
			}
			p.seq[j] = l.m.option(vide, false)
			p.seq[j].n = -1 // champ omis, distinct de la valeur explicite null
		}
	}
	return valeur{p: p}, nil
}

// Écrire progressivement pour éviter de développer en mémoire tout un
// graphe de listes partagées avant d'appliquer les limites de la machine.
func (m *machine) ecrireJSON(t string, v valeur) valeur { return m.encoderJSON(t, v, false) }
func (m *machine) encoderJSON(t string, v valeur, nomme bool) valeur {
	var b strings.Builder
	reste := noeudsJSON
	compter := func(n int) {
		if n > maxJSON-b.Len() {
			panic("sortie JSON de plus de 1 Mio")
		}
		m.reserve(n)
		m.facture(1 + n/16)
	}
	ajout := func(s string) {
		compter(len(s))
		b.WriteString(s)
	}
	chaine := func(s string) {
		if len(s) > maxJSON-b.Len() || !utf8.ValidString(s) {
			panic("texte JSON trop long ou invalide")
		}
		m.reserve(2 + len(s)*6)
		// Les noms et beaucoup de libellés ne demandent aucun échappement.
		// Conserver l'encodeur standard pour les caractères particuliers.
		brut := !m.p.reference
		for j := 0; brut && j < len(s); j++ {
			c := s[j]
			brut = c >= 32 && c < 127 && c != '"' && c != '\\' && c != '<' && c != '>' && c != '&'
		}
		if brut {
			compter(len(s) + 2)
			b.WriteByte('"')
			b.WriteString(s)
			b.WriteByte('"')
			return
		}
		q, e := json.Marshal(s)
		if e != nil {
			panic("texte JSON invalide")
		}
		ajout(string(q))
	}
	var emit func(string, valeur, bool)
	emit = func(typ string, z valeur, nomme bool) {
		if reste <= 0 {
			panic("trop de valeurs JSON")
		}
		reste--
		if est(typ, "option") {
			if len(z.p.seq) == 0 {
				ajout("null")
				return
			}
			typ, z = parts(typ)[0], z.p.seq[0]
		}
		if branches := m.p.variantes[typ]; len(branches) > 0 {
			b := branches[z.p.seq[0].n]
			ajout("{")
			chaine(b.etiquette())
			ajout(":")
			if b.charge == "" {
				if reste <= 0 {
					panic("trop de valeurs JSON")
				}
				reste--
				ajout("null")
			} else {
				emit(b.charge, z.p.seq[1], true)
			}
			ajout("}")
			return
		}
		if u := m.p.unites[typ]; nomme && u != "" {
			ajout("{")
			chaine(typ)
			ajout(":")
			emit(u, z.p.seq[0], true)
			ajout("}")
			return
		}
		switch typ {
		case "date", "durée":
			chaine(formater(z, typ))
		case "texte":
			chaine(z.s)
		case "booléen":
			ajout(strconv.FormatBool(z.n != 0))
		case "entier":
			var espace [20]byte
			chiffre := strconv.AppendInt(espace[:0], z.n, 10)
			compter(len(chiffre))
			b.Write(chiffre)
		case "décimal":
			ajout(formater(z, typ))
		default:
			if est(typ, "liste") {
				u := parts(typ)[0]
				ajout("[")
				for j, item := range z.p.seq {
					// Estimer seulement après 16 éléments effectivement écrits.
					if j == 16 && typ == t && !m.p.reference {
						total := min(maxJSON, len(z.p.seq)*min(48, (b.Len()+15)/16))
						if total > b.Cap() {
							b.Grow(total - b.Len())
						}
					}
					if j > 0 {
						ajout(",")
					}
					emit(u, item, nomme)
				}
				ajout("]")
			} else {
				ajout("{")
				for j, c := range m.p.champs[typ] {
					if j > 0 {
						ajout(",")
					}
					chaine(c.nom)
					ajout(":")
					emit(c.t, z.p.seq[j], nomme)
				}
				ajout("}")
			}
		}
	}
	emit(t, v, nomme)
	return valeur{s: b.String()}
}
