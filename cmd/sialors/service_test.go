package main

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestCommandesService(t *testing.T) {
	const regle = "../../exemples/tri/regle.sialors"
	const exemples = "../../projets/controles/messages.jsonl"
	rep := t.TempDir()
	for _, n := range []string{"SIALORS_WEBHOOK", "SIALORS_WEBHOOK_JETON", "SIALORS_JETON"} {
		t.Setenv(n, "")
	}
	commande := func(attendu int, args ...string) string {
		t.Helper()
		var out, errs bytes.Buffer
		if got := run(args, &out, &errs); got != attendu {
			t.Fatalf("%s: code %d %s %s", args, got, &out, &errs)
		}
		if len(args) > 0 && args[0] == "--json" && !json.Valid(out.Bytes()) {
			t.Fatal(out.String())
		}
		return out.String() + errs.String()
	}
	for _, args := range [][]string{
		{"automatiser"}, {"livrer", rep}, {"livrer", rep, "test"}, {"servir", regle, "0", rep},
		{"servir", regle, "65536", rep}, {"servir", "absent", "0", rep},
		{"automatiser", regle, exemples, filepath.Join(rep, "absent")},
		{"automatiser", regle, "absent.jsonl", rep}, {"automatiser", regle, regle, rep},
		{"--autoriser", "engagement", "servir", regle, "0", rep}, {"--jsonl", "automatiser", regle, exemples, rep},
	} {
		commande(2, args...)
	}
	src, e := os.ReadFile(regle)
	if e != nil {
		t.Fatal(e)
	}
	mauvais := filepath.Join(rep, "erreur.sialors")
	if e = os.WriteFile(mauvais, bytes.Replace(src, []byte("Logistique"), []byte("Erreur"), 1), 0600); e != nil {
		t.Fatal(e)
	}
	commande(2, "automatiser", mauvais, exemples, rep)
	t.Setenv("SIALORS_WEBHOOK", "http://127.0.0.1:1/aucun")
	secret := strings.Repeat("a", 40)
	t.Setenv("SIALORS_JETON", secret)
	t.Setenv("SIALORS_WEBHOOK_JETON", secret)
	for _, args := range [][]string{{"--json", "servir", regle, "0", rep}, {"livrer", rep, "demande-01"}} {
		msg := commande(2, args...)
		if !strings.Contains(msg, "distinct") || strings.Contains(msg, secret) {
			t.Fatal("séparation des jetons")
		}
	}
	t.Setenv("SIALORS_WEBHOOK_JETON", "")
	commande(2, "livrer", rep, "absent")
	commande(2, "livrer", filepath.Join(rep, "absent"), "absent")
	if s := commande(0, "--json", "automatiser", regle, exemples, rep); !strings.Contains(s, `"total":3`) {
		t.Fatal(s)
	}
	commande(2, "--json", "automatiser", regle, exemples, rep)
	if s := commande(0, "automatiser", regle, "../../exemples/tri/lot.csv", rep); !strings.Contains(s, "5 décision") {
		t.Fatal(s)
	}
}
