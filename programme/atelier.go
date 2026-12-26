package programme

import (
	"strings"
	"sync/atomic"
)

// Les objets du traducteur sont éphémères. Ils ne quittent jamais la
// machine et n'acceptent aucun partage avec une tâche asynchrone.
type pageTravail struct {
	objets  [128]objet
	valeurs [448]valeur
	nb, pos int
}
type atelier struct {
	pile   []valeur
	pages  []*pageTravail
	actif  int
	essais [128]essaiTexte
}

type depot struct{ libre atomic.Pointer[atelier] }

// Chaque tranche a une capacité exacte. Un ajout ou une copie ne
// peuvent jamais écraser l'objet voisin.
func (p *pageTravail) prendre(n int) *objet {
	if p == nil || p.nb >= len(p.objets) || p.pos+n > len(p.valeurs) {
		return nil
	}
	v := &p.objets[p.nb]
	v.seq = p.valeurs[p.pos : p.pos+n : p.pos+n]
	p.pos += n
	p.nb++
	return v
}
func (a *atelier) objet(n int) *objet {
	for {
		if a.actif >= 48 {
			return &objet{seq: make([]valeur, n)}
		}
		if a.actif == len(a.pages) {
			a.pages = append(a.pages, new(pageTravail))
		}
		p := a.pages[a.actif]
		if v := p.prendre(n); v != nil {
			return v
		}
		a.actif++
	}
}
func (m *machine) rendre() {
	a := m.travail
	if cap(m.pile) > 8192 {
		return
	}
	clear(m.pile)
	a.pile = m.pile[:0]
	if len(a.pages) > 48 {
		return
	}
	a.nettoyer()
	m.p.travail.libre.CompareAndSwap(nil, a)
}
func (a *atelier) nettoyer() {
	for _, p := range a.pages {
		clear(p.objets[:p.nb])
		clear(p.valeurs[:p.pos])
		p.nb, p.pos = 0, 0
	}
	clear(a.essais[:])
	a.actif = 0
}

// Construire un petit index pour les groupes littéraux uniquement.
// L'égalité du texte est revérifiée même si le registre a été réaffecté.
func (p *Programme) preparerLecture() {
	if !p.EstCompilateur() {
		return
	}
	restants := 8192
	for _, f := range p.fonctions {
		f.predicat = predicatPur(f)
		var litteraux [1024]string
		for j := range f.code {
			i := &f.code[j]
			if i.pas == vmConst && f.types[i.d] == "texte" {
				litteraux[i.d] = i.k.s
			}
			if i.pas == vmParallele || i.pas == vmEffet {
				return
			}
			if i.pas == vmConst && j+2 < len(f.code) && f.types[i.d] == "texte" && len(i.k.s) < 16 {
				test := f.code[j+1]
				if (test.pas == vmEgal || test.pas == vmDifferent) && test.b == i.d {
					n, reg := 2, test.d
					if t := f.code[j+2]; t.pas == vmCopie && t.a == reg {
						n++
						reg = t.d
					}
					if j+n < len(f.code) {
						if t := f.code[j+n]; (t.pas == vmFaux || t.pas == vmVrai) && t.a == reg {
							i.b = n
						}
					}
				}
			}
			if i.pas != vmGroupe || j < 1 {
				continue
			}
			texte := litteraux[i.args[1]]
			if len(texte) == 0 || len(texte) > 2048 || len(texte) > restants {
				continue
			}
			restants -= len(texte)
			v := &objet{nom: texte, groupes: make(map[string]int64)}
			k := int64(1)
			for liste := range strings.SplitSeq(texte, "|") {
				for mot := range strings.SplitSeq(liste, " ") {
					if len(mot) > 0 && v.groupes[mot] == 0 {
						v.groupes[mot] = k
					}
				}
				k++
			}
			i.k.p = v
		}
	}
	p.travail = new(depot)
}

// Ce cache local, borné et vidé à chaque traduction, ne s'applique
// qu'à un prédicat total sur des valeurs scalaires, sans appel ni effet.
type essaiTexte struct {
	mot                   string
	id, operations, place int
	resultat              int64
}

func predicatPur(f *fonction) bool {
	if f.sortie != "booléen" || len(f.params) != 1 || f.params[0].t != "texte" || len(f.code) > 64 {
		return false
	}
	for pc, i := range f.code {
		switch i.pas {
		case vmConst, vmVide, vmCopie, vmNon, vmRetour, vmDebutDans, vmInitiale, vmGroupe, vmEgal, vmDifferent, vmInferieur, vmSuperieur, vmPetitEgal, vmGrandEgal, vmContient:
		case vmVrai, vmFaux, vmSaut:
			if i.b <= pc {
				return false
			}
		case vmOutil:
			if i.k.s != "taille" && i.k.s != "textes.encoder" {
				return false
			}
		default:
			return false
		}
	}
	return true
}
func (m *machine) testerMot(id int, r []valeur, fin int, args []int) valeur {
	mot := r[args[0]].s
	if len(mot) == 0 || len(mot) > 80 || m.profondeur >= 64 || fin+len(m.p.fonctions[id].types) > len(m.pile) {
		return m.appel(id, r, fin, args...)
	}
	index := (len(mot)*31 + int(mot[0])*11 + int(mot[len(mot)-1])) & 127
	e := &m.travail.essais[index]
	if mot == e.mot && e.id == id && e.operations <= m.op.Budget-m.res.Operations && e.place <= 64<<20-m.res.Memoire {
		m.res.Operations += e.operations
		m.res.Memoire += e.place
		return valeur{n: e.resultat}
	}
	avant := m.res
	v := m.appel(id, r, fin, args...)
	*e = essaiTexte{mot, id, m.res.Operations - avant.Operations, m.res.Memoire - avant.Memoire, v.n}
	return v
}
