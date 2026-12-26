//go:build js && wasm

package main

import (
	"encoding/json"
	"fmt"
	"sialors/programme"
	"syscall/js"
)

// Le programme publié est identique au cas natif. Le navigateur remplace
// uniquement le stockage et le transport. Aucun jeton de service n’est chargé.
func installerServices() {
	js.Global().Set("sialorsBoutique", js.FuncOf(func(_ js.Value, args []js.Value) any {
		erreur := func(s string) string { b, _ := json.Marshal(map[string]string{"erreur": s}); return string(b) }
		if len(args) != 3 {
			return erreur("simulation incomplète")
		}
		p, _, e := traduireWeb(args[0].String())
		if e != nil || p.Service == nil || p.Service.Tables["stock"] == nil || len(p.Service.Tables["stock"].Initial) == 0 {
			return erreur("boutique invalide")
		}
		mode, ordre := args[1].String(), args[2].String()
		article := p.Service.Tables["stock"].Initial[0]
		passage := []string{"Léa", "Noé"}
		if ordre == "noe" {
			passage[0], passage[1] = passage[1], passage[0]
		}
		if mode == "rejeu" {
			passage[1] = passage[0]
		}
		resultats := []string{}
		commandes, messages := 0, 0
		for j, qui := range passage {
			if j == 1 && mode == "rejeu" && commandes == 1 {
				resultats = append(resultats, qui+" · Même reçu")
				continue
			}
			copie := article
			commande, envoi := false, false
			effet := func(n string, v []any) (any, error) {
				switch n {
				case "stock.lire":
					return article, nil
				case "stock.modifier":
					copie = v[0].(map[string]any)
					return true, nil
				case "identifiant":
					return qui + "-001", nil
				case "commandes.creer":
					commande = true
					return true, nil
				case "expeditions.envoyer":
					if mode == "pleine" {
						return false, fmt.Errorf("file pleine")
					}
					envoi = true
					return true, nil
				}
				return nil, fmt.Errorf("accès indisponible")
			}
			_, err := p.Invoquer("reserver", programme.Options{Effet: effet}, map[string]any{"reference": "A", "quantite": int64(1)})
			if err != nil {
				texte := "Stock épuisé"
				if mode == "pleine" {
					texte = "File pleine"
				}
				resultats = append(resultats, qui+" · "+texte)
				continue
			}
			if !commande || !envoi {
				return erreur("transaction incomplète")
			}
			commandes++
			messages++
			article = copie
			resultats = append(resultats, qui+" · Réservé")
		}
		b, _ := json.Marshal(map[string]any{"demandes": resultats, "stock": article["disponible"], "commandes": commandes, "messages": messages})
		return string(b)
	}))
}
