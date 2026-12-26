package programme

import (
	"encoding/binary"
	"fmt"
	"strconv"
	"strings"
	"sync"
)

// Un entier décimal signé par ligne. L'accès, la limite de fichier et la
// vérification UTF-8 ont été contrôlés avant d'entrer dans ce décodeur.
func (m *machine) entiersLus(s string, direct bool) valeur {
	if len(s) == 0 {
		return valeur{p: m.objet(0, false)}
	}
	s = strings.TrimSuffix(s, "\n")
	n := 1 + strings.Count(s, "\n")
	limite(n)
	m.facture(n)
	var p *objet
	var col *colonneTemporaire
	if direct && n >= 512 && n <= maxColonne {
		m.reserve(96 + 40*n)
		p = &objet{}
		col = m.colonne
		if col == nil {
			col = colonnes.Get().(*colonneTemporaire)
			m.colonne = col
		}
		col.source, col.n, col.min, col.max = p, n, 0, 0
		col.utilise = max(col.utilise, n)
	} else {
		p = m.objet(n, false)
	}
	for j := 0; j < n; j++ {
		if j&255 == 0 && m.op.Contexte != nil && m.op.Contexte.Err() != nil {
			panic("tâche annulée")
		}
		// Au plus dix-huit chiffres positifs tiennent toujours dans int64.
		// L'analyseur standard traite les signes et les valeurs extrêmes.
		k := 0
		var x int64
		for k < 18 && k < len(s) && s[k] >= '0' && s[k] <= '9' {
			x = x*10 + int64(s[k]-'0')
			k++
		}
		if k > 0 && (k == len(s) || s[k] == '\n') {
			if col != nil {
				col.placer(j, x)
			} else {
				p.seq[j].n = x
			}
			s = s[min(k+1, len(s)):]
			continue
		}
		ligne, reste, _ := strings.Cut(s, "\n")
		s = reste
		ligne = strings.TrimSuffix(ligne, "\r")
		if len(ligne) == 0 || len(ligne) > 20 {
			panic(fmt.Sprintf("entier invalide à la ligne %d", j+1))
		}
		v, e := strconv.ParseInt(ligne, 10, 64)
		if e != nil {
			panic(fmt.Sprintf("entier invalide à la ligne %d", j+1))
		}
		if col != nil {
			col.placer(j, v)
		} else {
			p.seq[j].n = v
		}
	}
	return valeur{p: p}
}

type zoneEntiere struct {
	fin int64
	pointFini
}

// Le signe d'une différence affine ne peut changer qu'à sa racine.
// Une égalité entière est isolée si la comparaison l'exige.
func (z *projection) croise(a, b lineaire) bool {
	if signe(a.b, b.b) == signe(a.fin(z.borne), b.fin(z.borne)) {
		return false
	}
	z.divise = true
	z.coupe = min(z.borne-1, (b.b-a.b)/(a.k-b.k))
	return true
}

// Chaque zone contient une formule prouvée, indépendante du fichier lu.
// Si une seule plage échoue, aucune formule n'est publiée.
func (d *domaineFini) decouper(p *Programme, f *fonction) {
	defer func() {
		if r := recover(); r != nil {
			if _, ok := r.(string); !ok {
				panic(r)
			}
		}
	}()
	it := f.code[d.pc]
	seq := f.code[d.pc+1 : it.b-1]
	z := projection{d: d, p: p, axes: [3]int{-1, -1, -1}, vm: machine{op: Options{Budget: 4096}}}
	reg := make([]lineaire, len(f.types)+d.supplement)
	zones := make([]zoneEntiere, 0, 8)
	var debut, lo, hi int64
	essais, travail, place := 0, 0, 0
	limite := d.maximumVariable()
	for debut <= limite {
		fin := limite
		for {
			essais++
			if essais > 160 || len(zones) >= 64 || fin < debut {
				return
			}
			clear(reg)
			reg[it.d] = lineaire{k: 1, b: debut}
			z.borne, z.divise, z.libres = fin-debut, false, 0
			z.vm.res = Rapport{}
			_, ok := z.lire(f, seq[:d.fin], reg[:len(f.types)], true)
			travail += z.vm.res.Operations + 6
			place += z.vm.res.Memoire
			if travail > 800000 || place > 12<<20 || z.vm.res.Memoire > 64<<10 {
				return
			}
			if !ok {
				if !z.divise || z.coupe < 0 || z.coupe >= z.borne {
					return
				}
				fin = debut + z.coupe
				continue
			}
			v := reg[seq[d.fin].a]
			z.vm.facture(3)
			if d.branche {
				if v.k != 0 {
					return
				}
				if v.b == 0 {
					v.b = seq[d.fin+4].k.n
					z.vm.facture(2)
				} else {
					v.b = seq[d.fin+1].k.n
					z.vm.facture(3)
				}
			}
			if v.k < -32768 || v.k > 32767 || !v.valide() {
				return
			}
			lo = min(lo, v.b, v.fin(z.borne))
			hi = max(hi, v.b, v.fin(z.borne))
			d.travail = max(d.travail, z.vm.res.Operations)
			d.place = max(d.place, z.vm.res.Memoire)
			t := pointFini{valeur: v.b - v.k*debut, pente: int16(v.k), operations: uint16(z.vm.res.Operations), memoire: uint32(z.vm.res.Memoire)}
			if n := len(zones); n > 0 && zones[n-1].pointFini == t {
				zones[n-1].fin = fin
			} else {
				zones = append(zones, zoneEntiere{fin, t})
			}
			debut = fin + 1
			break
		}
	}
	d.court = lo >= -9 && hi <= 99
	d.largeur = 1 + max(len(strconv.FormatInt(lo, 10)), len(strconv.FormatInt(hi, 10)))
	d.segments = zones
	if d.fichier {
		// Au-delà du dernier seuil toutes les entrées ont la même formule.
		dernier := int64(0)
		if len(zones) > 1 {
			dernier = zones[len(zones)-2].fin + 1
		}
		if dernier < 4096 {
			d.indexZone = make([]byte, dernier+1)
			j := 0
			for k := range d.indexZone {
				if int64(k) > zones[j].fin {
					j++
				}
				d.indexZone[k] = byte(j)
			}
		}
	}
}

func (d *domaineFini) parcourir(m *machine, src *objet, n, place int) {
	if col := m.colonne; col != nil && col.source == src {
		d.colonneChiffres(m, col, place)
		return
	}
	cout := 0
	var tampon [4096]byte
	sortie := tampon[:0]
	for j := 0; j < n; j++ {
		indice := src.debut + int64(j)
		if !src.plage {
			indice = src.seq[j].n
		}
		z := d.segments
		for len(z) > 4 {
			milieu := len(z) / 2
			if indice > z[milieu-1].fin {
				z = z[milieu:]
			} else {
				z = z[:milieu]
			}
		}
		for indice > z[0].fin {
			z = z[1:]
		}
		t := z[0]
		cout += int(t.operations)
		place += int(t.memoire)
		v := t.valeur + indice*int64(t.pente)
		if len(sortie) > len(tampon)-22 {
			m.sortie.Write(sortie)
			sortie = tampon[:0]
		}
		if d.court {
			code := petitsEntiers[v+9]
			binary.LittleEndian.PutUint32(tampon[len(sortie):], code)
			taille := 2
			if code>>16 != 0 {
				taille++
			}
			sortie = tampon[:len(sortie)+taille]
		} else {
			sortie = append(strconv.AppendInt(sortie, v, 10), '\n')
		}
	}
	m.sortie.Write(sortie)
	m.reserve(place)
	m.facture(cout)
}

// Chaque machine garde au plus un tampon sans pointeurs d'utilisateur.
// Le coût annoncé à la VM reste celui de la liste complète de valeurs.
const maxColonne = 16384

type colonneTemporaire struct {
	source     *objet
	n, utilise int
	min, max   int64
	valeurs    [maxColonne]int64
}

var colonnes = sync.Pool{New: func() any { return new(colonneTemporaire) }}

func (c *colonneTemporaire) placer(i int, x int64) {
	c.valeurs[i] = x
	c.min = min(c.min, x)
	c.max = max(c.max, x)
}
func (m *machine) nettoyerColonne() {
	if c := m.colonne; c != nil {
		clear(c.valeurs[:c.utilise])
		c.min, c.max, c.n, c.utilise, c.source = 0, 0, 0, 0, nil
		m.colonne = nil
		colonnes.Put(c)
	}
}
func (d *domaineFini) largeurFichier(maximum int64) int {
	if d.court {
		return d.largeur
	}
	var debut, lo, hi int64
	for _, t := range d.segments {
		fin := min(t.fin, maximum)
		x, y := t.valeur+debut*int64(t.pente), t.valeur+fin*int64(t.pente)
		lo = min(lo, x, y)
		hi = max(hi, x, y)
		if fin == maximum {
			break
		}
		debut = fin + 1
	}
	return 1 + max(len(strconv.FormatInt(lo, 10)), len(strconv.FormatInt(hi, 10)))
}

// Les quatre chiffres à droite sont toujours présents, zéros compris.
// L'index de cette table ne dépend que du reste modulo 10 000.
var quatreChiffres = func() (r [10000]uint32) {
	for i := range r {
		r[i] = 0x30303030 + uint32(i/1000) + uint32(i/100%10)<<8 + uint32(i/10%10)<<16 + uint32(i%10)<<24
	}
	return
}()

func ajouterDecimal(b []byte, v int64) []byte {
	if v < 10000 || v >= 100000000 || cap(b)-len(b) < 8 {
		return strconv.AppendInt(b, v, 10)
	}
	gauche, droite := v/10000, v%10000
	largeur := 4
	if gauche < 100 {
		largeur = 2
		if gauche < 10 {
			largeur = 1
		}
	} else if gauche < 1000 {
		largeur = 3
	}
	n := len(b)
	b = b[:n+largeur+4]
	binary.LittleEndian.PutUint32(b[n:], quatreChiffres[gauche]>>uint(8*(4-largeur)))
	binary.LittleEndian.PutUint32(b[n+largeur:], quatreChiffres[droite])
	return b
}
func (d *domaineFini) colonneChiffres(m *machine, c *colonneTemporaire, place int) {
	cout := 0
	var tampon [4096]byte
	sortie := tampon[:0]
	dernier := int64(len(d.indexZone) - 1)
	for _, x := range c.valeurs[:c.n] {
		t := d.segments[d.indexZone[min(x, dernier)]]
		cout += int(t.operations)
		place += int(t.memoire)
		v := t.valeur + int64(t.pente)*x
		if len(sortie) > len(tampon)-22 {
			m.sortie.Write(sortie)
			sortie = tampon[:0]
		}
		if d.largeur == 2 {
			sortie = append(sortie, byte(v)+'0', '\n')
		} else {
			sortie = append(ajouterDecimal(sortie, v), '\n')
		}
	}
	m.sortie.Write(sortie)
	m.reserve(place)
	m.facture(cout)
}
