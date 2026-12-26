//go:build !js

package conduite

import (
	"crypto/rand"
	"errors"
	"io"
	"os"
	"sialors/hote"
	"sialors/moteur"
)

type fichiers struct{ dir *os.Root }

// Ouvrir utilise le répertoire privé de l’application. L’appelant le
// conserve ouvert pendant les opérations et en contrôle le cycle de vie.
func Ouvrir(p *moteur.Programme, dir *os.Root, cle []byte, droit hote.Habilitation) (*Pilote, error) {
	if dir == nil {
		return nil, ErrStockage
	}
	return nouveau(p, fichiers{dir}, cle, droit)
}
func (f fichiers) lire(nom string) ([]byte, error) {
	s, e := f.dir.Lstat(nom)
	if errors.Is(e, os.ErrNotExist) {
		return nil, ErrAbsence
	}
	if e != nil || !s.Mode().IsRegular() || s.Size() > 8192 || s.Mode().Perm()&0077 != 0 {
		return nil, ErrStockage
	}
	h, e := f.dir.Open(nom)
	if e != nil {
		return nil, ErrStockage
	}
	defer h.Close()
	verif, e := h.Stat()
	if e != nil || !os.SameFile(s, verif) || !verif.Mode().IsRegular() {
		return nil, ErrStockage
	}
	b, e := io.ReadAll(io.LimitReader(h, 8193))
	if e != nil || len(b) > 8192 {
		return nil, ErrStockage
	}
	return b, nil
}
func (f fichiers) creer(nom string, b []byte) error {
	tmp := ".flux-" + rand.Text()
	h, e := f.dir.OpenFile(tmp, os.O_CREATE|os.O_WRONLY|os.O_EXCL, 0600)
	if e != nil {
		return ErrStockage
	}
	defer f.dir.Remove(tmp)
	if _, e = h.Write(b); e == nil {
		e = h.Sync()
	}
	if closeErr := h.Close(); closeErr != nil || e != nil {
		return ErrStockage
	}
	e = f.dir.Link(tmp, nom)
	if errors.Is(e, os.ErrExist) {
		return ErrDoublon
	}
	if e != nil {
		return ErrStockage
	}
	return nil
}
