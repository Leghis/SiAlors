// Package classement apprend en mémoire un classifieur de textes courts.
// Il n'utilise ni fichier, ni horloge, ni modèle préentraîné.
package classement

import (
	"errors"
	"fmt"
	"math"
	"math/rand/v2"
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	MaxClasses     = 64
	MaxExemples    = 20000
	MaxOctets      = 1024
	MaxMots        = 128
	maxIndices     = 240000
	maxCellules    = 12_000_000
	maxOccurrences = 2_500_000
	echelle        = 4096
)

type Exemple struct{ Classe, Texte string }
type Resultat struct {
	Classe string
	Indice int // à partir de 1, zéro signifie abstention
	Score  int // séparation des deux premières catégories, sans calibration probabiliste
}
type indice struct {
	debut     int
	intensite int
}

// Modele est immuable après apprentissage. Plusieurs goroutines peuvent l'interroger.
type Modele struct {
	noms         []string
	table        map[string]indice
	coefficients []int32
	formes       bool
}

var errLimite = errors.New("limite du classement enrichi dépassée")
var errTexte = errors.New("texte UTF-8 non valide ou trop long")

// Les préfixes des clés séparent mots, paires et fragments. Les marques
// vocaliques restent jointes aux lettres, notamment dans les écritures indiennes.
func decrire(s string, f func(string, int)) error {
	if len(s) > MaxOctets || !utf8.ValidString(s) {
		return errTexte
	}
	precedent := ""
	nb := 0
	debut := -1
	livrer := func(fin int) {
		mot := strings.ToLower(s[debut:fin])
		f("W"+mot, 9)
		if precedent != "" {
			f("B"+precedent+" "+mot, 8)
		}
		precedent = mot
		if len(mot) >= 3 {
			bord := "^" + mot + "$"
			var derniers [4]int
			n := 0
			for i := range bord {
				if n >= 3 {
					f(bord[derniers[(n-3)&3]:i], 4)
				}
				if n >= 4 {
					f(bord[derniers[(n-4)&3]:i], 4)
				}
				derniers[n&3] = i
				n++
			}
			if n >= 4 {
				f(bord[derniers[(n-3)&3]:], 4)
				f(bord[derniers[(n-4)&3]:], 4)
			}
		}
		debut = -1
	}
	for i, r := range s {
		if unicode.IsLetter(r) || unicode.IsDigit(r) || debut >= 0 && unicode.IsMark(r) {
			if debut < 0 {
				debut = i
				nb++
				if nb > MaxMots {
					return errLimite
				}
			}
		} else {
			if unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || r == '\u2028' || r == '\u2029' {
				return errTexte
			}
			if debut >= 0 {
				livrer(i)
			}
		}
	}
	if debut >= 0 {
		livrer(len(s))
	}
	return nil
}

type donnee struct {
	classe  int
	indices []int
	norme   float64
}
type statistique struct{ force, documents, dernier int }

// Apprendre calcule une représentation discriminante à marge à partir des
// seuls exemples fournis. Les classes suivent leur ordre de déclaration.
func Apprendre(exemples []Exemple) (*Modele, error) { return apprendre(exemples, 1, false) }

// Renforcer moyenne trois parcours indépendants avant l'inférence.
// Les coefficients finaux ont les mêmes dimensions que ceux du mode enrichi.
func Renforcer(exemples []Exemple) (*Modele, error) { return apprendre(exemples, 3, false) }
func apprendre(exemples []Exemple, parcours int, formes bool) (*Modele, error) {
	if len(exemples) < 2 || len(exemples) > MaxExemples {
		return nil, errLimite
	}
	noms := make([]string, 0, 8)
	codes := map[string]int{}
	for _, e := range exemples {
		if e.Classe == "" || e.Classe == "inconnu" || len(e.Classe) > 128 || !utf8.ValidString(e.Classe) || strings.IndexFunc(e.Classe, func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) && r != '_' && r != '-' }) >= 0 {
			return nil, errors.New("nom de classe invalide")
		}
		if _, ok := codes[e.Classe]; !ok {
			if len(noms) >= MaxClasses {
				return nil, errLimite
			}
			codes[e.Classe] = len(noms)
			noms = append(noms, e.Classe)
		}
	}
	k := len(noms)
	if k < 2 {
		return nil, errors.New("au moins deux classes sont nécessaires")
	}
	table := make(map[string]indice)
	var stats []statistique
	donnees := make([]donnee, len(exemples))
	total, taille := 0, 0
	for no, e := range exemples {
		taille += len(e.Texte)
		if taille > 8<<20 {
			return nil, errLimite
		}
		d := &donnees[no]
		d.classe = codes[e.Classe]
		err := extraire(e.Texte, formes, func(cle string, poids int) {
			id, ok := table[cle]
			if !ok {
				id.debut = len(stats)
				table[strings.Clone(cle)] = id
				stats = append(stats, statistique{force: poids, dernier: -1})
			}
			st := &stats[id.debut]
			if st.dernier == no {
				return
			}
			st.dernier = no
			st.documents++
			d.indices = append(d.indices, id.debut)
		})
		if err != nil {
			return nil, fmt.Errorf("exemple %d : %w", no+1, err)
		}
		if len(d.indices) == 0 {
			return nil, fmt.Errorf("exemple %d sans mot", no+1)
		}
		total += len(d.indices)
		if total > maxOccurrences || len(stats) > maxIndices || len(stats)*k > maxCellules {
			return nil, errLimite
		}
	}
	for i := range stats {
		s := &stats[i]
		// Pondération tempérée, pour ne pas laisser un nom propre rare dominer.
		s.force = int(math.Round(32 * float64(s.force) * math.Sqrt(1+math.Log(float64(len(exemples)+1)/float64(s.documents+1)))))
	}
	for i, d := range donnees {
		somme := int64(0)
		for _, id := range d.indices {
			v := int64(stats[id].force)
			somme += v * v
		}
		donnees[i].norme = 1 / math.Sqrt(float64(somme))
	}
	coef := entrainer(donnees, stats, k, 76501)
	if parcours > 1 {
		for j := 1; j < parcours; j++ {
			ajout := entrainer(donnees, stats, k, 76501+uint64(j)*1009)
			for i, x := range ajout {
				coef[i] += x
			}
		}
		for i, x := range coef {
			coef[i] = int32(math.Round(float64(x) / float64(parcours)))
		}
	}
	for cle, s := range table {
		table[cle] = indice{s.debut * k, stats[s.debut].force}
	}
	return &Modele{noms, table, coef, formes}, nil
}

// Pour chaque exemple, corriger la vraie classe et le meilleur concurrent
// seulement si la marge est insuffisante. La somme pondérée des corrections
// fournit la moyenne des états sans copier une matrice après chaque phrase.
func entrainer(ds []donnee, stats []statistique, k int, graine uint64) []int32 {
	const tours = 8
	ordre := make([]int, len(ds))
	for i := range ordre {
		ordre[i] = i
	}
	hasard := rand.New(rand.NewPCG(graine, 179))
	w := make([]float32, k*len(stats))
	moyenne := make([]float32, len(w))
	reste := len(ds) * tours
	for range tours {
		hasard.Shuffle(len(ordre), func(i, j int) { ordre[i], ordre[j] = ordre[j], ordre[i] })
		for _, no := range ordre {
			d := ds[no]
			var scores [MaxClasses]float64
			for _, j := range d.indices {
				poids := float64(stats[j].force)
				for c, v := range w[j*k : (j+1)*k] {
					scores[c] += float64(v) * poids
				}
			}
			a := d.classe
			b := 0
			if a == 0 {
				b = 1
			}
			for i := range k {
				if i != a && scores[i] > scores[b] {
					b = i
				}
			}
			manque := 1 - (scores[a]-scores[b])*d.norme
			if manque > 0 {
				facteur := min(0.5, manque/2) * d.norme
				for _, j := range d.indices {
					ajout := float32(facteur * float64(stats[j].force))
					i := j * k
					w[i+a] += ajout
					w[i+b] -= ajout
					cumul := ajout * float32(reste)
					moyenne[i+a] += cumul
					moyenne[i+b] -= cumul
				}
			}
			reste--
		}
	}
	coef := make([]int32, len(w))
	for i, v := range moyenne {
		coef[i] = int32(math.Round(float64(v) * echelle / float64(len(ds)*tours)))
	}
	return coef
}

// Classer ne modifie pas le modèle. Une égalité, une absence d'indice
// reconnu ou une marge sous le seuil rend la main à la règle appelante.
func (m *Modele) Classer(texte string, seuil int) (Resultat, error) {
	if m == nil || len(m.noms) < 2 || seuil < 0 || seuil > 100 {
		return Resultat{}, errors.New("modèle ou seuil invalide")
	}
	var scores [MaxClasses]int64
	var somme int64
	k := len(m.noms)
	var vus [256]int32
	var supplement map[int]bool
	lexical := false
	err := extraire(texte, m.formes, func(cle string, force int) {
		v, ok := m.table[cle]
		if ok && !strings.HasPrefix(cle, "F:") {
			lexical = true
		}
		if !ok {
			n := int64(force) * 32
			somme += n * n
			return
		}
		n := v.debut/k + 1
		// Une case conserve toujours l'identifiant complet. Après huit
		// collisions on se replie sur une table à taille dynamique.
		for j := 0; j <= 8; j++ {
			if j == 8 {
				if supplement == nil {
					supplement = make(map[int]bool)
				}
				if supplement[n] {
					return
				}
				supplement[n] = true
				break
			}
			pos := (n*151 + j) & 255
			if vus[pos] == int32(n) {
				return
			}
			if vus[pos] == 0 {
				vus[pos] = int32(n)
				break
			}
		}
		x := int64(v.intensite)
		somme += x * x
		w := m.coefficients[v.debut : v.debut+k]
		i := 0
		for ; i+3 < k; i += 4 {
			scores[i] += int64(w[i]) * x
			scores[i+1] += int64(w[i+1]) * x
			scores[i+2] += int64(w[i+2]) * x
			scores[i+3] += int64(w[i+3]) * x
		}
		for ; i < k; i++ {
			scores[i] += int64(w[i]) * x
		}
	})
	if err != nil {
		return Resultat{}, err
	}
	r := Resultat{Classe: "inconnu"}
	if !lexical || somme == 0 {
		return r, nil
	}
	a, b := 0, 1
	if scores[1] > scores[0] {
		a, b = 1, 0
	}
	for j := 2; j < k; j++ {
		if scores[j] > scores[a] {
			b, a = a, j
		} else if scores[j] > scores[b] {
			b = j
		}
	}
	if scores[a] <= 0 || scores[a] == scores[b] {
		return r, nil
	}
	ecart := float64(scores[a]-scores[b]) / (echelle * math.Sqrt(float64(somme)))
	r.Score = int(math.Round(100 * (1 - math.Exp(-3*ecart))))
	if r.Score >= seuil && r.Score > 0 {
		r.Classe = m.noms[a]
		r.Indice = a + 1
	}
	return r, nil
}
