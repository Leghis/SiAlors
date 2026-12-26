//go:build js && wasm

// Adaptateur pour le Web Worker de l’atelier. Aucun accès au DOM.
package main

import (
	"encoding/json"
	"fmt"
	"sialors/moteur"
	"syscall/js"
)

type reponse struct {
	Capacites []string              `json:"capacites,omitempty"`
	Trace     *moteur.Trace         `json:"trace,omitempty"`
	Code      string                `json:"code,omitempty"`
	Tests     []moteur.ResultatTest `json:"tests,omitempty"`
	Bilan     *moteur.Bilan         `json:"bilan,omitempty"`
	Erreur    string                `json:"erreur,omitempty"`
}

func calcul(source, donnees, autre string, expliquer bool, droit string) reponse {
	p, err := moteur.Compiler(source)
	if err != nil {
		return reponse{Erreur: err.Error()}
	}
	r := reponse{Tests: p.Tester(), Capacites: p.Capacites()}
	if droit != "" {
		p, err = p.AvecCapacites(droit)
		if err != nil {
			r.Erreur = err.Error()
			return r
		}
	}
	if donnees == "" {
		return r
	}
	if autre == "" {
		r.Bilan, err = p.Simuler(donnees)
	} else {
		a, e := moteur.Compiler(autre)
		if e != nil {
			r.Erreur = fmt.Sprintf("Règle de référence : %s", e)
			return r
		}
		r.Bilan, err = a.Comparer(p, donnees)
	}
	if err != nil {
		r.Erreur = err.Error()
		r.Code = moteur.CodeErreur(err)
	} else if expliquer {
		t, e := p.ExpliquerPremier(donnees)
		if e != nil {
			return reponse{Erreur: e.Error()}
		}
		r.Trace = &t
	}
	return r
}
func main() {
	installerVigilance()
	installerAvis()
	installerAccord()
	installerProjet()
	installerWorkflow()
	installerProgramme()
	installerContrat()
	installerServices()
	installerEdition()
	fn := js.FuncOf(func(_ js.Value, args []js.Value) any {
		if len(args) != 3 && len(args) != 4 {
			return `{"erreur":"Trois paramètres attendus"}`
		}
		droit := ""
		if len(args) == 4 {
			droit = args[3].String()
		}
		r := calcul(args[0].String(), args[1].String(), args[2].String(), len(args) == 4, droit)
		b, err := json.Marshal(r)
		if err != nil {
			return `{"erreur":"Réponse invalide"}`
		}
		return string(b)
	})
	js.Global().Set("sialors", fn)
	select {}
}
