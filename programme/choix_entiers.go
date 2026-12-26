package programme

import (
	"math"
	"strconv"
	"strings"
)

// Une fonction qui ne fait que choisir entre des valeurs peut être
// analysée intervalle par intervalle. La seule donnée inconnue est
// l'entier de la ligne. Une branche non prouvée annule le plan entier.
type valeurChoix struct {
	x      bool
	n      int64
	champs []valeurChoix
}
type parcoursChoix struct {
	p                  *Programme
	debut, fin         int64
	pas, memoire, pile int
	complexe           bool
}
type reponseChoix struct {
	fin                int64
	texte              string // vide si la réponse est l'entrée
	pas, memoire, pile int
}
type choixEntiers struct {
	lecture     int
	intervalles []reponseChoix
	indices     []uint8
	largeur     int
}

// Les comparaisons à une constante ne peuvent changer qu'au passage
// de cette valeur ou juste après. Isoler aussi la valeur exacte.
func (c *parcoursChoix) borner(k int64) {
	if k > c.debut {
		c.fin = min(c.fin, k-1)
	} else if k == c.debut {
		c.fin = c.debut
	}
}

func (c *parcoursChoix) calcul(f *fonction, base, prof int, args []valeurChoix) (valeurChoix, bool) {
	var zero valeurChoix
	if len(f.types) > 64 || len(f.code) > 96 || len(f.params) != len(args) || prof > 6 {
		return zero, false
	}
	base += len(f.types)
	c.pile = max(c.pile, base)
	var r [64]valeurChoix
	copy(r[:], args)
	for pc := 0; pc < len(f.code); pc++ {
		i := &f.code[pc]
		c.pas++
		if c.pas > 256 || c.memoire > 1<<15 {
			return zero, false
		}
		switch i.pas {
		case vmConst:
			if t := f.types[i.d]; t != "entier" && t != "booléen" {
				return zero, false
			}
			r[i.d] = valeurChoix{n: i.k.n}
		case vmCopie:
			r[i.d] = r[i.a]
		case vmVide:
		case vmMoins:
			if a := r[i.a]; a.x || a.n == math.MinInt64 {
				return zero, false
			}
			r[i.d] = valeurChoix{n: -r[i.a].n}
		case vmListe:
			if len(i.args) == 0 || len(i.args) > 8 || i.temporaire {
				return zero, false
			}
			c.complexe = true
			v := make([]valeurChoix, len(i.args))
			for k, j := range i.args {
				v[k] = r[j]
			}
			c.memoire += 96 + len(v)*40
			r[i.d] = valeurChoix{champs: v}
		case vmChamp:
			if i.b < 0 || i.b >= len(r[i.a].champs) {
				return zero, false
			}
			r[i.d] = r[i.a].champs[i.b]
		case vmAppel:
			if len(i.args) > 8 {
				return zero, false
			}
			c.complexe = true
			var v [8]valeurChoix
			for k, j := range i.args {
				v[k] = r[j]
			}
			x, ok := c.calcul(c.p.fonctions[i.a], base, prof+1, v[:len(i.args)])
			if !ok {
				return zero, false
			}
			r[i.d] = x
		case vmEgal, vmDifferent, vmInferieur, vmSuperieur, vmPetitEgal, vmGrandEgal:
			a, b := r[i.a], r[i.b]
			if a.champs != nil || b.champs != nil {
				return zero, false
			}
			if a.x && !b.x {
				c.borner(b.n)
			}
			if b.x && !a.x {
				c.borner(a.n)
			}
			if a.x {
				a.n = c.debut
			}
			if b.x {
				b.n = c.debut
			}
			v := i.pas == vmEgal && a.n == b.n || i.pas == vmDifferent && a.n != b.n || i.pas == vmInferieur && a.n < b.n || i.pas == vmSuperieur && a.n > b.n || i.pas == vmPetitEgal && a.n <= b.n || i.pas == vmGrandEgal && a.n >= b.n
			r[i.d] = valeurChoix{n: vrai(v).n}
		case vmVrai, vmFaux, vmSaut:
			if i.b <= pc {
				return zero, false
			}
			if i.pas != vmSaut && r[i.a].x {
				return zero, false
			}
			if i.pas == vmSaut || (r[i.a].n != 0) == (i.pas == vmVrai) {
				pc = i.b - 1
			}
		case vmRetour:
			return r[i.a], true
		default:
			return zero, false
		}
	}
	return zero, false
}

func (p *Programme) choisirEntiers(f *fonction) *choixEntiers {
	if len(f.code) < 7 || len(f.code) > 8 || len(f.params) != 0 {
		return nil
	}
	l := preuveLot{p: p, f: f}
	src := l.entree()
	d := &choixEntiers{lecture: l.pc - 1}
	pc, x := l.debut(src)
	appel := l.pas(vmAppel)
	l.exige(len(appel.args) == 1 && appel.args[0] == x)
	l.montrer(l.dest(appel))
	l.fin(pc)
	if !l.terminer() || f.types[appel.d] != "entier" {
		return nil
	}
	g := p.fonctions[appel.a]
	var premier int64
	complexe := false
	travail := 0
	for {
		c := parcoursChoix{p: p, debut: premier, fin: math.MaxInt64}
		valeur, ok := c.calcul(g, 0, 1, []valeurChoix{{x: true}})
		travail += c.pas
		if !ok || travail > 4096 || valeur.champs != nil || len(d.intervalles) >= 64 {
			return nil
		}
		complexe = complexe || c.complexe
		r := reponseChoix{fin: c.fin, pas: c.pas + 5, memoire: c.memoire, pile: c.pile}
		if !valeur.x {
			r.texte = strconv.FormatInt(valeur.n, 10) + "\n"
		}
		d.largeur = max(d.largeur, len(r.texte))
		d.intervalles = append(d.intervalles, r)
		if c.fin == math.MaxInt64 {
			break
		}
		premier = c.fin + 1
	}
	if !complexe {
		return nil
	}
	// Un seuil arbitrairement éloigné ne doit jamais dimensionner l'index.
	if premier <= 4096 {
		d.indices = make([]uint8, premier+1)
		j := 0
		for k := range d.indices {
			for int64(k) > d.intervalles[j].fin {
				j++
			}
			d.indices[k] = uint8(j)
		}
	}
	return d
}
func (d *choixEntiers) executer(m *machine, s string) (ok bool) {
	if len(s) < 256 || len(s) > 1<<20 || m.profondeur != 1 || m.sortie.Len() != 0 {
		return false
	}
	n := 1 + strings.Count(strings.TrimSuffix(s, "\n"), "\n")
	if n > MaxEntrees || n < 128 {
		return false
	}
	// Le repli repart des octets déjà autorisés, sans observer la sortie.
	defer func() {
		if !ok {
			m.sortie.Reset()
		}
	}()
	m.sortie.Grow(min(1<<20, max(len(s), d.largeur*n)))
	cout, place, pile := 3, 96+40*n, 0
	for j := 0; j < n; j++ {
		var x int64
		k := 0
		for ; k < len(s) && k < 18 && s[k]-'0' < 10; k++ {
			x = x*10 + int64(s[k]-'0')
		}
		if k == 0 || k > 1 && s[0] == '0' || k < len(s) && s[k] != '\n' {
			return false
		}
		idx := 0
		if len(d.indices) > 0 {
			idx = int(d.indices[min(x, int64(len(d.indices)-1))])
		} else {
			for x > d.intervalles[idx].fin {
				idx++
			}
		}
		r := &d.intervalles[idx]
		pile = max(pile, r.pile)
		place += r.memoire
		cout += r.pas
		if place > 64<<20-m.res.Memoire || cout > m.op.Budget-m.res.Operations {
			return false
		}
		if r.texte == "" {
			m.sortie.WriteString(s[:k])
			m.sortie.WriteByte('\n')
		} else {
			m.sortie.WriteString(r.texte)
		}
		if m.sortie.Len() > 1<<20 {
			return false
		}
		s = s[min(k+1, len(s)):]
	}
	place += 32 * pile
	if place > 64<<20-m.res.Memoire {
		return false
	}
	m.reserve(place)
	m.facture(cout)
	return true
}
