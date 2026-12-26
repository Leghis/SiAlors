package programme

import (
	"math/bits"
	"slices"
	"strconv"
)

// Une valeur est k*X+b pour tout X entier entre zéro et borne.
// Un tri ne déplace pas les rangs quand toutes les pentes sont égales.
// Les branches ne passent que si leur résultat est identique sur l'intervalle.
type lineaire struct {
	k, b  int64
	liste []lineaire
	texte string
}
type projection struct {
	coupe   int64
	divise  bool
	d       *domaineFini
	p       *Programme
	borne   int64
	axes    [3]int
	x, y    int64
	vm      machine
	reserve [256]lineaire
	libres  int
}

func (d *domaineFini) maximumVariable() int64 { return 100_000_000 / d.facteurMax }

func (v lineaire) fin(n int64) int64 { return v.b + v.k*n }
func (v lineaire) valide() bool {
	return v.k >= -1_000_000_000 && v.k <= 1_000_000_000 && v.b >= -2_000_000_000_000_000 && v.b <= 2_000_000_000_000_000
}
func (v lineaire) positif(n int64) bool {
	return v.b >= 0 && v.b <= 1_000_000_000 && v.fin(n) >= 0 && v.fin(n) <= 1_000_000_000
}

func (z *projection) liste(n int) []lineaire {
	if n < 1 || n > 64 || z.libres+n > len(z.reserve) {
		return nil
	}
	v := z.reserve[z.libres : z.libres+n]
	z.libres += n
	return v
}

// Appliquer l'opérateur sur les extrémités ne constitue pas une preuve
// à lui seul. Les restrictions sur la pente et la divisibilité garantissent
// qu'aucune partie entière, rupture de signe ou courbure ne reste cachée.
func (z *projection) calcul(i *instruction, a, b lineaire) (lineaire, bool) {
	var k int64
	switch i.k.s {
	case "+":
		k = a.k + b.k
	case "-":
		k = a.k - b.k
	case "*":
		if a.k != 0 && b.k != 0 || a.k != 0 && (b.b > 1e9 || b.b < -1e9) || b.k != 0 && (a.b > 1e9 || a.b < -1e9) {
			return lineaire{}, false
		}
		k = a.k*b.b + b.k*a.b
	case "%", "/":
		if b.k != 0 || b.b <= 0 || a.k%b.b != 0 || a.b < 0 || a.fin(z.borne) < 0 {
			return lineaire{}, false
		}
		if i.k.s == "/" {
			k = a.k / b.b
		}
	default:
		return lineaire{}, false
	}
	b0, err := i.calcul(a.b, b.b)
	v := lineaire{k: k, b: b0}
	return v, err == nil && v.valide()
}
func signe(x, y int64) int {
	if x < y {
		return -1
	}
	if x > y {
		return 1
	}
	return 0
}

// Les mesures et les observations ont le même décalage. La primitive
// ordinaire fournit le centre, les erreurs et les coûts au point zéro.
// Une borne tronquée ou une incertitude dépendant du niveau n'est pas projetable.
func (z *projection) statistique(i *instruction, r []lineaire) (lineaire, bool) {
	nom := i.k.s
	if nom != "ia.rythme" && nom != "ia.anomalie" && nom != "ia.prevoirStable" {
		return lineaire{}, false
	}
	serie := r[i.args[0]].liste
	if len(serie) != 2 || len(serie[1].liste) == 0 {
		return lineaire{}, false
	}
	xs := serie[1].liste
	k := xs[0].k
	var seq [64]valeur
	for j, x := range xs {
		if x.k != k || !x.positif(z.borne) {
			return lineaire{}, false
		}
		seq[j].n = x.b
	}
	var params [4]valeur
	params[0].p = &objet{seq: []valeur{{s: serie[0].texte}, {p: &objet{seq: seq[:len(xs)]}}}}
	for j := 1; j < len(i.args); j++ {
		v := r[i.args[j]]
		if j == 1 && nom != "ia.prevoirStable" {
			if !v.positif(z.borne) {
				return lineaire{}, false
			}
		} else if v.k != 0 {
			return lineaire{}, false
		}
		params[j].n = v.b
	}
	op := *i
	op.args = []int{0, 1, 2, 3}[:len(i.args)]
	op.temporaire = false
	resultat := z.vm.conseil(&op, params[:]).p.seq
	if nom != "ia.prevoirStable" {
		observation := r[i.args[1]]
		centre, rayon := resultat[0].n, resultat[1].n
		for _, limite := range [2]int64{centre - rayon, centre + rayon} {
			if z.croise(observation, lineaire{k: k, b: limite}) {
				return lineaire{}, false
			}
		}
	}
	champs := z.liste(len(resultat))
	if champs == nil {
		return lineaire{}, false
	}
	for j, x := range resultat {
		champs[j] = lineaire{b: x.n}
	}
	if nom == "ia.prevoirStable" {
		k *= params[1].n
		// Valeur, erreur et nombre de témoins seulement.
		for _, j := range []int{1, 2, 5, 6, 7} {
			champs[j].k = 1 << 60
		}
	}
	champs[0].k = k
	return lineaire{liste: champs}, champs[0].valide()
}

func (z *projection) lire(f *fonction, code []instruction, r []lineaire, principal bool) (lineaire, bool) {
	for pc := 0; pc < len(code); pc++ {
		i := &code[pc]
		z.vm.facture(1)
		var v lineaire
		var ok bool
		switch i.pas {
		case vmVide:
			continue
		case vmConst:
			v.b = i.k.n
			v.texte = i.k.s
		case vmCopie:
			v = r[i.a]
		case vmMoins:
			if f.types[i.a] != "entier" {
				return v, false
			}
			v = lineaire{k: -r[i.a].k, b: -r[i.a].b}
		case vmNon:
			if r[i.a].b == 0 {
				v.b = 1
			}
		case vmCalcul:
			if f.types[i.a] != "entier" || f.types[i.b] != "entier" {
				return v, false
			}
			if principal && pc == z.axes[0] {
				v.k = 1
			} else if principal && pc == z.axes[1] {
				v.b = z.x
			} else if principal && pc == z.axes[2] {
				v.b = z.y
			} else {
				v, ok = z.calcul(i, r[i.a], r[i.b])
				if !ok {
					return v, false
				}
			}
		case vmListe:
			if f.types[i.d] != "liste(entier)" && f.types[i.d] != "ia.Serie" {
				return v, false
			}
			v.liste = z.liste(len(i.args))
			if v.liste == nil {
				return v, false
			}
			z.vm.reserve(96 + 40*len(i.args))
			for j, t := range i.args {
				v.liste[j] = r[t]
			}
		case vmOutil:
			if i.k.s == "trier" {
				ls := r[i.args[0]].liste
				v.liste = z.liste(len(ls))
				if v.liste == nil || f.types[i.d] != "liste(entier)" {
					return v, false
				}
				var a [64]int64
				for j, e := range ls {
					if e.k != ls[0].k {
						return v, false
					}
					a[j] = e.b
				}
				slices.Sort(a[:len(ls)])
				for j := range ls {
					v.liste[j] = lineaire{k: ls[0].k, b: a[j]}
				}
				z.vm.facture(len(ls) * bits.Len(uint(len(ls))))
				z.vm.reserve(96 + 40*len(ls))
			} else {
				v, ok = z.statistique(i, r)
				if !ok {
					return v, false
				}
			}
		case vmLongueur:
			v.b = int64(len(r[i.args[0]].liste))
		case vmChamp, vmIndice:
			j := int64(i.b)
			if i.pas == vmIndice {
				if r[i.b].k != 0 {
					return v, false
				}
				j = r[i.b].b
			}
			if j < 0 || j >= int64(len(r[i.a].liste)) {
				return v, false
			}
			v = r[i.a].liste[j]
		case vmAppel:
			if !principal {
				return v, false
			}
			g := z.p.fonctions[i.a]
			if len(r)+len(g.types) > cap(r) {
				return v, false
			}
			args := r[len(r) : len(r)+len(g.types)]
			for j, t := range i.args {
				args[j] = r[t]
			}
			v, ok = z.lire(g, g.code, args, false)
			if !ok {
				return v, false
			}
		case vmRetour:
			return r[i.a], !principal
		case vmEgal, vmDifferent, vmInferieur, vmSuperieur, vmPetitEgal, vmGrandEgal:
			if f.types[i.a] != "entier" || f.types[i.b] != "entier" {
				return v, false
			}
			a, b := r[i.a], r[i.b]
			c := signe(a.b, b.b)
			if z.croise(a, b) {
				return v, false
			}
			if i.pas == vmEgal && c == 0 || i.pas == vmDifferent && c != 0 || i.pas == vmInferieur && c < 0 || i.pas == vmSuperieur && c > 0 || i.pas == vmPetitEgal && c <= 0 || i.pas == vmGrandEgal && c >= 0 {
				v.b = 1
			}
		case vmSuivant:
			j := &r[i.args[0]]
			if j.k != 0 || j.b < 0 || i.k.n != 0 || i.iteration != nil && len(i.iteration.boucle) > 0 {
				return v, false
			}
			if j.b >= int64(len(r[i.a].liste)) {
				pc = i.b - 1
				continue
			}
			v = r[i.a].liste[j.b]
			j.b++
		case vmSaut:
			pc = i.b - 1
			continue
		case vmVrai, vmFaux:
			if r[i.a].k != 0 {
				return v, false
			}
			if (i.pas == vmVrai) == (r[i.a].b != 0) {
				pc = i.b - 1
			}
			continue
		default:
			return v, false
		}
		if !v.valide() {
			return v, false
		}
		r[i.d] = v
	}
	return lineaire{}, principal
}

// L'axe symbolique est soit l'indice réel, soit le premier reste.
// Une troisième dimension périodique n'est supprimée que si sa pente
// finale est nulle. Le plafond de la table reste strictement inchangé.
func (d *domaineFini) projeter(p *Programme, f *fonction) (ok bool) {
	it := f.code[d.pc]
	seq := f.code[d.pc+1 : it.b-1]
	a, b := d.axes[0], d.axes[1]
	z := projection{p: p, d: d, vm: machine{op: Options{Budget: 4096}}}
	largeur := a.modulo
	z.axes = [3]int{-1, a.instruction, b.instruction}
	if d.variable {
		z.borne = d.maximumVariable()
	} else if d.translation.modulo > 0 {
		z.borne = d.translation.modulo - 1
		z.axes[0] = d.translation.instruction
	} else {
		if a.modulo < 2 {
			return false
		}
		largeur = 1
		z.borne = a.modulo - 1
		z.axes[0], z.axes[1] = a.instruction, -1
	}
	defer func() {
		if r := recover(); r != nil {
			if _, estDiagnostic := r.(string); !estDiagnostic {
				panic(r)
			}
			ok = false
		}
	}()
	points := make([]pointFini, a.modulo*b.modulo)
	reg := make([]lineaire, len(f.types)+d.supplement)
	cout, place := 0, 0
	var lo, hi int64
	for x := int64(0); x < largeur; x++ {
		for y := int64(0); y < b.modulo; y++ {
			clear(reg)
			if d.variable {
				reg[it.d].k = 1
			}
			z.x, z.y, z.libres = x, y, 0
			z.vm.res = Rapport{}
			if _, valide := z.lire(f, seq[:d.fin], reg[:len(f.types)], true); !valide {
				return false
			}
			v := reg[seq[d.fin].a]
			z.vm.facture(3)
			if d.branche {
				if v.k != 0 {
					return false
				}
				if v.b == 0 {
					v.b = seq[d.fin+4].k.n
					z.vm.facture(2)
				} else {
					v.b = seq[d.fin+1].k.n
					z.vm.facture(3)
				}
			}
			charge, mem := z.vm.res.Operations, z.vm.res.Memoire
			d.travail += charge
			d.place += mem
			if mem > 64<<10 || d.travail > 800000 || d.place > 12<<20 || !v.valide() {
				return false
			}
			cout = max(cout, charge)
			place = max(place, mem)
			lo = min(lo, v.b, v.fin(z.borne))
			hi = max(hi, v.b, v.fin(z.borne))
			t := pointFini{valeur: v.b, operations: uint16(charge), memoire: uint32(mem)}
			if d.variable {
				if v.k < -32768 || v.k > 32767 {
					return false
				}
				t.pente = int16(v.k)
				points[x*b.modulo+y] = t
			} else if d.translation.modulo != 0 {
				if v.k != 0 {
					return false
				}
				points[x*b.modulo+y] = t
			} else {
				for u := int64(0); u < a.modulo; u++ {
					t.valeur = v.fin(u)
					points[u*b.modulo+y] = t
				}
			}
		}
	}
	d.travail, d.place = cout, place
	d.largeur = 1 + max(len(strconv.FormatInt(lo, 10)), len(strconv.FormatInt(hi, 10)))
	d.court = !d.variable && lo >= -9 && hi <= 99
	d.points = points
	return true
}
