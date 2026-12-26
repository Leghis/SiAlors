// Évaluation locale, distincte du moteur déployé. Ne publie ni texte
// d'apprentissage, ni saisie de test, ni poids.
package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"math"
	"os"
	"sialors/classement"
	"sialors/moteur"
	"sort"
	"strings"
	"time"
	"unicode"
)

type ligne struct{ Intent, Utt, Partition string }
type essai struct {
	Dossiers, Justes, Erreurs, Relectures int
	MacroF1                               float64
	matrice                               [][]int
}

func (e *essai) ajouter(k, attendu, recu int) {
	if e.matrice == nil {
		e.matrice = make([][]int, k)
		for i := range k {
			e.matrice[i] = make([]int, k+1)
		}
	}
	e.Dossiers++
	e.matrice[attendu][recu]++
	if recu == k {
		e.Relectures++
	} else if recu == attendu {
		e.Justes++
	} else {
		e.Erreurs++
	}
}
func (e *essai) clore() {
	actifs := 0
	for i, v := range e.matrice {
		somme := 0
		for _, c := range v {
			somme += c
		}
		if somme == 0 {
			continue
		}
		actifs++
		for _, l := range e.matrice {
			somme += l[i]
		}
		e.MacroF1 += 2 * float64(v[i]) / float64(somme)
	}
	if actifs > 0 {
		e.MacroF1 = math.Round(10000*e.MacroF1/float64(actifs)) / 100
	}
}

type rapport struct {
	HorsLimites                       int
	Apprentissage, Classes            int
	TempsApprentissageMS, TempsTestMS float64
	Mesures                           map[string]*essai
}

func (r *rapport) ajout(nom string, attendu, recu int) {
	if r.Mesures[nom] == nil {
		r.Mesures[nom] = &essai{}
	}
	r.Mesures[nom].ajouter(r.Classes, attendu, recu)
}
func mots(s string) []string {
	return strings.FieldsFunc(strings.ToLower(s), func(r rune) bool { return !unicode.IsDigit(r) && !unicode.IsLetter(r) })
}
func cle(s string) string { return strings.Join(mots(s), " ") }
func verifier(e error) {
	if e != nil {
		panic(e)
	}
}

// Même classifieur naïf à classes équiprobables et lissage de Laplace que
// la 0.7.0, étendu à 60 catégories pour la seule comparaison sans routage.
func temoin(ex []classement.Exemple, ids map[string]int) func(string) int {
	k := len(ids)
	total := make([]int64, k)
	lex := map[string][]int64{}
	for _, d := range ex {
		i := ids[d.Classe]
		for _, mot := range mots(d.Texte) {
			if lex[mot] == nil {
				lex[mot] = make([]int64, k)
			}
			lex[mot][i]++
			total[i]++
		}
	}
	for _, v := range lex {
		for i, c := range v {
			v[i] = int64(math.Round(1e6 * math.Log(float64(c+1)/float64(total[i]+int64(len(lex))))))
		}
	}
	return func(s string) int {
		var scores [64]int64
		for _, mot := range mots(s) {
			for i, x := range lex[mot] {
				scores[i] += x
			}
		}
		// Dans les contrôles à six classes, les index globaux des 54
		// catégories extérieures au groupe n'ont aucun exemple.
		a := -1
		egal := false
		for j := range k {
			if total[j] == 0 {
				continue
			}
			if a < 0 || scores[j] > scores[a] {
				a = j
				egal = false
			} else if scores[j] == scores[a] {
				egal = true
			}
		}
		if egal {
			return k
		}
		return a
	}
}

func groupe(classes []string, apprendre []classement.Exemple, tests []ligne, rapport *rapport, ids map[string]int) {
	var b strings.Builder
	b.WriteString("modèle intentions\n")
	for _, e := range apprendre {
		fmt.Fprintf(&b, " classe c%d \"%s\"\n", ids[e.Classe], e.Texte)
	}
	b.WriteString("fin\nrègle essai\n entrée demande : texte\n soit choix_final = classer(intentions, demande, 0)\n")
	for _, n := range classes {
		fmt.Fprintf(&b, " si choix_final = c%d alors proposer \"%s\"\n", ids[n], n)
	}
	b.WriteString(" sinon vérifier\nfin")
	a, err := moteur.Compiler(b.String())
	verifier(err)
	c, err := moteur.Compiler(strings.Replace(b.String(), "modèle intentions", "modèle intentions enrichi", 1))
	verifier(err)
	controle := temoin(apprendre, ids)
	for _, x := range tests {
		for i, p := range []*moteur.Programme{a, c} {
			d, e := p.Evaluer(map[string]string{"demande": x.Utt})
			verifier(e)
			pred := len(ids)
			if d.Action == "proposer" {
				pred = ids[d.Proposition]
			}
			if i == 0 && controle(x.Utt) != pred {
				panic("désaccord avec la référence")
			}
			rapport.ajout([]string{"classique6", "enrichi6"}[i], ids[x.Intent], pred)
		}
	}
}
func main() {
	var apprentissage []classement.Exemple
	var tests []ligne
	refuses := 0
	connus := map[string]bool{}
	themes := map[string]bool{}
	scanner := bufio.NewScanner(os.Stdin)
	for scanner.Scan() {
		var x ligne
		verifier(json.Unmarshal(scanner.Bytes(), &x))
		switch x.Partition {
		case "train":
			apprentissage = append(apprentissage, classement.Exemple{Classe: x.Intent, Texte: x.Utt})
			connus[cle(x.Utt)] = true
			themes[x.Intent] = true
		case "dev", "test":
			// Refus compté comme une abstention et un échec pour les deux
			// méthodes. La requête originale n'est ni tronquée ni retirée du total.
			if len(x.Utt) > classement.MaxOctets || len(mots(x.Utt)) > classement.MaxMots {
				refuses++
				x.Utt = ""
			}
			tests = append(tests, x)
		default:
			panic("partition")
		}
	}
	verifier(scanner.Err())
	noms := []string{}
	for t := range themes {
		noms = append(noms, t)
	}
	sort.Strings(noms)
	if len(noms) != 60 {
		panic("60 classes attendues")
	}
	ids := map[string]int{}
	for i, n := range noms {
		ids[n] = i
	}
	r := rapport{HorsLimites: refuses, Apprentissage: len(apprentissage), Classes: len(noms), Mesures: map[string]*essai{}}
	base := temoin(apprentissage, ids)
	debut := time.Now()
	m, e := classement.Apprendre(apprentissage)
	verifier(e)
	r.TempsApprentissageMS = float64(time.Since(debut).Microseconds()) / 1000
	predictions := make([]classement.Resultat, len(tests))
	debut = time.Now()
	for i, t := range tests {
		predictions[i], e = m.Classer(t.Utt, 0)
		verifier(e)
	}
	r.TempsTestMS = float64(time.Since(debut).Microseconds()) / 1000
	for i, t := range tests {
		p := predictions[i]
		accepte := len(noms)
		if p.Indice != 0 {
			accepte = ids[p.Classe]
		}
		attendu := ids[t.Intent]
		ref := base(t.Utt)
		r.ajout("bayes60", attendu, ref)
		r.ajout("enrichi60", attendu, accepte)
		if !connus[cle(t.Utt)] {
			r.ajout("inéditsBayes", attendu, ref)
			r.ajout("inéditsEnrichi", attendu, accepte)
		}
		if ref != attendu && accepte == attendu {
			r.ajout("corrigés", attendu, accepte)
		}
		if ref == attendu && accepte != attendu {
			r.ajout("perdus", attendu, accepte)
		}
		for _, seuil := range []int{20, 40, 60, 80} {
			c := accepte
			if p.Score < seuil {
				c = len(noms)
			}
			r.ajout(fmt.Sprintf("seuil%d", seuil), attendu, c)
		}
	}
	// Pour les essais à six catégories, le groupe du bon sujet est fourni.
	// Cette information n'est jamais communiquée au modèle à 60 classes.
	for j := 0; j < 60; j += 6 {
		var exemples []classement.Exemple
		var cas []ligne
		for _, n := range noms[j : j+6] {
			compte := 0
			for _, t := range apprentissage {
				if t.Classe == n {
					exemples = append(exemples, t)
					compte++
					if compte == 12 {
						break
					}
				}
			}
		}
		for _, t := range tests {
			g := ids[t.Intent]
			if g >= j && g < j+6 {
				cas = append(cas, t)
			}
		}
		groupe(noms[j:j+6], exemples, cas, &r, ids)
	}
	for _, v := range r.Mesures {
		v.clore()
	}
	verifier(json.NewEncoder(os.Stdout).Encode(r))
}
