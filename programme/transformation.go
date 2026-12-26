package programme

import (
	"encoding/binary"
	"strings"
)

// Une transformation pure directement consommée peut éviter de construire
// une seconde liste. Vérifier les registres et toutes les instructions du
// parcours. Aucun privilège ni traitement spécial n'est lié à un nom.
type transformation struct {
	lecture, cible int
	booleen        bool
	reponses       []uint64
}

func (d *domaineFini) lecture() int {
	if t := d.transfert; t != nil {
		return t.lecture
	}
	return d.pc - 3
}
func parcoursSimple(f *fonction) bool {
	c := f.code
	return len(f.params) == 2 && len(f.types) == 8 && len(c) == 9 &&
		c[0].pas == vmListe && c[0].d == 2 && len(c[0].args) == 0 &&
		c[1].pas == vmCopie && c[1].a == 2 && c[1].d == 3 &&
		c[2].pas == vmCopie && c[2].a == 0 && c[2].d == 4 &&
		c[3].pas == vmConst && c[3].k.n == 0 && c[3].d == 5 &&
		c[4].pas == vmSuivant && c[4].a == 4 && c[4].b == 8 && c[4].d == 6 &&
		len(c[4].args) == 1 && c[4].args[0] == 5 && c[4].k.n == 0 &&
		c[5].pas == vmIndirect && c[5].a == 1 && c[5].d == 7 && len(c[5].args) == 1 && c[5].args[0] == 6 &&
		c[6].pas == vmAjouter && c[6].a == 7 && c[6].d == 3 &&
		c[7].pas == vmSaut && c[7].b == 4 && c[8].pas == vmRetour && c[8].a == 3
}
func (p *Programme) transformation(f *fonction) *domaineFini {
	n := len(f.code) - 8
	// SIA2 conserve le littéral du fichier dans un registre.
	if n < 0 || n > 1 || n == 1 && f.code[0].pas != vmConst {
		return nil
	}
	c := f.code[n:]
	if c[0].pas != vmAcces || c[0].k.s != "fichiers.entiers" ||
		c[1].pas != vmConst || !est(f.types[c[1].d], "fonction") ||
		c[2].pas != vmAppel || len(c[2].args) != 2 || c[2].args[0] != c[0].d || c[2].args[1] != c[1].d ||
		c[3].pas != vmCopie || c[3].a != c[2].d ||
		c[4].pas != vmConst || c[4].k.n != 0 ||
		c[5].pas != vmSuivant || c[5].a != c[3].d || c[5].b != len(f.code) || len(c[5].args) != 1 || c[5].args[0] != c[4].d ||
		c[6].pas != vmAfficher || c[6].a != c[5].d ||
		c[7].pas != vmSaut || c[7].b != n+5 || !parcoursSimple(p.fonctions[c[2].a]) {
		return nil
	}
	id := int(c[1].k.n)
	if id < 0 || id >= len(p.fonctions) {
		return nil
	}
	g := p.fonctions[id]
	if len(g.params) != 1 || g.params[0].t != "entier" || g.sortie != f.types[c[5].d] || len(g.code) > 96 || len(g.types) > 128 {
		return nil
	}
	for _, t := range g.types {
		if t != "entier" && t != "booléen" {
			return nil
		}
	}
	for j, i := range g.code {
		switch i.pas {
		case vmSaut, vmVrai, vmFaux:
			if i.b <= j {
				return nil
			}
		case vmRetour, vmVide, vmConst, vmCopie, vmCalcul, vmMoins, vmNon, vmEgal, vmDifferent, vmInferieur, vmSuperieur, vmPetitEgal, vmGrandEgal:
		default:
			return nil
		}
	}
	return &domaineFini{fichier: true, variable: true, facteurMax: 1, fin: 1, supplement: len(g.types),
		transfert: &transformation{lecture: n, cible: id, booleen: g.sortie == "booléen"}}
}

func (d *domaineFini) preparerTransfert(p *Programme) {
	// Réutiliser la démonstration par intervalles du parcours direct.
	// Cette séquence sert uniquement à l'analyse, jamais à l'exécution.
	g := p.fonctions[d.transfert.cible]
	f := fonction{types: []string{"entier", g.sortie}, code: []instruction{
		{pas: vmSuivant, d: 0, b: 4},
		{pas: vmAppel, d: 1, a: d.transfert.cible, args: []int{0}},
		{pas: vmAfficher, a: 1},
		{pas: vmSaut},
	}}
	d.decouper(p, &f)
	// Le parcours direct facture l'appel, les deux pas de boucle et
	// l'affichage. Ajouter l'insertion et les deux pas de l'autre boucle.
	for i := range d.segments {
		d.segments[i].operations += 3
	}
	d.travail += 3
	if d.transfert.booleen {
		d.largeur = 5
		// Les deux réponses ont la même largeur. Associer le mot et
		// son coût à chaque classe vérifiée pour un seul accès par ligne.
		d.transfert.reponses = make([]uint64, len(d.indexZone))
		for j, id := range d.indexZone {
			z := d.segments[id]
			if z.pente != 0 || z.valeur < 0 || z.valeur > 1 {
				d.indexZone = nil
				return
			}
			mot := "faux"
			if z.valeur == 1 {
				mot = "vrai"
			}
			d.transfert.reponses[j] = uint64(binary.LittleEndian.Uint32([]byte(mot))) | uint64('\n')<<32 | uint64(z.operations)<<40
		}
	}
}

// La sortie n'est publiée qu'une fois le fichier entier validé.
// En cas de doute, la voie générale repart de la même chaîne, sans
// deuxième appel à l'hôte ni double facturation.
func (d *domaineFini) transformer(m *machine, s string) (ok bool) {
	if len(s) < 512 || m.profondeur != 1 || m.sortie.Len() != 0 {
		return false
	}
	d.une.Do(func() { d.preparerTransfert(m.p) })
	if len(d.indexZone) == 0 {
		return false
	}
	n := strings.Count(strings.TrimSuffix(s, "\n"), "\n") + 1
	if n < 256 || n > MaxEntrees {
		return false
	}
	// Coût des deux listes, première copie modifiable et deux cadres.
	place := (8+d.supplement)*32 + 3*96 + 112*n
	// 2 instructions dans le programme puis 6 dans appliquer et 3 dans
	// le parcours d'affichage. Ajouter la lecture des n entiers.
	cout := 11 + n
	if n*d.travail+cout > m.op.Budget-m.res.Operations || place > 64<<20-m.res.Memoire || n*d.largeur > 1<<20 {
		return false
	}
	defer func() {
		if !ok {
			m.sortie.Reset()
		}
	}()
	table := d.indexZone
	zones := d.segments
	dernier := int64(len(table) - 1)
	mots := d.transfert.reponses
	m.sortie.Grow(n * min(5, d.largeur))
	var tampon [4096]byte
	sortie := tampon[:0]
	for j := 0; j < n; j++ {
		var x int64
		// Une ligne terminée de deux à quatre chiffres se décode sans
		// reboucler pour chaque chiffre. Tous les octets sont contrôlés.
		switch {
		case len(s) >= 3 && s[2] == '\n' && s[0]-'0' < 10 && s[1]-'0' < 10:
			x = int64(s[0]-'0')*10 + int64(s[1]-'0')
			s = s[3:]
		case len(s) >= 4 && s[3] == '\n' && s[0]-'0' < 10 && s[1]-'0' < 10 && s[2]-'0' < 10:
			x = int64(s[0]-'0')*100 + int64(s[1]-'0')*10 + int64(s[2]-'0')
			s = s[4:]
		case len(s) >= 5 && s[4] == '\n' && s[0]-'0' < 10 && s[1]-'0' < 10 && s[2]-'0' < 10 && s[3]-'0' < 10:
			x = int64(s[0]-'0')*1000 + int64(s[1]-'0')*100 + int64(s[2]-'0')*10 + int64(s[3]-'0')
			s = s[5:]
		default:
			k := 0
			for k < len(s) && k < 8 && s[k] >= '0' && s[k] <= '9' {
				x = x*10 + int64(s[k]-'0')
				k++
			}
			if k == 0 || k < len(s) && s[k] != '\n' {
				return false
			}
			s = s[min(k+1, len(s)):]
		}
		if len(mots) > 0 {
			if len(sortie) > len(tampon)-8 {
				m.sortie.Write(sortie)
				sortie = tampon[:0]
			}
			mot := mots[min(x, dernier)]
			cout += int(mot >> 40)
			pos := len(sortie)
			// Les trois octets de coût ne font jamais partie du texte.
			binary.LittleEndian.PutUint64(tampon[pos:], mot)
			sortie = tampon[:pos+5]
			continue
		}
		z := zones[table[min(x, dernier)]]
		cout += int(z.operations)
		v := z.valeur + int64(z.pente)*x
		if len(sortie) > len(tampon)-22 {
			m.sortie.Write(sortie)
			sortie = tampon[:0]
		}
		if v >= 0 && v < 10 {
			sortie = append(sortie, byte(v)+'0', '\n')
		} else {
			sortie = append(ajouterDecimal(sortie, v), '\n')
		}
	}
	m.sortie.Write(sortie)
	m.reserve(place)
	m.facture(cout)
	return true
}
