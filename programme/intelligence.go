package programme

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"maps"
	"sialors/classement"
	"sialors/intelligence"
	"strings"
)

var typesSignatures = make(map[string][]string)

func init() {
	for nom, s := range map[string]string{
		"confronter":      "ia.AvisDate ia.AvisDate ia.Controle ia.Politique ia.Orientation",
		"surveiller":      "ia.Serie entier ia.Diagnostic",
		"tendance":        "ia.Serie entier ia.Prevision",
		"arbitrer":        "ia.Avis ia.Controle ia.Orientation",
		"prevoirStable":   "ia.Serie entier ia.Prevision",
		"apprendreFormes": "liste(ia.Exemple) texte ia.Modele",
		"orienter":        "ia.Modele texte entier texte entier ia.Avis",
		"prevoir":         "ia.Serie entier ia.Prevision",
		"delai":           "liste(entier) ia.Serie entier ia.Prevision",
		"rythme":          "ia.Serie entier entier entier ia.Alerte",
		"anomalie":        "ia.Serie entier entier ia.Alerte",
		"choisir":         "entier entier entier liste(ia.Offre) entier ia.Plan",
		"empreinte":       "liste(texte) texte",
		"apprendre":       "liste(ia.Exemple) texte ia.Modele",
		"renforcer":       "liste(ia.Exemple) texte ia.Modele",
		"classer":         "ia.Modele texte entier ia.Avis",
		"evaluer":         "ia.Modele liste(ia.Exemple) entier ia.Bilan",
	} {
		signatures["ia."+nom] = s
	}
	for nom, s := range signatures {
		typesSignatures[nom] = strings.Fields(s)
	}
}

var champsIA = func() map[string][]symbole {
	champs := map[string][]symbole{}
	for nom, s := range map[string]string{
		"AvisDate":    "avis:ia.Avis reference:texte politique:texte emis:entier",
		"Politique":   "reference:texte version:texte local:texte second:texte maintenant:entier validite:entier",
		"Controle":    "classes:liste(texte) autorise:booléen ambigu:booléen minimum:entier",
		"Orientation": "classe:texte motif:texte relire:booléen",
		"Serie":       "version:texte valeurs:liste(entier)",
		"Diagnostic":  "valeur:entier bas:entier haut:entier erreur:entier temoins:entier methode:texte incertain:booléen version:texte dernier:entier mediane:entier suite:entier motif:texte politique:texte",
		"Prevision":   "valeur:entier bas:entier haut:entier erreur:entier temoins:entier methode:texte incertain:booléen version:texte",
		"Alerte":      "centre:entier rayon:entier anormale:booléen version:texte",
		"Offre":       "nom:texte prix:entier delai:entier capacite:entier",
		"Plan":        "fournisseur:texte quantite:entier montant:entier ecartees:entier motif:texte incertain:booléen",
		"Exemple":     "classe:texte phrase:texte",
		"Avis":        "classe:texte score:entier relire:booléen version:texte",
		"Bilan":       "justes:entier erreurs:entier relectures:entier version:texte",
	} {
		for _, def := range strings.Fields(s) {
			x, t, _ := strings.Cut(def, ":")
			champs["ia."+nom] = append(champs["ia."+nom], symbole{nom: x, t: t})
		}
	}
	for k, v := range champs {
		champs[k] = v[:len(v):len(v)]
	}
	return champs
}()

// Les descriptions intégrées sont immuables. Chaque projet reçoit sa
// propre table et ne peut agrandir une tranche partagée.
func champsInitiaux() map[string][]symbole { return maps.Clone(champsIA) }

type modeleLocal struct {
	v      string
	modele *classement.Modele
	cle    *objet
}

func (m *machine) lignesIA(v valeur) []int64 { return m.lireSerie(v, nil) }
func (m *machine) lireSerie(v valeur, tampon []int64) []int64 {
	n := len(v.p.seq)
	if n < 1 || n > 4096 {
		panic("série de 1 à 4096 observations attendue")
	}
	m.reserve(n * 40)
	m.facture(n * 3)
	r := tampon
	if cap(r) < n {
		r = make([]int64, n)
	} else {
		r = r[:n]
	}
	for i, x := range v.p.seq {
		r[i] = x.n
	}
	return r
}
func versionIA(s string) string {
	if len(s) > 64 || !NomLocal(s) {
		panic("version du modèle invalide")
	}
	return s
}
func (m *machine) fiche(ancien *objet, vs ...any) valeur {
	v := m.reutiliser(ancien, len(vs))
	for j, x := range vs {
		switch a := x.(type) {
		case int:
			v.seq[j].n = int64(a)
		case int64:
			v.seq[j].n = a
		case bool:
			v.seq[j] = vrai(a)
		case string:
			v.seq[j] = m.chaine(a)
		default:
			panic("type de champ inconnu")
		}
	}
	return valeur{p: v}
}
func (m *machine) conseil(i *instruction, r []valeur) valeur {
	arg := func(j int) valeur { return r[i.args[j]] }
	n := i.k.s
	m.facture(8)
	var ancien *objet
	if i.temporaire {
		ancien = r[i.d].p
	}
	switch n {
	case "ia.empreinte":
		l := arg(0).p.seq
		if len(l) > 128 {
			panic("trop de champs pour le dossier")
		}
		v := make([]string, len(l))
		total := 0
		for j, x := range l {
			total += len(x.s)
			if total > 65536 {
				panic("dossier trop volumineux")
			}
			v[j] = x.s
		}
		m.reserve(total*6 + len(l)*32)
		m.facture(total/8 + len(l))
		b, _ := json.Marshal(v)
		return m.chaine(fmt.Sprintf("%x", sha256.Sum256(b)))
	case "ia.arbitrer", "ia.confronter":
		j := 1
		if n == "ia.confronter" {
			j = 2
		}
		controle := arg(j).p.seq
		classes := controle[0].p.seq
		seuil := controle[3].n
		if seuil < 0 || seuil > 100 || len(classes) < 2 || len(classes) > 64 {
			panic("seuil ou liste de classes invalide")
		}
		m.reserve(16 * len(classes))
		m.facture(1 + len(classes)*len(classes))
		etiquettes := make([]string, len(classes))
		for i, c := range classes {
			m.facture(1 + len(c.s))
			etiquettes[i] = c.s
		}
		if n == "ia.confronter" {
			politique := arg(3).p.seq
			m.facture(128)
			prendre := func(x valeur) intelligence.AvisDate {
				date := x.p.seq
				a := date[0].p.seq
				return intelligence.AvisDate{Reference: date[1].s, Politique: date[2].s, Emis: date[3].n, Classe: a[0].s, Score: a[1].n, Relire: a[2].n != 0, Version: a[3].s}
			}
			cadre := intelligence.PolitiqueAvis{Reference: politique[0].s, Version: politique[1].s, Local: politique[2].s, Second: politique[3].s, Maintenant: politique[4].n, Validite: politique[5].n, Classes: etiquettes, Refus: controle[1].n == 0, Ambigu: controle[2].n != 0, Minimum: seuil}
			z := intelligence.Confronter(cadre, prendre(arg(0)), prendre(arg(1)))
			return m.fiche(ancien, z.Classe, z.Motif, z.Relire)
		}
		avis := arg(0).p.seq
		score := avis[1].n
		z := intelligence.Concilier(intelligence.Dossier{Classe: avis[0].s, Classes: etiquettes, Refus: controle[1].n == 0, Ambigu: controle[2].n != 0, Relire: avis[2].n != 0 || score < seuil || score > 100}, nil)
		return m.fiche(ancien, z.Classe, z.Motif, z.Relire)
	case "ia.surveiller", "ia.tendance", "ia.prevoirStable", "ia.prevoir", "ia.delai", "ia.anomalie", "ia.rythme":
		k := 0
		if n == "ia.delai" {
			k = 1
		}
		s := arg(k).p.seq
		version := versionIA(s[0].s)
		var tampon [64]int64
		xs := m.lireSerie(s[1], tampon[:])
		var p intelligence.Prevision
		var e error
		if n == "ia.rythme" {
			al, err := intelligence.Rythme(xs, arg(1).n, arg(2).n, arg(3).n)
			if err != nil {
				panic(err.Error())
			}
			return m.fiche(ancien, al.Centre, al.Rayon, al.Anormale, version)
		} else if n == "ia.anomalie" {
			al, e := intelligence.Anomalie(xs, arg(1).n, arg(2).n)
			if e != nil {
				panic(e.Error())
			}
			return m.fiche(ancien, al.Centre, al.Rayon, al.Anormale, version)
		} else if n == "ia.tendance" || n == "ia.surveiller" {
			if arg(1).n < 1 || arg(1).n > 90 {
				panic("horizon de 1 à 90 attendu")
			}
			m.facture(8000)
			d, err := intelligence.Surveiller(xs, int(arg(1).n))
			if err != nil {
				panic(err.Error())
			}
			if n == "ia.surveiller" {
				return m.fiche(ancien, d.Valeur, d.Bas, d.Haut, d.Erreur, d.Temoins, d.Methode, d.Incertain, version, d.Dernier, d.Mediane, d.Suite, d.Motif, d.Politique)
			}
			p = d.Prevision
		} else if n == "ia.prevoirStable" {
			p, e = intelligence.PrevoirStable(xs, int(arg(1).n))
		} else if n == "ia.prevoir" {
			p, e = intelligence.Prevoir(xs, int(arg(1).n))
		} else {
			p, e = intelligence.Delai(m.lignesIA(arg(0)), xs, arg(2).n)
		}
		if e != nil {
			panic(e.Error())
		}
		return m.fiche(ancien, p.Valeur, p.Bas, p.Haut, p.Erreur, p.Temoins, p.Methode, p.Incertain, version)
	case "ia.choisir":
		xs := arg(3).p.seq
		if len(xs) > 4096 {
			panic("4096 offres au maximum")
		}
		m.reserve(48 * len(xs))
		m.facture(4 * len(xs))
		var espace [8]intelligence.Offre
		var offres []intelligence.Offre
		if len(xs) <= 8 {
			offres = espace[:len(xs)]
		} else {
			offres = make([]intelligence.Offre, len(xs))
		}
		for j, x := range xs {
			z := x.p.seq
			offres[j] = intelligence.Offre{Nom: z[0].s, Prix: z[1].n, Delai: z[2].n, Capacite: z[3].n}
		}
		p, e := intelligence.Choisir(arg(0).n, arg(1).n, arg(2).n, offres, arg(4).n)
		if e != nil {
			panic(e.Error())
		}
		return m.fiche(ancien, p.Fournisseur, p.Quantite, p.Montant, p.Ecartees, p.Motif, p.Incertain)
	case "ia.apprendreFormes", "ia.apprendre", "ia.renforcer":
		if m.apprentissage || m.p.Service != nil || m.imbrique {
			panic("apprentissage réservé à un programme local, une fois par exécution")
		}
		m.apprentissage = true
		version := versionIA(arg(1).s)
		xs := arg(0).p.seq
		if len(xs) > classement.MaxExemples {
			panic("trop d’exemples")
		}
		m.facture(200 * len(xs))
		m.reserve(40 * len(xs))
		exemples := make([]classement.Exemple, len(xs))
		for j, x := range xs {
			exemples[j] = classement.Exemple{Classe: x.p.seq[0].s, Texte: x.p.seq[1].s}
		}
		apprendre := classement.Apprendre
		if n == "ia.apprendreFormes" {
			apprendre = classement.ApprendreFormes
		} else if n == "ia.renforcer" {
			apprendre = classement.Renforcer
		}
		modele, e := apprendre(exemples)
		if e != nil {
			panic(e.Error())
		}
		cle := m.objet(0, false)
		m.classifieur = &modeleLocal{version, modele, cle}
		return valeur{p: cle}
	case "ia.orienter", "ia.classer", "ia.evaluer":
		c := m.classifieur
		if c == nil || c.cle != arg(0).p || arg(2).n < 0 || arg(2).n > 100 {
			panic("modèle ou seuil invalide")
		}
		if n == "ia.orienter" {
			if arg(4).n < arg(2).n || arg(4).n > 100 {
				panic("seuil sensible invalide")
			}
			m.facture(256 + len(arg(1).s))
			z, e := c.modele.Orienter(arg(1).s, int(arg(2).n), arg(3).s, int(arg(4).n))
			if e != nil {
				panic("texte ou politique de classement invalide")
			}
			return m.fiche(ancien, z.Classe, z.Score, z.Indice == 0, c.v)
		}
		classer := func(s string) classement.Resultat {
			m.facture(256 + len(s))
			v, e := c.modele.Classer(s, int(arg(2).n))
			if e != nil {
				return classement.Resultat{Classe: "inconnu"}
			}
			return v
		}
		if n == "ia.classer" {
			z := classer(arg(1).s)
			return m.fiche(ancien, z.Classe, z.Score, z.Indice == 0, c.v)
		}
		a, b, d := 0, 0, 0
		for _, v := range arg(1).p.seq {
			z := classer(v.p.seq[1].s)
			if z.Indice == 0 {
				d++
			} else if z.Classe == v.p.seq[0].s {
				a++
			} else {
				b++
			}
		}
		return m.fiche(ancien, a, b, d, c.v)
	}
	panic("opération IA inconnue")
}
