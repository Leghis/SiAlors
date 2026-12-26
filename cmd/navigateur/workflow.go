//go:build js && wasm

package main

import (
	"crypto/rand"
	"encoding/json"
	"sialors/conduite"
	"sialors/moteur"
	"syscall/js"
)

// Un dossier fictif par Worker. Aucune clé de l'hôte local n'est partagée.
// L'application réelle doit remplacer l'identité et les habilitations simulées.
func installerWorkflow() {
	var pilote *conduite.Pilote
	var autorise bool
	fn := js.FuncOf(func(_ js.Value, args []js.Value) any {
		const echec = `{"erreur":"Démonstration indisponible."}`
		if len(args) != 6 {
			return echec
		}
		op := args[0].String()
		autorise = args[4].Bool()
		if op == "lancer" {
			p, e := moteur.Compiler(args[5].String())
			if e != nil {
				return echec
			}
			cle := make([]byte, 32)
			if _, e = rand.Read(cle); e != nil {
				return echec
			}
			pilote, e = conduite.EnMemoire(p, cle, func(n, c string) bool { return autorise && n == "lea" && c == "escalade" })
			if e != nil {
				return echec
			}
		}
		if pilote == nil {
			return echec
		}
		d := conduite.Dossier{ID: "D01", Auteur: "camille", Revision: args[3].String(), Donnees: map[string]string{"message": args[1].String(), "heures": args[2].String()}}
		r, err := pilote.Traiter(op, d, "lea")
		if err != nil {
			b, _ := json.Marshal(map[string]string{"erreur": err.Error()})
			return string(b)
		}
		b, err := json.Marshal(r)
		if err != nil {
			return echec
		}
		return string(b)
	})
	js.Global().Set("sialorsWorkflow", fn)
}
