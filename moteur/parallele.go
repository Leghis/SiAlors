package moteur

import (
	"io"
	"runtime"
	"strings"
	"sync"
	"unicode/utf8"
)

// Les tranches sont indépendantes. La fusion, seule propriétaire du bilan,
// rétablit l'ordre et contrôle les identifiants entre tranches.
const voiesMax = 4
const seuilParallele = 2048

var assistants = make(chan struct{}, voiesMax-1)
var tranches = sync.Pool{New: func() any { return new(tranche) }}

type mention struct {
	id           string
	avant, apres *Decision
}
type tranche struct {
	bits                           [(MaxDossiers + 63) / 64]uint64
	autres                         map[string]struct{}
	totaux                         [maxBranches + 1 + maxLocaux]int
	apercu                         [MaxDetails]mention
	total, changements, n, finBits int
	ok                             bool
}
type planLot struct {
	equivalences        [64]uint64
	table               bool
	s1, s2              *planScalaire
	colonnes            []colonne
	x, y                liaison
	id, largeur, limite int
	etapes, prefixe     int
	serie               suffixeID
}

func (t *tranche) rendre() {
	clear(t.apercu[:t.n])
	clear(t.bits[:t.finBits])
	t.finBits = 0
	clear(t.totaux[:])
	if len(t.autres) > 8192 {
		t.autres = nil
	} else {
		clear(t.autres)
	}
	t.total, t.changements, t.n, t.ok = 0, 0, 0, false
	tranches.Put(t)
}
func (t *tranche) retenir(id string, n int, compact bool) bool {
	if compact {
		i, masque := n>>6, uint64(1)<<(n&63)
		if t.bits[i]&masque != 0 {
			return false
		}
		t.bits[i] |= masque
		t.finBits = max(t.finBits, i+1)
		return true
	}
	if len(id) > 128 || id == "" || !valide(id) {
		return false
	}
	if t.autres == nil {
		t.autres = make(map[string]struct{})
	}
	avant := len(t.autres)
	t.autres[id] = struct{}{}
	return len(t.autres) > avant
}
func (t *tranche) fusionner(u *tranche) bool {
	t.finBits = max(t.finBits, u.finBits)
	for i, b := range u.bits[:u.finBits] {
		if b == 0 {
			continue
		}
		if t.bits[i]&b != 0 {
			return false
		}
		t.bits[i] |= b
	}
	for id := range u.autres {
		if !t.retenir(id, 0, false) {
			return false
		}
	}
	for i, n := range u.totaux {
		t.totaux[i] += n
	}
	t.total += u.total
	t.changements += u.changements
	return true
}
func (t *tranche) traiter(p *planLot, source string) {
	// Les colonnes scalaires n’acceptent que des nombres ASCII et des
	// littéraux déjà validés. Pour les autres, valider la tranche entière.
	if p.colonnes == nil && (strings.IndexByte(source, '"') >= 0 || !utf8.ValidString(source)) {
		return
	}
	a, b := p.x.p, p.y.p
	ctx := contexte(b.calculs || a != nil && a.calculs)
	if ctx != nil {
		ctx.lot = true
		defer ctx.liberer()
	}
	v := zones.Get().(*zone)
	defer func() { clear(v[:]); zones.Put(v) }()
	r := lecteurCSV{reste: source, largeur: p.largeur}
	for {
		var e error
		var cle string
		if p.colonnes != nil {
			if len(r.reste) == 0 {
				t.ok = true
				return
			}
			taille, n, id := p.scalaires(r.reste, v[:])
			if taille == 0 {
				return
			}
			i, bit := n>>6, uint64(1)<<(n&63)
			if t.bits[i]&bit != 0 {
				return
			}
			t.bits[i] |= bit
			t.finBits = max(t.finBits, i+1)
			cle = id
			r.reste = r.reste[taille:]
			if ctx != nil {
				ctx.utilisees = 0
			}
		} else {
			row, e := r.lire()
			if e != nil {
				t.ok = e == io.EOF
				return
			}
			cle = row[p.id]
			if cle == "" {
				return
			}
			if cle[0] <= ' ' || cle[0] >= 128 || cle[len(cle)-1] <= ' ' || cle[len(cle)-1] >= 128 {
				if !valide(cle) {
					return
				}
				cle = strings.TrimSpace(cle)
			}
			var n int
			var compact bool
			if p.serie.largeur > 0 {
				n, compact = p.serie.indice(cle)
			} else {
				n, compact = petitID(cle)
			}
			if !t.retenir(cle, n, compact) {
				return
			}
			if ctx != nil {
				ctx.utilisees = 0
			}
			if p.y.decoder(ctx, row, v[:]) != nil {
				return
			}
		}
		var i int
		if p.s2 != nil {
			i = p.s2.choisir(v[:], 0, len(b.champs))
			if i < 0 {
				return
			}
		} else if len(b.directs) > 0 {
			i = b.apresPrefixe(v[:], 0, 0)
		} else {
			i, e = b.choisir(ctx, v[:])
			if e != nil {
				return
			}
		}
		t.total++
		t.totaux[i]++
		j := 0
		if a != nil {
			if p.s1 != nil {
				j = p.s1.choisir(v[:], p.etapes, len(a.champs))
				if j < 0 {
					return
				}
			} else if p.prefixe > 0 {
				j = a.apresPrefixe(v[:], p.prefixe, i)
			} else {
				j, e = a.comparerEtapes(ctx, v[:], p.etapes, b, i)
				if e != nil {
					return
				}
			}
			if p.table {
				if p.equivalences[j]&(uint64(1)<<i) != 0 {
					continue
				}
			} else if a.decision(j).Identique(*b.decision(i)) {
				continue
			}
			t.changements++
		}
		if t.n < p.limite {
			var avant *Decision
			if a != nil {
				avant = a.decision(j)
			}
			t.apercu[t.n] = mention{cle, avant, b.decision(i)}
			t.n++
		}
	}
}

// En cas d'anomalie le chemin séquentiel établit le premier diagnostic
// exact, sans donner de résultat partiel. Le budget prévoit les deux lectures.
// Aucun texte ni résultat de dossier ne survit dans le pool.
func (p *planLot) distribuer(src string, nb, coutMax int) *Bilan {
	n := min(voiesMax, runtime.GOMAXPROCS(0))
	if nb >= 0 {
		n = min(n, nb/512)
	}
	if nb > MaxDossiers && nb == MaxDossiers+1 && strings.HasSuffix(src, "\n") {
		nb--
	}
	if n < 1 || nb > MaxDossiers || nb > coutMax/2 {
		return nil
	}
	// Même convention d'identifiants sur tout le fichier.
	debut := lecteurCSV{reste: src, largeur: p.largeur}
	ligne, e := debut.lire()
	if e != nil {
		return nil
	}
	if k := ligne[p.id]; len(k) > 5 {
		p.serie = serieInitiale(strings.TrimSpace(k))
	}
	p.colonnes = colonnes(p.y, p.id)
	p.lierDecisions()
	if p.colonnes != nil {
		p.s1, p.s2 = p.x.p.planScalaire(), p.y.p.planScalaire()
	}
	var morceaux [voiesMax]string
	reste := src
	for i := 0; i < n-1; i++ {
		milieu := len(reste) / (n - i)
		fin := strings.IndexByte(reste[milieu:], '\n')
		if fin < 0 {
			return nil
		}
		fin += milieu + 1
		morceaux[i], reste = reste[:fin], reste[fin:]
	}
	morceaux[n-1] = reste
	// La moitié du budget reste réservée au diagnostic séquentiel.
	// Un enregistrement accepté contient au minimum un identifiant,
	// les délimiteurs et, en mode scalaire, une valeur par colonne.
	quota := min(MaxDossiers, coutMax/2) / n
	minimum := p.largeur + 1
	if p.colonnes != nil {
		minimum += len(p.colonnes)
		if p.serie.largeur > 0 {
			minimum += p.serie.largeur - 1
		}
		if strings.Contains(p.serie.prefixe, "\"") {
			return nil
		}
	}
	return p.repartir(n, func(i int, t *tranche) {
		bloc := morceaux[i]
		if nb < 0 && (len(bloc)+1)/minimum > quota {
			compte := strings.Count(bloc, "\n")
			if !strings.HasSuffix(bloc, "\n") {
				compte++
			}
			if compte > quota {
				return
			}
		}
		t.traiter(p, bloc)
	})
}
func (p *planLot) repartir(n int, traiter func(int, *tranche)) *Bilan {
	// En cas de concurrence, conserver les mêmes tranches et les
	// distribuer entre les seuls participants disponibles. Le demandeur
	// en traite toujours au moins une, même si tous les assistants sont pris.
	disponibles := 1
reservation:
	for disponibles < n {
		select {
		case assistants <- struct{}{}:
			disponibles++
		default:
			break reservation
		}
	}
	var lot [voiesMax]*tranche
	var g sync.WaitGroup
	faire := func(k int) {
		for i := k; i < n; i += disponibles {
			t := tranches.Get().(*tranche)
			lot[i] = t
			traiter(i, t)
		}
	}
	for k := 1; k < disponibles; k++ {
		g.Go(func() { defer func() { <-assistants }(); faire(k) })
	}
	faire(0)
	g.Wait()
	defer func() {
		for i := range n {
			lot[i].rendre()
		}
	}()
	t := lot[0]
	for i := range n {
		if !lot[i].ok || i != 0 && !t.fusionner(lot[i]) {
			return nil
		}
	}
	if t.total == 0 {
		return nil
	}
	k := t.total
	if p.x.p != nil {
		k = t.changements
	}
	out := &Bilan{Total: t.total, Changements: t.changements, Decisions: map[string]int{}, Details: make([]Detail, 0, min(k, p.limite)), Tronque: k > p.limite}
	var details apercu
	for i := range n {
		for _, d := range lot[i].apercu[:lot[i].n] {
			if len(out.Details) == p.limite {
				break
			}
			details.ajouter(out, d.id, d.avant, d.apres, p.limite, k)
		}
	}
	conclure(out, p.y.p, &t.totaux)
	return out
}

// Une tentative sans guillemets. Chacune des tranches doit prouver la
// validité de ses données. Le moindre doute renvoie au lecteur complet.
func tentativeLot(a, b *Programme, src string, limite, lignes int) *Bilan {
	if len(src) > MaxCSV || strings.HasPrefix(src, "\ufeff") {
		return nil
	}
	r := lecteurCSV{reste: src}
	h, err := r.lire()
	if err != nil || len(h) < 2 || strings.IndexByte(src[:len(src)-len(r.reste)], '"') >= 0 {
		return nil
	}
	id := -1
	for i, c := range h {
		if c == "id" {
			id = i
		}
	}
	if id < 0 {
		return nil
	}
	// lier vérifie la largeur et la présence de chaque nom unique du schéma.
	y, e := lier(b, h)
	if e != nil {
		return nil
	}
	p := planLot{y: y, id: id, largeur: len(h), limite: limite}
	cout := b.cout
	if a != nil {
		p.x, e = lier(a, h)
		if e != nil || !p.x.compatible(y) {
			return nil
		}
		p.prefixe = prefixeCommun(a, b)
		p.etapes = locauxCommuns(a, b)
		cout += a.cout
	}
	return p.distribuer(r.reste, lignes, maxCoutLot/max(1, cout))
}

// Les étiquettes et les droits sont constants pour la durée d'un lot.
// Une ligne de cette table désigne toutes les sorties équivalentes après
// le changement. Les deux programmes sont évalués, même en cas d’égalité.
func (p *planLot) lierDecisions() {
	a, b := p.x.p, p.y.p
	if a == nil {
		return
	}
	nombre := func(q *Programme) int {
		n := len(q.branches) + 1
		if q.flux != nil {
			n += len(q.flux.arrets)
		}
		return n
	}
	na, nb := nombre(a), nombre(b)
	if na > 64 || nb > 64 {
		return
	}
	p.table = true
	for i := range na {
		v := a.decision(i)
		for j := range nb {
			if v.Identique(*b.decision(j)) {
				p.equivalences[i] |= 1 << j
			}
		}
	}
}

// Les identifiants d'un lot préparé ont déjà été vérifiés. Les autorisations
// et les décisions sont liées à nouveau pour chaque paire de programmes.
func (j *LotPrepare) rejouerNombres(a, b *Programme) *Bilan {
	n := min(voiesMax, runtime.GOMAXPROCS(0), len(j.ids)/1024)
	if n < 2 {
		return nil
	}
	p := planLot{x: liaison{p: a}, y: liaison{p: b}, limite: MaxDetails}
	if a != nil {
		p.prefixe = prefixeCommun(a, b)
		p.lierDecisions()
	}
	largeur := len(j.champs)
	return p.repartir(n, func(i int, t *tranche) {
		debut, fin := i*len(j.ids)/n, (i+1)*len(j.ids)/n
		for k := debut; k < fin; k++ {
			v := j.nombres[k*largeur : (k+1)*largeur]
			idx := b.surNombres(v, 0)
			t.totaux[idx]++
			var avant *Decision
			if a != nil {
				prec := idx
				if idx >= p.prefixe {
					prec = a.surNombres(v, p.prefixe)
				}
				if p.table {
					if p.equivalences[prec]&(uint64(1)<<idx) != 0 {
						continue
					}
				} else if a.decision(prec).Identique(*b.decision(idx)) {
					continue
				}
				avant = a.decision(prec)
				t.changements++
			}
			if t.n < MaxDetails {
				t.apercu[t.n] = mention{j.ids[k], avant, b.decision(idx)}
				t.n++
			}
		}
		t.ok = true
		t.total = fin - debut
	})
}
