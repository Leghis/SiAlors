package main

import (
	"fmt"
	"os"
	"sialors/conduite"
	"strings"
)

func workflow(args []string, modules map[string]string) (conduite.Bilan, error) {
	var vide conduite.Bilan
	if len(args) < 8 {
		return vide, fmt.Errorf("workflow attend une opération, un programme, un dossier, un identifiant, une révision, un auteur et les entrées")
	}
	d := conduite.Dossier{ID: args[4], Revision: args[5], Auteur: args[6], Donnees: map[string]string{}}
	for _, couple := range args[7:] {
		k, v, ok := strings.Cut(couple, "=")
		if _, vu := d.Donnees[k]; vu || !ok || k == "" {
			return vide, fmt.Errorf("entrée manquante ou répétée")
		}
		d.Donnees[k] = v
	}
	p, e := compiler(args[2], modules)
	if e != nil {
		return vide, e
	}
	dir, e := os.OpenRoot(args[3])
	if e != nil {
		return vide, e
	}
	defer dir.Close()
	cle := os.Getenv("SIALORS_CLE_FLUX")
	if cle != "" && (cle == os.Getenv("SIALORS_JETON") || cle == os.Getenv("SIALORS_WEBHOOK_JETON")) {
		return vide, fmt.Errorf("utilisez une clé distincte pour le workflow")
	}
	rel, droit := os.Getenv("SIALORS_RELECTEUR"), os.Getenv("SIALORS_CAPACITE")
	pilote, e := conduite.Ouvrir(p, dir, []byte(cle), func(qui, cap string) bool { return qui == rel && cap == droit })
	if e != nil {
		return vide, e
	}
	return pilote.Traiter(args[1], d, rel)
}
