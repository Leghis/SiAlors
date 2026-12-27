// Programme séparé des moteurs. Il n'accepte que les paquets de cette édition
// sur la plateforme courante et ne transmet rien à un serveur.
package main

import (
	"crypto/ed25519"
	"crypto/sha256"
	"crypto/x509"
	_ "embed"
	"encoding/json"
	"encoding/pem"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"sialors/moteur"
	"strings"
	"syscall"
	"time"
)

//go:embed edition.pub
var cle []byte

const precedente = "2.0.0-dev.8"
const guide = `SiAlors · Installation locale dans un nouveau répertoire privé

  ./installer verifier
  ./installer essayer
  ./installer activer ../mes-outils
  ./installer retour ../mes-outils

Vérifiez d'abord la provenance et l'empreinte de l'archive.
« essayer » crée un dossier temporaire et teste un service sur 127.0.0.1.
« retour » sélectionne la dev.8 fournie. Aucune base n'est remplacée.`

type distribution struct {
	Version    string            `json:"version"`
	Plateforme string            `json:"plateforme"`
	Retour     string            `json:"retour"`
	Fichiers   map[string]string `json:"fichiers"`
}

func plateforme() string { return runtime.GOOS + "-" + runtime.GOARCH }

func empreinte(r io.Reader) (string, error) {
	h := sha256.New()
	n, err := io.Copy(h, io.LimitReader(r, 128<<20+1))
	if err != nil || n > 128<<20 {
		return "", errors.New("fichier illisible ou trop grand")
	}
	return fmt.Sprintf("%x", h.Sum(nil)), nil
}

func lireManifeste(r *os.Root, nom string, max int) ([]byte, error) {
	st, e := r.Lstat(nom)
	if e != nil || !st.Mode().IsRegular() || st.Size() > int64(max) {
		return nil, fmt.Errorf("%s absent ou invalide", nom)
	}
	f, e := r.Open(nom)
	if e != nil {
		return nil, e
	}
	defer f.Close()
	b, e := io.ReadAll(io.LimitReader(f, int64(max+1)))
	if e != nil || len(b) > max {
		return nil, fmt.Errorf("%s illisible", nom)
	}
	return b, nil
}

func verifier(dir string, clePEM []byte) (distribution, error) {
	var d distribution
	r, e := os.OpenRoot(dir)
	if e != nil {
		return d, e
	}
	defer r.Close()
	texte, e := lireManifeste(r, "edition.json", 1<<20)
	if e != nil {
		return d, e
	}
	sig, e := lireManifeste(r, "edition.sig", ed25519.SignatureSize)
	if e != nil {
		return d, e
	}
	bloc, reste := pem.Decode(clePEM)
	if bloc == nil || len(reste) > 0 || bloc.Type != "PUBLIC KEY" {
		return d, errors.New("clé de vérification illisible")
	}
	pub, e := x509.ParsePKIXPublicKey(bloc.Bytes)
	k, ok := pub.(ed25519.PublicKey)
	if e != nil || !ok || !ed25519.Verify(k, texte, sig) {
		return d, errors.New("signature de l’édition invalide")
	}
	if json.Unmarshal(texte, &d) != nil || d.Plateforme != plateforme() || d.Version != moteur.Version || d.Retour != precedente {
		return d, errors.New("paquet incompatible avec la version ou la plateforme")
	}
	for _, nom := range []string{"installer", "bin/sialors", "bin/siac", "bin/machine2", "repli/siac", "repli/sialors", "SiAlors.vsix", "LIRE-MOI.md",
		"compilateur/independant.sia", "compilateur/independant.sialors", "conduite.sialors",
		"retours/principal.sialors", "retours/garantie.sialors", "retours/essai.sialors"} {
		if len(d.Fichiers[nom]) != 64 {
			return d, fmt.Errorf("pièce non déclarée : %s", nom)
		}
	}
	vus := 0
	e = fs.WalkDir(r.FS(), ".", func(nom string, entree fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if entree.IsDir() {
			return nil
		}
		info, err := entree.Info()
		if err != nil || !info.Mode().IsRegular() {
			return fmt.Errorf("fichier ordinaire attendu : %s", nom)
		}
		if nom == "edition.json" || nom == "edition.sig" || entree.Name() == ".DS_Store" {
			if info.Mode().Perm()&0133 != 0 {
				return fmt.Errorf("permissions inattendues : %s", nom)
			}
			return nil
		}
		attendu, ok := d.Fichiers[nom]
		if !ok {
			return fmt.Errorf("pièce non prévue : %s", nom)
		}
		exe := nom == "installer" || strings.HasPrefix(nom, "bin/") || strings.HasPrefix(nom, "repli/")
		if (info.Mode().Perm()&0100 != 0) != exe || !exe && info.Mode().Perm()&0111 != 0 || info.Mode()&(os.ModeSetuid|os.ModeSetgid) != 0 || info.Mode().Perm()&0022 != 0 {
			return fmt.Errorf("permissions inattendues : %s", nom)
		}
		f, err := r.Open(nom)
		if err != nil {
			return err
		}
		h, err := empreinte(f)
		f.Close()
		if err != nil || h != attendu {
			return fmt.Errorf("empreinte différente : %s", nom)
		}
		vus++
		return nil
	})
	if e == nil && vus != len(d.Fichiers) {
		e = errors.New("distribution incomplète")
	}
	return d, e
}

// La signature porte sur le contenu exact. Recalculer l'empreinte pendant la
// copie pour refuser un fichier qui aurait changé après la première lecture.
func copier(src, dst, somme string, mode os.FileMode) error {
	in, e := os.Open(src)
	if e != nil {
		return e
	}
	defer in.Close()
	out, e := os.OpenFile(dst, os.O_CREATE|os.O_EXCL|os.O_WRONLY, mode)
	if e != nil {
		return e
	}
	h, e := empreinte(io.TeeReader(in, out))
	if e == nil && h != somme {
		e = errors.New("la source a changé pendant la copie")
	}
	if e == nil {
		e = out.Sync()
	}
	fin := out.Close()
	if e != nil {
		return e
	}
	return fin
}

// Examiner les répertoires réels, y compris sous un alias symbolique
// ou sur un volume qui ignore la casse. Ne rien créer dans le paquet.
func distinct(dir, dest string) error {
	racine, err := os.Stat(dir)
	if err != nil {
		return err
	}
	parent, err := filepath.EvalSymlinks(filepath.Dir(dest))
	if err != nil {
		return err
	}
	courant, err := filepath.Abs(parent)
	if err != nil {
		return err
	}
	refus := errors.New("choisissez une installation distincte du paquet")
	if v, e := os.Lstat(dest); e == nil && (os.SameFile(v, racine) || !v.IsDir()) {
		return refus
	}
	for {
		v, e := os.Stat(courant)
		if e != nil {
			return e
		}
		if os.SameFile(v, racine) {
			return refus
		}
		suite := filepath.Dir(courant)
		if suite == courant {
			return nil
		}
		courant = suite
	}
}
func activer(dir, dest string, d distribution, retour bool) error {
	if e := distinct(dir, dest); e != nil {
		return e
	}
	if e := os.Mkdir(dest, 0700); e != nil && !os.IsExist(e) {
		return e
	}
	info, e := os.Lstat(dest)
	if e != nil || !info.IsDir() || info.Mode().Perm() != 0700 {
		return errors.New("dossier privé de mode 700 attendu")
	}
	if sys, ok := info.Sys().(*syscall.Stat_t); !ok || sys.Uid != uint32(os.Geteuid()) {
		return errors.New("le dossier doit appartenir au compte courant")
	}
	racine, e := os.Open(dest)
	if e != nil {
		return e
	}
	defer racine.Close()
	if syscall.Flock(int(racine.Fd()), syscall.LOCK_EX|syscall.LOCK_NB) != nil {
		return errors.New("installation déjà en cours ou verrou indisponible")
	}
	actif := filepath.Join(dest, "courant")
	if cible, err := os.Readlink(actif); err == nil {
		if filepath.Base(cible) != cible || !strings.HasPrefix(cible, "sialors-2.0.0-dev.") {
			return errors.New("lien courant étranger à SiAlors")
		}
	} else if !os.IsNotExist(err) {
		return errors.New("destination courant déjà utilisée")
	}
	version, groupe := d.Version, "bin"
	if retour {
		version, groupe = d.Retour, "repli"
	}
	stage, e := os.MkdirTemp(dest, "sialors-"+version+"-")
	if e != nil {
		return e
	}
	lien := filepath.Join(dest, ".activation-"+filepath.Base(stage))
	engage := false
	defer func() {
		if !engage {
			os.RemoveAll(stage)
		}
	}()
	for _, nom := range []string{"sialors", "siac"} {
		src := groupe + "/" + nom
		if err := copier(filepath.Join(dir, src), filepath.Join(stage, nom), d.Fichiers[src], 0700); err != nil {
			return err
		}
	}
	// Une interruption avant le renommage laisse le lien précédent intact.
	if err := os.Symlink(filepath.Base(stage), lien); err != nil {
		return err
	}
	defer os.Remove(lien)
	if err := os.Rename(lien, actif); err != nil {
		return err
	}
	engage = true
	return racine.Sync()
}

func demarrer(args []string) error {
	if len(args) == 0 {
		fmt.Println(guide)
		return nil
	}
	op := args[0]
	if !((len(args) == 1 && (op == "verifier" || op == "essayer")) || (len(args) == 2 && (op == "activer" || op == "retour"))) {
		return errors.New(guide)
	}
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	dir := filepath.Dir(exe)
	debut := time.Now()
	d, err := verifier(dir, cle)
	if err != nil {
		return err
	}
	if op == "essayer" {
		return essayer(dir, d, debut)
	}
	if op == "verifier" {
		fmt.Printf("SiAlors %s · %s · signature locale et %d fichiers vérifiés.\n", d.Version, d.Plateforme, len(d.Fichiers))
		return nil
	}
	dst, err := filepath.Abs(args[1])
	if err != nil {
		return err
	}
	if e := activer(dir, dst, d, op == "retour"); e != nil {
		return e
	}
	version := d.Version
	if op == "retour" {
		version = d.Retour
	}
	fmt.Printf("SiAlors %s · %s/courant · les données de travail restent séparées.\n", version, dst)
	return nil
}
func main() {
	if err := demarrer(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, "SiAlors ·", err)
		os.Exit(2)
	}
}
