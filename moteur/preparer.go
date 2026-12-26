package moteur

import (
	"fmt"
	"strings"
)

// MaxValeursPreparees borne la mémoire des lots réutilisables, en plus de MaxCSV.
const MaxValeursPreparees = 400000

// LotPrepare est immuable. Il contient des données du dossier en mémoire,
// jamais des autorisations. Ne pas le conserver au-delà du besoin de l'hôte.
type LotPrepare struct {
	champs  []champ
	ids     []string
	valeurs []valeur
	nombres []int64
}

// Une valeur texte survivant à la préparation est détachée de la source.
// Les chaînes simples et les identifiants ne retiennent jamais le CSV entier.
type reserveTexte struct {
	bloc   strings.Builder
	taille int
}

func (s *reserveTexte) copier(texte string) string {
	if len(texte) == 0 {
		return ""
	}
	if s.bloc.Cap()-s.bloc.Len() < len(texte) {
		s.bloc.Reset()
		s.bloc.Grow(max(len(texte), s.taille))
		s.taille = min(32768, max(64, s.taille*2))
	}
	debut := s.bloc.Len()
	s.bloc.WriteString(texte)
	return s.bloc.String()[debut:]
}

func (j *LotPrepare) reserver(n int) {
	j.ids = make([]string, 0, n)
	for _, c := range j.champs {
		if c.dom.typeNom == "texte" {
			j.valeurs = make([]valeur, 0, n*len(j.champs))
			return
		}
	}
	j.nombres = make([]int64, 0, n*len(j.champs))
}
func (j *LotPrepare) retenir(key string, v []valeur, s *reserveTexte) {
	j.ids = append(j.ids, s.copier(key))
	if j.nombres != nil {
		for i := range v {
			j.nombres = append(j.nombres, v[i].n)
		}
		return
	}
	for _, a := range v {
		a.s = s.copier(a.s)
		j.valeurs = append(j.valeurs, a)
	}
}

// Preparer vérifie le format, les identifiants et les types une seule fois.
// Les préconditions et toutes les expressions seront évaluées à chaque appel.
func (p *Programme) Preparer(src string) (*LotPrepare, error) {
	if p == nil || len(p.champs) == 0 {
		return nil, fmt.Errorf("règle non compilée")
	}
	if len(src) > MaxCSV {
		return nil, fmt.Errorf("CSV de plus de 8 Mio")
	}
	for _, c := range p.champs {
		if c.dom.typeNom == "liste" {
			return nil, fmt.Errorf("utilisez le mode direct pour les listes")
		}
	}
	j := &LotPrepare{champs: p.champs}
	if _, err := lot(nil, p, src, 0, j); err != nil {
		return nil, err
	}
	return j, nil
}

func (j *LotPrepare) compatible(p *Programme) bool {
	if j == nil || p == nil || len(j.ids) == 0 || len(j.champs) != len(p.champs) {
		return false
	}
	for i, c := range j.champs {
		d := &p.champs[i]
		if c.nom != d.nom || !c.dom.identique(d.dom) {
			return false
		}
	}
	return true
}

// Simuler applique une politique de même schéma au lot préparé.
func (j *LotPrepare) Simuler(p *Programme) (*Bilan, error) { return j.appliquer(nil, p) }

// Comparer applique deux politiques de même schéma et détaille les 200 premiers écarts.
func (j *LotPrepare) Comparer(avant, apres *Programme) (*Bilan, error) {
	if avant == nil {
		return nil, fmt.Errorf("première règle manquante")
	}
	return j.appliquer(avant, apres)
}
func (j *LotPrepare) appliquer(a, b *Programme) (*Bilan, error) {
	if !j.compatible(b) || a != nil && !j.compatible(a) {
		return nil, fmt.Errorf("schéma du lot préparé incompatible avec la règle")
	}
	cout := b.cout
	if a != nil {
		cout += a.cout
	}
	if limite := maxCoutLot / max(1, cout); len(j.ids) > limite {
		return nil, fmt.Errorf("budget de calcul du lot dépassé, limitez ce lot à %d dossiers", limite)
	}
	if j.nombres != nil && len(b.directs) > 0 && (a == nil || len(a.directs) > 0) {
		if r := j.rejouerNombres(a, b); r != nil {
			return r, nil
		}
		return j.appliquerNombres(a, b), nil
	}
	etapes := locauxCommuns(a, b)
	ctx := contexte(b.calculs || a != nil && a.calculs)
	if ctx != nil {
		defer ctx.liberer()
	}
	var travail *zone
	if j.nombres != nil || len(b.locaux) > 0 || a != nil && len(a.locaux) > 0 {
		travail = zones.Get().(*zone)
		defer func() { clear(travail[:]); zones.Put(travail) }()
	}
	var extrait apercu
	var totaux [maxBranches + 1 + maxLocaux]int
	out := &Bilan{Total: len(j.ids), Decisions: map[string]int{}, Details: make([]Detail, 0, min(len(j.ids), MaxDetails))}
	largeur := len(j.champs)
	for i, key := range j.ids {
		if ctx != nil {
			ctx.utilisees = 0
		}
		fin := (i + 1) * largeur
		var v []valeur
		if j.nombres != nil {
			v = travail[:]
			for k, n := range j.nombres[fin-largeur : fin] {
				v[k] = valeur{n: n}
			}
		} else {
			v = j.valeurs[fin-largeur : fin : fin]
			if travail != nil {
				copy(travail[:], v)
				v = travail[:]
			}
		}
		idx, err := b.choisir(ctx, v)
		if err != nil {
			return nil, fmt.Errorf("enregistrement %d : %w", i+2, err)
		}
		totaux[idx]++
		next := b.decision(idx)
		var before *Decision
		if a != nil {
			prec, e := a.comparerEtapes(ctx, v, etapes, b, idx)
			if e != nil {
				return nil, fmt.Errorf("ancienne règle, enregistrement %d : %w", i+2, e)
			}
			before = a.decision(prec)
			if before.Identique(*next) {
				continue
			}
			out.Changements++
		}
		if len(out.Details) >= MaxDetails {
			out.Tronque = true
			continue
		}
		extrait.ajouter(out, key, before, next, MaxDetails, len(j.ids))
	}
	conclure(out, b, &totaux)
	return out, nil
}

// Seuls les plans directs, déjà validés, entrent ici. Les deux tableaux
// de décisions sont consultés même si toutes les conditions sont identiques.
func (j *LotPrepare) appliquerNombres(a, b *Programme) *Bilan {
	var extrait apercu
	var totaux [maxBranches + 1 + maxLocaux]int
	out := &Bilan{Total: len(j.ids), Decisions: map[string]int{}, Details: make([]Detail, 0, min(len(j.ids), MaxDetails))}
	commun := 0
	if a != nil {
		commun = prefixeCommun(a, b)
	}
	largeur := len(j.champs)
	for i, id := range j.ids {
		fin := (i + 1) * largeur
		v := j.nombres[fin-largeur : fin]
		indice := b.surNombres(v, 0)
		totaux[indice]++
		next := b.decision(indice)
		var avant *Decision
		if a != nil {
			prec := indice
			if indice >= commun {
				prec = a.surNombres(v, commun)
			}
			avant = a.decision(prec)
			if avant.Identique(*next) {
				continue
			}
			out.Changements++
		}
		if len(out.Details) >= MaxDetails {
			out.Tronque = true
			continue
		}
		extrait.ajouter(out, id, avant, next, MaxDetails, len(j.ids))
	}
	conclure(out, b, &totaux)
	return out
}
