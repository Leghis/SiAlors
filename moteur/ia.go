package moteur

import (
	"fmt"
	"math"
	"sialors/classement"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

// Modèle naïf de Bayes multinomial. Les classes sont équiprobables.
// Les poids entiers sont appris une seule fois, pendant la compilation.
const (
	maxModeles     = 4
	maxClasses     = 64
	maxPhrases     = 128
	maxVocabulaire = 512
	maxTermes      = 128
	precisionLog   = 1000000
)

type poids [maxClasses]int64
type termeAppris struct {
	positions    uint64
	reserve      bool
	coefficients []int64
	classes      uint64
}
type modele struct {
	enrichi     *classement.Modele
	rang        int
	declaration string
	garde       *prudence
	nom         string
	sorties     []string // position 0 réservée à l'abstention
	lexique     map[string]*termeAppris
}

func termes(s string, f func(string)) int {
	return parcourirMots(s, func(mot string, adapter bool) {
		if adapter {
			mot = strings.ToLower(mot)
		}
		f(mot)
	})
}

// Les formes minuscules déjà canoniques sont des vues sur le texte.
// En inférence, la normalisation des mots courts reste sur la pile.
func (m *modele) chercher(mot string, adapter bool) *termeAppris {
	if !adapter {
		return m.lexique[mot]
	}
	if len(mot) > 64 {
		return m.lexique[strings.ToLower(mot)]
	}
	var espace [64 * utf8.UTFMax]byte
	s := espace[:0]
	for _, r := range mot {
		if r < 128 {
			if r >= 'A' && r <= 'Z' {
				r += 'a' - 'A'
			}
			s = append(s, byte(r))
		} else {
			s = utf8.AppendRune(s, unicode.ToLower(r))
		}
	}
	return m.lexique[string(s)]
}

func parcourirMots(s string, f func(string, bool)) int {
	n := 0
	debut := -1
	minuscule := true
	for i, r := range s {
		if r >= 'a' && r <= 'z' || r >= '0' && r <= '9' || r >= 'A' && r <= 'Z' || r >= 128 && (unicode.IsLetter(r) || unicode.IsDigit(r)) {
			if r >= 'A' && r <= 'Z' || r >= 128 && unicode.ToLower(r) != r {
				minuscule = false
			}
			if debut < 0 {
				debut = i
			}
		} else if debut >= 0 {
			n++
			if n > maxTermes {
				return n
			}
			f(s[debut:i], !minuscule)
			minuscule = true
			debut = -1
		}
	}
	if debut >= 0 {
		n++
		if n <= maxTermes {
			f(s[debut:], !minuscule)
		}
	}
	return n
}
func apprentissage(ls []*ligne, env *espace, source string) ([]*ligne, error) {
	for len(ls) > 0 && ls[0].prend("modèle") {
		l := ls[0]
		nom, e := l.ident()
		if e != nil {
			return nil, e
		}
		enrichi := l.prend("enrichi")
		var exemples []classement.Exemple
		if e = l.termine(); e != nil {
			return nil, e
		}
		if len(env.modeles) >= maxModeles || env.modeles[nom] != nil {
			return nil, l.erreur("modèle répété ou limite de quatre modèles")
		}
		// Un bloc borné pour les petits lexiques. Le nombre de lignes
		// est une borne supérieure du nombre de classes. Il ne change
		// ni la segmentation, ni les poids ou les règles de prudence.
		lignes, mots := 0, 0
		for _, c := range ls[1:] {
			if c.voir() != "classe" || lignes >= 8 {
				break
			}
			lignes++
			if len(c.mots) == 3 {
				mots += 1 + strings.Count(c.mots[2].texte, " ")
			}
		}
		largeur := max(2, lignes)
		bloc := min(16, max(2, mots))
		m := &modele{nom: nom, rang: len(env.modeles), sorties: make([]string, 1, largeur+1), lexique: make(map[string]*termeAppris, bloc)}
		m.sorties[0] = "inconnu"
		var termesLibres []termeAppris
		var poidsLibres []int64
		indices := map[string]int{}
		var totaux poids
		ls = ls[1:]
		n := 0
		for len(ls) > 0 && ls[0].prend("classe") {
			line := ls[0]
			n++
			if n > maxPhrases {
				return nil, line.erreur("128 exemples d’apprentissage au maximum")
			}
			classe, e := line.ident()
			if e != nil {
				return nil, e
			}
			if classe == "inconnu" {
				return nil, line.erreur("inconnu est réservé à l’abstention")
			}
			idx, ok := indices[classe]
			if !ok {
				if len(indices) >= maxClasses {
					return nil, line.erreur("64 classes au maximum")
				}
				idx = len(indices)
				indices[classe] = idx
				m.sorties = append(m.sorties, classe)
			}
			phrase, e := line.citation()
			if e != nil {
				return nil, e
			}
			if e = line.termine(); e != nil {
				return nil, e
			}
			if enrichi {
				exemples = append(exemples, classement.Exemple{Classe: classe, Texte: phrase})
			}
			nb := termes(phrase, func(token string) {
				w := m.lexique[token]
				if w == nil {
					if len(termesLibres) == 0 {
						termesLibres = make([]termeAppris, bloc)
						poidsLibres = make([]int64, bloc*largeur)
						bloc = 16
					}
					w, termesLibres = &termesLibres[0], termesLibres[1:]
					w.coefficients, poidsLibres = poidsLibres[:largeur:largeur], poidsLibres[largeur:]
					m.lexique[token] = w
				}
				w.classes |= 1 << idx
				if idx >= len(w.coefficients) {
					w.coefficients = append(w.coefficients, make([]int64, maxClasses-len(w.coefficients))...)
				}
				w.coefficients[idx]++
				totaux[idx]++
			})
			if nb == 0 || nb > maxTermes {
				return nil, line.erreur("chaque exemple doit contenir de 1 à 128 mots")
			}
			if len(m.lexique) > maxVocabulaire {
				return nil, line.erreur("vocabulaire limité à 512 mots différents")
			}
			ls = ls[1:]
		}
		ls, e = m.precautions(ls, indices)
		if e != nil {
			return nil, e
		}
		if len(ls) == 0 || !ls[0].prend("fin") {
			return nil, l.erreur("fin du modèle %s attendue", nom)
		}
		if e = ls[0].termine(); e != nil {
			return nil, e
		}
		if len(indices) < 2 {
			return nil, l.erreur("au moins deux classes distinctes sont nécessaires")
		}
		if enrichi {
			m.enrichi, e = classement.Apprendre(exemples)
			if e != nil {
				return nil, l.erreur("apprentissage enrichi : %v", e)
			}
		}
		m.declaration = jusqua(source, ls[0].numero)[len(jusqua(source, l.numero-1)):]
		for _, v := range m.lexique {
			if len(v.coefficients) < len(indices) {
				v.coefficients = append(v.coefficients, make([]int64, len(indices)-len(v.coefficients))...)
			}
			w := v.coefficients
			if v.classes&(v.classes-1) != 0 {
				v.classes = 0
			}
			for k := range len(indices) {
				proba := float64(w[k]+1) / float64(totaux[k]+int64(len(m.lexique)))
				w[k] = int64(math.Round(precisionLog * math.Log(proba)))
			}
		}
		if m.garde != nil {
			// Intégrer les séquences après apprentissage pour garder les mêmes
			// poids, le même lissage et une seule recherche par terme.
			for mot, bits := range m.garde.mots {
				v := m.lexique[mot]
				if v == nil {
					v = &termeAppris{reserve: true}
					m.lexique[mot] = v
				}
				v.positions = bits
			}
			m.garde.mots = nil
		}
		if env.modeles == nil {
			env.modeles = make(map[string]*modele)
		}
		env.modeles[nom] = m
		ls = ls[1:]
	}
	return ls, nil
}

func (m *modele) predire(texte string) (int, int, string, error) {
	taille := len(m.sorties) - 1
	if m.enrichi != nil && m.garde == nil {
		r, e := m.enrichi.Classer(texte, 0)
		return r.Indice, r.Score, "", e
	}
	var huit [8]int64
	scores := huit[:]
	if taille > len(scores) {
		scores = make([]int64, taille)
	}
	scores = scores[:taille]
	connus := 0
	var categories uint64
	var etat uint64
	exclu := false
	n := parcourirMots(texte, func(mot string, adapter bool) {
		w := m.chercher(mot, adapter)
		if w == nil {
			etat = 0
			return
		}
		if m.garde != nil {
			etat = ((etat << 1) | m.garde.debuts) & w.positions
			exclu = exclu || etat&m.garde.fins != 0
		}
		if !w.reserve {
			categories |= w.classes
			connus++
			if m.enrichi == nil {
				for i, c := range w.coefficients[:taille] {
					scores[i] += c
				}
			}
		}
	})
	if n > maxTermes {
		return 0, 0, "", fmt.Errorf("inférence limitée à 128 mots")
	}
	if exclu {
		return 0, 0, "expression à relire", nil
	}
	if m.garde != nil && m.garde.conflit(categories) {
		return 0, 0, "sujets incompatibles", nil
	}
	if m.enrichi != nil {
		resultat, e := m.enrichi.Classer(texte, 0)
		return resultat.Indice, resultat.Score, "", e
	}
	if connus == 0 {
		return 0, 0, "", nil
	}
	gagnant := 0
	for i := 1; i < taille; i++ {
		if scores[i] > scores[gagnant] {
			gagnant = i
		}
	}
	denom := 1.0
	for i := range taille {
		if i == gagnant {
			continue
		}
		if scores[i] == scores[gagnant] {
			return 0, 0, "", nil
		}
		denom += math.Exp(float64(scores[i]-scores[gagnant]) / precisionLog)
	}
	return gagnant + 1, int(math.Round(100 / denom)), "", nil
}
func operationIA(nom string) bool { return nom == "classer" || nom == "score_ia" }
func (a *analyse) inference(prof int, pos position) (expression, error) {
	op := a.voir()
	a.pos += 2
	nom, e := a.ident()
	if e != nil {
		return expression{}, e
	}
	m := a.espace.modeles[nom]
	if m == nil {
		return expression{}, a.erreur("modèle inconnu « %s »", nom)
	}
	if e = a.exige(","); e != nil {
		return expression{}, e
	}
	texte, e := a.lire(1, prof+1, typeTexte)
	if e != nil {
		return expression{}, e
	}
	if texte.dom.typeNom != "texte" {
		return expression{}, a.erreur("un texte est attendu pour %s", op)
	}
	r := expression{dom: typeEntier, cout: texte.cout + 1 + maxTermes*(len(m.sorties)-1), profondeur: texte.profondeur}
	if m.enrichi != nil {
		r.cout += 2304
	}
	if m.garde != nil {
		r.cout += maxTermes
	}
	seuil := 0
	if op == "classer" {
		if e = a.exige(","); e != nil {
			return expression{}, e
		}
		s := a.voir()
		seuil, e = strconv.Atoi(s)
		if e != nil || seuil < 0 || seuil > 100 {
			return expression{}, a.erreur("seuil entier de 0 à 100 attendu")
		}
		a.pos++
		r.dom = domaine{typeNom: "choix", valeurs: m.sorties}
	}
	if e = a.exige(")"); e != nil {
		return expression{}, e
	}
	r.calcul = func(x *execution, v []valeur) (valeur, error) {
		t, err := texte.eval(x, v)
		if err != nil {
			return valeur{}, err
		}
		index, score, err := x.predire(m, t.s, pos.ligne)
		if err != nil {
			return valeur{}, pos.erreur(err)
		}
		if score < seuil {
			index = 0
		}
		if x.trace != nil {
			x.trace.ajouter("classification", pos.ligne, m.sorties[index]+" · "+strconv.Itoa(score)+"/100", nom)
		}
		if op == "score_ia" {
			return valeur{n: int64(score)}, nil
		}
		return valeur{n: int64(index)}, nil
	}
	return r, nil
}
