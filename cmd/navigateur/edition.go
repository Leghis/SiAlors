//go:build js && wasm

package main

import (
	"encoding/json"
	"fmt"
	"sialors/compilateur"
	"sialors/programme"
	"sync"
	"syscall/js"
)

var compilateurWeb = sync.OnceValues(func() (*programme.Programme, error) {
	return programme.Lier(programme.Image{Corps: compilateur.Amorce2()})
})

func traduireWeb(source string) (*programme.Programme, string, error) {
	return traduireProjetWeb(source, nil)
}
func traduireProjetWeb(source string, lire func(string) (string, error)) (*programme.Programme, string, error) {
	c, e := compilateurWeb()
	if e != nil {
		return nil, "", e
	}
	img, _, e := c.TraduireProjet(source, lire)
	if e != nil {
		return nil, "", e
	}
	p, e := programme.Lier(img)
	return p, img.Corps, e
}

// Aucun adaptateur d'effet ni entrée disque dans ces trois opérations.
func atelierLocal(a []js.Value) (any, error) {
	if len(a) < 2 || len(a[1].String()) > 65536 {
		return nil, fmt.Errorf("source absente ou trop longue")
	}
	source := a[1].String()
	switch a[0].String() {
	case "formater":
		s, e := programme.Formater(source)
		return map[string]string{"texte": s}, e
	case "compiler":
		app, ir, e := traduireWeb(source)
		if e != nil {
			return nil, e
		}
		if app.Service != nil || len(app.Droits) > 0 {
			return map[string]string{"limite": "Code valide. Le navigateur garde les fichiers, le réseau et les services fermés. Pour exécuter ce projet, utilisez le terminal."}, nil
		}
		r, e := app.Executer(programme.Options{Budget: 2000000})
		sortie := r.Sortie
		if e != nil {
			return nil, e
		}
		if len(sortie) > 8192 {
			return nil, fmt.Errorf("sortie trop longue pour l’atelier")
		}
		return map[string]string{"sortie": sortie, "instructions": ir}, nil
	case "achats":
		if len(a) != 6 || a[5].Type() != js.TypeString || len(a[5].String()) > 65536 {
			return nil, fmt.Errorf("simulation incomplète")
		}
		p, _, e := traduireProjetWeb(source, func(n string) (string, error) {
			if n != "approbation" {
				return "", fmt.Errorf("module inconnu")
			}
			return a[5].String(), nil
		})
		if e != nil {
			return nil, e
		}
		s := map[string]any{"reference": "A", "stock": int64(a[2].Int()), "fournisseur": "Chêne", "prix": int64(20000), "jours": int64(a[4].Int()), "plafond": int64(300000), "ouvert": true, "revision": int64(1)}
		return p.Invoquer("comparer", programme.Options{}, s, int64(a[3].Int()))
	}
	return nil, fmt.Errorf("atelier inconnu")
}
func installerEdition() {
	js.Global().Set("sialorsLocal", js.FuncOf(func(_ js.Value, a []js.Value) any {
		r, e := atelierLocal(a)
		if e != nil {
			r = map[string]string{"erreur": e.Error()}
		}
		b, _ := json.Marshal(r)
		return string(b)
	}))
}
