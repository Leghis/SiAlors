package moteur

import (
	"fmt"
	"io"
	"strings"
)

const (
	MaxCSV      = 8 << 20
	MaxDossiers = 100000
	MaxDetails  = 200
)

type Detail struct {
	ID    string    `json:"id"`
	Avant *Decision `json:"avant,omitempty"`
	Apres Decision  `json:"apres"`
}
type Bilan struct {
	Total       int            `json:"total"`
	Changements int            `json:"changements"`
	Decisions   map[string]int `json:"decisions"`
	Details     []Detail       `json:"details"`
	Tronque     bool           `json:"tronque"`
}

// Le schéma CSV est lié aux entrées une seule fois, indépendamment de leur ordre.
type liaison struct {
	p       *Programme
	indices []int
}

func lier(p *Programme, entete []string) (liaison, error) {
	b := liaison{p: p}
	if len(entete) != len(p.champs)+1 {
		return b, fmt.Errorf("en-tête attendu : id et %s", strings.Join(p.Entrees(), ", "))
	}
	b.indices = make([]int, len(p.champs))
	for k, c := range p.champs {
		idx := -1
		for i, n := range entete {
			if c.nom == n {
				idx = i
			}
		}
		if idx < 0 {
			return b, fmt.Errorf("colonne manquante « %s »", c.nom)
		}
		b.indices[k] = idx
	}
	return b, nil
}

// Les indices de colonnes correspondent aux noms résolus par lier.
// Une position différente ou un autre type impose une deuxième lecture.
func (b liaison) compatible(autre liaison) bool {
	if len(b.indices) != len(autre.indices) {
		return false
	}
	for i, idx := range b.indices {
		if idx != autre.indices[i] || !b.p.champs[i].dom.identique(autre.p.champs[i].dom) {
			return false
		}
	}
	return true
}
func (b liaison) decoder(ctx *execution, l []string, valeurs []valeur) error {
	for i := range b.p.champs {
		c := &b.p.champs[i]
		a, err := c.dom.decoder(ctx, l[b.indices[i]])
		if err != nil {
			return fmt.Errorf("colonne « %s » : %w", c.nom, err)
		}
		valeurs[i] = a
	}
	return nil
}

// Simuler exécute un lot. Un lot invalide ne produit pas de résultat partiel.
func (p *Programme) Simuler(src string) (*Bilan, error) { return lot(nil, p, src, MaxDetails, nil) }

// Comparer détaille les 200 premiers changements, avec les totaux exacts.
func (p *Programme) Comparer(apres *Programme, src string) (*Bilan, error) {
	return p.comparer(apres, src, MaxDetails)
}

// ComparerTout conserve chaque changement validé, au plus MaxDossiers.
// Son coût mémoire augmente avec le nombre de changements.
func (p *Programme) ComparerTout(apres *Programme, src string) (*Bilan, error) {
	return p.comparer(apres, src, MaxDossiers)
}

func (p *Programme) comparer(apres *Programme, src string, maxDetails int) (*Bilan, error) {
	if p == nil || len(p.champs) == 0 {
		return nil, fmt.Errorf("première règle non compilée")
	}
	if apres == nil {
		return nil, fmt.Errorf("seconde règle manquante")
	}
	return lot(p, apres, src, maxDetails, nil)
}
func lot(a, b *Programme, src string, maxDetails int, stockage *LotPrepare) (*Bilan, error) {
	if b == nil || len(b.champs) == 0 {
		return nil, fmt.Errorf("règle non compilée")
	}
	if len(src) > MaxCSV {
		return nil, fmt.Errorf("CSV invalide, UTF-8 et 8 Mio maximum")
	}
	// Pour les lots volumineux, partager le contrôle du budget entre
	// les tranches au lieu de parcourir tout le fichier avant la division.
	lignes := -1
	if stockage == nil && maxDetails <= MaxDetails {
		if len(src) < 64<<10 {
			lignes = strings.Count(src, "\n")
		}
		if lignes < 0 || lignes >= seuilParallele {
			if out := tentativeLot(a, b, src, maxDetails, lignes); out != nil {
				return out, nil
			}
		}
	}
	if lignes < 0 {
		lignes = strings.Count(src, "\n")
	}
	r, e := ouvrirCSV(src)
	if e != nil {
		return nil, e
	}
	h, e := r.lire()
	if e == errLigneCSV {
		return nil, e
	}
	if e != nil || len(h) < 2 || len(h) > maxEntrees+1 {
		return nil, fmt.Errorf("en-tête CSV invalide, virgules attendues")
	}
	seen := map[string]bool{}
	id := -1
	for i, n := range h {
		if n == "" || seen[n] {
			return nil, fmt.Errorf("en-tête vide ou répété")
		}
		if n == "id" {
			id = i
		}
		seen[n] = true
	}
	if id < 0 {
		return nil, fmt.Errorf("colonne id manquante")
	}
	y, e := lier(b, h)
	if e != nil {
		return nil, e
	}
	var x liaison
	if a != nil {
		x, e = lier(a, h)
		if e != nil {
			return nil, e
		}
	}
	partager := a != nil && y.compatible(x)
	etapes := 0
	prefixe := 0
	if partager {
		prefixe = prefixeCommun(a, b)
		etapes = locauxCommuns(a, b)
	}
	cout := b.cout
	if a != nil {
		cout += a.cout
	}
	limiteTravail := maxCoutLot / max(1, cout)
	ctx := contexte(b.calculs || a != nil && a.calculs)
	if ctx != nil {
		defer ctx.liberer()
	}
	v := zones.Get().(*zone)
	defer func() { clear(v[:]); zones.Put(v) }()
	var extrait apercu
	// L'estimation ne modifie jamais les limites ni la détection des doublons.

	estimation := min(MaxDossiers, lignes, len(src)/3)
	var chaines reserveTexte
	if stockage != nil {
		// Une ligne valide contient au minimum l'identifiant et les séparateurs.
		n := min(lignes, MaxDossiers, MaxValeursPreparees/len(b.champs), len(src)/(len(b.champs)+1))
		stockage.reserver(n)
		chaines.taille = min(n*4, 32768)
	}
	var index indexIDs
	defer func() { index.liberer() }()
	var petits [(MaxDossiers + 63) / 64]uint64
	var serie suffixeID
	var totaux [maxBranches + 1 + maxLocaux]int
	out := &Bilan{Decisions: map[string]int{}, Details: make([]Detail, 0, min(estimation, maxDetails, MaxDetails))}
	for {
		row, err := r.lire()
		if err == errLigneCSV {
			return nil, err
		}
		if err == io.EOF {
			break
		}
		if err != nil {
			return nil, fmt.Errorf("CSV invalide à l’enregistrement %d, vérifiez les guillemets et le nombre de colonnes", out.Total+2)
		}
		if out.Total >= MaxDossiers {
			return nil, fmt.Errorf("limite de %d dossiers dépassée", MaxDossiers)
		}
		if out.Total >= limiteTravail {
			return nil, fmt.Errorf("budget de calcul du lot dépassé, limitez ce lot à %d dossiers", limiteTravail)
		}
		if ctx != nil {
			ctx.utilisees = 0
		}
		brut := row[id]
		key := brut
		if len(key) == 0 {
			return nil, fmt.Errorf("identifiant invalide à l’enregistrement %d", out.Total+2)
		}
		if key[0] <= ' ' || key[0] >= 0x80 || key[len(key)-1] <= ' ' || key[len(key)-1] >= 0x80 {
			if !valide(brut) {
				return nil, fmt.Errorf("identifiant invalide à l’enregistrement %d", out.Total+2)
			}
			key = strings.TrimSpace(brut)
		}
		var repete bool
		if out.Total == 0 && len(key) > 5 {
			serie = serieInitiale(key)
		}
		var n int
		var ok bool
		if serie.largeur > 0 {
			n, ok = serie.indice(key)
		} else {
			n, ok = petitID(key)
		}
		if ok {
			i, masque := n>>6, uint64(1)<<(n&63)
			repete = petits[i]&masque != 0
			petits[i] |= masque
		} else {
			if len(key) > 128 || key == "" || !valide(key) {
				return nil, fmt.Errorf("identifiant invalide à l’enregistrement %d", out.Total+2)
			}
			if index.ids == nil {
				index = indexPour(estimation)
			}
			taille := len(index.ids)
			index.ids[key] = struct{}{}
			repete = len(index.ids) == taille
		}
		if repete {
			return nil, fmt.Errorf("identifiant répété à l’enregistrement %d", out.Total+2)
		}
		if err = y.decoder(ctx, row, v[:]); err != nil {
			return nil, fmt.Errorf("enregistrement %d : %w", out.Total+2, err)
		}
		if stockage != nil {
			if len(stockage.ids) >= MaxValeursPreparees/len(b.champs) {
				return nil, fmt.Errorf("lot préparé limité à %d valeurs", MaxValeursPreparees)
			}
			stockage.retenir(key, v[:len(b.champs)], &chaines)
			out.Total++
			continue
		}
		var indice int
		if len(b.directs) > 0 {
			indice = b.apresPrefixe(v[:], 0, 0)
		} else {
			indice, err = b.choisir(ctx, v[:])
			if err != nil {
				return nil, fmt.Errorf("enregistrement %d : %w", out.Total+2, err)
			}
		}
		next := b.decision(indice)
		totaux[indice]++
		out.Total++
		var before *Decision
		if a != nil {
			if !partager {
				if err = x.decoder(ctx, row, v[:]); err != nil {
					return nil, fmt.Errorf("ancienne règle, enregistrement %d : %w", out.Total+1, err)
				}
			}
			// choisir réinitialise les variables locales après les entrées.
			var prec int
			if prefixe != 0 {
				prec = a.apresPrefixe(v[:], prefixe, indice)
			} else {
				prec, err = a.comparerEtapes(ctx, v[:], etapes, b, indice)
			}
			if err != nil {
				return nil, fmt.Errorf("ancienne règle, enregistrement %d : %w", out.Total+1, err)
			}
			before = a.decision(prec)
			if before.Identique(*next) {
				continue
			}
			out.Changements++
		}
		if len(out.Details) >= maxDetails {
			out.Tronque = true
			continue
		}
		extrait.ajouter(out, key, before, next, maxDetails, estimation)
	}
	if out.Total == 0 {
		return nil, fmt.Errorf("le CSV ne contient aucun dossier")
	}
	conclure(out, b, &totaux)
	return out, nil
}

// Les identifiants sont copiés en petits blocs pour ne conserver ni
// le CSV entier, ni un objet indépendant par dossier affiché.
type apercu struct {
	ids   strings.Builder
	avant []Decision
}

func (e *apercu) ajouter(out *Bilan, key string, before, next *Decision, maxDetails, estimation int) {
	nb := min(MaxDetails, maxDetails-len(out.Details), max(1, estimation))
	if e.ids.Cap()-e.ids.Len() < len(key) {
		e.ids.Reset()
		e.ids.Grow(max(len(key), nb*min(12, max(3, len(key)))))
	}
	debut := e.ids.Len()
	e.ids.WriteString(key)
	det := Detail{ID: e.ids.String()[debut:], Apres: *next}
	if before != nil {
		if len(e.avant) == 0 {
			e.avant = make([]Decision, nb)
		}
		e.avant[0] = *before
		det.Avant = &e.avant[0]
		e.avant = e.avant[1:]
	}
	out.Details = append(out.Details, det)
}
func conclure(out *Bilan, b *Programme, totaux *[maxBranches + 1 + maxLocaux]int) {
	fin := len(b.branches) + 1
	if b.flux != nil {
		fin += len(b.flux.arrets)
	}
	for i, n := range totaux[:fin] {
		if n == 0 {
			continue
		}
		out.Decisions[b.decision(i).String()] += n
	}
}

// Les entiers canoniques de 0 à 99 999 ont chacun un bit distinct.
// Les autres chaînes, y compris « 01 », conservent leur identité textuelle.
// Les deux ensembles sont disjoints, sans collision ni dépendance à l'ordre.
func petitID(s string) (int, bool) {
	if len(s) == 0 || len(s) > 5 || len(s) > 1 && s[0] == '0' {
		return 0, false
	}
	n := 0
	for i := 0; i < len(s); i++ {
		c := s[i] - '0'
		if c > 9 {
			return 0, false
		}
		n = n*10 + int(c)
	}
	return n, n < MaxDossiers
}

// Conserver au plus deux tables vides, même en présence de nombreux
// appelants concurrents. Toute référence est effacée avant réutilisation.
type indexIDs struct {
	ids    map[string]struct{}
	taille int
}

var reserves = make(chan indexIDs, 2)

func indexPour(n int) indexIDs {
	if n >= 1024 && n <= 32768 {
		select {
		case m := <-reserves:
			if n >= m.taille/4 && n <= m.taille*2 {
				m.taille = max(n, m.taille)
				return m
			}
		default:
		}
	}
	return indexIDs{make(map[string]struct{}, n), n}
}
func (m indexIDs) liberer() {
	if m.taille >= 1024 && m.taille <= 32768 {
		clear(m.ids)
		select {
		case reserves <- m:
		default:
		}
	}
}

// SimulerDetaille borne les résultats conservés pour un connecteur.
// Tous les dossiers sont lus et validés, même au-delà du détail demandé.
func (p *Programme) SimulerDetaille(src string, limite int) (*Bilan, error) {
	if limite < 1 || limite > MaxDossiers {
		return nil, fmt.Errorf("limite de détails de 1 à %d attendue", MaxDossiers)
	}
	return lot(nil, p, src, limite, nil)
}

// Le premier identifiant fixe le domaine de l’index compact pour tout le
// fichier. À préfixe et longueur constants un suffixe décimal de 1 à 5
// positions est injectif, y compris avec des zéros initiaux. Toute autre
// clé reste dans la table de chaînes. Aucun changement de domaine en cours
// de lot, sinon un doublon pourrait être recherché dans le mauvais index.
type suffixeID struct {
	prefixe string
	largeur int
}

func serieInitiale(s string) suffixeID {
	if len(s) > 128 || len(s) == 0 || !valide(s) {
		return suffixeID{}
	}
	i := len(s)
	for i > 0 && len(s)-i < 5 && s[i-1]-'0' < 10 {
		i--
	}
	if i == len(s) {
		return suffixeID{}
	}
	return suffixeID{s[:i], len(s)}
}
func (f suffixeID) indice(s string) (int, bool) {
	if len(s) != f.largeur || !strings.HasPrefix(s, f.prefixe) {
		return 0, false
	}
	if len(s)-len(f.prefixe) == 5 {
		t := s[len(f.prefixe):]
		a, b, c, d, e := t[0]-'0', t[1]-'0', t[2]-'0', t[3]-'0', t[4]-'0'
		if max(a, b, c, d, e) > 9 {
			return 0, false
		}
		return int(a)*10000 + int(b)*1000 + int(c)*100 + int(d)*10 + int(e), true
	}
	n := 0
	for i := len(f.prefixe); i < len(s); i++ {
		c := s[i] - '0'
		if c > 9 {
			return 0, false
		}
		n = n*10 + int(c)
	}
	return n, true
}
