package main

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	hist "sialors/historique"
	"sialors/moteur"
	"strings"
	"sync/atomic"
	"testing"
)

const sourcesAvis = "../../exemples/avis/"

func TestAvisTerminal(t *testing.T) {
	fichiers := []string{sourcesAvis + "regle.sialors", sourcesAvis + "inclusive.sialors", sourcesAvis + "retours.csv"}
	for _, option := range []string{"", "--json", "--jsonl"} {
		args := []string{"avis", "comparer"}
		if option != "" {
			args = append([]string{option}, args...)
		}
		args = append(args, fichiers...)
		var out, errout bytes.Buffer
		if run(args, &out, &errout) != 0 || errout.Len() > 0 {
			t.Fatal(errout.String())
		}
		switch option {
		case "":
			if strings.Count(out.String(), "identique") != 4 || !strings.Contains(out.String(), "#R1 · proposer") || !strings.Contains(out.String(), "ligne 5)") {
				t.Fatal(out.String())
			}
		case "--jsonl":
			if bytes.Count(out.Bytes(), []byte("\n")) != 5 {
				t.Fatal("paire perdue")
			}
		default:
			var bilan moteur.ComparaisonAvis
			if json.Unmarshal(out.Bytes(), &bilan) != nil || bilan.Total != 5 || bilan.Details[0].Nature != "action" {
				t.Fatal(out.String())
			}
		}
		if run(args, sortieEnPanne{}, &errout) != 2 || !strings.Contains(errout.String(), "interrompue") {
			t.Fatal("erreur d’écriture ignorée")
		}
	}
	for _, args := range [][]string{
		{"--jsonl", "avis", "relire", "http://127.0.0.1:1", "garantie", "R1"},
		{"--jsonl", "avis", "comparer", fichiers[0], fichiers[1], fichiers[2], "--autoriser", "paiement"},
		{"--jsonl", "avis", "comparer", fichiers[0], "../../exemples/support/apres.sialors", fichiers[2]},
	} {
		var out, errout bytes.Buffer
		if run(args, &out, &errout) != 2 || out.Len() != 0 || errout.Len() == 0 {
			t.Fatal("sortie partielle ou commande acceptée")
		}
	}
}

func TestAvisOrigine(t *testing.T) {
	for _, raw := range []string{"https://127.0.0.1:80", "http://localhost:8000", "http://127.0.0.1", "http://127.0.0.1:443/q", "http://127.0.0.1:80?", "http://127.0.0.1:65#", "http://127.0.0.1:0", "http://127.0.0.1:65536", "http://exemple@127.0.0.1:80", "http://[::1]:80/%2f", "http://192.0.2.1:8000"} {
		if _, e := origineAvis(raw); e == nil {
			t.Fatal(raw)
		}
	}
	for _, raw := range []string{"http://127.0.0.1:9086", "http://[::1]:9086/"} {
		if s, e := origineAvis(raw); e != nil || s != strings.TrimSuffix(raw, "/") {
			t.Fatal(raw)
		}
	}
	for _, s := range []string{"", strings.Repeat("r", 97), "R1?", "R1/A", "R1.0", "référence"} {
		if referenceAvis(s) {
			t.Fatal(s)
		}
	}
}

func TestAvisReponse(t *testing.T) {
	lire := func(n string) hist.Source {
		b, e := os.ReadFile(sourcesAvis + n + ".sialors")
		if e != nil {
			t.Fatal(e)
		}
		return hist.Source{Regle: string(b)}
	}
	a, e := hist.OuvrirAtelier(lire("regle"), []hist.Dossier{{ID: "R1", Faits: map[string]string{"montant": "100.00", "jours": "30"}}})
	if e != nil {
		t.Fatal(e)
	}
	r, e := a.Examiner("simuler", lire("inclusive"), false)
	if e != nil {
		t.Fatal(e)
	}
	valide := r[0]
	jeton := strings.Repeat("z", 48)
	t.Setenv("SIALORS_JETON_AVIS", jeton)
	var detour atomic.Bool
	autre := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { detour.Store(true) }))
	defer autre.Close()
	for _, cas := range []struct {
		nom      string
		corriger func(*hist.Rapport)
		code     int
	}{
		{"conforme", func(*hist.Rapport) {}, 0},
		{"incomplet", func(r *hist.Rapport) {
			r.Candidate = nil
			r.Simulation = nil
			r.Recalcul = nil
			r.Etat = "incomplet"
			r.Manques = []string{"faits"}
		}, 1},
		{"divergence", func(r *hist.Rapport) { r.Candidate = nil; r.Simulation = nil; r.Recalcul.Ligne++; r.Etat = "divergent" }, 1},
		{"etat", func(r *hist.Rapport) { r.Etat = "inconnu" }, 2},
		{"piece absente", func(r *hist.Rapport) { r.Simulation = nil }, 2},
		{"autre regle", func(r *hist.Rapport) { r.Candidate.Empreinte = r.Recu.Politique.Empreinte }, 2},
		{"ligne", func(r *hist.Rapport) { r.Simulation.Apres.Ligne = r.Simulation.Avant.Ligne }, 2},
		{"objet incomplet", func(r *hist.Rapport) { r.Etat = "incomplet"; r.Manques = []string{"faits"} }, 2},
		{"identifiant", func(r *hist.Rapport) { r.Recu.Reference = "R2" }, 2},
		{"pages", func(*hist.Rapport) {}, 2},
		{"doublon", func(*hist.Rapport) {}, 2},
		{"redirection", func(*hist.Rapport) {}, 2},
		{"refus", func(*hist.Rapport) {}, 2},
	} {
		t.Run(cas.nom, func(t *testing.T) {
			b, _ := json.Marshal(valide)
			var r hist.Rapport
			if e := json.Unmarshal(b, &r); e != nil {
				t.Fatal(e)
			}
			cas.corriger(&r)
			s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
				if req.Method != "POST" || req.Header.Get("Authorization") != "Bearer "+jeton || req.Header.Get("Idempotency-Key") != "" {
					t.Error("appel non conforme")
				}
				w.Header().Set("Content-Type", "application/json")
				switch cas.nom {
				case "redirection":
					http.Redirect(w, req, autre.URL, 307)
				case "refus":
					http.Error(w, jeton, 403)
				case "pages":
					_ = json.NewEncoder(w).Encode(pageConsultation{[]hist.Rapport{r}, "R2"})
				case "doublon":
					_ = json.NewEncoder(w).Encode(pageConsultation{[]hist.Rapport{r, r}, ""})
				default:
					_ = json.NewEncoder(w).Encode(r)
				}
			}))
			defer s.Close()
			var out bytes.Buffer
			args := []string{"--json", "avis", "simuler", s.URL, "garantie", "R1", sourcesAvis + "inclusive.sialors"}
			if cas.nom == "pages" || cas.nom == "doublon" {
				args = []string{"--json", "avis", "lot", s.URL, "garantie", sourcesAvis + "inclusive.sialors"}
			}
			if n := run(args, &out, io.Discard); n != cas.code || !json.Valid(out.Bytes()) || strings.Contains(out.String(), jeton) {
				t.Fatal(cas.nom, n)
			}
		})
	}
	if detour.Load() {
		t.Fatal("le client a suivi une redirection")
	}
}
