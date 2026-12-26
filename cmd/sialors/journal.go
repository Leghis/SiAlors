package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"sialors/moteur"
	"slices"
	"strings"
	"time"
)

type entreeJournal struct {
	Instant string       `json:"instant"`
	Trace   moteur.Trace `json:"trace"`
}

// Un fichier privé, créé exclusivement, par évaluation. Aucune donnée
// du dossier ni texte de proposition n'est inclus dans la trace.
func enregistrer(dir string, t moteur.Trace) error {
	maintenant := time.Now().UTC()
	f, err := os.CreateTemp(dir, "sialors-"+maintenant.Format("20060102T150405.000000000")+"-*.json")
	if err != nil {
		return fmt.Errorf("création du journal impossible dans le dossier choisi")
	}
	e := json.NewEncoder(f).Encode(entreeJournal{maintenant.Format(time.RFC3339Nano), t})
	if closeErr := f.Close(); e != nil || closeErr != nil {
		return fmt.Errorf("écriture du journal interrompue")
	}
	return nil
}

func historique(dir string) ([]entreeJournal, error) {
	root, e := os.OpenRoot(dir)
	if e != nil {
		return nil, fmt.Errorf("dossier du journal inaccessible")
	}
	defer root.Close()
	d, e := root.Open(".")
	if e != nil {
		return nil, e
	}
	defer d.Close()
	// Conserver les 100 noms les plus récents sans charger le répertoire entier.
	var noms []string
	for {
		fichiers, err := d.ReadDir(256)
		if err == io.EOF {
			break
		}
		if err != nil {
			return nil, err
		}
		for _, f := range fichiers {
			nom := f.Name()
			if f.Type().IsRegular() && strings.HasPrefix(nom, "sialors-") && strings.HasSuffix(nom, ".json") {
				noms = append(noms, nom)
			}
		}
		slices.Sort(noms)
		if len(noms) > 100 {
			noms = slices.Clone(noms[len(noms)-100:])
		}
	}
	r := make([]entreeJournal, 0, len(noms))
	for _, nom := range slices.Backward(noms) {
		stat, e := root.Lstat(nom)
		if e != nil || !stat.Mode().IsRegular() || stat.Size() > 65536 {
			return nil, fmt.Errorf("entrée du journal non valide")
		}
		f, e := root.Open(nom)
		if e != nil {
			return nil, fmt.Errorf("lecture du journal impossible")
		}
		info, e := f.Stat()
		if e != nil || !os.SameFile(info, stat) || !info.Mode().IsRegular() {
			f.Close()
			return nil, fmt.Errorf("entrée du journal modifiée")
		}
		b, err := io.ReadAll(io.LimitReader(f, 65537))
		f.Close()
		var ligne entreeJournal
		if err != nil || len(b) > 65536 || json.Unmarshal(b, &ligne) != nil || len(ligne.Trace.Empreinte) != 64 || len(ligne.Trace.Etapes) > 256 {
			return nil, fmt.Errorf("entrée du journal non valide")
		}
		r = append(r, ligne)
	}
	return r, nil
}
