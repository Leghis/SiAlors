package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"sialors/compilateur"
	"sialors/conduite"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
	"strings"
)

const aideSupervision = `SiAlors · supervision d’un agent local
  supervision lancer|etat|valider|refuser|revoquer|reprendre local.sialors second.sialors registre id revision auteur politique seuil secondes champ=valeur ...

Seuil de 1 à 100. Les avis expirent au plus tard après 900 secondes.
Le registre privé utilise SIALORS_CLE_FLUX. L’hôte de démonstration simule
les droits avec SIALORS_RELECTEUR et SIALORS_CAPACITE. Le seul droit proposé
doit être déclaré par les deux workflows. Aucune action externe.
Employer uniquement des données fictives dans les arguments du terminal.`

func commanderSupervision(c *programme.Programme, args []string, out, errout io.Writer, structure bool) int {
	if len(args) == 0 || len(args) == 1 && args[0] == "aide" {
		fmt.Fprintln(out, aideSupervision)
		return 0
	}
	b, e := supervision(c, args)
	if e != nil {
		if structure {
			_ = json.NewEncoder(out).Encode(programme.RapportErreur(e))
		} else {
			fmt.Fprintln(errout, "SiAlors ·", e)
		}
		return 2
	}
	if structure {
		if e := json.NewEncoder(out).Encode(b); e != nil {
			return 2
		}
	} else {
		s := b.Supervision
		fmt.Fprintf(out, "%s · %s · %s\n", b.ID, b.Etat, b.Avis)
		fmt.Fprintf(out, "%s · %s · %s (%d) / %s (%d)\n", s.Politique, s.Motif, s.Local.Classe, s.Local.Score, s.Second.Classe, s.Second.Score)
		for _, step := range b.Trace.Etapes {
			fmt.Fprintf(out, "  L%d  %s %s %s\n", step.Ligne, step.Type, step.Nom, step.Etat)
		}
	}
	return 0
}

func supervision(c *programme.Programme, args []string) (conduite.Bilan, error) {
	var vide conduite.Bilan
	if len(args) < 11 {
		return vide, fmt.Errorf("arguments incomplets, voir supervision aide")
	}
	min, err := strconv.ParseInt(args[8], 10, 64)
	validite, e := strconv.ParseInt(args[9], 10, 64)
	if err != nil || e != nil || min < 1 || min > 100 || validite < 1 || validite > 900 {
		return vide, fmt.Errorf("seuil ou validité hors limites")
	}
	d := conduite.Dossier{ID: args[4], Revision: args[5], Auteur: args[6], Donnees: map[string]string{}}
	for _, v := range args[10:] {
		k, contenu, ok := strings.Cut(v, "=")
		if _, vu := d.Donnees[k]; !ok || k == "" || vu {
			return vide, fmt.Errorf("entrée absente ou répétée")
		}
		d.Donnees[k] = contenu
	}
	if c == nil {
		c, e = programme.Lier(programme.Image{Corps: compilateur.Amorce2()})
		if e != nil {
			return vide, e
		}
	}
	var ps [2]*moteur.Programme
	var sources [2]string
	for j, f := range args[1:3] {
		s, img, err := lireRegleAvis(c, f)
		if err != nil {
			return vide, err
		}
		// Les deux terminaux exécutent la même image pour rouvrir le registre.
		// Lier aussi le contenu source exact, commentaires et modules compris.
		sources[j] = programme.EmpreinteRegle(programme.Image{Corps: s.Regle, Modules: s.Modules})
		ps[j], err = programme.LierDecision(img)
		if err != nil {
			return vide, err
		}
		if !ps[j].EstWorkflow() || len(ps[j].Capacites()) != 1 {
			return vide, fmt.Errorf("workflow avec une capacité requis")
		}
	}
	dir, e := os.OpenRoot(args[3])
	if e != nil {
		return vide, e
	}
	defer dir.Close()
	cle := os.Getenv("SIALORS_CLE_FLUX")
	for _, nom := range []string{"SIALORS_JETON", "SIALORS_WEBHOOK_JETON", "SIALORS_JETON_AVIS"} {
		if cle != "" && cle == os.Getenv(nom) {
			return vide, fmt.Errorf("clé distincte requise pour le registre")
		}
	}
	qui, droit := os.Getenv("SIALORS_RELECTEUR"), os.Getenv("SIALORS_CAPACITE")
	pilote, e := conduite.Ouvrir(ps[0], dir, []byte(cle), func(personne, cap string) bool { return personne == qui && cap == droit })
	if e != nil {
		return vide, e
	}
	politique := conduite.PolitiqueIA{Second: ps[1], Sources: sources, Version: args[7], Capacite: ps[0].Capacites()[0], Minimum: min, Validite: validite}
	return pilote.Superviser(args[0], d, qui, politique)
}
