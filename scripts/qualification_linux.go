//go:build linux && qualification

// Ce lanceur s'exécute exclusivement comme PID 1 dans la machine éphémère.
package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"runtime"
	"syscall"
)

func verifier(e error) {
	if e != nil {
		panic(e)
	}
}
func lire(f string) []byte { b, e := os.ReadFile(f); verifier(e); return b }
func lancer(n string, a ...string) string {
	c := exec.Command(n, a...)
	c.Env = []string{"PATH=/sans-outils", "GOMAXPROCS=2"}
	b, e := c.CombinedOutput()
	if e != nil {
		panic(fmt.Sprintf("%s %v %v %s", n, a, e, b))
	}
	return string(b)
}

func verifierRelais() {
	lancer("/C2", "tester", "station.sialors")
	lancer("/C2", "compiler", "station.sialors", "station")
	var p struct{ Droits []string }
	verifier(json.Unmarshal([]byte(lancer("/C2", "permissions", "station.sialors")), &p))
	if fmt.Sprint(p.Droits) != "[base:BASE_PRIVEE connexion:https://10.0.2.56:9444/bulletins écoute:https://127.0.0.1:9443]" {
		panic("permissions de la station")
	}
	for _, essai := range []struct {
		nom    string
		lignes []string
	}{
		{"depot", []string{"D1/6/proposer/Enregistrer", "D2/8/conserver/", "D3/7/vérifier/", "D4/5/proposer/Refuser"}},
		{"reservation", []string{"R1/10/conserver/", "R2/9/proposer/Libérer la place", "R3/8/proposer/Écarter la réponse", "R4/7/vérifier/"}},
		{"transmission", []string{"T1/11/proposer/Envoyer", "T2/7/conserver/", "T3/10/proposer/Renvoyer avec la même clé", "T4/8/vérifier/", "T5/9/proposer/Suspendre", "T6/7/conserver/"}},
	} {
		var lot struct {
			Details []struct {
				ID    string
				Apres struct {
					Ligne               int
					Action, Proposition string
				}
			}
		}
		lancer("/C2", "tester", essai.nom+".sialors")
		sortie := lancer("/C2", "--json", "simuler", essai.nom+".sialors", essai.nom+".csv")
		verifier(json.Unmarshal([]byte(sortie), &lot))
		if len(lot.Details) != len(essai.lignes) {
			panic("décisions manquantes")
		}
		for j, d := range lot.Details {
			if fmt.Sprintf("%s/%d/%s/%s", d.ID, d.Apres.Ligne, d.Apres.Action, d.Apres.Proposition) != essai.lignes[j] {
				panic("ligne ou décision différente")
			}
		}
	}
	fmt.Println("Station compilée, trois permissions et quatorze décisions vérifiées")
}

var reprise func()

func main() {
	if os.Getpid() != 1 {
		panic("lancer uniquement dans une machine isolée")
	}
	defer func() {
		if x := recover(); x != nil {
			fmt.Println("ECHEC", x)
		}
		_ = syscall.Reboot(syscall.LINUX_REBOOT_CMD_POWER_OFF)
	}()
	verifier(syscall.Mount("proc", "/proc", "proc", 0, ""))
	fmt.Printf("Linux %s %s\n", runtime.GOARCH, lire("/proc/sys/kernel/osrelease"))
	if reprise != nil {
		reprise()
		return
	}
	lancer("/machine", "amorcer", "independant.sia", "C0")
	lancer("/C0", "reconstruire", "independant.sialors", "C1")
	lancer("/C1", "reconstruire", "independant.sialors", "C2")
	image := lire("C2")
	if !bytes.Equal(image, lire("C0")) || !bytes.Equal(image, lire("C1")) {
		panic("divergence")
	}
	fmt.Printf("C0 = C1 = C2 %x\n", sha256.Sum256(image))
	verifierRelais()
	paires := []byte(lancer("/C2", "--jsonl", "avis", "comparer", "regle.sialors", "inclusive.sialors", "retours.csv"))
	if bytes.Count(paires, []byte(`"nature":"action"`)) != 1 || bytes.Count(paires, []byte(`"nature":"identique"`)) != 4 || bytes.Count(paires, []byte("\n")) != 5 {
		panic("avis incomplets")
	}
	fmt.Println("Cinq dossiers, dix avis, une action différente et quatre identiques vérifiés")
	for _, f := range []string{"retours-ia", "validation", "local", "second", "equilibre"} {
		lancer("/C2", "tester", f+".sialors")
		if f == "retours-ia" || f == "validation" {
			lancer("/C2", "compiler", f+".sialors", f)
		}
		verifier(os.Remove(f + ".sialors"))
	}
	lancer("/C2", "tester", "calendrier.sialors")
	lancer("/C2", "compiler", "calendrier.sialors", "calendrier")
	verifier(os.Remove("calendrier.sialors"))
	if lancer("/calendrier") != "2028-02-29\n7200\n"+`{"code":"R12","achat":"2028-01-30","attente":"7200 s","montant":100.000001}`+"\n" {
		panic("calendrier non conforme")
	}
	fmt.Println("Jour, secondes et montant au millionième sans source vérifiés")
	lancer("/C2", "compiler", "prevision.sialors", "app")
	lancer("/C2", "compiler", "devis", "devisapp")
	lancer("/C2", "tester", "offres")
	lancer("/C2", "compiler", "offres", "tarifs")
	verifier(os.RemoveAll("offres"))
	lancer("/C2", "compiler", "achats.sialors", "regle")
	verifier(os.Remove("achats.sialors"))
	verifier(os.RemoveAll("devis"))
	for _, f := range []string{"prevision.sialors", "independant.sialors", "independant.sia", "C0", "C1", "C2", "machine"} {
		verifier(os.Remove(f))
	}
	if !bytes.Contains([]byte(lancer("/regle", "quantite=10", "prix=500")), []byte("vérifier")) || !bytes.Contains([]byte(lancer("/regle", "--autoriser", "engagement", "quantite=10", "prix=500")), []byte("proposer")) {
		panic("plan incohérent")
	}
	fmt.Println("Décision avec et sans capacité vérifiée")
	if v := lancer("/tarifs"); v != `[{"Tarif":{"port.Centimes":290}},{"AVerifier":null}]`+"\n" {
		panic(v)
	}
	fmt.Println("Module, référence générique et tarif JSON sans source vérifiés")
	if lancer("/retours-ia") != "Dernier relevé · 200\nMédiane · 100\nPrévision · 100\npointe ou rupture à vérifier\nVérifier le comptage avant de modifier le planning.\n" || lancer("/validation") != "désaccord entre les avis\navis périmé ou daté dans le futur\nrefus de la règle\nDemander une validation distincte\n" {
		panic("diagnostic ou accord incohérent")
	}
	fmt.Println("Prévision et confrontation sans sources, trois workflows testés")
	r := lancer("/app")
	if !bytes.HasPrefix([]byte(r), []byte("28\n")) {
		panic(r)
	}
	if e := exec.Command("/devisapp").Run(); e == nil {
		panic("lecture sans accord")
	}
	d := lancer("/devisapp", "--lire", "commandes.csv")
	if d != "24,00 EUR\n" {
		panic(d)
	}
	fmt.Printf("Prévision %sDevis %sVALIDATION OK\n", r, d)
}
