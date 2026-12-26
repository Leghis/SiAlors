package programme

import (
	"embed"
	"slices"
)

//go:embed standard/*.sialors
var standard embed.FS

func Standard(n string) (string, bool) {
	if !NomLocal(n) {
		return "", false
	}
	b, e := standard.ReadFile("standard/" + n + ".sialors")
	return string(b), e == nil
}

var natifs = []string{"fichiers", "json", "textes", "temps", "compression", "maths", "système", "réseau", "taches", "ia"}

func Natif(n string) bool { return slices.Contains(natifs, n) }

var signatures = map[string]string{
	"textes.remplacer":    "texte texte texte texte",
	"textes.decimal":      "texte option(décimal)",
	"quotient":            "entier entier entier",
	"textes.groupe":       "texte texte entier",
	"textes.initialeDans": "texte texte booléen",
	"textes.fragments":    "texte texte texte texte liste(texte)",
	"textes.initiale":     "texte texte",
	"textes.element":      "liste(texte) entier texte",
	"textes.encadrer":     "liste(texte) entier entier texte",
	"textes.cadre":        "texte texte",
	"textes.position":     "liste(texte) texte entier",
	"monnaie":             "entier texte texte", "flottant": "entier flottant",
	"textes.majuscules": "texte texte", "textes.minuscules": "texte texte", "textes.contient": "texte texte booléen",
	"textes.decouper": "texte texte liste(texte)", "textes.correspond": "texte texte booléen", "textes.joindre": "liste(texte) texte texte",
	"textes.encoder": "texte octets", "textes.decoder": "octets texte", "textes.entier": "texte option(entier)",
	"json.lire": "texte dictionnaire(texte,texte)", "json.ecrire": "dictionnaire(texte,texte) texte",
	"temps.lireDate": "texte option(date)", "temps.lireDuree": "texte option(durée)",
	"temps.joursEntre": "date date entier", "temps.ajouterJours": "date entier date", "temps.secondes": "durée entier",
	"temps.date": "entier texte", "temps.jour": "texte entier",
	"compression.compresser": "texte octets", "compression.decompresser": "octets texte",
	"maths.racine": "flottant flottant", "maths.arrondir": "flottant entier",
	"arguments": "liste(texte)", "horloge": "entier", "hasard": "entier entier",
	"fichiers.entiers": "liste(entier)", "fichiers.lire": "texte", "fichiers.lignes": "liste(texte)", "fichiers.creer": "texte booléen", "fichiers.contenu": "liste(texte)", "environnement": "texte",
}
var acces = map[string]string{
	"fichiers.entiers": "lecture", "fichiers.lire": "lecture", "fichiers.lignes": "lecture", "fichiers.lire_csv": "lecture",
	"fichiers.creer": "écriture", "fichiers.contenu": "répertoire", "environnement": "environnement",
	"arguments": "arguments", "hasard": "hasard", "horloge": "horloge",
}

func (a *analyse) appel(n string) int {
	a.exige("(")
	if a.mod == "" {
		if r, consigner, ok := a.p.regleAppelee(n); ok {
			return a.appelRegle(r, a.liste(")"), consigner)
		}
	}
	i := instruction{op: "outil", k: valeur{s: n}}
	if n == "json.decoder" || n == "json.decoderType" || n == "json.projeter" {
		arg := a.expr(1)
		a.exige(",")
		typ := a.texte()
		a.exige(")")
		return a.appelJSON(n, arg, typ)
	}
	if x, ok := a.special(n); ok {
		return x
	}
	if droit, ok := acces[n]; ok {
		if a.p.main < 0 || a.f != a.p.fonctions[a.p.main] {
			a.err("« %s » interdit dans une fonction, un module ou un test", n)
		}
		if droit == "lecture" || droit == "écriture" || droit == "répertoire" || droit == "environnement" {
			nom := a.texte()
			droit += ":" + nom
			if n == "fichiers.lire_csv" || n == "fichiers.creer" {
				a.exige(",")
			} else if a.voir() != ")" {
				a.err("fin d’appel attendue")
			}
		}
		if !slices.Contains(a.p.Droits, droit) {
			a.err("droit à déclarer avec « requiert » dans le programme : %s", droit)
		}
		i.op = "accès"
		i.k.p = &objet{nom: droit}
		if n == "fichiers.lire_csv" {
			t := a.typeNom()
			a.exige(")")
			cs := a.p.champs[t]
			if len(cs) == 0 {
				a.err("structure de ligne attendue")
			}
			for _, c := range cs {
				if !comparable(c.t) {
					a.err("champ CSV simple attendu")
				}
			}
			return a.produit(typeDe("liste", t), i)
		}
	}
	return a.intrinseque(n, i, a.liste(")"))
}
func (a *analyse) intrinseque(n string, i instruction, vs []int) int {
	i.args = vs
	if ts, ok := typesSignatures[n]; ok {
		a.verifier(vs, ts[:len(ts)-1])
		return a.produit(ts[len(ts)-1], i)
	}
	if len(vs) == 0 {
		a.err("fonction « %s » inconnue ou arguments manquants", n)
	}
	t := a.t(vs[0])
	ps := parts(t)
	ret := ""
	nb := 1
	switch n {
	case "taille":
		if !est(t, "liste") && !est(t, "ensemble") && !est(t, "dictionnaire") && t != "texte" && t != "octets" {
			a.err("collection ou texte attendu")
		}
		ret = "entier"
	case "texte":
		if !comparable(t) {
			a.err("valeur simple attendue")
		}
		ret = "texte"
	case "fourni":
		if !est(t, "option") {
			a.err("option attendue pour fourni")
		}
		ret = "booléen"
	case "présent":
		ret = typeDe("option", t)
	case "succès", "échec":
		if len(vs) != 2 {
			a.err("deux valeurs attendues")
		}
		nb = 2
		ret = typeDe("résultat", t, a.t(vs[1]))
	case "valide", "valeur", "raison", "ou_sinon":
		if !est(t, "option") && !est(t, "résultat") {
			a.err("option ou résultat attendu")
		}
		ret = ps[0]
		if n == "valide" {
			ret = "booléen"
		}
		if n == "raison" {
			if len(ps) != 2 {
				a.err("résultat attendu")
			}
			ret = ps[1]
		}
		if n == "ou_sinon" {
			nb = 2
			if len(vs) == nb {
				a.check(vs[1], ps[0])
			}
		}
	case "contient", "chercher", "clés":
		if !est(t, "ensemble") && !est(t, "dictionnaire") {
			a.err("dictionnaire ou ensemble attendu")
		}
		if n == "clés" {
			ret = typeDe("liste", ps[0])
			break
		}
		ret = "booléen"
		nb = 2
		if len(vs) == nb {
			a.check(vs[1], ps[0])
		}
		if n == "chercher" {
			if len(ps) != 2 {
				a.err("dictionnaire attendu")
			}
			ret = typeDe("option", ps[1])
		}
	case "json.encoder", "json.encoderType":
		if !a.p.typeJSON(t) {
			a.err("type incompatible avec JSON")
		}
		ret = "texte"
	case "trier", "somme", "minimum", "maximum":
		if !est(t, "liste") || !comparable(ps[0]) || ps[0] == "booléen" {
			a.err("liste de valeurs ordonnées attendue")
		}
		ret = t
		if n != "trier" {
			ret = ps[0]
			if ret != "entier" && ret != "décimal" {
				a.err("liste de nombres exacts attendue")
			}
		}
	case "intervalle":
		a.check(vs[0], "entier")
		nb = 2
		if len(vs) == 2 {
			a.check(vs[1], "entier")
		}
		ret = "liste(entier)"
	default:
		a.err("fonction « %s » inconnue", n)
	}
	if len(vs) != nb {
		a.err("%d argument(s) attendu(s) pour %s", nb, n)
	}
	return a.produit(ret, i)
}
