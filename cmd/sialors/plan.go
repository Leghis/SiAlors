package main

import (
	"encoding/json"
	"fmt"
	"io"
	"sialors/moteur"
	"sialors/programme"
	"strings"
)

// Le plan embarqué n'ouvre ni fichier ni port. Les entrées, les capacités
// et les demandes de trace sont fournies pour cet appel uniquement.
func appliquerPlan(img programme.Image, op string, args []string, out, errout io.Writer, structure bool, nom string, q programme.Projet) int {
	fail := func(e any) int {
		if structure {
			_ = json.NewEncoder(out).Encode(programme.RapportErreur(e))
		} else {
			fmt.Fprintln(errout, "SiAlors ·", e)
		}
		return 2
	}
	p, e := programme.LierDecision(img)
	if e != nil {
		if nom != "" {
			e = programme.NommerDiagnostic(programme.DiagnosticDecision(e, q.Source, q.Modules), nom)
		}
		return fail(e)
	}
	emit := func(x any) int {
		if e := json.NewEncoder(out).Encode(x); e != nil {
			return fail(e)
		}
		return 0
	}
	switch op {
	case "instructions":
		if len(img.Modules) > 0 {
			return emit(img)
		}
		fmt.Fprint(out, img.Corps)
		return 0
	case "permissions":
		if len(args) != 0 {
			return fail("indiquez seulement le chemin de la règle")
		}
		return emit(map[string]any{"regle": p.Nom(), "capacites": p.Capacites()})
	case "verifier", "vérifier":
		return emit(map[string]any{"regle": p.Nom(), "entrees": p.Entrees(), "capacites": p.Capacites(), "workflow": p.EstWorkflow(), "empreinte": p.Empreinte()})
	case "tester", "compiler", "construire":
		tests := p.Tester()
		if op == "tester" {
			if len(tests) == 0 {
				return fail("aucun exemple déclaré")
			}
			if emit(tests) != 0 {
				return 2
			}
		}
		for _, t := range tests {
			if !t.OK {
				return fail("exemple en échec · " + t.Nom)
			}
		}
		if op == "tester" {
			return 0
		}
		if len(args) != 1 {
			return fail("sortie attendue")
		}
		if e = construire(img, args[0], modeDecision); e != nil {
			return fail(e)
		}
		return emit(map[string]any{"regle": p.Nom(), "exemples": len(tests), "capacites": p.Capacites()})
	case "simuler":
		if len(args) != 1 {
			return fail("un fichier CSV attendu")
		}
		s, e := lire(args[0], moteur.MaxCSV)
		if e != nil {
			return fail(e)
		}
		b, e := p.Simuler(s)
		if e != nil {
			return fail(e)
		}
		return emit(b)
	case "executer", "exécuter", "evaluer", "évaluer":
	default:
		return fail("commande de décision inconnue")
	}
	m := map[string]string{}
	var autoriser []string
	trace := false
	for len(args) > 0 {
		x := args[0]
		args = args[1:]
		if x == "--trace" {
			trace = true
			continue
		}
		if x == "--autoriser" && len(args) > 0 {
			autoriser = append(autoriser, args[0])
			args = args[1:]
			continue
		}
		k, v, ok := strings.Cut(x, "=")
		if _, deja := m[k]; !ok || k == "" || deja {
			return fail("chaque entrée doit être unique et au format nom=valeur")
		}
		m[k] = v
	}
	if len(autoriser) > 0 {
		p, e = p.AvecCapacites(autoriser...)
		if e != nil {
			return fail(e)
		}
	}
	if trace {
		d, tr, e := p.Expliquer(m)
		if e != nil {
			return fail(e)
		}
		return emit(map[string]any{"decision": d, "trace": tr})
	}
	d, e := p.Evaluer(m)
	if e != nil {
		return fail(e)
	}
	return emit(d)
}
