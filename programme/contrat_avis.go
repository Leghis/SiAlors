package programme

import (
	"encoding/json"
	"fmt"
	"io"
	"sialors/moteur"
	"strings"
)

// DecoderPolitique n’accepte que le texte de la règle et les modules nommés.
// Ne pas utiliser json.Unmarshal seul, qui écraserait un nom répété.
func DecoderPolitique(brut string) (Projet, error) {
	refuse := fmt.Errorf("règle et modules invalides")
	if len(brut) > moteur.MaxSource || !unicodeJSON(brut) {
		return Projet{}, refuse
	}
	d := json.NewDecoder(strings.NewReader(brut))
	lire := func() string { tok, _ := d.Token(); v, _ := tok.(string); return v }
	delim := func(x json.Delim) bool { t, e := d.Token(); return e == nil && t == x }
	if !delim('{') {
		return Projet{}, refuse
	}
	var p Projet
	for d.More() {
		switch lire() {
		case "regle":
			if p.Source != "" {
				return Projet{}, refuse
			}
			p.Source = lire()
			if p.Source == "" {
				return Projet{}, refuse
			}
		case "modules":
			if p.Modules != nil || !delim('{') {
				return Projet{}, refuse
			}
			p.Modules = map[string]string{}
			for d.More() {
				n := lire()
				if !NomLocal(n) || !nomImage(n) || len(n) > 80 || len(p.Modules) >= moteur.MaxModules || p.Modules[n] != "" {
					return Projet{}, refuse
				}
				p.Modules[n] = lire()
				if p.Modules[n] == "" {
					return Projet{}, refuse
				}
			}
			if !delim('}') {
				return Projet{}, refuse
			}
		default:
			return Projet{}, refuse
		}
	}
	if !delim('}') || p.Source == "" {
		return Projet{}, refuse
	}
	if _, e := d.Token(); e != io.EOF {
		return Projet{}, refuse
	}
	return p, nil
}
