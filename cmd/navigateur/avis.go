//go:build js && wasm

package main

import (
	"encoding/json"
	"sialors/historique"
	"sialors/programme"
	"syscall/js"
)

// Une instance par worker, aucune autorisation ou ressource de l’hôte.
func installerAvis() {
	var atelier *historique.Atelier
	js.Global().Set("sialorsAvis", js.FuncOf(func(_ js.Value, a []js.Value) any {
		repondre := func(x any) string { v, _ := json.Marshal(x); return string(v) }
		var q struct {
			Operation string               `json:"operation"`
			Source    historique.Source    `json:"source"`
			Dossiers  []historique.Dossier `json:"dossiers"`
			SansFaits bool                 `json:"sansFaits"`
		}
		if len(a) != 1 || a[0].Type() != js.TypeString || len(a[0].String()) > 96<<10 || json.Unmarshal([]byte(a[0].String()), &q) != nil {
			return repondre(programme.RapportErreur("Requête de lecture invalide."))
		}
		if q.Operation == "ouvrir" {
			var e error
			atelier, e = historique.OuvrirAtelier(q.Source, q.Dossiers)
			if e != nil {
				return repondre(programme.RapportErreur(e))
			}
			q.Operation = "relire"
		}
		r, e := atelier.Examiner(q.Operation, q.Source, q.SansFaits)
		if e != nil {
			return repondre(programme.RapportErreur(e))
		}
		return repondre(map[string]any{"avis": r})
	}))
}
