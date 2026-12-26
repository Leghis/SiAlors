//go:build js && wasm

package main

import (
	"encoding/json"
	"sialors/hote"
	"sialors/moteur"
	"syscall/js"
	"time"
)

// Un Worker, un accord fictif. La page n'accepte ni identité ni document
// utilisateur. Les deux révisions affichées sont des exemples déterministes.
func installerAccord() {
	var a hote.Accord
	f := js.FuncOf(func(_ js.Value, args []js.Value) any {
		const invalide = `{"etat":"erreur","detail":"Démonstration indisponible."}`
		if len(args) != 3 {
			return invalide
		}
		d := hote.Demande{Sujet: "demo", Capacite: "partage", Revision: args[1].String(), Donnees: map[string]string{"masque": "vrai", "lignes": "120"}}
		if d.Revision == "B" {
			d.Donnees["lignes"] = "121"
		} else if d.Revision != "A" {
			return invalide
		}
		p, err := moteur.Compiler(args[2].String())
		if err != nil {
			return invalide
		}
		var etat, detail string
		switch args[0].String() {
		case "approuver":
			a.Revoquer()
			a, err = hote.Approuver(p, d, 2*time.Minute)
			if err != nil {
				return invalide
			}
			etat, detail = "accord", "Accord donné pour la version "+d.Revision+". Utilisez-le tel quel ou changez le fichier."
		case "revoquer":
			a.Revoquer()
			etat, detail = "revoque", "Accord révoqué. Essayez maintenant de l’utiliser."
		case "utiliser":
			avis, e := a.Utiliser(p, d)
			if e != nil {
				etat, detail = "refus", "Refus · "+e.Error()+"."
			} else {
				etat, detail = "utilise", avis.Proposition+" · accord utilisé. Un deuxième essai sera refusé."
			}
		default:
			return invalide
		}
		b, e := json.Marshal(map[string]string{"etat": etat, "detail": detail})
		if e != nil {
			return invalide
		}
		return string(b)
	})
	js.Global().Set("sialorsAccord", f)
}
