package programme

import (
	"bytes"
	"compress/gzip"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"regexp"
	"sialors/moteur"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
)

func lireSimple(t, s string) (v valeur, ok bool) {
	var e error
	switch t {
	case "date", "durée":
		v.n, ok = moteur.LireTemps(t, s)
		return
	case "entier":
		v.n, e = strconv.ParseInt(s, 10, 64)
	case "décimal":
		v.n, ok = moteur.DecimalExact(s)
		return
	case "flottant":
		var f float64
		f, e = strconv.ParseFloat(s, 64)
		if math.IsInf(f, 0) || math.IsNaN(f) {
			return v, false
		}
		v = reel(f)
	case "booléen":
		return vrai(s == "vrai"), s == "vrai" || s == "faux"
	case "texte":
		v.s = s
	default:
		return v, false
	}
	return v, e == nil
}
func (m *machine) csv(s, t string) valeur {
	ch := m.p.champs[t]
	// Limiter les colonnes avant allocation par encoding/csv, y compris
	// lorsque le premier enregistrement est malformé ou contient des guillemets.
	// La voie directe exige des enregistrements simples de même largeur.
	// Toute citation, fin CRLF ou anomalie reste confiée au lecteur CSV.
	direct := !m.p.reference && m.op.Observer == nil && m.op.Contexte == nil && strings.HasSuffix(s, "\n")
	cite := false
	separateurs, lignes := 0, 0
	for j := 0; j < len(s); j++ {
		switch s[j] {
		case '\r':
			direct = false
		case '"':
			direct = false
			cite = !cite
		case ',':
			if !cite {
				separateurs++
				if separateurs >= 64 {
					panic("CSV limité à 64 colonnes")
				}
			}
		case '\n':
			if !cite {
				if j > 0 && s[j-1] != '\n' && (s[j-1] != '\r' || j > 1 && s[j-2] != '\n') {
					lignes++
					direct = direct && separateurs == len(ch)-1
				}
				separateurs = 0
			}
		}
	}
	rd := csv.NewReader(strings.NewReader(s))
	rd.ReuseRecord = true
	entete, e := rd.Read()
	if e != nil || len(entete) != len(ch) {
		panic("en-tête CSV incorrect")
	}
	ordre := make([]int, len(ch))
	for i, c := range ch {
		ordre[i] = slices.Index(entete, c.nom)
		if ordre[i] < 0 {
			panic("colonne CSV manquante : " + c.nom)
		}
	}
	p := m.objet(0, false)
	// Chaque page appartient uniquement à cet appel. Ne jamais prêter un
	// emplacement à deux lignes, même si une liste est copiée ensuite.
	pages := lignes >= 32 && !m.p.reference && m.travail == nil && len(ch) > 0
	var objets []objet
	var cellules []valeur
	if pages {
		p.seq = make([]valeur, 0, min(MaxEntrees, lignes))
		m.volumeCSV = min(1<<20, len(s))
	}
	direct = direct && pages
	var champs [64]string
	var reste string
	numero := 0
	if direct {
		reste = s[rd.InputOffset():]
		numero = strings.Count(s[:rd.InputOffset()], "\n")
	}
	for {
		var row []string
		if direct {
			if reste == "" {
				break
			}
			var brute string
			brute, reste, _ = strings.Cut(reste, "\n")
			numero++
			if brute == "" {
				continue
			}
			row = champs[:len(ch)]
			for j := range row {
				row[j], brute, _ = strings.Cut(brute, ",")
			}
		} else {
			row, e = rd.Read()
			if e == io.EOF {
				break
			}
			if e != nil {
				panic("CSV invalide : " + e.Error())
			}
		}
		limite(len(p.seq) + 1)
		m.reserve(72)
		m.facture(len(ch) + 1)
		var r *objet
		if pages {
			m.reserve(96 + len(ch)*40)
			if len(objets) == 0 {
				n := min(128, 512/len(ch), max(1, lignes-len(p.seq)))
				objets = make([]objet, n)
				cellules = make([]valeur, n*len(ch))
			}
			r, objets = &objets[0], objets[1:]
			r.seq, cellules = cellules[:len(ch):len(ch)], cellules[len(ch):]
		} else {
			r = m.objet(len(ch), false)
		}
		for j, c := range ch {
			idx := ordre[j]
			v, ok := lireSimple(c.t, row[idx])
			if !ok {
				l, col := numero, 1
				if direct {
					for _, champ := range row[:idx] {
						col += len(champ) + 1
					}
				} else {
					l, col = rd.FieldPos(idx)
				}
				panic(fmt.Sprintf("CSV ligne %d, colonne %d · %s attend un %s", l, col, c.nom, c.t))
			}
			r.seq[j] = v
		}
		p.seq = append(p.seq, valeur{p: r})
	}
	return valeur{p: p}
}
func (m *machine) chaine(s string) valeur { m.reserve(len(s)); return valeur{s: s} }
func (m *machine) chaines(ss []string) valeur {
	p := m.objet(len(ss), false)
	m.facture(len(ss))
	for i, s := range ss {
		p.seq[i].s = s
	}
	return valeur{p: p}
}
func (m *machine) option(v valeur, ok bool) valeur {
	p := m.objet(0, false)
	if ok {
		p.seq = []valeur{v.partager()}
	}
	return valeur{p: p}
}
func (m *machine) outil(f *fonction, i *instruction, r []valeur) valeur {
	var a, b valeur
	var t string
	n := i.k.s
	if len(i.args) > 0 {
		a = r[i.args[0]]
		t = f.types[i.args[0]]
	}
	if len(i.args) > 1 {
		b = r[i.args[1]]
	}
	if n == "@décision" {
		return m.decider(int(i.k.n), a, b.s)
	}
	if strings.HasPrefix(n, "ia.") {
		return m.conseil(i, r)
	}
	if i.op == "accès" {
		m.acces++
		if m.acces > 128 {
			panic("limite de 128 accès au système dépassée")
		}
		droit := i.k.p.nom
		if m.op.Acces == nil {
			panic("accès refusé : " + droit)
		}
		if n == "hasard" && a.n < 1 {
			panic("borne positive requise")
		}
		arg := a.s
		if n == "hasard" {
			arg = strconv.FormatInt(a.n, 10)
		}
		s, e := m.op.Acces(droit, arg)
		if e != nil {
			panic(e.Error())
		}
		if len(s) > MaxFichier || !utf8.ValidString(s) {
			panic("entrée UTF-8 limitée à 8 Mio")
		}
		m.reserve(len(s))
		m.facture(1 + len(s)/16)
		switch n {
		case "arguments", "fichiers.contenu":
			var ss []string
			if json.Unmarshal([]byte(s), &ss) != nil {
				panic("liste invalide")
			}
			return m.chaines(ss)
		case "fichiers.creer":
			return vrai(true)
		case "fichiers.lire_csv":
			return m.csv(s, parts(f.types[i.d])[0])
		case "fichiers.entiers":
			if d := m.p.choix; d != nil && f == m.p.fonctions[m.p.main] && &f.code[d.lecture] == i && m.op.Observer == nil && m.op.Contexte == nil && m.op.Budget == Budget && d.executer(m, s) {
				m.transfere = true
				return valeur{}
			}
			if a := m.p.repartition; a != nil && f == m.p.fonctions[m.p.main] && &f.code[a.lecture] == i && m.op.Observer == nil && m.op.Contexte == nil && m.op.Budget == Budget && a.executer(m, s) {
				m.transfere = true
				return valeur{}
			}
			d := m.p.domaine
			direct := d != nil && d.fichier && f == m.p.fonctions[m.p.main] && &f.code[d.lecture()] == i && m.op.Observer == nil && m.op.Contexte == nil && m.op.Budget == Budget
			if direct && d.transfert != nil {
				if d.transformer(m, s) {
					m.transfere = true
					return valeur{}
				}
				direct = false
			}
			return m.entiersLus(s, direct)
		case "fichiers.lignes":
			if m.travail != nil && m.sortie.Len() < 16 && len(s) <= MaxSource {
				m.sortie.Grow(len(s) * 2)
			}
			s = strings.TrimSuffix(strings.ReplaceAll(s, "\r\n", "\n"), "\n")
			if s == "" {
				return m.chaines(nil)
			}
			n := strings.Count(s, "\n") + 1
			p := m.objet(n, false)
			m.facture(n)
			j := 0
			for ligne := range strings.SplitSeq(s, "\n") {
				p.seq[j].s = ligne
				j++
			}
			return valeur{p: p}
		case "horloge", "hasard":
			v, ok := lireSimple("entier", s)
			if !ok {
				panic("nombre hôte invalide")
			}
			return v
		default:
			return valeur{s: s}
		}
	}
	switch n {
	case "monnaie":
		if len(b.s) > 12 {
			panic("devise trop longue")
		}
		s := strconv.FormatInt(a.n, 10)
		neg := ""
		if s[0] == '-' {
			s = s[1:]
			neg = "-"
		}
		for len(s) < 3 {
			s = "0" + s
		}
		return m.chaine(neg + s[:len(s)-2] + "," + s[len(s)-2:] + " " + b.s)
	case "présent":
		return m.option(a, true)
	case "succès", "échec":
		p := m.objet(2, false)
		p.seq[0] = a.partager()
		p.seq[1] = b.partager()
		return valeur{p: p, n: vrai(n == "échec").n}
	case "fourni":
		return vrai(a.n >= 0)
	case "valide":
		return vrai(len(a.p.seq) > 0 && a.n == 0)
	case "valeur", "ou_sinon":
		if len(a.p.seq) > 0 && a.n == 0 {
			return a.p.seq[0].partager()
		}
		if n == "ou_sinon" {
			return b.partager()
		}
		panic("valeur absente, vérifiez valide ou utilisez ou_sinon")
	case "raison":
		if a.n == 0 {
			panic("ce résultat n’a pas d’erreur")
		}
		return a.p.seq[1].partager()
	case "taille":
		if t == "texte" {
			m.facture(len(a.s) / 16)
			return valeur{n: int64(utf8.RuneCountInString(a.s))}
		}
		if t == "octets" {
			return valeur{n: int64(len(a.s))}
		}
		return valeur{n: int64(len(a.p.seq))}
	case "clés":
		p := m.objet(len(a.p.seq), false)
		copy(p.seq, a.p.seq)
		return valeur{p: p}
	case "contient", "chercher":
		m.facture(len(b.s) / 16)
		v, ok := a.p.trouver(b)
		if n == "chercher" {
			return m.option(v, ok)
		}
		return vrai(ok)
	case "quotient":
		if b.n == 0 {
			panic("division par zéro")
		}
		if a.n == math.MinInt64 && b.n == -1 {
			panic("dépassement de capacité")
		}
		return valeur{n: a.n / b.n}
	case "minimum", "maximum":
		if len(a.p.seq) == 0 {
			panic(n + " exige une liste non vide")
		}
		m.facture(len(a.p.seq))
		z := a.p.seq[0].n
		for _, v := range a.p.seq[1:] {
			if (n == "minimum" && v.n < z) || (n == "maximum" && v.n > z) {
				z = v.n
			}
		}
		return valeur{n: z}
	case "somme":
		var sum int64
		m.facture(len(a.p.seq))
		for _, v := range a.p.seq {
			x := sum + v.n
			if (sum^x)&(v.n^x) < 0 {
				panic("dépassement de capacité")
			}
			sum = x
		}
		return valeur{n: sum}
	case "intervalle":
		if b.n < a.n || uint64(b.n)-uint64(a.n) > MaxEntrees {
			panic("intervalle de 0 à 100 000 éléments attendu")
		}
		p := m.objet(int(b.n-a.n), false)
		m.facture(len(p.seq))
		for j := range p.seq {
			p.seq[j].n = a.n + int64(j)
		}
		return valeur{p: p}
	case "trier":
		return m.trier(a.p, parts(t)[0])
	case "flottant":
		return reel(float64(a.n))
	case "texte":
		return m.chaine(formater(a, t))
	}
	m.facture((len(a.s) + len(b.s)) / 16)
	switch n {
	case "textes.fragments":
		return m.fragments(a.s, b.s, r[i.args[2]].s, r[i.args[3]].s)
	case "textes.encadrer":
		return m.encadrer(a.p.seq, b.n, r[i.args[2]].n)
	case "textes.position":
		for j, x := range a.p.seq {
			m.facture(1 + min(len(x.s), len(b.s))/16)
			if x.s == b.s {
				return valeur{n: int64(j)}
			}
		}
		return valeur{n: -1}
	case "textes.encoder", "textes.decoder":
		if !utf8.ValidString(a.s) {
			panic("UTF-8 invalide")
		}
		return a
	case "textes.decimal":
		v, ok := lireSimple("décimal", a.s)
		return m.option(v, ok)
	case "textes.remplacer":
		if b.s == "" {
			panic("texte à remplacer vide")
		}
		par := r[i.args[2]].s
		k := strings.Count(a.s, b.s)
		if len(par) > len(b.s) && k > (MaxFichier-len(a.s))/(len(par)-len(b.s)) {
			panic("remplacement trop long")
		}
		total := len(a.s) - k*len(b.s) + k*len(par)
		if total > MaxFichier {
			panic("remplacement trop long")
		}
		m.reserve(total)
		m.facture(1 + k + total/16)
		return valeur{s: strings.ReplaceAll(a.s, b.s, par)}
	case "textes.entier":
		v, ok := lireSimple("entier", a.s)
		return m.option(v, ok)
	case "textes.majuscules":
		return m.chaine(strings.ToUpper(a.s))
	case "textes.minuscules":
		return m.chaine(strings.ToLower(a.s))
	case "textes.correspond":
		if len(b.s) > 512 || len(a.s) > 65536 {
			panic("expression ou texte trop long")
		}
		m.reserve(4096 + 64*len(b.s))
		m.facture((len(a.s) + 1) * (len(b.s) + 1) / 4)
		re, e := regexp.Compile(b.s)
		if e != nil {
			panic("expression régulière invalide")
		}
		return vrai(re.MatchString(a.s))
	case "textes.decouper":
		if b.s == "" {
			// Allouer une seule fois la liste de caractères et partager les
			// tranches immuables de la chaîne UTF-8 déjà validée.
			n := utf8.RuneCountInString(a.s)
			p := m.objet(n, false)
			m.facture(n)
			reste := a.s
			for j := range n {
				_, largeur := utf8.DecodeRuneInString(reste)
				p.seq[j].s = reste[:largeur]
				reste = reste[largeur:]
			}
			return valeur{p: p}
		}
		return m.chaines(strings.SplitN(a.s, b.s, MaxEntrees+1))
	case "textes.joindre":
		var w strings.Builder
		for j, v := range a.p.seq {
			if j > 0 {
				m.reserve(len(b.s))
				w.WriteString(b.s)
			}
			m.reserve(len(v.s))
			w.WriteString(v.s)
		}
		return valeur{s: w.String()}
	case "temps.lireDate", "temps.lireDuree":
		typ := "date"
		if n == "temps.lireDuree" {
			typ = "durée"
		}
		m.facture(1 + len(a.s)/8)
		v, ok := lireSimple(typ, a.s)
		return m.option(v, ok)
	case "temps.secondes":
		return valeur{n: a.n}
	case "temps.ajouterJours", "temps.joursEntre":
		fn := moteur.AjouterJours
		if n == "temps.joursEntre" {
			fn = moteur.JoursEntre
		}
		resultat, err := fn(a.n, b.n)
		if err != nil {
			panic(err.Error())
		}
		return valeur{n: resultat}
	case "temps.date":
		return m.chaine(time.Unix(a.n, 0).UTC().Format("2006-01-02"))
	case "temps.jour":
		d, e := time.Parse("2006-01-02", a.s)
		if e != nil {
			panic("date AAAA-MM-JJ invalide")
		}
		return valeur{n: int64(d.Weekday()+6)%7 + 1}
	case "maths.racine":
		return reel(math.Sqrt(flottant(a)))
	case "maths.arrondir":
		x := math.Round(flottant(a))
		if x >= 1<<63 || x < -1<<63 {
			panic("entier hors limites")
		}
		return valeur{n: int64(x)}
	case "json.decoder", "json.decoderType", "json.projeter":
		return m.decoderJSON(a.s, i.k.p.nom, n == "json.projeter", n == "json.decoderType")
	case "json.encoder", "json.encoderType":
		return m.encoderJSON(t, a, n == "json.encoderType")
	case "json.lire":
		dec := json.NewDecoder(strings.NewReader(a.s))
		deb, e := dec.Token()
		if e != nil || deb != json.Delim('{') {
			panic("objet JSON attendu")
		}
		p := m.objet(0, true)
		for dec.More() {
			tok, e := dec.Token()
			k, ok := tok.(string)
			var v string
			raw, e2 := dec.Token()
			v, valid := raw.(string)
			if e != nil || !ok || !valid || e2 != nil {
				panic("objet JSON de textes attendu")
			}
			key := valeur{s: k}
			if _, ok := p.trouver(key); ok {
				panic("clé JSON répétée")
			}
			m.inserer(p, key, valeur{s: v})
		}
		fin, e := dec.Token()
		_, e2 := dec.Token()
		if e != nil || fin != json.Delim('}') || e2 != io.EOF {
			panic("fin JSON invalide")
		}
		return valeur{p: p}
	case "json.ecrire":
		data := map[string]string{}
		for _, k := range a.p.seq {
			v, _ := a.p.trouver(k)
			m.reserve(6*(len(k.s)+len(v.s)) + 8)
			data[k.s] = v.s
		}
		out, e := json.Marshal(data)
		if e != nil {
			panic("JSON invalide")
		}
		return valeur{s: string(out)}
	case "compression.compresser":
		m.facture(50000)
		var buf bytes.Buffer
		z := gzip.NewWriter(&buf)
		_, _ = z.Write([]byte(a.s))
		_ = z.Close()
		return m.chaine(buf.String())
	case "compression.decompresser":
		m.facture(5000)
		z, e := gzip.NewReader(strings.NewReader(a.s))
		if e != nil {
			panic("archive invalide")
		}
		defer z.Close()
		v, e := io.ReadAll(io.LimitReader(z, MaxFichier+1))
		if e != nil || len(v) > MaxFichier || !utf8.Valid(v) {
			panic("archive invalide ou trop volumineuse")
		}
		return m.chaine(string(v))
	}
	panic("fonction standard inconnue")
}
