// SiAlors exécute les règles localement. La commande choisit les adaptateurs.
package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sialors/moteur"
	"sialors/programme"
	"sort"
	"strings"
	"syscall"
)

const aide = `SiAlors · langage de programmation en français

  sialors doc   (créer, tester et distribuer un programme)
  sialors creer mon-projet
  sialors tester mon-projet
  sialors executer mon-projet
  sialors construire mon-projet ./bonjour
  sialors natif mon-projet ./calcul
  sialors emettre-c mon-projet ./calcul.c
  sialors creer calcul parallele
  sialors creer reseau echo

  sialors verifier regle.sialors
  sialors permissions chemin
  sialors tester regle.sialors
  sialors evaluer regle.sialors "attente=2 h" réponse=automatique
  sialors simuler regle.sialors dossiers.csv
  sialors comparer avant.sialors apres.sialors dossiers.csv
  sialors --jsonl comparer avant.sialors apres.sialors dossiers.csv
  sialors --module atelier.sialors tester devis.sialors
  sialors --trace --journal dossier evaluer regle.sialors champ=valeur
  sialors --autoriser nom simuler regle.sialors dossiers.csv
  sialors historique dossier
  sialors supervision aide
  sialors avis aide
  sialors --json avis comparer origine.sialors candidate.sialors dossiers.csv
  sialors automatiser regle.sialors entrees.jsonl dossier
  sialors automatiser regle.sialors donnees.csv dossier
  sialors servir regle.sialors 8787 dossier
  sialors livrer dossier identifiant
  sialors workflow lancer fichier.sialors dossier id revision auteur champ=valeur
  sialors workflow etat|migrer|valider|refuser|revoquer|reprendre fichier.sialors dossier id revision auteur champ=valeur
  sialors version

Ajoutez --json en première position pour les résultats structurés.
Avec --jsonl comparer, chaque changement validé occupe une ligne JSON, même après le 200e.
Avec --jsonl avis comparer, chaque dossier figure dans le rapport, y compris les résultats identiques.
Fournissez chaque module local avec --module après le format et avant la commande.
Un CSV contient une colonne id unique et les entrées de la règle.
Les droits sont refusés par défaut. --journal écrit une trace locale par évaluation. Les règles n’exécutent aucune action externe.
Le pilote de workflow exige SIALORS_CLE_FLUX. L’hôte de démonstration simule les droits avec SIALORS_RELECTEUR et SIALORS_CAPACITE.
Le service local exige SIALORS_JETON et un répertoire existant. SIALORS_WEBHOOK active le relais des événements HTTP.
Codes de sortie : 0 succès, 1 test en échec ou preuve non confirmée, 2 erreur d’utilisation ou de données.`

func lire(nom string, limit int64) (string, error) {
	// Écarter notamment les tubes nommés avant toute ouverture bloquante.
	avant, e := os.Lstat(nom)
	if e != nil || !avant.Mode().IsRegular() {
		return "", fmt.Errorf("fichier ordinaire attendu pour %q", nom)
	}
	f, e := os.OpenFile(nom, os.O_RDONLY|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0)
	if e != nil {
		return "", fmt.Errorf("impossible d’ouvrir %q", nom)
	}
	defer f.Close()
	info, e := f.Stat()
	if e != nil || !info.Mode().IsRegular() || !os.SameFile(avant, info) {
		return "", fmt.Errorf("fichier ordinaire attendu pour %q", nom)
	}
	if info.Size() > limit {
		return "", fmt.Errorf("%q dépasse %d octets", nom, limit)
	}
	var b strings.Builder
	b.Grow(int(info.Size()))
	n, e := io.Copy(&b, io.LimitReader(f, limit+1))
	if e != nil || n > limit {
		return "", fmt.Errorf("lecture de %q impossible ou limite dépassée", nom)
	}
	return b.String(), nil
}
func compiler(path string, modules map[string]string) (*moteur.Programme, error) {
	s, e := lire(path, moteur.MaxSource)
	if e != nil {
		return nil, e
	}
	p, e := moteur.CompilerProjet(s, modules)
	if e != nil {
		return nil, programme.NommerDiagnostic(programme.DiagnosticDecision(e, s, modules), filepath.Base(path))
	}
	return p, nil
}
func bilan(w io.Writer, b *moteur.Bilan, compare bool) {
	fmt.Fprintf(w, "%d dossier(s) analysé(s)", b.Total)
	if compare {
		fmt.Fprintf(w, ", %d décision(s) différente(s)", b.Changements)
	}
	fmt.Fprintln(w)
	for _, row := range b.Details {
		fmt.Fprintf(w, "#%s  ", row.ID)
		if row.Avant != nil {
			fmt.Fprintf(w, "%s (ligne %d) → ", row.Avant, row.Avant.Ligne)
		}
		fmt.Fprintf(w, "%s (ligne %d)\n", row.Apres, row.Apres.Ligne)
	}
	if b.Tronque {
		fmt.Fprintf(w, "Détail limité aux %d premiers résultats. Les totaux couvrent le lot entier.\n", moteur.MaxDetails)
	}
	keys := make([]string, 0, len(b.Decisions))
	for k := range b.Decisions {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		fmt.Fprintf(w, "  %d × %s\n", b.Decisions[k], k)
	}
}
func exporter(w io.Writer, details []moteur.Detail) error {
	tampon := bufio.NewWriter(w)
	enc := json.NewEncoder(tampon)
	for i := range details {
		if err := enc.Encode(&details[i]); err != nil {
			return err
		}
	}
	return tampon.Flush()
}

func run(args []string, out, errout io.Writer) int {
	structured := len(args) > 0 && args[0] == "--json"
	complet := len(args) > 0 && args[0] == "--jsonl"
	if structured || complet {
		args = args[1:]
	}
	emit := func(v any) { _ = json.NewEncoder(out).Encode(v) }
	fail := func(e any) int {
		if structured {
			msg := programme.RapportErreur(e)
			if cause, ok := e.(error); ok {
				msg["code"] = moteur.CodeErreur(cause)
			}
			emit(msg)
		} else {
			fmt.Fprintln(errout, "SiAlors ·", e)
		}
		return 2
	}
	if len(args) > 0 && args[0] == "supervision" && !complet {
		return commanderSupervision(nil, args[1:], out, errout, structured)
	}
	if len(args) > 0 && args[0] == "avis" {
		return commanderAvis(nil, moteur.CompilerProjet, args[1:], out, errout, structured, complet)
	}
	var modules map[string]string
	restant := int64(moteur.MaxSource)
	var droits []string
	var journal string
	trace := false
	for len(args) > 0 && (args[0] == "--module" || args[0] == "--trace" || args[0] == "--journal" || args[0] == "--autoriser") {
		if args[0] == "--trace" {
			trace = true
			args = args[1:]
			continue
		}
		if args[0] == "--autoriser" || args[0] == "--journal" {
			if len(args) < 2 || args[1] == "" {
				return fail("valeur d’option manquante")
			}
			if args[0] == "--journal" {
				if journal != "" {
					return fail("dossier de journal répété")
				}
				journal = args[1]
			} else {
				if len(droits) >= 129 {
					return fail("trop de capacités")
				}
				droits = append(droits, args[1])
			}
			args = args[2:]
			continue
		}
		if len(args) < 2 {
			return fail("fichier manquant après --module")
		}
		if len(modules) >= moteur.MaxModules {
			return fail("trop de modules")
		}
		chemin := args[1]
		args = args[2:]
		nom, ok := strings.CutSuffix(filepath.Base(chemin), ".sialors")
		if !ok || nom == "" {
			return fail("un fichier nom.sialors est attendu pour chaque module")
		}
		if modules == nil {
			modules = make(map[string]string)
		}
		if _, present := modules[nom]; present {
			return fail("module fourni plusieurs fois")
		}
		src, e := lire(chemin, restant)
		if e != nil {
			return fail(e)
		}
		restant -= int64(len(src))
		modules[nom] = src
	}
	if (trace || journal != "") && (len(args) == 0 || args[0] != "evaluer" && args[0] != "évaluer") {
		return fail("--journal et --trace sont réservés à evaluer")
	}
	if len(droits) > 0 && (len(args) == 0 || args[0] != "evaluer" && args[0] != "évaluer" && args[0] != "simuler" && args[0] != "comparer") {
		return fail("--autoriser exige evaluer, simuler ou comparer")
	}
	if modules != nil && len(args) == 0 {
		return fail("commande attendue après --module")
	}
	if complet && (len(args) == 0 || args[0] != "comparer") {
		return fail("--jsonl requiert la commande comparer")
	}
	if len(args) == 0 || args[0] == "aide" || args[0] == "--help" || args[0] == "-h" {
		fmt.Fprintln(out, aide)
		return 0
	}
	op := args[0]
	if modules == nil && !complet && commandeProgramme(args) {
		return piloter(args, out, errout, structured)
	}
	if op == "workflow" {
		r, e := workflow(args, modules)
		if e != nil {
			return fail(e)
		}
		if structured {
			emit(r)
		} else {
			fmt.Fprintf(out, "%s · %s · %s\n", r.ID, r.Etat, r.Avis)
			for _, s := range r.Trace.Etapes {
				fmt.Fprintf(out, "  L%d  %s %s %s\n", s.Ligne, s.Type, s.Nom, s.Etat)
			}
		}
		return 0
	}
	if op == "automatiser" || op == "servir" || op == "livrer" {
		if e := exploiter(args, modules, out, structured); e != nil {
			return fail(e)
		}
		return 0
	}
	if op == "historique" {
		if len(args) != 2 || modules != nil {
			return fail("historique attend un dossier")
		}
		lignes, e := historique(args[1])
		if e != nil {
			return fail(e)
		}
		if structured {
			emit(lignes)
		} else {
			for _, l := range lignes {
				fmt.Fprintf(out, "%q · %q · %q · %q\n", l.Instant, l.Trace.Regle, l.Trace.Action, l.Trace.Code)
			}
		}
		return 0
	}
	if op == "version" || op == "--version" {
		if structured {
			emit(map[string]string{"version": moteur.Version})
		} else {
			fmt.Fprintln(out, "SiAlors", moteur.Version)
		}
		return 0
	}
	switch op {
	case "vérifier":
		op = "verifier"
	case "évaluer":
		op = "evaluer"
	}
	n, ok := map[string]int{"permissions": 2, "verifier": 2, "tester": 2, "simuler": 3, "comparer": 4, "evaluer": 3}[op]
	if !ok || len(args) < n || (op != "evaluer" && len(args) != n) {
		return fail("commande invalide. Tapez « sialors aide ».")
	}
	p, e := compiler(args[1], modules)
	if e != nil {
		return fail(e)
	}
	if len(droits) > 0 {
		p, e = p.AvecCapacites(droits...)
		if e != nil {
			return fail(e)
		}
	}
	switch op {
	case "permissions":
		emit(map[string]any{"regle": p.Nom(), "capacites": p.Capacites()})
	case "verifier":
		if structured {
			emit(map[string]any{"regle": p.Nom(), "entrees": p.Entrees()})
		} else {
			fmt.Fprintf(out, "Règle %s valide. Entrées : %s.\n", p.Nom(), strings.Join(p.Entrees(), ", "))
		}
	case "tester":
		tests := p.Tester()
		if len(tests) == 0 {
			return fail("aucun exemple à tester")
		}
		n := 0
		for _, test := range tests {
			if test.OK {
				n++
			}
		}
		if structured {
			emit(tests)
		} else {
			for _, t := range tests {
				if t.Erreur != "" {
					fmt.Fprintf(out, "ÉCHEC %s  ·  %s\n", t.Nom, t.Erreur)
				} else if t.OK {
					fmt.Fprintf(out, "OK    %s  ·  %s (ligne %d)\n", t.Nom, t.Obtenu, t.Obtenu.Ligne)
				} else {
					fmt.Fprintf(out, "ÉCHEC %s  ·  attendu %s, obtenu %s (ligne %d)\n", t.Nom, t.Attendu, t.Obtenu, t.Obtenu.Ligne)
				}
			}
			fmt.Fprintf(out, "%d/%d exemples réussis\n", n, len(tests))
		}
		if n < len(tests) {
			return 1
		}
	case "evaluer":
		m := map[string]string{}
		for _, a := range args[2:] {
			key, val, valid := strings.Cut(a, "=")
			_, present := m[key]
			if !valid || present || key == "" {
				return fail("utilisez une seule fois chaque entrée sous la forme nom=valeur")
			}
			m[key] = val
		}
		if trace || journal != "" {
			d, tr, err := p.Expliquer(m)
			if journal != "" {
				if e := enregistrer(journal, tr); e != nil {
					return fail(e)
				}
			}
			if trace && structured {
				if err != nil {
					emit(map[string]any{"erreur": err.Error(), "code": tr.Code, "trace": tr})
					return 2
				}
				emit(map[string]any{"decision": d, "trace": tr})
				return 0
			}
			if trace {
				fmt.Fprintf(out, "%s · %s · %s\n", tr.Regle, tr.Version, tr.Empreinte)
				for _, s := range tr.Etapes {
					fmt.Fprintf(out, "  L%d  %s %s %s\n", s.Ligne, s.Type, s.Nom, s.Etat)
				}
			}
			if err != nil {
				return fail(err)
			}
			if structured {
				emit(d)
			} else {
				fmt.Fprintf(out, "%s (ligne %d)\n", d, d.Ligne)
			}
			return 0
		}
		d, err := p.Evaluer(m)
		if err != nil {
			return fail(err)
		}
		if structured {
			emit(d)
		} else {
			fmt.Fprintf(out, "%s (ligne %d)\n", d, d.Ligne)
		}
	case "simuler", "comparer":
		src, err := lire(args[len(args)-1], moteur.MaxCSV)
		if err != nil {
			return fail(err)
		}
		var r *moteur.Bilan
		if op == "comparer" {
			other, err := compiler(args[2], modules)
			if err != nil {
				return fail(err)
			}
			if len(droits) > 0 {
				other, err = other.AvecCapacites(droits...)
				if err != nil {
					return fail(err)
				}
			}
			if complet {
				r, err = p.ComparerTout(other, src)
				if err != nil {
					return fail(err)
				}
				if err = exporter(out, r.Details); err != nil {
					return fail("écriture de l’export interrompue")
				}
				return 0
			}
			r, err = p.Comparer(other, src)
			if err != nil {
				return fail(err)
			}
		} else {
			r, err = p.Simuler(src)
			if err != nil {
				return fail(err)
			}
		}
		if structured {
			emit(r)
		} else {
			bilan(out, r, op == "comparer")
		}
	}
	return 0
}
