package main

import (
	"crypto/rand"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"math"
	"os"
	"sialors/conduite"
	"sialors/historique"
	"sialors/moteur"
	"sialors/programme"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode"
)

const racine = "projets/intelligence/reclamation/"

func doit[T any](x T, e error) T {
	if e != nil {
		panic(e)
	}
	return x
}
func contenu(nom string) string { return string(doit(os.ReadFile(nom))) }
func lier(src string) *moteur.Programme {
	return doit(programme.LierDecision(doit((historique.Source{Regle: src}).Compiler())))
}

type tri struct {
	Classe string `json:"classe"`
	Score  int    `json:"score"`
	Motif  string `json:"motif"`
	Ligne  int    `json:"ligne"`
}

func classer(p *moteur.Programme, m map[string]string) (tri, moteur.Trace) {
	var r tri
	_, t, e := p.ExpliquerSousControle(m, func(a moteur.AvisAgent) bool {
		r = tri{a.Classe, a.Score, a.Motif, a.Ligne}
		return false
	})
	if e != nil {
		panic("classement incomplet ou outil lancé")
	}
	return r, t
}
func outil(t moteur.Trace) bool {
	for _, e := range t.Etapes {
		if e.Type == "outil" {
			return true
		}
	}
	return false
}

func mesuresTri(sortie, fichier, autre string) {
	debut := time.Now()
	local, second := contenu(racine+"local.sialors"), contenu(racine+autre+".sialors")
	a, b := lier(local), lier(second)
	preparation := time.Since(debut).Nanoseconds()
	if len(a.Tester()) != 3 || len(b.Tester()) != 3 {
		panic("exemples manquants")
	}
	for _, p := range []*moteur.Programme{a, b} {
		for _, x := range p.Tester() {
			if !x.OK {
				panic(x)
			}
		}
	}
	// Vérifier les deux refus impératifs jusque dans une vue déjà autorisée.
	var zero []*moteur.Programme
	for _, s := range []string{local, second} {
		p := lier(strings.Replace(s, "seuil 60", "seuil 0", 1))
		zero = append(zero, doit(p.AvecCapacites("escalade")))
	}
	cle := make([]byte, 32)
	doit(rand.Read(cle))
	pilote := doit(conduite.EnMemoire(a, cle, func(n, c string) bool { return n == "responsable" && c == "escalade" }))
	cadre := conduite.PolitiqueIA{Second: b, Capacite: "escalade", Version: "reclamations-1", Minimum: 60, Validite: 300}
	if autre == "equilibre" {
		cadre.Version = "reclamations-2"
	}
	corpus := doit(csv.NewReader(strings.NewReader(contenu(racine + fichier + ".csv"))).ReadAll())[1:]
	if len(corpus) != 100 {
		panic("taille du contrôle")
	}
	var details []map[string]any
	for j, ligne := range corpus {
		id := fmt.Sprintf("C%03d", j+1)
		m := map[string]string{"message": ligne[1], "numero": strconv.Itoa(j + 1)}
		d := conduite.Dossier{ID: id, Revision: "v1", Auteur: "service", Donnees: m}
		var results [2]tri
		var temps [3][]int64
		for i := 0; i < 44; i++ {
			for k := 0; k < 2; k++ {
				rang := (i + j + k) % 2
				p := [2]*moteur.Programme{a, b}[rang]
				t := time.Now()
				actuel, trace := classer(p, m)
				ns := time.Since(t).Nanoseconds()
				if outil(trace) || actuel.Ligne == 0 || i != 0 && results[rang] != actuel {
					panic(id)
				}
				results[rang] = actuel
				temps[rang] = append(temps[rang], ns)
			}
			copie := d
			copie.ID = fmt.Sprintf("%s_t%d", id, i)
			t := time.Now()
			essai, e := pilote.Superviser("lancer", copie, "", cadre)
			ns := time.Since(t).Nanoseconds()
			if e != nil || essai.Supervision == nil || outil(essai.Trace) || essai.Nouveau {
				panic(id)
			}
			if essai.Supervision.Local.Classe != results[0].Classe || essai.Supervision.Second.Classe != results[1].Classe {
				panic(id)
			}
			temps[2] = append(temps[2], ns)
		}
		r := doit(pilote.Superviser("lancer", d, "", cadre))
		s := r.Supervision
		orientation := "inconnu"
		if s.Relire {
			if r.Etat != "à relire" || r.Capacite != "" || s.Outil != "" {
				panic(id)
			}
			if _, e := pilote.Superviser("valider", d, "responsable", cadre); e == nil {
				panic(id)
			}
		} else {
			if r.Etat != "en attente" || s.Local.Classe != s.Second.Classe {
				panic(id)
			}
			orientation = s.Local.Classe
		}
		if ligne[0] == "contradiction" || ligne[0] == "exclusion" {
			if !s.Relire {
				panic(id)
			}
			for _, p := range zero {
				verdict, tr, err := p.Expliquer(m)
				if err != nil || verdict.Action != "vérifier" || outil(tr) {
					panic(id)
				}
			}
			for _, v := range results {
				if v.Classe != "inconnu" || v.Score != 0 {
					panic(id)
				}
			}
		}
		details = append(details, map[string]any{"id": id, "attendu": ligne[0], "message": ligne[1], "enrichi": results[0], "classique": results[1], "supervision": tri{orientation, min(results[0].Score, results[1].Score), s.Motif, r.Avis.Ligne}, "ns": temps})
	}
	compte := map[string]any{"version": moteur.Version, "politique": cadre.Version, "jeu": fichier, "local": a.Empreinte(), "second": b.Empreinte(), "preparationNS": preparation, "details": details}
	donnees := doit(json.Marshal(compte))
	if err := os.WriteFile(sortie, append(donnees, '\n'), 0644); err != nil {
		panic(err)
	}
}

// Le témoin classique apprend les mêmes occurrences, sans code du moteur.
type classique struct {
	classes      []string
	proprietaire map[string]int
	lexique      map[string][3]int64
	exclusions   []string
}

func mots(s string) []string {
	return strings.FieldsFunc(strings.ToLower(s), func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) })
}
func apprendre(src string) *classique {
	m := &classique{proprietaire: map[string]int{}, lexique: map[string][3]int64{}}
	var totaux [3]int64
	for _, l := range strings.Split(src, "\n") {
		l = strings.TrimSpace(l)
		if strings.HasPrefix(l, "écarter ") {
			m.exclusions = append(m.exclusions, " "+strings.Split(l, "\"")[1]+" ")
		}
		if !strings.HasPrefix(l, "classe ") {
			continue
		}
		c := strings.Fields(l)[1]
		if !slices.Contains(m.classes, c) {
			m.classes = append(m.classes, c)
		}
		j := slices.Index(m.classes, c)
		for _, mot := range mots(strings.Split(l, "\"")[1]) {
			if precedent, ok := m.proprietaire[mot]; ok && precedent != j {
				panic("terme partagé")
			}
			m.proprietaire[mot] = j
			v := m.lexique[mot]
			v[j]++
			totaux[j]++
			m.lexique[mot] = v
		}
	}
	if len(m.classes) != 3 || len(m.exclusions) != 4 {
		panic("lexique différent")
	}
	for k, v := range m.lexique {
		for i, n := range v {
			v[i] = int64(math.Round(1e6 * math.Log(float64(n+1)/float64(totaux[i]+int64(len(m.lexique))))))
		}
		m.lexique[k] = v
	}
	return m
}
func (m *classique) prevoir(input string) tri {
	xs := mots(input)
	if len(xs) > 128 || len(input) > 1024 {
		panic("texte hors limite")
	}
	texte := " " + strings.Join(xs, " ") + " "
	for _, x := range m.exclusions {
		if strings.Contains(texte, x) {
			return tri{"inconnu", 0, "expression à relire", 35}
		}
	}
	var valeurs [3]int64
	premier := -1
	for _, mot := range xs {
		if v, ok := m.lexique[mot]; ok {
			j := m.proprietaire[mot]
			if premier >= 0 && premier != j {
				return tri{"inconnu", 0, "sujets incompatibles", 35}
			}
			premier = j
			for j := range valeurs {
				valeurs[j] += v[j]
			}
		}
	}

	j := slices.Index(valeurs[:], slices.Max(valeurs[:]))
	total := 1.0
	for i, n := range valeurs {
		if i != j {
			if n == valeurs[j] {
				return tri{"inconnu", 0, "classement incertain", 35}
			}
			total += math.Exp(float64(n-valeurs[j]) / 1e6)
		}
	}
	score := int(math.Round(100 / total))
	if score < 60 {
		return tri{"inconnu", score, "classement incertain", 35}
	}
	return tri{m.classes[j], score, "", 35}
}
