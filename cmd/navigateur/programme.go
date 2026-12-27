//go:build js && wasm

package main

import (
	"encoding/json"
	"fmt"
	"sialors/programme"
	"syscall/js"
)

func installerProgramme() {
	js.Global().Set("sialorsProgramme", js.FuncOf(func(_ js.Value, args []js.Value) any {
		reponse := func(v any) string { b, _ := json.Marshal(v); return string(b) }
		erreur := func(v any) string { return reponse(programme.RapportErreur(v)) }
		if len(args) < 1 || len(args) > 4 || args[0].Type() != js.TypeString {
			return erreur("un programme attendu")
		}
		s := args[0].String()
		if len(s) > 65536 {
			return erreur("Le programme dépasse 64 Kio.")
		}
		// L'appel historique avec une seule règle reste valable. Un objet
		// de fichiers ouverts fournit les autres projets, sans aucun accès hôte.
		ouverts := map[string]string{}
		if len(args) >= 2 {
			switch args[1].Type() {
			case js.TypeString:
				if len(args[1].String()) > 65536 {
					return erreur("Règle trop longue.")
				}
				ouverts["garantie"] = args[1].String()
			case js.TypeObject:
				if js.Global().Get("Array").Call("isArray", args[1]).Bool() {
					return erreur("Fichiers ouverts invalides.")
				}
				noms := js.Global().Get("Object").Call("keys", args[1])
				if noms.Length() > 32 {
					return erreur("32 modules au maximum.")
				}
				total := len(s)
				for j := 0; j < noms.Length(); j++ {
					nom := noms.Index(j).String()
					if !programme.NomLocal(nom) || args[1].Get(nom).Type() != js.TypeString {
						return erreur("Nom ou contenu de module invalide.")
					}
					contenu := args[1].Get(nom).String()
					total += len(contenu)
					if len(contenu) > 65536 || total > programme.MaxSource {
						return erreur("Chaque fichier est limité à 64 Kio et le projet à 256 Kio.")
					}
					ouverts[nom] = contenu
				}
			default:
				return erreur("Fichiers ouverts invalides.")
			}
		}
		verifier := len(args) >= 3 && args[2].Type() == js.TypeBoolean && args[2].Bool()
		if len(args) >= 3 && args[2].Type() != js.TypeBoolean {
			return erreur("Mode de vérification invalide.")
		}
		lire := func(n string) (string, error) {
			v, ok := ouverts[n]
			if !ok {
				return "", fmt.Errorf("ouvrez %s.sialors dans le même dossier", n)
			}
			return v, nil
		}
		p, _, e := traduireProjetWeb(s, lire)
		if e != nil {
			return erreur(e)
		}
		if len(args) == 4 {
			if args[3].Type() != js.TypeString || args[3].String() != "emettre-c" || verifier {
				return erreur("Cible de calcul invalide.")
			}
			code, err := p.SourceC()
			if err != nil {
				return erreur(err)
			}
			return reponse(map[string]any{"sourceC": code, "nom": p.Nom()})
		}
		if verifier {
			return reponse(map[string]any{"valide": true, "nom": p.Nom(), "service": p.Service != nil, "droits": p.Droits})
		}
		if p.Service != nil {
			b, _ := json.Marshal(map[string]string{"limite": "Service valide. Lancez-le sur votre ordinateur. Les ports et la base de données restent fermés dans le navigateur."})
			return string(b)
		}
		if len(p.Droits) > 0 {
			return `{"limite":"Programme valide. Aucun droit système dans cet atelier. Exécutez ce projet sur votre ordinateur avec ses permissions."}`
		}
		tests, e := p.Tester()
		if e != nil {
			return erreur(e)
		}
		r, e := p.Executer(programme.Options{Budget: 2000000})
		if e != nil {
			return erreur(e)
		}
		r.Tests = tests.Tests
		if len(r.Sortie) > 32768 {
			return erreur("La sortie dépasse 32 Kio dans cet atelier.")
		}
		b, _ := json.Marshal(r)
		return string(b)
	}))
}
