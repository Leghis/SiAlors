package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sialors/moteur"
	"sialors/programme"
)

const (
	modeApplication byte = 2
	modeCompilateur byte = 3
	modeDecision    byte = 4
)

func imageLocale(c *programme.Programme, path string) (programme.Image, programme.Projet, error) {
	root, e := os.OpenRoot(filepath.Dir(path))
	if e != nil {
		return programme.Image{}, programme.Projet{}, e
	}
	defer root.Close()
	s, e := contenuLocal(root, filepath.Base(path), programme.MaxSource)
	if e != nil {
		return programme.Image{}, programme.Projet{}, e
	}
	lire := func(n string) (string, error) { return contenuLocal(root, n+".sialors", programme.MaxSource) }
	if programme.EstDecision(s) {
		q := programme.Projet{Source: s}
		img, e := c.TraduireDecision(s, func(n string) (string, error) {
			v, err := lire(n)
			if err == nil {
				if q.Modules == nil {
					q.Modules = map[string]string{}
				}
				q.Modules[n] = v
			}
			return v, err
		})
		return img, q, programme.DiagnosticDecision(e, s, q.Modules)
	}
	return c.TraduireProjet(s, lire)
}

func actionCompilateur(c *programme.Programme, op, path string, args []string, out, errout io.Writer, structure bool) int {
	fail := func(e any) int {
		if structure {
			_ = json.NewEncoder(out).Encode(programme.RapportErreur(e))
		} else {
			fmt.Fprintln(errout, "SiAlors ·", e)
		}
		return 2
	}
	img, q, e := imageLocale(c, path)
	if e != nil {
		return fail(programme.NommerDiagnostic(e, filepath.Base(path)))
	}
	if img.EstDecision() {
		if op == "natif" || op == "emettre-c" {
			return fail("règle de décision hors de la cible native. Utilisez la compilation SIA2")
		}
		return appliquerPlan(img, op, args, out, errout, structure, filepath.Base(path), q)
	}
	p, e := programme.Lier(img)
	if e != nil {
		return fail(programme.NommerDiagnostic(e, filepath.Base(path)))
	}
	return suiteProgramme(img, q, p, op, path, args, out, errout, structure)
}

func suiteProgramme(img programme.Image, q programme.Projet, p *programme.Programme, op, path string, args []string, out, errout io.Writer, structure bool) int {
	fail := func(e any) int {
		if structure {
			_ = json.NewEncoder(out).Encode(programme.RapportErreur(e))
		} else {
			fmt.Fprintln(errout, "SiAlors ·", e)
		}
		return 2
	}
	msg := func(s string) int {
		if structure {
			_ = json.NewEncoder(out).Encode(map[string]any{"message": s})
		} else {
			fmt.Fprintln(out, s)
		}
		return 0
	}
	info, e := verrou(path, q, p, op == "verrouiller")
	if e != nil {
		return fail(e)
	}
	switch op {
	case "permissions":
		if len(args) != 0 {
			return fail("indiquez seulement le chemin du projet")
		}
		if err := json.NewEncoder(out).Encode(map[string]any{"programme": p.Nom(), "droits": p.Droits}); err != nil {
			return fail(err)
		}
		return 0
	case "verrouiller":
		return msg(info)
	case "verifier", "vérifier":
		return msg("Programme " + p.Nom() + " valide. Droits demandés : " + listeDroits(p))
	case "instructions":
		if len(img.Modules) == 0 {
			fmt.Fprint(out, img.Corps)
		} else {
			_ = json.NewEncoder(out).Encode(img)
		}
		return 0
	case "tester":
		r, e := p.Tester()
		if e != nil {
			fail(e)
			return 1
		}
		if structure {
			_ = json.NewEncoder(out).Encode(r)
			return 0
		}
		return msg(fmt.Sprintf("%d test(s) réussi(s).", r.Tests))
	case "natif", "emettre-c":
		if len(args) != 1 || img.Corps == "" {
			return fail(op + " dossier sortie")
		}
		code, err := p.SourceC()
		if err != nil {
			return fail(programme.NommerDiagnostic(err, filepath.Base(path)))
		}
		if err = fabriquerCalcul(code, args[0], op == "natif"); err != nil {
			return fail(err)
		}
		if op == "emettre-c" {
			return msg("Source C créé. Tests réussis. Aucun droit demandé.")
		}
		return msg("Exécutable natif créé. Tests réussis. Aucun droit demandé.")
	case "compiler", "construire", "reconstruire":
		if img.Corps == "" {
			return fail("image de compilation manquante")
		}
		if len(args) != 1 {
			return fail(op + " dossier sortie")
		}
		mode := modeApplication
		if op == "reconstruire" {
			if !p.EstCompilateur() {
				return fail("contrat de reconstruction invalide")
			}
			mode = modeCompilateur
		}
		if _, e = p.Tester(); e != nil {
			return fail(e)
		}
		if e = construire(img, args[0], mode); e != nil {
			return fail(e)
		}
		return msg("Exécutable créé. Droits demandés : " + listeDroits(p))
	}
	return demarrer(p, op, filepath.Dir(path), args, out, errout, structure)
}

func embarquer(args []string, img programme.Image, mode byte, e error) int {
	fail := func(e any) int { fmt.Fprintln(os.Stderr, "SiAlors ·", e); return 2 }
	if e != nil {
		return fail(e)
	}
	if mode == 0 {
		if len(args) != 3 || args[0] != "amorcer" {
			return fail("amorcer image.sia sortie")
		}
		img.Corps, e = lire(args[1], programme.MaxImage)
		if e != nil {
			return fail(e)
		}
	}
	if mode == modeDecision {
		return appliquerPlan(img, "evaluer", args, os.Stdout, os.Stderr, true, "", programme.Projet{})
	}
	p, e := programme.Lier(img)
	if e != nil {
		return fail(e)
	}
	if mode == modeApplication {
		return demarrer(p, "executer", ".", args, os.Stdout, os.Stderr, false)
	}
	if !p.EstCompilateur() {
		return fail("compilateur invalide")
	}
	if mode == 0 {
		if e = construire(img, args[2], modeCompilateur); e != nil {
			return fail(e)
		}
		return 0
	}
	if len(args) == 1 && args[0] == "version" {
		fmt.Println("SiAlors", moteur.Version, "· SIA2")
		return 0
	}
	if len(args) == 1 && args[0] == "editeur" {
		if e = p.EditeurAutonome(os.Stdin, os.Stdout); e != nil {
			return fail(e)
		}
		return 0
	}
	structure := len(args) > 0 && args[0] == "--json"
	if structure {
		args = args[1:]
	}
	if !structure && len(args) > 1 && args[0] == "--jsonl" && args[1] == "avis" {
		return commanderAvis(p, nil, args[2:], os.Stdout, os.Stderr, false, true)
	}
	if len(args) > 0 && args[0] == "supervision" {
		return commanderSupervision(p, args[1:], os.Stdout, os.Stderr, structure)
	}
	if len(args) > 0 && args[0] == "avis" {
		return commanderAvis(p, nil, args[1:], os.Stdout, os.Stderr, structure, false)
	}
	if len(args) > 0 && (args[0] == "creer" || args[0] == "créer") {
		texte, err := creerProjet(args, func(path string) (programme.Projet, *programme.Programme, error) {
			img, q, e := imageLocale(p, path)
			if e != nil {
				return q, nil, e
			}
			app, e := programme.Lier(img)
			return q, app, e
		})
		if err != nil {
			if structure {
				_ = json.NewEncoder(os.Stdout).Encode(programme.RapportErreur(err))
				return 2
			}
			return fail(err)
		}
		if structure {
			_ = json.NewEncoder(os.Stdout).Encode(map[string]string{"message": texte})
		} else {
			fmt.Println(texte)
		}
		return 0
	}
	if len(args) < 2 {
		return fail("siac creer dossier [modèle], siac editeur, siac supervision aide, siac avis aide ou siac [--json] verifier|permissions|tester|instructions|compiler|natif|emettre-c|reconstruire|executer chemin [sortie ou droits]")
	}
	return actionCompilateur(p, args[0], fichierPrincipal(args[1]), args[2:], os.Stdout, os.Stderr, structure)
}
