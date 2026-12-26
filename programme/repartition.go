package programme

import (
	"encoding/binary"
	"math/bits"
	"slices"
	"strconv"
	"strings"
	"sync"
)

// Une clé entière et son reste peuvent être regroupés sans matérialiser
// d'objets si la restitution inverse exactement la décomposition. Ce plan
// est privé au programme lié. Il ne contient ni données ni permissions.
type repartition struct {
	lecture, groupes int
	diviseur         int64
	fiches           bool
}

// Lecture linéaire des blocs typés. Chaque définition consomme un registre
// frais. Les seules réaffectations admises sont contrôlées explicitement.
type preuveLot struct {
	p       *Programme
	f       *fonction
	pc, reg int
	refus   bool
}

func (l *preuveLot) exige(ok bool) {
	if !ok {
		l.refus = true
	}
}
func (l *preuveLot) pas(op operationVM) instruction {
	if l.refus || l.pc >= len(l.f.code) || l.f.code[l.pc].pas != op {
		l.refus = true
		return instruction{}
	}
	v := l.f.code[l.pc]
	l.pc++
	return v
}
func (l *preuveLot) dest(i instruction) int {
	l.exige(i.d == l.reg)
	l.reg++
	return i.d
}
func (l *preuveLot) args(op operationVM, nom string, args ...int) int {
	i := l.pas(op)
	l.exige(i.k.s == nom && slices.Equal(i.args, args))
	return l.dest(i)
}
func (l *preuveLot) source(op operationVM, a, b int) int {
	i := l.pas(op)
	l.exige(i.a == a && i.b == b)
	return l.dest(i)
}
func (l *preuveLot) copie(a int) int { return l.source(vmCopie, a, 0) }
func (l *preuveLot) binaire(a, b int, op string) int {
	i := l.pas(vmCalcul)
	l.exige(i.a == a && i.b == b && i.k.s == op && l.f.types[i.d] == "entier")
	if i.d == l.reg+1 && l.pc < len(l.f.code) && l.f.code[l.pc].pas == vmVide && l.f.code[l.pc].d == i.d {
		l.reg++
	}
	return l.dest(i)
}
func (l *preuveLot) fixe() (int, int64) {
	i := l.pas(vmConst)
	l.exige(!l.refus && l.f.types[i.d] == "entier")
	return l.dest(i), i.k.n
}
func (l *preuveLot) entier(x int64) int { r, n := l.fixe(); l.exige(n == x); return r }
func (l *preuveLot) cible(k int) preuveLot {
	if l.refus || k < 0 || k >= len(l.p.fonctions) {
		l.refus = true
		return preuveLot{refus: true}
	}
	f := l.p.fonctions[k]
	return preuveLot{p: l.p, f: f, reg: len(f.params)}
}
func (l *preuveLot) terminer() bool {
	return !l.refus && l.pc == len(l.f.code) && l.reg == len(l.f.types)
}
func (l *preuveLot) retour(r int) bool { return l.pas(vmRetour).a == r && l.terminer() }
func (l *preuveLot) entree() int {
	if l.pc < len(l.f.code) && l.f.code[l.pc].pas == vmConst {
		i := l.pas(vmConst)
		l.dest(i)
		l.exige(l.f.types[i.d] == "texte")
	}
	i := l.pas(vmAcces)
	l.exige(i.k.s == "fichiers.entiers" && i.k.p != nil)
	return l.dest(i)
}
func (l *preuveLot) debut(r int) (int, int) {
	src := l.copie(r)
	pos := l.entier(0)
	pc := l.pc
	i := l.pas(vmSuivant)
	l.exige(i.a == src && len(i.args) == 1 && i.args[0] == pos && i.k.n == 0)
	return pc, l.dest(i)
}
func (l *preuveLot) fin(pc int) {
	i := l.pas(vmSaut)
	l.exige(!l.refus && i.b == pc && l.f.code[pc].b == l.pc)
}
func (l *preuveLot) montrer(r int) { l.exige(l.pas(vmAfficher).a == r) }

// Les opérations de bibliothèque sont reconnues par leur corps entier,
// y compris leur contrôle des doublons, et non par leur nom.
func (l *preuveLot) serie(x int, mode byte) (int, preuveLot) {
	args := []int{x}
	if mode == '+' {
		args = append(args, l.entier(0))
	}
	f := l.pas(vmConst)
	l.exige(!l.refus && est(l.f.types[f.d], "fonction"))
	args = append(args, l.dest(f))
	i := l.pas(vmAppel)
	l.exige(slices.Equal(i.args, args))
	g := l.cible(i.a)
	h := l.cible(int(f.k.n))
	if l.refus {
		return 0, h
	}
	l.exige(len(g.f.params) == len(args) && len(h.f.params) == len(args)-1)
	switch mode {
	case '*':
		l.exige(parcoursSimple(g.f))
	case '+':
		acc := g.copie(1)
		pc, v := g.debut(0)
		a := g.pas(vmIndirect)
		g.exige(a.a == 2 && slices.Equal(a.args, []int{acc, v}))
		u := g.dest(a)
		cp := g.pas(vmCopie)
		g.exige(cp.a == u && cp.d == acc)
		g.fin(pc)
		l.exige(g.retour(acc))
	default:
		g.associer(mode)
		l.exige(g.terminer())
	}
	return l.dest(i), h
}
func (g *preuveLot) associer(mode byte) {
	index := g.copie(g.args(vmDictionnaire, ""))
	pc, v := g.debut(0)
	a := g.pas(vmIndirect)
	g.exige(a.a == 1 && slices.Equal(a.args, []int{v}))
	cle := g.copie(g.dest(a))
	if mode == 'i' {
		g.unique(index, cle)
		g.maj(vmModifier, index, cle, v)
	} else {
		g.maj(vmGrouper, index, v, cle)
	}
	g.fin(pc)
	g.exige(g.retour(index))
}
func (l *preuveLot) unique(idx, k int) {
	t := l.args(vmOutil, "contient", idx, k)
	r := l.source(vmNon, t, 0)
	l.exige(l.pas(vmVerifier).a == r)
}
func (l *preuveLot) maj(op operationVM, d, a, b int) {
	i := l.pas(op)
	l.exige(i.d == d && i.a == a && i.b == b)
}
func (l *preuveLot) decomposer(x int, copie bool) (int, int, int64) {
	r, d := l.fixe()
	// 100 000 restes de cette taille tiennent encore dans un entier.
	l.exige(d >= 2 && d <= 1_000_000_000)
	k := l.args(vmOutil, "quotient", x, r)
	if copie {
		k = l.copie(k)
	}
	m := l.binaire(x, l.entier(d), "%")
	if copie {
		l.exige(l.pas(vmVide).d == m)
	}
	return k, m, d
}
func (l *preuveLot) cleGroupe(k int) (int, int) {
	r, n := l.fixe()
	l.exige(n >= 2 && n <= 64)
	return l.binaire(k, r, "%"), int(n)
}
func (l *preuveLot) intervalle(n int) (int, int) {
	z := l.entier(0)
	hi := l.entier(int64(n))
	return l.debut(l.args(vmPlage, "intervalle", z, hi))
}
func (l *preuveLot) parFiches() *repartition {
	src := l.entree()
	lecture := l.pc - 1
	fiches, ouvrir := l.serie(src, '*')
	if l.refus {
		return nil
	}
	k, m, d := ouvrir.decomposer(0, false)
	paire := ouvrir.args(vmListe, "", k, m)
	if !ouvrir.retour(paire) || len(ouvrir.f.types) != 6 {
		return nil
	}
	liste := l.copie(fiches)
	idx, key := l.serie(liste, 'i')
	if l.refus || !key.retour(key.source(vmChamp, 0, 0)) {
		return nil
	}
	index := l.copie(idx)
	lots, grp := l.serie(liste, 'g')
	if l.refus {
		return nil
	}
	num, n := grp.cleGroupe(grp.source(vmChamp, 0, 0))
	if !grp.retour(num) {
		return nil
	}
	groupes := l.copie(lots)
	pc, g := l.intervalle(n)
	lot := l.copie(l.source(vmIndice, groupes, g))
	total, somme := l.serie(lot, '+')
	if l.refus {
		return nil
	}
	ajout := somme.binaire(0, somme.source(vmChamp, 1, 1), "+")
	if !somme.retour(ajout) {
		return nil
	}
	l.montrer(total)
	sous, v := l.debut(lot)
	trouve := l.copie(l.source(vmIndice, index, l.source(vmChamp, v, 0)))
	id := l.source(vmChamp, trouve, 0)
	partie := l.binaire(id, l.entier(d), "*")
	l.montrer(l.binaire(partie, l.source(vmChamp, trouve, 1), "+"))
	l.fin(sous)
	l.fin(pc)
	if !l.terminer() {
		return nil
	}
	return &repartition{lecture: lecture, groupes: n, diviseur: d, fiches: true}
}
func (l *preuveLot) parValeurs() *repartition {
	idx := l.copie(l.args(vmDictionnaire, ""))
	groupes := l.copie(l.args(vmDictionnaire, ""))
	var init []int
	for !l.refus && l.pc < len(l.f.code) && l.f.code[l.pc].pas == vmConst && len(init) <= 64 {
		init = append(init, l.entier(0))
	}
	if len(init) < 2 || len(init) > 64 || l.refus {
		return nil
	}
	totaux := l.copie(l.args(vmListe, "", init...))
	src := l.entree()
	lecture := l.pc - 1
	pc, x := l.debut(src)
	k, m, d := l.decomposer(x, true)
	l.unique(idx, k)
	l.maj(vmModifier, idx, k, m)
	g, n := l.cleGroupe(k)
	l.exige(len(init) == n && l.pas(vmVide).d == g)
	l.maj(vmGrouper, groupes, k, g)
	z := l.binaire(l.source(vmIndice, totaux, g), m, "+")
	l.maj(vmModifier, totaux, g, z)
	l.fin(pc)
	pc, j := l.intervalle(n)
	l.montrer(l.source(vmIndice, totaux, j))
	sous, u := l.debut(l.source(vmIndice, groupes, j))
	partie := l.binaire(u, l.entier(d), "*")
	l.montrer(l.binaire(partie, l.source(vmIndice, idx, u), "+"))
	l.fin(sous)
	l.fin(pc)
	if !l.terminer() {
		return nil
	}
	return &repartition{lecture: lecture, groupes: n, diviseur: d}
}
func (p *Programme) repartir(f *fonction) *repartition {
	if len(f.code) < 36 || len(f.code) > 128 || p.travail != nil || len(f.params) != 0 {
		return nil
	}
	l := preuveLot{p: p, f: f}
	if f.code[0].pas == vmDictionnaire {
		return l.parValeurs()
	}
	if f.code[0].pas == vmAcces || f.code[0].pas == vmConst {
		return l.parFiches()
	}
	return nil
}

// La position et la largeur de la ligne tiennent dans 32 bits. Au plus
// 1 Mio de texte, 19 caractères par entier et 64 groupes.
type rangement struct {
	vu     [(MaxEntrees + 64) / 64]uint64
	lignes [2 * maxColonne]uint32
}

// Les références plus grandes demandent une comparaison exacte. Zéro
// est libre car ces clés sont strictement supérieures à MaxEntrees.
// Une collision ne doit ni inventer un doublon ni imposer un long sondage.
type grandsNumeros [2 * maxColonne]int64

var grandsLots = sync.Pool{New: func() any { return new(grandsNumeros) }}

func (t *grandsNumeros) contient(k int64, reste *map[int64]struct{}) bool {
	const masque = len(grandsNumeros{}) - 1
	for j := 0; j < 4; j++ {
		pos := (int(k) + j) & masque
		switch t[pos] {
		case 0:
			t[pos] = k
			return false
		case k:
			return true
		}
	}
	if *reste == nil {
		*reste = make(map[int64]struct{})
	}
	if _, deja := (*reste)[k]; deja {
		return true
	}
	(*reste)[k] = struct{}{}
	return false
}

var rangements = sync.Pool{New: func() any { return new(rangement) }}

func (r *repartition) executer(m *machine, s string) bool {
	if m.profondeur != 1 || m.sortie.Len() != 0 || len(s) < 512 || len(s) > 1<<20 || s[len(s)-1] != '\n' {
		return false
	}
	n := strings.Count(s, "\n")
	g := r.groupes
	if n < 256 || n > maxColonne || n < g {
		return false
	}
	// Coût des boucles et du premier changement d'une collection partagée.
	// L'entrée a déjà été contrôlée et les registres du programme facturés.
	cout, mem := 9+10*g+27*n, 480+328*g+304*n
	if r.fiches {
		// Quatre fonctions de parcours et leurs rappels. La profondeur
		// maximale ajoute quatorze registres, indépendamment du nombre de lignes.
		cout, mem = 33+17*g+48*n, 1216+288*g+552*n
	}
	if cout > m.op.Budget-m.res.Operations || mem > 64<<20-m.res.Memoire {
		return false
	}
	a := rangements.Get().(*rangement)
	var grands *grandsNumeros
	var reste map[int64]struct{}
	defer func() {
		if grands != nil {
			clear(grands[:])
			grandsLots.Put(grands)
		}
		clear(a.vu[:])
		clear(a.lignes[:2*n])
		rangements.Put(a)
	}()
	var groupes [64][]uint32
	// Une tranche à capacité bornée par groupe. Un groupe plus gros
	// que prévu s'agrandit hors du tampon, sans toucher son voisin.
	largeur := 2 * n / g
	for j := range g {
		fin := (j + 1) * largeur
		groupes[j] = a.lignes[j*largeur : j*largeur : fin]
	}
	var sommes [64]int64
	pos := 0
	inv := ^uint64(0)/uint64(r.diviseur) + 1
	masque := g - 1
	for j := 0; j < n; j++ {
		start := pos
		if s[pos] == '0' && s[pos+1] != '\n' {
			return false
		}
		var x int64
		// Chemin courant pour les références de huit ou neuf chiffres.
		// Vérifier le séparateur, puis les chiffres en bloc.
		if len(s)-pos >= 10 && s[pos+9] == '\n' && s[pos+8]-'0' < 10 {
			y, ok := huitChiffres(binary.BigEndian.Uint64([]byte(s[pos : pos+8])))
			if ok {
				x = y*10 + int64(s[pos+8]-'0')
				pos += 10
			}
		} else if len(s)-pos >= 9 && s[pos+8] == '\n' {
			y, ok := huitChiffres(binary.BigEndian.Uint64([]byte(s[pos : pos+8])))
			if ok {
				x = y
				pos += 9
			}
		}
		if pos == start {
			for ; pos-start < 18 && s[pos]-'0' <= 9; pos++ {
				x = x*10 + int64(s[pos]-'0')
			}
			if pos == start || s[pos] != '\n' {
				return false
			}
			pos++
		}
		// Le réciproque arrondi vers le haut surestime le quotient
		// d'au plus une unité. Vérifier le produit avant toute utilisation.
		q, _ := bits.Mul64(uint64(x), inv)
		k := int64(q)
		if k*r.diviseur > x {
			k--
		}
		if k <= MaxEntrees {
			bit := uint64(1) << uint(k&63)
			if a.vu[k>>6]&bit != 0 {
				return false
			}
			a.vu[k>>6] |= bit
		} else {
			if grands == nil {
				grands = grandsLots.Get().(*grandsNumeros)
			}
			if grands.contient(k, &reste) {
				return false
			}
		}
		dest := int(k) & masque
		if g&masque != 0 {
			dest = int(k) % g
		}
		sommes[dest] += x - k*r.diviseur
		groupes[dest] = append(groupes[dest], uint32(start)|uint32(pos-start)<<20)
	}
	taille := len(s)
	var entetes [64][21]byte
	var longueurs [64]int
	for j, v := range sommes[:g] {
		if len(groupes[j]) == 0 {
			return false
		}
		longueurs[j] = len(append(strconv.AppendInt(entetes[j][:0], v, 10), '\n'))
		taille += longueurs[j]
	}
	if taille > 1<<20 {
		return false
	}
	m.reserve(mem)
	m.facture(cout)
	m.sortie.Grow(taille)
	for j, lot := range groupes[:g] {
		m.sortie.Write(entetes[j][:longueurs[j]])
		for _, ligne := range lot {
			debut := int(ligne & 0xfffff)
			switch ligne >> 20 {
			case 10:
				m.sortie.WriteString(s[debut : debut+10])
			case 9:
				m.sortie.WriteString(s[debut : debut+9])
			default:
				m.sortie.WriteString(s[debut : debut+int(ligne>>20)])
			}
		}
	}
	return true
}

// Rejeter les huit octets dès qu'un chiffre manque. Le premier octet non
// décimal en partant des poids faibles ne reçoit ni emprunt ni retenue
// des chiffres valides déjà rencontrés.
func huitChiffres(v uint64) (int64, bool) {
	a := v - 0x3030303030303030
	if (a|(v+0x4646464646464646))&0x8080808080808080 != 0 {
		return 0, false
	}
	b := ((a>>8)*10 + a) & 0x00ff00ff00ff00ff
	c := ((b>>16)*100 + b) & 0x0000ffff0000ffff
	return int64((c>>32)*10000 + uint64(uint32(c))), true
}
