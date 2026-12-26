package programme

import (
	"context"
	"fmt"
	"math"
	"sialors/moteur"
	"slices"
	"strconv"
	"strings"
	"unicode/utf8"
)

type valeur struct {
	n int64
	s string
	p *objet
}
type objet struct {
	groupes        map[string]int64
	nom            string
	textes         map[string]valeur
	debut          int64
	nombre         int
	seq            []valeur
	index          map[valeur]valeur
	entiers        map[int64]int64
	partage, plage bool
}

func (v valeur) partager() valeur {
	if v.p != nil {
		v.p.partage = true
	}
	return v
}
func vrai(b bool) valeur {
	if b {
		return valeur{n: 1}
	}
	return valeur{}
}

type Options struct {
	Contexte context.Context
	Effet    Effet

	Budget int
	// Acces est fourni par le lanceur. nil interdit toute interaction.
	Acces    func(droit, contenu string) (string, error)
	Observer func(fichier string, ligne int, variables map[string]string)
}
type Rapport struct {
	Sortie     string `json:"sortie"`
	Operations int    `json:"operations"`
	Memoire    int    `json:"memoireLogique"`
	Tests      int    `json:"tests,omitempty"`
}
type machine struct {
	page              *pageTravail
	petits, volumeCSV int
	transfere         bool
	colonne           *colonneTemporaire
	travail           *atelier
	classifieur       *modeleLocal
	apprentissage     bool
	imbrique          bool

	nombres    []int64
	p          *Programme
	op         Options
	res        Rapport
	sortie     strings.Builder
	pile       []valeur
	profondeur int
	acces      int
}

func (p *Programme) Executer(o Options) (Rapport, error) {
	if p.Service != nil {
		return Rapport{}, fmt.Errorf("utilisez le lanceur de service")
	}
	return p.lancer(o, false)
}
func (p *Programme) Tester() (Rapport, error) { return p.lancer(Options{}, true) }

func (p *Programme) lancer(o Options, test bool) (res Rapport, err error) {
	if o.Budget <= 0 || o.Budget > Budget {
		o.Budget = Budget
	}
	vm := machine{p: p, op: o}
	if p.domaine != nil && p.domaine.fichier {
		defer vm.nettoyerColonne()
	}
	if !test && p.travail != nil && o.Observer == nil && o.Contexte == nil {
		vm.travail = p.travail.libre.Swap(nil)
		if vm.travail == nil {
			vm.travail = &atelier{pile: make([]valeur, 0, 1024)}
		}
		vm.pile = vm.travail.pile[:0]
		defer vm.rendre()
	}
	defer func() {
		if x := recover(); x != nil {
			if e, ok := x.(*Diagnostic); ok {
				err = e
			} else {
				panic(x)
			}
		}
	}()
	if test {
		if len(p.regles) > 0 {
			keys := make([]string, 0, len(p.regles))
			for n := range p.regles {
				keys = append(keys, n)
			}
			slices.Sort(keys)
			for _, n := range keys {
				for _, x := range p.regles[n].programme.Tester() {
					vm.res.Tests++
					if !x.OK {
						return vm.res, fmt.Errorf("module %s · exemple %s en échec", n, x.Nom)
					}
				}
			}
		}
		for _, i := range p.tests {
			vm.appel(i, nil, 0)
			vm.res.Tests++
		}
	} else {
		vm.appel(p.main, nil, 0)
	}
	vm.res.Sortie = vm.sortie.String()
	return vm.res, nil
}
func (m *machine) reserve(n int) {
	if n < 0 || n > 64<<20-m.res.Memoire {
		panic("budget mémoire dépassé")
	}
	m.res.Memoire += n
}
func (m *machine) facture(n int) {
	if n < 0 || n > m.op.Budget-m.res.Operations {
		panic("budget d’opérations épuisé")
	}
	m.res.Operations += n
	if m.op.Contexte != nil && (m.res.Operations&255) < n && m.op.Contexte.Err() != nil {
		panic("tâche annulée")
	}
}
func limite(n int) {
	if n > MaxEntrees || n < 0 {
		panic("collection limitée à 100 000 éléments")
	}
}
func (m *machine) objet(n int, idx bool) *objet {
	limite(n)
	m.reserve(96 + n*40)
	if m.travail != nil && !idx && n > 0 && n <= 64 {
		return m.travail.objet(n)
	}
	// Pour les séries de petites structures et de variantes, grouper les
	// allocations physiques dans des pages propres à cet appel. Contrairement
	// à l'atelier du compilateur, elles ne sont jamais remises en circulation.
	if !idx && n > 0 && n <= 4 && m.p != nil && !m.p.reference {
		m.petits++
		if m.petits > 64 {
			if v := m.page.prendre(n); v != nil {
				return v
			}
			m.page = new(pageTravail)
			return m.page.prendre(n)
		}
	}
	p := &objet{seq: make([]valeur, n)}
	if idx {
		m.reserve(n * 96)
		p.index = make(map[valeur]valeur, n)
	}
	return p
}
func (m *machine) reutiliser(p *objet, n int) *objet {
	if p == nil || len(p.seq) != n || m.op.Observer != nil {
		return m.objet(n, false)
	}
	m.reserve(96 + n*40)
	p.partage = false
	return p
}
func (m *machine) mutable(v *valeur) *objet {
	p := v.p
	if p.partage {
		q := m.objet(len(p.seq), p.index != nil)
		if p.textes != nil {
			m.reserve(len(p.seq) * 96)
			q.textes = make(map[string]valeur, len(p.textes))
			for k, x := range p.textes {
				q.textes[k] = x.partager()
			}
		}
		if p.entiers != nil {
			q.entiers = make(map[int64]int64, len(p.entiers))
			for k, x := range p.entiers {
				q.entiers[k] = x
			}
		}
		m.facture(len(p.seq))
		copy(q.seq, p.seq)
		for k, x := range p.index {
			q.index[k] = x.partager()
		}
		v.p = q
		return q
	}
	return p
}
func (p *objet) dictionnaire() bool { return p.index != nil || p.entiers != nil || p.textes != nil }
func (p *objet) trouver(k valeur) (valeur, bool) {
	if p.textes != nil {
		x, ok := p.textes[k.s]
		return x, ok
	}
	if p.entiers != nil {
		x, ok := p.entiers[k.n]
		return valeur{n: x}, ok
	}
	x, ok := p.index[k]
	return x, ok
}

// Une liste créée ici est exclusivement détenue par son groupe. La lecture
// de la liste et la copie du dictionnaire rétablissent le partage.
func (m *machine) ajoutGroupe(dst *valeur, v, k valeur) {
	p := m.mutable(dst)
	m.facture(len(k.s) / 16)
	membre, present := p.trouver(k)
	if !present {
		limite(len(p.seq) + 1)
		m.reserve(192)
		membre.p = m.objet(0, false)
		p.seq = append(p.seq, k)
	}
	avant := membre.p
	xs := m.mutable(&membre)
	limite(len(xs.seq) + 1)
	m.reserve(72)
	xs.seq = append(xs.seq, v.partager())
	if !present || xs != avant {
		p.ecrireCle(k, membre)
	}
}

func (p *objet) ecrireCle(k, v valeur) {
	if p.textes != nil {
		p.textes[k.s] = v
	} else {
		p.index[k] = v
	}
}
func (m *machine) inserer(p *objet, k, v valeur) {
	m.facture(len(k.s) / 16)
	if p.entiers != nil {
		if _, ok := p.entiers[k.n]; !ok {
			limite(len(p.seq) + 1)
			m.reserve(192)
			p.seq = append(p.seq, k)
		}
		p.entiers[k.n] = v.n
		return
	}
	if _, ok := p.trouver(k); !ok {
		limite(len(p.seq) + 1)
		m.reserve(192)
		p.seq = append(p.seq, k)
	}
	p.ecrireCle(k, v.partager())
}
func indice(v valeur, p *objet) int {
	if v.n < 0 || v.n >= int64(len(p.seq)) {
		panic("indice hors limites, la première position est 0")
	}
	return int(v.n)
}
func flottant(v valeur) float64 { return math.Float64frombits(uint64(v.n)) }
func reel(f float64) valeur {
	if math.IsInf(f, 0) || math.IsNaN(f) {
		panic("flottant non fini")
	}
	return valeur{n: int64(math.Float64bits(f))}
}
func ordre(a, b valeur, t string) int {
	if t == "texte" || strings.HasPrefix(t, "$") && (a.s != "" || b.s != "") {
		return strings.Compare(a.s, b.s)
	}
	if t == "flottant" {
		if flottant(a) < flottant(b) {
			return -1
		}
		if flottant(a) > flottant(b) {
			return 1
		}
		return 0
	}
	if a.n < b.n {
		return -1
	}
	if a.n > b.n {
		return 1
	}
	return 0
}
func formater(v valeur, t string) string {
	switch t {
	case "date", "durée":
		s, ok := moteur.EcrireTemps(t, v.n)
		if !ok {
			panic("valeur temporelle invalide")
		}
		return s
	case "entier":
		return strconv.FormatInt(v.n, 10)
	case "décimal":
		s := strconv.FormatInt(v.n, 10)
		pref := ""
		if s[0] == '-' {
			pref = "-"
			s = s[1:]
		}
		for len(s) < 7 {
			s = "0" + s
		}
		return pref + s[:len(s)-6] + "." + s[len(s)-6:]
	case "flottant":
		return strconv.FormatFloat(flottant(v), 'g', -1, 64)
	case "booléen":
		if v.n != 0 {
			return "vrai"
		}
		return "faux"
	case "texte":
		return v.s
	case "octets":
		return fmt.Sprintf("%d octets", len(v.s))
	default:
		if v.p != nil {
			return fmt.Sprintf("%s · %d élément(s)", t, len(v.p.seq))
		}
		return t
	}
}
func (m *machine) appel(id int, src []valeur, base int, params ...int) (resultat valeur) {
	f := m.p.fonctions[id]
	ligne := f.debut.Ligne
	defer func() {
		if x := recover(); x != nil {
			if s, ok := x.(string); ok {
				panic(&Diagnostic{position{f.debut.Fichier, ligne, 1}, f.nom + " · " + s})
			}
			panic(x)
		}
	}()
	if m.profondeur >= 64 {
		panic("profondeur maximale de 64 appels atteinte")
	}
	m.profondeur++
	defer func() { m.profondeur-- }()
	fin := base + len(f.types)
	if fin > len(m.pile) {
		m.reserve((fin - len(m.pile)) * 32)
		m.pile = append(m.pile, make([]valeur, fin-len(m.pile))...)
	}
	r := m.pile[base:fin]
	clear(r)
	for i, j := range params {
		r[i] = src[j].partager()
	}
	prec := -1
	for pc := 0; pc < len(f.code); pc++ {
		i := &f.code[pc]
		ligne = i.n
		if m.op.Observer != nil && prec != ligne {
			vals := map[string]string{}
			for _, s := range f.locaux {
				if s.def.Ligne < ligne {
					v := formater(r[s.r], s.t)
					if len(v) > 180 {
						v = v[:180] + "…"
					}
					vals[s.nom] = v
				}
			}
			m.op.Observer(f.debut.Fichier, ligne, vals)
			prec = ligne
		}
		// Le compteur reste exact, y compris pour les pas fusionnés.
		if m.res.Operations >= m.op.Budget {
			panic("budget d’opérations épuisé")
		}
		m.res.Operations++
		if m.op.Contexte != nil && (m.res.Operations == 1 || m.res.Operations&255 == 0 || i.pas == vmAcces || i.pas == vmEffet || i.pas == vmParallele) && m.op.Contexte.Err() != nil {
			panic("tâche annulée")
		}
		switch i.pas {
		case vmElement:
			a, b := r[i.args[0]].p.seq, r[i.args[1]].n
			if b < 0 || b >= int64(len(a)) {
				r[i.d] = valeur{}
			} else {
				r[i.d] = valeur{s: a[b].s}
			}
		case vmGroupe:
			x, choix := r[i.args[0]].s, r[i.args[1]].s
			m.facture((len(x) + len(choix)) / 16)
			if t := i.k.p; t != nil && t.nom == choix {
				r[i.d] = valeur{n: t.groupes[x]}
			} else {
				r[i.d] = valeur{n: groupe(x, choix)}
			}
		case vmDebutDans:
			x, choix := r[i.args[0]].s, r[i.args[1]].s
			m.facture((len(x) + len(choix)) / 16)
			initiale, _ := utf8.DecodeRuneInString(x)
			r[i.d] = vrai(len(x) != 0 && strings.ContainsRune(choix, initiale))
		case vmInitiale:
			a := r[i.args[0]].s
			m.facture(len(a) / 16)
			_, w := utf8.DecodeRuneInString(a)
			r[i.d] = valeur{s: a[:w]}
		case vmCadre:
			a := r[i.args[0]].s
			m.facture(len(a) / 16)
			r[i.d] = m.chaine(strconv.Itoa(len(a)) + ":" + a)
		case vmLongueur:
			r[i.d] = valeur{n: int64(len(r[i.args[0]].p.seq))}
		case vmContient:
			a, b := r[i.args[0]].s, r[i.args[1]].s
			m.facture((len(a) + len(b)) / 16)
			r[i.d] = vrai(strings.Contains(a, b))
		case vmVide:
		case vmConst:
			r[i.d] = i.k
			// Comparaison d'un mot court suivie d'un branchement. Les
			// registres et le coût restent identiques au chemin détaillé.
			if i.b > 0 && m.p.travail != nil && m.travail != nil && m.op.Budget-m.res.Operations >= i.b {
				test := &f.code[pc+1]
				v := vrai((r[test.a].s == i.k.s) == (test.pas == vmEgal))
				r[test.d] = v
				pc += i.b
				saut := &f.code[pc]
				r[saut.a] = v
				m.res.Operations += i.b
				if (saut.pas == vmVrai) == (v.n != 0) {
					pc = saut.b - 1
				}
			}
		case vmCopie:
			r[i.d] = r[i.a].partager()
		case vmChamp:
			r[i.d] = r[i.a].p.seq[i.b].partager()
		case vmRetour:
			return r[i.a].partager()
		case vmSaut:
			pc = i.b - 1
		case vmVrai, vmFaux:
			if (r[i.a].n != 0) == (i.op == "vrai") {
				pc = i.b - 1
			}
		case vmNon:
			r[i.d] = vrai(r[i.a].n == 0)
		case vmMoins:
			x := r[i.a]
			if f.types[i.a] == "flottant" {
				r[i.d] = reel(-flottant(x))
			} else {
				if x.n == math.MinInt64 {
					panic("dépassement de capacité")
				}
				r[i.d] = valeur{n: -x.n}
			}
		case vmCalcul:
			n, e := i.calcul(r[i.a].n, r[i.b].n)
			if e != nil {
				panic(e.Error())
			}
			r[i.d] = valeur{n: n}
		case vmPlusReel, vmMoinsReel, vmProduitReel, vmDivisionReel:
			a, b := flottant(r[i.a]), flottant(r[i.b])
			switch i.op {
			case "réel+":
				a += b
			case "réel-":
				a -= b
			case "réel*":
				a *= b
			case "réel/":
				a /= b
			}
			r[i.d] = reel(a)
		case vmConcat:
			a, b := r[i.a].s, r[i.b].s
			m.reserve(len(a) + len(b))
			r[i.d] = valeur{s: a + b}
		case vmEgal, vmDifferent, vmInferieur, vmSuperieur, vmPetitEgal, vmGrandEgal:
			if f.types[i.a] == "texte" || strings.HasPrefix(f.types[i.a], "$") {
				m.facture(min(len(r[i.a].s), len(r[i.b].s)) / 16)
			}
			x := ordre(r[i.a], r[i.b], f.types[i.a])
			r[i.d] = vrai(i.pas == vmEgal && x == 0 || i.pas == vmDifferent && x != 0 || i.pas == vmInferieur && x < 0 || i.pas == vmSuperieur && x > 0 || i.pas == vmPetitEgal && x <= 0 || i.pas == vmGrandEgal && x >= 0)
		case vmListe, vmOption, vmDictionnaire, vmEnsemble:
			compact := f.types[i.d] == "dictionnaire(entier,entier)"
			var p *objet
			if i.temporaire {
				p = m.reutiliser(r[i.d].p, len(i.args))
			} else if !m.p.reference && len(i.args) == 0 && (i.pas == vmDictionnaire && strings.HasPrefix(f.types[i.d], "dictionnaire(texte,") || i.pas == vmEnsemble && f.types[i.d] == "ensemble(texte)") {
				p = m.objet(0, false)
				p.textes = make(map[string]valeur)
			} else {
				p = m.objet(len(i.args), !compact && (i.op == "dictionnaire" || i.op == "ensemble"))
			}
			if compact {
				p.entiers = map[int64]int64{}
			}
			for j, v := range i.args {
				p.seq[j] = r[v].partager()
			}
			r[i.d] = valeur{p: p}
		case vmGrouper:
			m.ajoutGroupe(&r[i.d], r[i.a], r[i.b])
		case vmAjouter:
			p := m.mutable(&r[i.d])
			v := r[i.a]
			if p.dictionnaire() {
				m.inserer(p, v, v)
			} else {
				limite(len(p.seq) + 1)
				m.reserve(72)
				p.seq = append(p.seq, v.partager())
			}
		case vmModifier:
			p := m.mutable(&r[i.d])
			k, v := r[i.a], r[i.b]
			if p.dictionnaire() {
				m.inserer(p, k, v)
			} else {
				p.seq[indice(k, p)] = v.partager()
			}
		case vmIndice:
			p, k := r[i.a].p, r[i.b]
			if p.dictionnaire() {
				m.facture(len(k.s) / 16)
				x, ok := p.trouver(k)
				if !ok {
					panic("clé absente, utilisez chercher")
				}
				r[i.d] = x.partager()
			} else {
				r[i.d] = p.seq[indice(k, p)].partager()
			}
		case vmOctet:
			v, k := r[i.a].s, r[i.b].n
			if k < 0 || k >= int64(len(v)) {
				panic("octet hors limites")
			}
			r[i.d] = valeur{n: int64(v[k])}
		case vmPlage:
			lo, hi := r[i.args[0]].n, r[i.args[1]].n
			if hi < lo || uint64(hi)-uint64(lo) > MaxEntrees {
				panic("intervalle de 0 à 100 000 éléments attendu")
			}
			m.facture(int(hi - lo))
			m.reserve(96)
			r[i.d] = valeur{p: &objet{plage: true, debut: lo, nombre: int(hi - lo)}}
		case vmSuivant:
			j := &r[i.args[0]].n
			p := r[i.a].p
			n := len(p.seq)
			if m.colonne != nil && m.colonne.source == p {
				n = m.colonne.n
			} else if p.plage {
				n = p.nombre
			}
			if i.iteration != nil && i.iteration.parTexte != 0 && *j == 0 && m.regrouperTexte(f, pc, r, fin, p, &ligne) {
				r = m.pile[base:fin]
				pc = i.b - 1
				continue
			}
			cout := n * (i.b - pc)
			if d := m.p.domaine; d != nil && d.pc == pc && id == m.p.main && *j == 0 && d.appliquer(m, f, p, n) {
				r = m.pile[base:fin]
				pc = i.b - 1
				continue
			}
			if m.colonne != nil && m.colonne.source == p {
				// Le budget, les valeurs ou le plan exigent la voie ordinaire.
				p.seq = make([]valeur, n)
				for k := range p.seq {
					p.seq[k].n = m.colonne.valeurs[k]
				}
				m.nettoyerColonne()
			}
			if i.iteration != nil && i.iteration.tranches != nil && m.op.Observer == nil && m.op.Contexte == nil && *j == 0 && cout <= m.op.Budget-m.res.Operations {
				if travail, ok := i.iteration.tranches.appliquer(r, p, n); ok {
					m.facture(travail)
					pc = i.b - 1
					continue
				}
			}
			if i.k.n > 0 && (i.k.n != 4 || r[f.code[i.b-2].d].p.entiers != nil) && m.op.Observer == nil && m.op.Contexte == nil && *j == 0 && cout <= m.op.Budget-m.res.Operations {
				// Le coût reste celui du chemin de référence, y compris le saut.
				m.facture(cout)
				if i.k.n == 4 {
					if n > 0 {
						ligne = f.code[pc+1].n
						m.grouper(r, f.code[pc+1:i.b-1], p, n, &ligne)
					}
					pc = i.b - 1
					continue
				}
				acc := &f.code[i.b-3]
				ligne = acc.n
				total := r[acc.a].n
				if p.plage && acc.k.s == "+" && (i.k.n == 1 || i.k.n == 2 && f.code[pc+1].k.s == "*" && p.debut >= -3037000499 && p.debut+int64(n)-1 <= 3037000499) {
					// Le carré tient sur 64 bits pour chaque terme. Contrôler chaque addition.
					carre := i.k.n == 2
					if v, ok := intervalleSomme(p.debut, p.debut+int64(n), total, carre); ok {
						r[acc.d] = valeur{n: v}
						pc = i.b - 1
						continue
					}
					for k := 0; k < n; k++ {
						x := p.debut + int64(k)
						if carre {
							x *= x
						}
						z := total + x
						if (total^z)&(x^z) < 0 {
							panic("dépassement de capacité sur 64 bits")
						}
						total = z
					}
					r[acc.d] = valeur{n: total}
					pc = i.b - 1
					continue
				}
				for k := 0; k < n; k++ {
					x := p.debut + int64(k)
					if !p.plage {
						x = p.seq[k].n
					}
					var err error
					if i.k.n == 2 {
						x, err = f.code[pc+1].calcul(x, x)
					}
					if i.k.n == 3 {
						item := p.seq[k].p.seq
						x, err = f.code[pc+3].calcul(item[f.code[pc+1].b].n, item[f.code[pc+2].b].n)
					}
					if err != nil {
						panic(err.Error())
					}
					total, err = acc.calcul(total, x)
					if err != nil {
						panic(err.Error())
					}
				}
				r[acc.d] = valeur{n: total}
				pc = i.b - 1
			} else if i.iteration != nil && len(i.iteration.boucle) > 0 && m.op.Observer == nil && m.op.Contexte == nil && *j == 0 && cout <= m.op.Budget-m.res.Operations {
				m.entiers(f, pc, r, p, n, &ligne)
				pc = i.b - 1
			} else if *j >= int64(n) {
				pc = i.b - 1
			} else {
				if p.plage {
					r[i.d] = valeur{n: p.debut + *j}
				} else {
					r[i.d] = p.seq[*j].partager()
				}
				*j++
			}
		case vmAppel, vmIndirect:
			cible := i.a
			if i.op == "indirect" {
				cible = int(r[i.a].n)
			}
			if m.p.edition != nil && m.travail != nil && m.profondeur == 1 && i.pas == vmAppel {
				r[i.d] = m.traduireLigne(cible, r, fin, i.args)
			} else if m.travail != nil && m.p.fonctions[cible].predicat {
				r[i.d] = m.testerMot(cible, r, fin, i.args)
			} else {
				r[i.d] = m.appel(cible, r, fin, i.args...)
			}
			// Une extension de la pile peut déplacer les registres de l'appelant.
			if &m.pile[base] != &r[0] {
				m.pile[base+i.d] = r[i.d]
				r = m.pile[base:fin]
			}
		case vmAfficher:
			// Signe, 19 chiffres et saut de ligne tiennent sur la pile. Vérifier
			// le plafond avant d’écrire le moindre octet de la ligne.
			if f.types[i.a] == "entier" {
				var tmp [21]byte
				entier := append(strconv.AppendInt(tmp[:0], r[i.a].n, 10), '\n')
				if m.sortie.Len()+len(entier) > 1<<20 {
					panic("sortie supérieure à 1 Mio")
				}
				m.sortie.Write(entier)
				continue
			}
			s := formater(r[i.a], f.types[i.a])
			if m.sortie.Len()+len(s)+1 > 1<<20 {
				panic("sortie supérieure à 1 Mio")
			}
			if m.volumeCSV > 0 && m.sortie.Len() >= 1024 {
				m.sortie.Grow(max(0, m.volumeCSV-m.sortie.Len()))
				m.volumeCSV = 0
			}
			m.sortie.WriteString(s)
			m.sortie.WriteByte('\n')
		case vmVerifier:
			if r[i.a].n == 0 {
				m.refuser(f, i)
			}
		case vmEffet:
			r[i.d] = m.effet(f, i, r)
		case vmParallele:
			r[i.d] = m.parallele(f, i, r)
		case vmOutil, vmAcces:
			r[i.d] = m.outil(f, i, r)
			if m.transfere {
				return valeur{}
			}
		default:
			panic("instruction interne inconnue")
		}
	}
	return
}
func (m *machine) refuser(f *fonction, i *instruction) {
	if i.k.s != "" {
		if m.p.act(f.nom) != nil {
			panic(Refus(i.k.s))
		}
		panic(i.k.s)
	}
	panic("vérification échouée")
}
func (m *machine) trier(p *objet, t string) valeur {
	n := len(p.seq)
	if t == "texte" {
		for _, v := range p.seq {
			m.facture(len(v.s) / 2)
		}
	}
	m.facture(n * max(1, math.Ilogb(float64(max(1, n)))+1))
	q := m.objet(n, false)
	copy(q.seq, p.seq)
	if t == "entier" && n <= 64 {
		var tmp [64]int64
		for j, v := range p.seq {
			tmp[j] = v.n
		}
		slices.Sort(tmp[:n])
		for j, x := range tmp[:n] {
			q.seq[j].n = x
		}
	} else {
		slices.SortFunc(q.seq, func(a, b valeur) int { return ordre(a, b, t) })
	}
	return valeur{p: q}
}

func (m *machine) grouper(reg []valeur, body []instruction, src *objet, n int, ligne *int) {
	var calcul *instruction
	var param int64
	if len(body) == 9 {
		calcul = &body[1]
		param = body[0].k.n
		body = body[3:]
	}
	def, pas, op, dest := body[1].k.n, body[3].k.n, &body[4], body[5].d
	var dst *objet
	// Une plage positive modulo m visite les clés dans le même ordre tous
	// les m pas. N'agréger que les incréments sûrs d'un dictionnaire vide.
	if src.plage && calcul != nil && calcul.k.s == "%" && op.k.s == "+" &&
		src.debut >= 0 && param > 0 && param <= int64(n)/2 && def >= -1000000000 && def <= 1000000000 &&
		pas >= -1000000000 && pas <= 1000000000 && len(reg[dest].p.entiers) == 0 {
		*ligne = op.n
		dst = m.mutable(&reg[dest])
		m.reserve(int(param) * 192)
		dst.seq = make([]valeur, int(param))
		dst.entiers = make(map[int64]int64, int(param))
		tours, reste := int64(n)/param, int64(n)%param
		x := src.debut % param
		for j := range param {
			dst.seq[j] = valeur{n: x}
			nb := tours
			if j < reste {
				nb++
			}
			dst.entiers[x] = def + nb*pas
			x++
			if x == param {
				x = 0
			}
		}
		return
	}
	for j := 0; j < n; j++ {
		x := src.debut + int64(j)
		if !src.plage {
			x = src.seq[j].n
		}
		if calcul != nil {
			*ligne = calcul.n
			v, e := calcul.calcul(x, param)
			if e != nil {
				panic(e.Error())
			}
			x = v
		}
		*ligne = op.n
		if dst == nil {
			dst = m.mutable(&reg[dest])
		}
		v, ok := dst.entiers[x]
		if !ok {
			v = def
		}
		v, e := op.calcul(v, pas)
		if e != nil {
			panic(e.Error())
		}
		if !ok {
			limite(len(dst.seq) + 1)
			m.reserve(192)
			dst.seq = append(dst.seq, valeur{n: x})
		}
		dst.entiers[x] = v
	}
}
