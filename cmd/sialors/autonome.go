package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sialors/programme"
)

// Réserver l'emplacement au moment où SiAlors lui-même est construit.
// La taille des segments Mach-O ne change pas. La signature ad hoc est
// renouvelée par l'outil du système sur le fichier privé temporaire.
const bloc = "................................................................"
const kilo = (bloc + bloc + bloc + bloc) + (bloc + bloc + bloc + bloc) + (bloc + bloc + bloc + bloc) + (bloc + bloc + bloc + bloc)
const seize = (kilo + kilo + kilo + kilo) + (kilo + kilo + kilo + kilo) + (kilo + kilo + kilo + kilo) + (kilo + kilo + kilo + kilo)
const zone = seize + seize + seize + seize + seize + seize + seize + seize

var capsule = "SiAlors/Programme/10:" + zone + zone + zone + zone + zone + zone + zone + zone

func autonome() (programme.Image, byte, error) {
	var p programme.Image
	if capsule[0] == 'S' && capsule[1] == 'i' {
		return p, 0, nil
	}
	b := []byte(capsule[:37])
	taille := int(binary.LittleEndian.Uint32(b[1:5]))
	if b[0] != modeApplication && b[0] != modeCompilateur && b[0] != modeDecision || taille < 1 || taille > len(capsule)-37 {
		return p, b[0], fmt.Errorf("programme embarqué invalide")
	}
	corps := []byte(capsule[37 : 37+taille])
	empreinte := sha256.Sum256(corps)
	if !bytes.Equal(empreinte[:], b[5:37]) {
		return p, b[0], fmt.Errorf("programme embarqué altéré")
	}
	e := json.Unmarshal(corps, &p)
	return p, b[0], e
}
func construire(projet programme.Image, sortie string, mode byte) error {
	if _, e := os.Lstat(sortie); !os.IsNotExist(e) {
		return fmt.Errorf("sortie déjà présente ou inaccessible : %s", sortie)
	}
	chemin, e := os.Executable()
	if e != nil {
		return e
	}
	contenu, e := json.Marshal(projet)
	if e != nil {
		return e
	}
	if len(contenu) > len(capsule)-37 {
		return fmt.Errorf("archive du programme trop grande")
	}
	dst := make([]byte, len(capsule))
	dst[0] = mode
	binary.LittleEndian.PutUint32(dst[1:5], uint32(len(contenu)))
	h := sha256.Sum256(contenu)
	copy(dst[5:37], h[:])
	copy(dst[37:], contenu)
	dir, e := os.MkdirTemp(filepath.Dir(sortie), ".construction-")
	if e != nil {
		return e
	}
	defer os.RemoveAll(dir)
	temp, e := filepath.Abs(filepath.Join(dir, "application"))
	if e != nil {
		return e
	}
	if e = assembler(chemin, temp, dst); e != nil {
		return e
	}
	if runtime.GOOS == "darwin" {
		signer := exec.Command("/usr/bin/codesign", "--force", "--sign", "-", "--identifier", "org.sialors.sia2", "--timestamp=none", temp)
		signer.Env = []string{"PATH=/usr/bin:/bin"}
		if out, e := signer.CombinedOutput(); e != nil {
			return fmt.Errorf("signature locale impossible : %s", out)
		}
	}
	return os.Link(temp, sortie)
}

// Un seul passage en blocs. Conserver les 31 derniers octets tant que le
// préfixe n'est pas trouvé. L'ancienne capsule doit correspondre en entier
// avant de la substituer. Aucun octet de son contenu n'est écrit en sortie.
func copierCapsule(dst io.Writer, src io.Reader, taille int64, modele string, image []byte) error {
	const largeur = 32
	if len(modele) < largeur || len(image) != len(modele) || taille < int64(len(modele)) {
		return fmt.Errorf("capsule invalide")
	}
	prefixe := []byte(modele[:largeur])
	// Un bloc de lecture et une zone suffisante pour vérifier la capsule.
	buf := make([]byte, max(512<<10, len(modele))+largeur-1)
	restant := taille
	garde := 0
	for restant > 0 {
		n := min(len(buf)-garde, int(restant))
		if _, err := io.ReadFull(src, buf[garde:garde+n]); err != nil {
			return err
		}
		bloc := buf[:garde+n]
		restant -= int64(n)
		pos := bytes.Index(bloc, prefixe)
		if pos < 0 {
			if restant == 0 {
				break
			}
			fin := len(bloc) - largeur + 1
			if _, err := dst.Write(bloc[:fin]); err != nil {
				return err
			}
			garde = copy(buf, bloc[fin:])
			continue
		}
		if _, err := dst.Write(bloc[:pos]); err != nil {
			return err
		}
		recu := copy(buf, bloc[pos:])
		if recu < len(modele) {
			manque := len(modele) - recu
			if int64(manque) > restant {
				return fmt.Errorf("capsule tronquée")
			}
			if _, err := io.ReadFull(src, buf[recu:len(modele)]); err != nil {
				return err
			}
			restant -= int64(manque)
			recu = len(modele)
		}
		if string(buf[:len(modele)]) != modele {
			return fmt.Errorf("lanceur incompatible")
		}
		if _, err := dst.Write(image); err != nil {
			return err
		}
		if recu > len(modele) {
			if _, err := dst.Write(buf[len(modele):recu]); err != nil {
				return err
			}
		}
		// Imposer la taille exacte, même en cas de troncature de la source.
		for restant > 0 {
			chunk := buf[:min(int64(len(buf)), restant)]
			if _, err := io.ReadFull(src, chunk); err != nil {
				return err
			}
			if _, err := dst.Write(chunk); err != nil {
				return err
			}
			restant -= int64(len(chunk))
		}
		return nil
	}
	return fmt.Errorf("lanceur incompatible")
}

func assembler(chemin, temp string, image []byte) (err error) {
	src, e := os.Open(chemin)
	if e != nil {
		return e
	}
	defer src.Close()
	stat, e := src.Stat()
	if e != nil {
		return e
	}
	if !stat.Mode().IsRegular() || stat.Size() > 256<<20 {
		return fmt.Errorf("lanceur invalide")
	}
	dst, e := os.OpenFile(temp, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0700)
	if e != nil {
		return e
	}
	defer func() {
		if e := dst.Close(); err == nil {
			err = e
		}
	}()
	if e = copierCapsule(dst, src, stat.Size(), capsule, image); e != nil {
		return e
	}
	fin, e := dst.Stat()
	if e != nil {
		return e
	}
	if fin.Size() != stat.Size() {
		return io.ErrShortWrite
	}
	return nil
}
