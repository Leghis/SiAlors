package main

import (
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"sialors/programme"
	"sialors/projets/programmes"
	modeles "sialors/projets/services"
	"slices"
	"strings"
	"syscall"
)

func contenuLocal(root *os.Root, nom string, limite int64) (string, error) {
	if !programme.NomLocal(nom) {
		return "", fmt.Errorf("nom de fichier local attendu")
	}
	avant, e := root.Lstat(nom)
	if e != nil || !avant.Mode().IsRegular() || avant.Size() > limite {
		return "", fmt.Errorf("fichier ordinaire absent, lié ou trop grand : %s", nom)
	}
	f, e := root.OpenFile(nom, os.O_RDONLY|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0)
	if e != nil {
		return "", e
	}
	defer f.Close()
	s, e := f.Stat()
	if e != nil || !s.Mode().IsRegular() || !os.SameFile(s, avant) {
		return "", fmt.Errorf("fichier modifié pendant l’ouverture")
	}
	b, e := io.ReadAll(io.LimitReader(f, limite+1))
	if e != nil || int64(len(b)) > limite {
		return "", fmt.Errorf("lecture impossible : %s", nom)
	}
	return string(b), nil
}
func fichierPrincipal(chemin string) string {
	if fi, e := os.Stat(chemin); e == nil && fi.IsDir() {
		return filepath.Join(chemin, "principal.sialors")
	}
	return chemin
}
func projetLocal(path string) (programme.Projet, error) {
	root, e := os.OpenRoot(filepath.Dir(path))
	if e != nil {
		return programme.Projet{}, e
	}
	defer root.Close()
	s, e := contenuLocal(root, filepath.Base(path), programme.MaxSource)
	if e != nil {
		return programme.Projet{}, e
	}
	return programme.Charger(s, func(n string) (string, error) { return contenuLocal(root, n+".sialors", programme.MaxSource) })
}

// Les modèles fournis sont les mêmes sources que les projets vérifiés par
// le terminal et la machine web. Un nom inconnu ne crée aucun répertoire.
func creerProjet(args []string, lire func(string) (programme.Projet, *programme.Programme, error)) (string, error) {
	if len(args) < 2 || len(args) > 3 {
		return "", fmt.Errorf("creer dossier [modèle]")
	}
	dest, modele := args[1], "demarrage"
	if len(args) == 3 {
		modele = args[2]
	}
	if !programme.NomLocal(modele) || modele == "." || modele == ".." {
		return "", fmt.Errorf("nom de modèle invalide")
	}
	source := programmes.Modele
	fichiers, err := source.ReadDir(modele)
	if err != nil {
		source = modeles.Sources
		fichiers, err = source.ReadDir(modele)
		if err != nil {
			return "", fmt.Errorf("modèle inconnu")
		}
	}
	if _, err = source.ReadFile(modele + "/principal.sialors"); err != nil {
		return "", fmt.Errorf("programme principal absent du modèle")
	}
	if err = os.Mkdir(dest, 0700); err != nil {
		return "", err
	}
	for _, f := range fichiers {
		n := f.Name()
		if f.IsDir() || !(strings.HasSuffix(n, ".sialors") || strings.HasSuffix(n, ".csv")) {
			continue
		}
		b, err := source.ReadFile(modele + "/" + n)
		if err != nil {
			return "", err
		}
		if err = nouveau(filepath.Join(dest, n), b); err != nil {
			return "", err
		}
	}
	path := fichierPrincipal(dest)

	q, p, err := lire(path)
	if err != nil {
		return "", err
	}
	if _, err = verrou(path, q, p, true); err != nil {
		return "", err
	}
	return "Projet créé. Droits demandés : " + listeDroits(p), nil
}

func nouveau(n string, b []byte) error {
	f, e := os.OpenFile(n, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if e != nil {
		return e
	}
	_, e = f.Write(b)
	return errors.Join(e, f.Close())
}

type empreintes struct {
	Modules map[string]string `json:"modules"`
	Droits  []string          `json:"droits"`
}

func verrou(path string, q programme.Projet, p *programme.Programme, ecrire bool) (string, error) {
	data := empreintes{map[string]string{}, p.Droits}
	for n, s := range q.Modules {
		data.Modules[n] = fmt.Sprintf("%x", sha256.Sum256([]byte(s)))
	}
	b, _ := json.MarshalIndent(data, "", "  ")
	actuel := string(b) + "\n"
	nom := strings.TrimSuffix(filepath.Base(path), ".sialors") + ".verrou.json"
	dir := filepath.Dir(path)
	full := filepath.Join(dir, nom)
	var ancien string
	if _, e := os.Lstat(full); !os.IsNotExist(e) {
		r, e := os.OpenRoot(dir)
		if e != nil {
			return "", e
		}
		defer r.Close()
		ancien, e = contenuLocal(r, nom, 16384)
		if e != nil {
			return "", e
		}
	}
	if ancien == actuel {
		return "Verrou à jour.", nil
	}
	diff := "Avant\n" + ancien + "Après\n" + actuel
	if !ecrire {
		if ancien == "" {
			return "", nil
		}
		return "", fmt.Errorf("modules ou droits modifiés. Vérifiez la différence avant de relancer verrouiller.\n%s", diff)
	}
	f, e := os.CreateTemp(dir, ".verrou-")
	if e != nil {
		return "", e
	}
	defer os.Remove(f.Name())
	_, e = f.WriteString(actuel)
	if e = errors.Join(e, f.Close()); e != nil {
		return "", e
	}
	return diff, os.Rename(f.Name(), full)
}

type paquet struct{ Nom, Version, Source, SHA256 string }

func empreinte(n, v, s string) string {
	return fmt.Sprintf("%x", sha256.Sum256([]byte(n+"\n"+v+"\n"+s)))
}

var versionLocale = regexp.MustCompile(`^[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}$`)

func publier(args []string) error {
	if len(args) != 4 || !versionLocale.MatchString(args[2]) {
		return fmt.Errorf("publier module.sialors 1.0.0 sortie.paquet")
	}
	path := args[1]
	n := strings.TrimSuffix(filepath.Base(path), ".sialors")
	if !programme.NomLocal(n) || !strings.HasSuffix(path, ".sialors") {
		return fmt.Errorf("module local attendu")
	}
	s, e := lire(path, programme.MaxSource)
	if e != nil {
		return e
	}
	if _, e := programme.Compiler("utiliser "+n+"\nprogramme controle\nfin", map[string]string{n: s}); e != nil {
		return e
	}
	b, _ := json.MarshalIndent(paquet{n, args[2], s, empreinte(n, args[2], s)}, "", "  ")
	return nouveau(args[3], b)
}
func ajouter(args []string) (string, error) {
	if len(args) != 3 {
		return "", fmt.Errorf("ajouter dossier fichier.paquet")
	}
	raw, e := lire(args[2], 1<<20)
	if e != nil {
		return "", e
	}
	var pack paquet
	if json.Unmarshal([]byte(raw), &pack) != nil || !programme.NomLocal(pack.Nom) || !versionLocale.MatchString(pack.Version) || empreinte(pack.Nom, pack.Version, pack.Source) != pack.SHA256 {
		return "", fmt.Errorf("paquet invalide ou altéré")
	}
	n := pack.Nom
	if _, ok := programme.Standard(n); ok || programme.Natif(n) {
		return "", fmt.Errorf("nom standard réservé")
	}
	path := fichierPrincipal(args[1])
	dir := filepath.Dir(path)
	if filepath.Base(path) == n+".sialors" {
		return "", fmt.Errorf("nom de module incompatible")
	}
	root, e := os.OpenRoot(dir)
	if e != nil {
		return "", e
	}
	defer root.Close()
	source, e := contenuLocal(root, filepath.Base(path), programme.MaxSource)
	if e != nil {
		return "", e
	}
	contenu := "# Paquet " + n + " " + pack.Version + " " + pack.SHA256 + "\n" + pack.Source
	q, e := programme.Charger(source, func(m string) (string, error) {
		if m == n {
			return contenu, nil
		}
		return contenuLocal(root, m+".sialors", programme.MaxSource)
	})
	if e != nil {
		return "", e
	}
	if _, ok := q.Modules[n]; !ok {
		return "", fmt.Errorf("déclarez « utiliser %s » en tête du programme", n)
	}
	p, e := q.Compiler()
	if e != nil {
		return "", fmt.Errorf("%s %s incompatible, projet intact : %w", n, pack.Version, e)
	}
	// N'actualiser qu'une dépendance à la fois. L'installation ne valide
	// jamais une extension des droits ou une autre mise à jour en attente.
	old, err := contenuLocal(root, n+".sialors", programme.MaxSource)
	if err == nil {
		if !strings.HasPrefix(old, "# Paquet "+n+" ") {
			return "", fmt.Errorf("module local protégé, déplacez-le avant installation")
		}
	}
	if err == nil {
		q.Modules[n] = old
	} else {
		delete(q.Modules, n)
	}
	if _, e = verrou(path, q, p, false); e != nil {
		return "", e
	}
	q.Modules[n] = contenu
	temp, e := os.CreateTemp(dir, ".module-")
	if e != nil {
		return "", e
	}
	defer os.Remove(temp.Name())
	_, e = temp.WriteString(contenu)
	if e = errors.Join(e, temp.Close()); e != nil {
		return "", e
	}
	to := filepath.Join(dir, n+".sialors")
	if err != nil {
		e = os.Link(temp.Name(), to)
	} else {
		e = os.Rename(temp.Name(), to)
	}
	if e != nil {
		return "", e
	}
	msg, e := verrou(path, q, p, true)
	return "Module " + n + " " + pack.Version + "\n" + msg, e
}
func listeDroits(p *programme.Programme) string {
	if len(p.Droits) == 0 {
		return "aucun"
	}
	return strings.Join(slices.Clone(p.Droits), ", ")
}
