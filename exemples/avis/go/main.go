// Exemple de consommation du contrat JSON. À lancer à la racine du projet.
package main

import (
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"sialors/historique"
	"sialors/moteur"
)

func lire(args []string) ([]moteur.Rapprochement, error) {
	brut, e := exec.Command("./bin/siac", append([]string{"--json", "avis"}, args...)...).Output()
	if e != nil {
		return nil, fmt.Errorf("lecture refusée ou preuve incomplète")
	}
	if args[0] == "simuler" {
		var r historique.Rapport
		if json.Unmarshal(brut, &r) != nil || r.Etat != "simulé" || r.Simulation == nil {
			return nil, fmt.Errorf("simulation indisponible")
		}
		return []moteur.Rapprochement{*r.Simulation}, nil
	}
	var lot moteur.ComparaisonAvis
	if json.Unmarshal(brut, &lot) != nil || lot.Total == 0 || lot.Total != len(lot.Details) {
		return nil, fmt.Errorf("rapport incomplet")
	}
	return lot.Details, nil
}

func main() {
	args := os.Args[1:]
	if len(args) == 0 {
		args = []string{"comparer", "exemples/avis/regle.sialors", "exemples/avis/inclusive.sialors", "exemples/avis/retours.csv"}
	}
	if !(args[0] == "comparer" && len(args) == 4 || args[0] == "simuler" && len(args) == 5) {
		fmt.Fprintln(os.Stderr, "comparer origine candidate csv ou simuler URL règle référence candidate")
		os.Exit(2)
	}
	lignes, e := lire(args)
	if e != nil {
		fmt.Fprintln(os.Stderr, e)
		os.Exit(1)
	}
	enc := json.NewEncoder(os.Stdout)
	for _, ligne := range lignes {
		if err := enc.Encode(ligne); err != nil {
			fmt.Fprintln(os.Stderr, "sortie interrompue")
			os.Exit(1)
		}
	}
}
