//go:build js && wasm

package conduite

import (
	"sialors/hote"
	"sialors/moteur"
	"sync/atomic"
	"time"
)

// AtelierIA crée un registre jetable dans le navigateur. Le seul geste
// disponible sur son horloge est d'avancer de cinq minutes, sans retour.
func AtelierIA(p *moteur.Programme, cle []byte, droit hote.Habilitation) (*Pilote, func(), error) {
	pilote, err := EnMemoire(p, cle, droit)
	if err != nil {
		return nil, nil, err
	}
	var avance atomic.Bool
	pilote.maintenant = func() time.Time {
		t := time.Now()
		if avance.Load() {
			return t.Add(5 * time.Minute)
		}
		return t
	}
	return pilote, func() { avance.Store(true) }, nil
}
