package main

import (
	"encoding/json"
	"os"
	"sialors/moteur"
	"strconv"
	"strings"
	"time"
)

var prior = moteur.Decision{Action: "proposer", Proposition: "Prioritaire", Ligne: 6}
var tard = moteur.Decision{Action: "conserver", Ligne: 7}
var fait = moteur.Decision{Action: "conserver", Ligne: 5}
var controle = moteur.Decision{Action: "vérifier", Ligne: 4}

var garder4 = moteur.Decision{Ligne: 4, Action: "conserver"}
var garder6 = moteur.Decision{Ligne: 6, Action: "conserver"}
var relance = moteur.Decision{Ligne: 5, Action: "proposer", Proposition: "Prévenir le responsable"}
var refus5 = moteur.Decision{Ligne: 5, Action: "vérifier"}
var refus6 = moteur.Decision{Ligne: 6, Action: "vérifier"}
var inspection = moteur.Decision{Ligne: 5, Action: "proposer", Proposition: "Inspection"}

func check(cond bool) {
	if !cond {
		panic("invalide")
	}
}
func decision(r string, t, limit int) moteur.Decision {
	if r == "inconnue" {
		return controle
	}
	if r == "humaine" {
		return fait
	}
	if t >= limit {
		return prior
	}
	return tard
}
func read(path string) string { b, err := os.ReadFile(path); check(err == nil); return string(b) }

type avis [3]any
type paire struct{ avant, apres moteur.Decision }

func regles(id string) (*moteur.Programme, *moteur.Programme) {
	var a, b string
	switch id {
	case "site", "varie":
		a = read("../exemples/support/avant.sialors")
		b = read("../exemples/support/apres.sialors")
	case "reserve", "diffusion", "rendement", "echeance", "export", "qualite", "location", "entretien", "achats", "tri", "recours", "relais", "colisage":
		b = read("../projets/controles/" + id + ".sialors")
		switch id {
		case "recours":
			a = strings.Replace(b, "ecart >= 0", "ecart >= 24", 1)
		case "relais":
			a = strings.Replace(b, "marge <= 0", "marge <= -6", 1)
		case "colisage":
			a = strings.Replace(b, "complets >= 4", "complets >= 6", 1)
		case "location":
			a = strings.Replace(b, "jours > 5", "jours > 7", 1)
		case "entretien":
			a = strings.Replace(b, "revision, 60", "revision, 90", 1)
		case "achats":
			a = strings.Replace(b, "montant >= 2500", "montant >= 5000", 1)
		case "tri":
			a = strings.Replace(b, "message, 80", "message, 60", 1)
		case "echeance":
			a = strings.Replace(b, "2027-03-31", "2027-01-31", 1)
		case "export":
			a = strings.Replace(b, "lignes >= 100", "lignes >= 200", 1)
		case "qualite":
			a = strings.Replace(b, "controlees * 2", "controlees * 3", 1)
		case "reserve":
			a = strings.Replace(b, "reste < 5", "reste < 2", 1)
		case "diffusion":
			a = strings.Replace(b, "fichiers > 0", "fichiers > 1", 1)
		case "rendement":
			a = strings.Replace(b, "cadence < 12", "cadence < 10", 1)
		}
		check(a != b)
	default:
		panic("scénario inconnu")
	}
	x, e := moteur.Compiler(a)
	check(e == nil)
	y, e := moteur.Compiler(b)
	check(e == nil)
	return x, y
}

// Ce témoin ne lit que des dates fixes AAAA-MM-JJ. Le test le confronte
// au calendrier de la bibliothèque standard, indépendamment du moteur.
func dateValide(r string) bool {
	if len(r) != 10 || r[4] != '-' || r[7] != '-' {
		return false
	}
	n := 0
	for i := range len(r) {
		if i == 4 || i == 7 {
			continue
		}
		if r[i] < '0' || r[i] > '9' {
			return false
		}
		n = n*10 + int(r[i]-'0')
	}
	a, m, j := n/10000, n/100%100, n%100
	if a == 0 || m < 1 || m > 12 || j == 0 {
		return false
	}
	switch m {
	case 2:
		return j <= 28 || j == 29 && (a%400 == 0 || a%4 == 0 && a%100 != 0)
	case 4, 6, 9, 11:
		return j <= 30
	default:
		return j <= 31
	}
}

func temoins(id string) (string, func(string, string) paire) {
	const header = "id,réponse,attente"
	bas := moteur.Decision{Action: "vérifier", Ligne: 9}
	ok := moteur.Decision{Action: "conserver", Ligne: 11}
	switch id {
	case "recours":
		return "id,message,heures", fluxSupport
	case "relais":
		return "id,incident,heures", fluxRelais
	case "colisage":
		return "id,pieces,capacite", fluxCarton
	case "tri":
		return "id,message,urgent", message
	case "location":
		return "id,depart,retour", calendrier(true)
	case "entretien":
		return "id,revision,visite", calendrier(false)
	case "achats":
		return "id,quantite,prix", commande
	case "site", "varie":
		return header, func(r, v string) paire {
			check(r == "automatique" || r == "aucune" || r == "humaine" || r == "inconnue")
			val, ok := strings.CutSuffix(v, " min")
			check(ok)
			n, err := strconv.Atoi(val)
			check(err == nil && n >= 0)
			return paire{decision(r, n, 240), decision(r, n, 120)}
		}
	case "echeance":
		return "id,expiration,renouvele", func(r, v string) paire {
			check(dateValide(r) && (v == "vrai" || v == "faux"))
			if v == "vrai" {
				return paire{garder4, garder4}
			}
			dec := func(fin string) moteur.Decision {
				if r <= fin {
					return relance
				}
				return garder6
			}
			return paire{dec("2027-01-31"), dec("2027-03-31")}
		}
	case "export":
		return "id,masque,lignes", func(r, v string) paire {
			n, e := strconv.Atoi(v)
			check(e == nil && n > 0 && (r == "vrai" || r == "faux"))
			if r == "faux" {
				return paire{refus5, refus5}
			}
			dec := func(seuil int) moteur.Decision {
				if n >= seuil {
					return refus6
				}
				return tard
			}
			return paire{dec(200), dec(100)}
		}
	case "qualite":
		return "id,controlees,defauts", func(r, v string) paire {
			a, e := strconv.Atoi(r)
			check(e == nil && a >= 1 && a <= 1000000)
			b, e := strconv.Atoi(v)
			check(e == nil && b >= 0 && b <= a)
			dec := func(seuil int) moteur.Decision {
				if b*100 >= a*seuil {
					return inspection
				}
				return garder6
			}
			return paire{dec(3), dec(2)}
		}
	case "diffusion":
		return "id,message.externe,message.fichiers", func(r, v string) paire {
			n, err := strconv.Atoi(v)
			check(err == nil && n >= 0 && (r == "vrai" || r == "faux"))
			calcul := func(seuil int) moteur.Decision {
				if r == "vrai" && n > seuil {
					return moteur.Decision{Action: "vérifier", Ligne: 8}
				}
				return moteur.Decision{Action: "conserver", Ligne: 9}
			}
			return paire{calcul(1), calcul(0)}
		}
	case "reserve", "rendement":
		entete := "id,article.stock,article.quantite"
		if id == "rendement" {
			entete = "id,lot.pieces,lot.heures"
		}
		return entete, func(r, v string) paire {
			a, e := strconv.Atoi(r)
			check(e == nil && a >= 0)
			b, e := strconv.Atoi(v)
			check(e == nil && b >= 0)
			n, lo, hi, texte := a-b, 2, 5, "Réassort"
			if id == "rendement" {
				if b == 0 || a%b != 0 {
					return paire{bas, bas}
				}
				n, lo, hi, texte = a/b, 10, 12, "Renfort"
			} else {
				check(b > 0)
			}
			calcul := func(seuil int) moteur.Decision {
				if n < 0 {
					return bas
				}
				if n < seuil {
					return moteur.Decision{Action: "proposer", Proposition: texte, Ligne: 10}
				}
				return ok
			}
			return paire{calcul(lo), calcul(hi)}
		}
	}
	panic("scénario inconnu")
}
func direct(src string) *moteur.Bilan { return directCas(src, "site", nil) }
func directCas(src, id string, notes *[]avis) *moteur.Bilan {
	h, f := temoins(id)
	entete, corps, ok := strings.Cut(src, "\n")
	check(ok && h == entete)
	ids := make(map[string]struct{}, strings.Count(corps, "\n"))
	out := &moteur.Bilan{Details: make([]moteur.Detail, 0, 200), Decisions: map[string]int{}}
	var totaux [32]int
	var verdicts [32]moteur.Decision
	for line := range strings.Lines(corps) {
		k, reste, ok := strings.Cut(strings.TrimSuffix(line, "\n"), ",")
		check(ok && k != "")
		ids[k] = struct{}{}
		check(len(ids) > out.Total)
		r, v, ok := strings.Cut(reste, ",")
		check(ok)
		p := f(r, v)
		if notes != nil {
			*notes = append(*notes, avis{k, p.avant, p.apres})
		}
		out.Total++
		totaux[p.apres.Ligne]++
		verdicts[p.apres.Ligne] = p.apres
		if !p.avant.Identique(p.apres) {
			out.Changements++
			if len(out.Details) < 200 {
				avant := p.avant
				out.Details = append(out.Details, moteur.Detail{ID: k, Avant: &avant, Apres: p.apres})
			} else {
				out.Tronque = true
			}
		}
	}
	for i, n := range totaux {
		if n > 0 {
			out.Decisions[verdicts[i].String()] += n
		}
	}
	return out
}

// Hors mesure, deux simulations par tranche de 200 donnent accès à
// toutes les décisions, y compris celles qui ne changent jamais.
func toutes(a, b *moteur.Programme, src string) []avis {
	head, body, _ := strings.Cut(src, "\n")
	lignes := strings.Split(strings.TrimSuffix(body, "\n"), "\n")
	r := make([]avis, 0, len(lignes))
	for i := 0; i < len(lignes); i += 200 {
		csv := head + "\n" + strings.Join(lignes[i:min(i+200, len(lignes))], "\n") + "\n"
		av, e := a.Simuler(csv)
		check(e == nil)
		ap, e := b.Simuler(csv)
		check(e == nil)
		for j, d := range av.Details {
			check(d.ID == ap.Details[j].ID)
			r = append(r, avis{d.ID, d.Apres, ap.Details[j].Apres})
		}
	}
	return r
}

// Vérifier hors chronomètre le chemin qui partage des calculs contre
// deux exécutions séparées. Les changements après la 200e ligne comptent
// également, y compris leur ordre, leur identifiant et les numéros de ligne.
func verifierPartage(a, b *moteur.Programme, src string, notes []avis) {
	complet, e := a.ComparerTout(b, src)
	check(e == nil && !complet.Tronque && complet.Total == len(notes))
	k := 0
	for _, ligne := range notes {
		avant, apres := ligne[1].(moteur.Decision), ligne[2].(moteur.Decision)
		if avant.Identique(apres) {
			continue
		}
		check(k < len(complet.Details))
		d := complet.Details[k]
		check(d.ID == ligne[0].(string) && d.Avant != nil && *d.Avant == avant && d.Apres == apres)
		k++
	}
	check(k == complet.Changements && k == len(complet.Details))
}

func main() {
	mode, chemin, id := os.Args[1], os.Args[2], os.Args[3]
	if id == "uniques" {
		id = "tri"
	}
	src := read(chemin)
	a, b := regles(id)
	var result *moteur.Bilan
	var notes []avis
	var times []float64
	for i := -12; i < 25; i++ {
		debut := time.Now()
		if mode == "sialors" {
			var e error
			result, e = a.Comparer(b, src)
			check(e == nil)
		} else if mode == "specialise" {
			result = specialise(src, id)
		} else {
			check(mode == "go")
			result = directCas(src, id, nil)
		}
		duree := time.Since(debut).Nanoseconds()
		check(result.Total == 10000)
		if i >= 0 {
			times = append(times, float64(duree)/1e6)
		}
	}
	if len(os.Args) > 4 {
		if mode == "sialors" {
			notes = toutes(a, b, src)
			verifierPartage(a, b, src, notes)
		} else {
			directCas(src, id, &notes)
		}
	}
	check(json.NewEncoder(os.Stdout).Encode([]any{times, result, notes}) == nil)
}
