package programme

import (
	"encoding/binary"
	"math"
	"slices"
	"strconv"
	"sync"
)

// Un calcul reliant deux catégories périodiques à un entier peut être
// tabulé pour toutes les paires, indépendamment de l'ordre des entrées.
// Seules les instructions vérifiées sont examinées. Les arguments d'hôte,
// les sorties, les textes des demandes et les droits ne sont jamais conservés.
const maxCases = 4096

type axeFini struct {
	facteur, modulo int64
	instruction     int
}

type pointFini struct {
	valeur     int64
	memoire    uint32
	operations uint16
	pente      int16
}
type domaineFini struct {
	transfert               *transformation
	moduloSortie            int64
	quotientSortie          bool
	fichier                 bool
	indexZone               []byte
	pc                      int
	court                   bool
	facteurMax              int64
	axes                    [2]axeFini
	translation             axeFini
	variable, serie         bool
	fin                     int
	branche                 bool
	supplement              int
	une                     sync.Once
	points                  []pointFini
	segments                []zoneEntiere
	courts                  []uint32
	coutBase                int
	travail, place, largeur int
}

// Ne suivre qu'un appel direct et non récursif, sans effets, à résultat
// entier. La table et les ressources du programme ont des budgets séparés.
func calculPur(g *fonction) bool {
	if g.sortie != "entier" || len(g.code) > 96 || len(g.types) > 128 {
		return false
	}
	for j, i := range g.code {
		switch i.op {
		case "const", "copie", "vide", "calcul", "non", "moins", "index", "=", "!=", "<", "<=", ">", ">=", "vrai", "faux", "retour":
		case "saut", "suivant":
			if i.k.n != 0 || i.iteration != nil && len(i.iteration.boucle) != 0 || i.b < j && g.code[i.b].op != "suivant" {
				return false
			}
		case "outil":
			if i.k.s != "trier" && i.k.s != "taille" && i.k.s != "quotient" {
				return false
			}
		default:
			return false
		}
	}
	return true
}

func (p *Programme) domaines() {
	p.preparerLecture()
	if p.Service != nil || p.main < 0 {
		return
	}
	f := p.fonctions[p.main]
	if p.repartition = p.repartir(f); p.repartition != nil {
		return
	}
	if d := p.transformation(f); d != nil {
		p.domaine = d
		return
	}
	if len(f.types) > 384 || len(f.code) > 768 {
		return
	}
	for j, x := range f.code {
		if x.op == "suivant" && f.types[x.d] == "entier" && x.b-j >= 4 && x.b-j <= 128 {
			if d := p.analyserDomaine(f, j); d != nil {
				if j >= 3 && d.variable && d.axes[0].instruction < 0 {
					lu, cp, k := f.code[j-3], f.code[j-2], f.code[j-1]
					d.fichier = lu.pas == vmAcces && lu.k.s == "fichiers.entiers" && cp.pas == vmCopie && cp.a == lu.d && cp.d == x.a && k.pas == vmConst && k.k.n == 0 && k.d == x.args[0]
					for _, local := range f.locaux {
						if local.r == lu.d || local.r == cp.d {
							d.fichier = false
						}
					}
				}
				if d.fichier {
					d.reconnaitreDivision(p, f)
				}
				p.domaine = d
				return
			}
		}
	}
	p.choix = p.choisirEntiers(f)
}

// Chaque registre lu doit provenir d'une constante ou de l'indice réduit.
// Une seule sortie scalaire et deux projections modulaires au maximum.
func (p *Programme) analyserDomaine(f *fonction, pc int) *domaineFini {
	it := f.code[pc]
	seq := f.code[pc+1 : it.b-1]
	if len(seq) < 2 {
		return nil
	}
	d := &domaineFini{pc: pc, facteurMax: 1, fin: len(seq) - 1}
	if n := len(seq); n >= 6 && seq[n-6].op == "faux" {
		t := seq[n-6:]
		if t[1].d <= it.d || t[4].d <= it.d || t[0].b != it.b-3 || t[1].op != "const" || t[2].op != "afficher" || t[2].a != t[1].d || t[3].op != "saut" || t[3].b != it.b-1 || t[4].op != "const" || t[5].op != "afficher" || t[5].a != t[4].d || f.types[t[4].d] != "entier" || f.types[t[1].d] != "entier" {
			return nil
		}
		d.fin = n - 6
		d.branche = true
	} else if seq[d.fin].op != "afficher" || f.types[seq[d.fin].a] != "entier" {
		return nil
	}
	type analyseValeur struct {
		kind byte
		v    int64
	}
	var etat [384]analyseValeur
	var projections [3]axeFini
	etat[it.d] = analyseValeur{'i', 1}
	connu := func(r int) bool {
		if etat[r].kind == 'i' {
			d.variable = true
			return true
		}
		return etat[r].kind == 'c' || etat[r].kind == 'x'
	}
	nb := 0
	agit := false
	for j, i := range seq[:d.fin] {
		if i.op == "vide" {
			continue
		}
		if i.d <= it.d || etat[i.d].kind != 0 {
			return nil
		}
		sortie := analyseValeur{kind: 'x'}
		switch i.op {
		case "const":
			if i.k.p != nil {
				return nil
			}
			sortie = analyseValeur{'c', i.k.n}
		case "calcul":
			if f.types[i.a] != "entier" || f.types[i.b] != "entier" {
				return nil
			}
			x, y := etat[i.a], etat[i.b]
			if x.kind == 'i' && y.kind == 'c' {
				if i.k.s == "*" && x.v == 1 && y.v >= 1 && y.v <= 1_000_000 {
					sortie = analyseValeur{'i', y.v}
					d.facteurMax = max(d.facteurMax, y.v)
				} else if i.k.s == "%" && nb < 3 && y.v > 0 && y.v <= maxCases {
					projections[nb] = axeFini{x.v, y.v, j}
					nb++
				} else if i.k.s == "+" {
					d.variable = true
				} else {
					return nil
				}
			} else if !connu(i.a) || !connu(i.b) {
				return nil
			}
		case "copie", "champ", "moins", "non":
			if !connu(i.a) {
				return nil
			}
		case "liste", "outil", "appel":
			if i.op == "liste" {
				d.serie = true
			}
			for _, r := range i.args {
				if !connu(r) {
					return nil
				}
			}
			if i.op == "outil" {
				switch i.k.s {
				case "ia.choisir", "ia.prevoir", "ia.prevoirStable", "ia.anomalie", "ia.rythme":
					agit = true
				case "trier", "taille":
				default:
					return nil
				}
			}
			if i.op == "appel" {
				g := p.fonctions[i.a]
				if !calculPur(g) || d.supplement != 0 {
					return nil
				}
				d.supplement = len(g.types)
				agit = true
			}
		default:
			return nil
		}
		etat[i.d] = sortie
	}
	if !agit || !connu(seq[d.fin].a) || (nb == 0 && !d.variable) {
		return nil
	}
	if d.variable && ((!d.serie && nb != 0) || nb > 2) {
		return nil
	}
	if nb == 3 {
		if !d.serie {
			return nil
		}
		d.translation = projections[0]
		projections[0], projections[1] = projections[1], projections[2]
		nb--
	}
	for j := range d.axes {
		if j < nb {
			d.axes[j] = projections[j]
		} else {
			d.axes[j] = axeFini{0, 1, -1}
		}
	}
	if d.axes[0].modulo*d.axes[1].modulo > maxCases {
		return nil
	}
	return d
}

// Préparation paresseuse au premier grand lot. Le programme synthétique
// ne possède ni accès hôte ni instruction d'affichage. Une exception sur
// un seul point désactive la transformation, même si le lot ne le visite pas.
func (d *domaineFini) preparer(p *Programme, f *fonction) {
	defer func() {
		if x := recover(); x != nil {
			if _, ok := x.(*Diagnostic); !ok {
				panic(x)
			}
			d.points = nil
		}
	}()
	if d.variable && d.axes[0].instruction < 0 {
		d.decouper(p, f)
		return
	}
	if d.scalaire(p, f) {
		return
	}
	if d.serie && d.projeter(p, f) {
		return
	}
	if d.variable || d.translation.modulo != 0 {
		return
	}
	var q Programme
	q.fonctions = slices.Clone(p.fonctions)
	g := *f
	origine := f.code[d.pc+1:]
	g.code = slices.Clone(origine[:d.fin+1])
	g.code[d.fin] = instruction{op: "retour", pas: vmRetour, a: origine[d.fin].a, n: origine[d.fin].n}
	q.fonctions[p.main] = &g
	vm := machine{p: &q, travail: new(atelier), op: Options{Budget: 4096}, pile: make([]valeur, len(f.types)+d.supplement)}
	a, b := d.axes[0], d.axes[1]
	points := make([]pointFini, 0, a.modulo*b.modulo)
	var travail, place, largeur int
	var minVal, maxVal int64
	for x := int64(0); x < a.modulo; x++ {
		g.code[a.instruction].op = "const"
		g.code[a.instruction].pas = vmConst
		g.code[a.instruction].k = valeur{n: x}
		for y := int64(0); y < b.modulo; y++ {
			if b.instruction >= 0 {
				g.code[b.instruction].op = "const"
				g.code[b.instruction].pas = vmConst
				g.code[b.instruction].k = valeur{n: y}
			}
			vm.res = Rapport{}
			v := vm.appel(p.main, nil, 0).n
			vm.travail.nettoyer()
			// Le retour remplace soit afficher soit le branchement. Les deux
			// instructions fixes sont l'avancement et le saut de fin de boucle.
			cout := vm.res.Operations + 2
			if d.branche {
				if v == 0 {
					v = origine[d.fin+4].k.n
					cout += 2
				} else {
					v = origine[d.fin+1].k.n
					cout += 3
				}
			}
			if cout > 4096 || vm.res.Memoire > 64<<10 {
				return
			}
			d.travail += cout
			d.place += vm.res.Memoire
			if d.travail > 800000 || d.place > 12<<20 {
				return
			}
			travail = max(travail, cout)
			place = max(place, vm.res.Memoire)
			minVal = min(minVal, v)
			maxVal = max(maxVal, v)
			points = append(points, pointFini{valeur: v, operations: uint16(cout), memoire: uint32(vm.res.Memoire)})
		}
	}
	largeur = 1 + max(len(strconv.FormatInt(minVal, 10)), len(strconv.FormatInt(maxVal, 10)))
	d.travail, d.place, d.largeur = travail, place, largeur
	d.court = minVal >= -9 && maxVal <= 99
	d.points = points
}

// Codes ASCII des petits entiers. Les quatre octets contiennent le
// nombre, le saut de ligne et un ou deux zéros non publiés.
var petitsEntiers = func() [109]uint32 {
	var t [109]uint32
	for j := range t {
		var b [4]byte
		copy(b[:], strconv.Itoa(j-9)+"\n")
		t[j] = binary.LittleEndian.Uint32(b[:])
	}
	return t
}()

func (d *domaineFini) appliquer(m *machine, f *fonction, src *objet, n int) bool {
	a, b := d.axes[0], d.axes[1]
	if n < max(256, int(2*a.modulo*b.modulo)) || m.op.Budget != Budget || m.op.Contexte != nil || m.op.Observer != nil || m.profondeur != 1 {
		return false
	}
	if d.moduloSortie != 0 {
		return d.ecrireDivision(m, f, src, n)
	}
	maxIndex := int64(math.MaxInt64) / d.facteurMax
	if d.variable {
		maxIndex = d.maximumVariable()
	}
	if m.colonne != nil && m.colonne.source == src {
		if m.colonne.min < 0 || m.colonne.max > maxIndex {
			return false
		}
	} else if src.plage {
		if src.debut < 0 || src.debut > maxIndex-int64(n-1) {
			return false
		}
	} else {
		for _, v := range src.seq {
			if v.n < 0 || v.n > maxIndex {
				return false
			}
		}
	}
	d.une.Do(func() { d.preparer(m.p, f); d.compacter() })
	extension := max(0, len(f.types)+d.supplement-len(m.pile))
	if (d.taille() == 0 && len(d.segments) == 0) || n*d.travail > m.op.Budget-m.res.Operations || int64(n)*int64(d.place)+int64(extension)*32 > int64(64<<20-m.res.Memoire) || n*d.largeur > 1<<20-m.sortie.Len() {
		return false
	}
	largeur := d.largeur
	if col := m.colonne; col != nil && col.source == src && len(d.segments) > 0 {
		if len(d.indexZone) == 0 {
			return false
		}
		largeur = d.largeurFichier(col.max)
	}
	if extension > 0 {
		m.pile = append(m.pile, make([]valeur, extension)...)
	}
	m.sortie.Grow(n * largeur)
	cout, place := 0, extension*32
	if len(d.segments) > 0 {
		d.parcourir(m, src, n, place)
		return true
	}
	ax, ay := a.facteur%a.modulo, b.facteur%b.modulo
	x, y := src.debut*a.facteur%a.modulo, src.debut*b.facteur%b.modulo
	if len(d.courts) > 0 {
		d.ecrireCourts(m, src, n, place)
		return true
	}
	for k := 0; k < n; k++ {
		if !src.plage {
			x = src.seq[k].n * a.facteur % a.modulo
			y = src.seq[k].n * b.facteur % b.modulo
		}
		t := d.points[x*b.modulo+y]
		cout += int(t.operations)
		place += int(t.memoire)
		v := t.valeur
		if t.pente != 0 {
			indice := src.debut + int64(k)
			if !src.plage {
				indice = src.seq[k].n
			}
			v += indice * int64(t.pente)
		}
		var chiffres [21]byte
		m.sortie.Write(append(strconv.AppendInt(chiffres[:0], v, 10), '\n'))
		x += ax
		if x >= a.modulo {
			x -= a.modulo
		}
		y += ay
		if y >= b.modulo {
			y -= b.modulo
		}
	}
	m.reserve(place)
	m.facture(cout)
	return true
}

func (d *domaineFini) taille() int { return len(d.courts) + len(d.points) }

// Un résultat court tient en trois octets avec son saut de ligne. Le
// dernier octet garde la longueur et l'écart au coût minimal. Le tampon
// n'en publie que les deux ou trois octets de texte. Aucun lot n'est copié.
func (d *domaineFini) compacter() {
	if !d.court || len(d.points) == 0 {
		return
	}
	base := d.travail
	for _, t := range d.points {
		if t.pente != 0 || int(t.memoire) != d.place {
			return
		}
		base = min(base, int(t.operations))
	}
	if d.travail-base > 127 {
		return
	}
	codes := make([]uint32, len(d.points))
	for i, t := range d.points {
		code := petitsEntiers[t.valeur+9]
		if code>>16 != 0 {
			code |= 1 << 31
		}
		codes[i] = code | uint32(int(t.operations)-base)<<24
	}
	d.points, d.courts, d.coutBase = nil, codes, base
	d.ordonner()
}

// Pour deux projections périodiques, le produit des deux modules est
// toujours une période, même quand les modules ont un facteur commun.
// Ranger les codes par indice, sans stocker de contenu de requête ni de lot.
func (d *domaineFini) ordonner() {
	if len(d.courts) == 0 {
		return
	}
	a, b := d.axes[0], d.axes[1]
	ax, ay := a.facteur%a.modulo*b.modulo, b.facteur%b.modulo
	var x, y int64
	limite := int64(len(d.courts))
	table := make([]uint32, len(d.courts))
	for i := range table {
		table[i] = d.courts[x+y]
		x += ax
		if x >= limite {
			x -= limite
		}
		y += ay
		if y >= b.modulo {
			y -= b.modulo
		}
	}
	d.courts = table
}

func (d *domaineFini) ecrireCourts(m *machine, src *objet, n, place int) {
	cout := n * d.coutBase
	var tampon [512*3 + 4]byte
	table := d.courts
	periode := int64(len(table))
	if src.plage {
		// Les indices se répètent. N'encoder que la première période,
		// puis recopier par doublement les octets déjà produits. Le coût
		// de chaque itération, y compris la dernière fraction, reste dû.
		debut := m.sortie.Len()
		i := int(src.debut % periode)
		tours, fin := n/len(table), n%len(table)
		prefixe, coutFin, coutTour := 0, 0, 0
		for faits := 0; faits < len(table); {
			nb := min(512, len(table)-faits, len(table)-i)
			if faits < fin {
				nb = min(nb, fin-faits)
			}
			pos := 0
			for _, code := range table[i : i+nb] {
				binary.LittleEndian.PutUint32(tampon[pos:], code)
				pos += 2 + int(code>>31)
				coutTour += int(code >> 24 & 127)
			}
			m.sortie.Write(tampon[:pos])
			faits += nb
			if faits == fin {
				prefixe = m.sortie.Len() - debut
				coutFin = coutTour
			}
			i += nb
			if i == len(table) {
				i = 0
			}
		}
		octets := m.sortie.Len() - debut
		for copies := 1; copies < tours; {
			nb := min(copies, tours-copies)
			m.sortie.WriteString(m.sortie.String()[debut : debut+nb*octets])
			copies += nb
		}
		if prefixe > 0 {
			m.sortie.WriteString(m.sortie.String()[debut : debut+prefixe])
		}
		cout += tours*coutTour + coutFin
	} else {
		for depart := 0; depart < n; depart += 512 {
			pos := 0
			for _, e := range src.seq[depart:min(n, depart+512)] {
				code := table[e.n%periode]
				binary.LittleEndian.PutUint32(tampon[pos:], code)
				pos += 2 + int(code>>31)
				cout += int(code >> 24 & 127)
			}
			m.sortie.Write(tampon[:pos])
		}
	}
	m.reserve(place + n*d.place)
	m.facture(cout)
}

// Cas d’une projection pure x % k ou quotient(x,k). Vérifier le graphe complet des
// registres. Ni le nom de la fonction ni la valeur du diviseur ne sont fixés.
func (d *domaineFini) reconnaitreDivision(p *Programme, f *fonction) {
	it := f.code[d.pc]
	if it.b != d.pc+4 {
		return
	}
	appel, aff := f.code[d.pc+1], f.code[d.pc+2]
	if appel.pas != vmAppel || len(appel.args) != 1 || appel.args[0] != it.d || aff.pas != vmAfficher || aff.a != appel.d {
		return
	}
	g := p.fonctions[appel.a]
	if len(g.code) != 3 || len(g.params) != 1 || g.params[0].t != "entier" || g.sortie != "entier" {
		return
	}
	k, calc, ret := g.code[0], g.code[1], g.code[2]
	if k.pas != vmConst || k.k.n <= 0 || k.d == 0 || g.types[k.d] != "entier" || ret.pas != vmRetour || ret.a != calc.d {
		return
	}
	switch {
	case calc.pas == vmCalcul && calc.k.s == "%" && calc.a == 0 && calc.b == k.d:
	case calc.pas == vmOutil && calc.k.s == "quotient" && len(calc.args) == 2 && calc.args[0] == 0 && calc.args[1] == k.d:
		d.quotientSortie = true
	default:
		return
	}
	d.moduloSortie = k.k.n
}
func (d *domaineFini) ecrireDivision(m *machine, f *fonction, src *objet, n int) bool {
	col := m.colonne
	if col == nil || col.source != src || col.min < 0 {
		return false
	}
	// Une itération consomme suivant, appel, constante, calcul, retour,
	// affichage et saut. Le premier suivant couvre le contrôle de fin.
	extension := max(0, len(f.types)+d.supplement-len(m.pile))
	borne := min(col.max, d.moduloSortie-1)
	if d.quotientSortie {
		borne = col.max / d.moduloSortie
	}
	largeur := 1 + len(strconv.FormatInt(borne, 10))
	if n*7 > m.op.Budget-m.res.Operations || extension*32 > 64<<20-m.res.Memoire || n*largeur > 1<<20-m.sortie.Len() {
		return false
	}
	m.facture(n * 7)
	if extension > 0 {
		m.reserve(extension * 32)
		m.pile = append(m.pile, make([]valeur, extension)...)
	}
	m.sortie.Grow(n * largeur)
	var tampon [4096]byte
	dest := tampon[:0]
	for _, x := range col.valeurs[:n] {
		if len(dest) > len(tampon)-22 {
			m.sortie.Write(dest)
			dest = tampon[:0]
		}
		if d.quotientSortie {
			dest = append(ajouterDecimal(dest, x/d.moduloSortie), '\n')
		} else {
			dest = append(ajouterDecimal(dest, x%d.moduloSortie), '\n')
		}
	}
	m.sortie.Write(dest)
	return true
}
