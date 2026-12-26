//go:build js && wasm

package main

import (
	"encoding/json"
	"sialors/moteur"
	"syscall/js"
)

type constat struct {
	Cas     string `json:"cas"`
	Attendu string `json:"attendu"`
	Obtenu  string `json:"obtenu"`
	OK      bool   `json:"ok"`
}

func verifierProjet(module, regle string) any {
	p, err := moteur.CompilerProjet(regle, map[string]string{"tarif": module})
	if err != nil {
		return reponse{Erreur: err.Error()}
	}
	libre, err := p.AvecCapacites("engagement")
	if err != nil {
		return reponse{Erreur: "Ajoutez « requiert engagement » à la proposition de revue."}
	}
	// Les attentes viennent de l'exercice et restent indépendantes des exemples éditables.
	var lignes []constat
	for _, essai := range []struct {
		q, prix string
		droit   bool
		attendu string
	}{
		{"4", "500", false, "conserver"},
		{"1", "2499", true, "conserver"},
		{"5", "500", false, "vérifier"},
		{"5", "500", true, "Revue des achats"},
		{"2", "1600", false, "vérifier"},
		{"6", "600", true, "Revue des achats"},
		{"3", "0", false, "METIER.MONTANT"},
		{"-1", "200", true, "METIER.MONTANT"},
	} {
		prog, droit := p, "sans droit"
		if essai.droit {
			prog, droit = libre, "avec droit"
		}
		d, err := prog.Evaluer(map[string]string{"quantite": essai.q, "prix": essai.prix})
		obtenu := d.Action
		ok := obtenu == essai.attendu
		if err != nil {
			obtenu = moteur.CodeErreur(err)
			ok = obtenu == essai.attendu
		} else if d.Action == "proposer" {
			obtenu = d.Proposition
			ok = essai.attendu == "Revue des achats" && obtenu == essai.attendu
		}
		lignes = append(lignes, constat{essai.q + " × " + essai.prix + " · " + droit, essai.attendu, obtenu, ok})
	}
	return map[string]any{"controles": lignes, "tests": p.Tester()}
}
func installerProjet() {
	js.Global().Set("sialorsProjet", js.FuncOf(func(_ js.Value, args []js.Value) any {
		if len(args) != 2 {
			return `{"erreur":"Deux fichiers attendus."}`
		}
		b, err := json.Marshal(verifierProjet(args[0].String(), args[1].String()))
		if err != nil {
			return `{"erreur":"Résultat illisible."}`
		}
		return string(b)
	}))
}
