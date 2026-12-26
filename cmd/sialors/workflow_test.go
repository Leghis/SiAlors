package main

import (
	"bytes"
	"encoding/json"
	"strings"
	"testing"
)

func TestPiloteCLI(t *testing.T) {
	for k, v := range map[string]string{"SIALORS_CLE_FLUX": strings.Repeat("k", 40), "SIALORS_RELECTEUR": "lea", "SIALORS_CAPACITE": "escalade"} {
		t.Setenv(k, v)
	}
	rep := t.TempDir()
	const source = "../../exemples/recours/regle.sialors"
	appeler := func(statut int, args ...string) string {
		t.Helper()
		var out, errs bytes.Buffer
		if got := run(args, &out, &errs); got != statut {
			t.Fatal(args, got, out.String(), errs.String())
		}
		if args[0] == "--json" && !json.Valid(out.Bytes()) {
			t.Fatal("json invalide")
		}
		if strings.Contains(out.String(), strings.Repeat("k", 40)) {
			t.Fatal("secret")
		}
		return out.String()
	}
	args := []string{"--json", "workflow", "lancer", source, rep, "cli", "A", "camille", "message=facture paiement", "heures=30"}
	if !strings.Contains(appeler(0, args...), "en attente") {
		t.Fatal("accord")
	}
	args[2] = "valider"
	appeler(0, args[1:]...)
	args[2] = "reprendre"
	if !strings.Contains(appeler(0, args...), "Ouvrir un dossier") {
		t.Fatal("résultat")
	}
	appeler(2, args...)
	appeler(2, "workflow", "lancer")
	appeler(2, append(args, "heures=31")...)
	appeler(2, "--autoriser", "escalade", "workflow", "lancer")
}
