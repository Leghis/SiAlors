package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"sialors/compilateur"
	hist "sialors/historique"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
	"strings"
	"time"
)

const aideAvis = `SiAlors · avis en lecture seule
  avis comparer origine.sialors candidate.sialors dossiers.csv
  avis relire URL regle reference
  avis recalculer URL regle reference
  avis simuler URL regle reference candidate.sialors
  avis lot URL regle candidate.sialors [apres]
Les commandes de service utilisent SIALORS_JETON_AVIS et une origine HTTP
locale, par exemple http://127.0.0.1:9086. Aucun accord n’est accepté.
Utilisez --json avant avis pour un rapport ou --jsonl avant avis comparer
pour chaque dossier, y compris les résultats identiques.`

func lireRegleAvis(c *programme.Programme, chemin string) (hist.Source, programme.Image, error) {
	var q hist.Source
	var img programme.Image
	root, e := os.OpenRoot(filepath.Dir(chemin))
	if e != nil {
		return q, img, fmt.Errorf("dossier de la règle inaccessible")
	}
	defer root.Close()
	q.Regle, e = contenuLocal(root, filepath.Base(chemin), moteur.MaxSource)
	if e != nil {
		return q, img, e
	}
	q.Modules = map[string]string{}
	img, e = c.TraduireDecision(q.Regle, func(n string) (string, error) {
		v, err := contenuLocal(root, n+".sialors", moteur.MaxSource)
		if err == nil {
			q.Modules[n] = v
		}
		return v, err
	})
	return q, img, e
}

// Seul le pilote de référence fournit cette fonction. La machine SIA2
// reste indépendante du lecteur historique, y compris dans le binaire.
type lecteurAvis func(string, map[string]string) (*moteur.Programme, error)

func comparerAvis(c *programme.Programme, reference lecteurAvis, args []string) (*moteur.ComparaisonAvis, error) {
	if len(args) != 3 {
		return nil, fmt.Errorf("avis comparer origine.sialors candidate.sialors dossiers.csv")
	}
	var regles [2]*moteur.Programme
	var empreintes [2]string
	for i, f := range args[:2] {
		s, img, e := lireRegleAvis(c, f)
		if e != nil {
			return nil, e
		}
		if reference == nil {
			regles[i], e = programme.LierDecision(img)
		} else {
			regles[i], e = reference(s.Regle, s.Modules)
		}
		if e != nil {
			return nil, e
		}
		if _, e = regles[i].SchemaAvis(); e != nil {
			return nil, e
		}
		empreintes[i] = programme.EmpreinteRegle(img)
	}
	csv, e := lire(args[2], moteur.MaxCSV)
	if e != nil {
		return nil, e
	}
	lot, e := regles[0].Preparer(csv)
	if e != nil {
		return nil, e
	}
	rep, e := lot.Rapprocher(regles[0], regles[1])
	if e != nil {
		return nil, e
	}
	rep.Avant.Empreinte, rep.Apres.Empreinte = empreintes[0], empreintes[1]
	return rep, nil
}
func texteAvis(a moteur.Avis) string {
	motif := ""
	if a.Motif != "" {
		motif = " " + strconv.Quote(a.Motif)
	}
	return fmt.Sprintf("%s%s (branche %d, ligne %d)", a.Action, motif, a.Branche, a.Ligne)
}
func imprimerEcart(w io.Writer, d moteur.Rapprochement) {
	fmt.Fprintf(w, "#%s · %s → %s · %s\n", d.ID, texteAvis(d.Avant), texteAvis(d.Apres), d.Nature)
}

type pageConsultation struct {
	Avis  []hist.Rapport `json:"avis"`
	Suite string         `json:"suite,omitempty"`
}

func origineAvis(raw string) (string, error) {
	u, e := url.Parse(raw)
	if e != nil || u.Scheme != "http" || u.User != nil || u.RawQuery != "" || u.ForceQuery || u.Fragment != "" || strings.Contains(raw, "#") || u.Path != "" && u.Path != "/" || u.RawPath != "" || u.Hostname() != "127.0.0.1" && u.Hostname() != "::1" {
		return "", fmt.Errorf("origine HTTP de boucle locale avec port attendue")
	}
	port, e := strconv.Atoi(u.Port())
	if e != nil || port < 1 || port > 65535 {
		return "", fmt.Errorf("port local invalide")
	}
	return "http://" + u.Host, nil
}

// Ne pas annoncer un succès pour un objet tronqué ou décrire la simulation
// d’une autre politique. Ceci contrôle la cohérence logique, pas l’identité
// du serveur local.
func rapportAvisValide(r hist.Rapport, operation, nom, empreinte string) bool {
	d := r.Recu
	if r.Operation != operation || d.Format != hist.Format || d.Politique.Nom != nom ||
		!referenceAvis(d.Reference) || d.Moteur == "" || d.Service == "" || d.Enregistre.IsZero() ||
		!d.Expiration.After(d.Enregistre) || len(d.Politique.Empreinte) != 64 || len(d.Politique.Schema) == 0 ||
		d.Decision.Ligne < 1 || d.Decision.Branche < 1 || d.Decision.Action == "" {
		return false
	}
	sansSimulation := r.Simulation == nil && r.Candidate == nil
	if r.Etat == "incomplet" {
		return len(r.Manques) > 0 && sansSimulation &&
			(r.Recalcul == nil || operation == "simuler" && *r.Recalcul == d.Decision)
	}
	if len(r.Manques) > 0 {
		return false
	}
	switch r.Etat {
	case "lu":
		return operation == "relire" && r.Recalcul == nil && sansSimulation
	case "conforme":
		return operation == "recalculer" && r.Recalcul != nil && *r.Recalcul == d.Decision && sansSimulation
	case "divergent":
		return operation != "relire" && r.Recalcul != nil && *r.Recalcul != d.Decision && sansSimulation
	case "simulé":
		if operation != "simuler" || r.Recalcul == nil || *r.Recalcul != d.Decision ||
			r.Simulation == nil || r.Candidate == nil || r.Candidate.Empreinte != empreinte {
			return false
		}
		apres := r.Simulation.Apres
		_, e := moteur.CorrespondanceAvis(d.Politique.Schema, r.Candidate.Schema)
		return e == nil && apres.Action != "" && apres.Ligne > 0 && apres.Branche > 0 &&
			*r.Simulation == moteur.RapprocherAvis(d.Reference, d.Decision, apres)
	}
	return false
}

func consulterAvis(c *programme.Programme, args []string) (pageConsultation, error) {
	var vide pageConsultation
	if len(args) < 4 || len(args) > 5 {
		return vide, fmt.Errorf("consultez avis aide")
	}
	op := args[0]
	origine, e := origineAvis(args[1])
	if e != nil {
		return vide, e
	}
	if !programme.NomLocal(args[2]) || len(args[2]) > 80 {
		return vide, fmt.Errorf("nom de règle invalide")
	}
	route := origine + "/_avis/" + url.PathEscape(args[2])
	if op != "lot" {
		if !referenceAvis(args[3]) {
			return vide, fmt.Errorf("référence de dossier invalide")
		}
		route += "/" + args[3]
	}
	var corps []byte
	var empreinte, apres string
	methode := "GET"
	switch op {
	case "relire", "recalculer":
		if len(args) != 4 {
			return vide, fmt.Errorf("une référence attendue")
		}
		if op == "recalculer" {
			route += "/recalculer"
		}
	case "simuler", "lot":
		if op == "simuler" && len(args) != 5 {
			return vide, fmt.Errorf("règle candidate attendue")
		}
		path := args[3]
		if op == "simuler" {
			path = args[4]
		}
		route += "/simuler"
		if op == "lot" && len(args) == 5 {
			if !referenceAvis(args[4]) {
				return vide, fmt.Errorf("curseur invalide")
			}
			apres = args[4]
			route += "?apres=" + url.QueryEscape(apres)
		}
		proposition, img, e := lireRegleAvis(c, path)
		if e != nil {
			return vide, e
		}
		if _, e = hist.Proposer(img); e != nil {
			return vide, e
		}
		empreinte = programme.EmpreinteRegle(img)
		corps, e = json.Marshal(proposition)
		if e != nil || len(corps) > moteur.MaxSource {
			return vide, fmt.Errorf("proposition sérialisée limitée à 64 Kio")
		}
		methode = "POST"
	default:
		return vide, fmt.Errorf("opération inconnue, consultez avis aide")
	}
	cle := os.Getenv("SIALORS_JETON_AVIS")
	if len(cle) < 32 || len(cle) > 256 || strings.ContainsAny(cle, "\n\r") {
		return vide, fmt.Errorf("SIALORS_JETON_AVIS requis")
	}
	req, e := http.NewRequest(methode, route, bytes.NewReader(corps))
	if e != nil {
		return vide, fmt.Errorf("requête de lecture invalide")
	}
	req.Header.Set("Authorization", "Bearer "+cle)
	if methode == "POST" {
		req.Header.Set("Content-Type", "application/json")
	}
	transport := &http.Transport{DisableKeepAlives: true}
	client := http.Client{Timeout: 10 * time.Second, Transport: transport, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	rep, e := client.Do(req)
	if e != nil {
		return vide, fmt.Errorf("service de lecture indisponible")
	}
	defer rep.Body.Close()
	if rep.StatusCode != 200 {
		raison := map[int]string{400: "référence ou proposition invalide", 403: "droit de lecture ou d’analyse refusé", 404: "preuve introuvable", 409: "reçu incomplet ou altéré", 410: "preuve expirée", 422: "politique refusée"}[rep.StatusCode]
		if raison == "" {
			raison = "lecture refusée"
		}
		return vide, fmt.Errorf("%s (HTTP %d)", raison, rep.StatusCode)
	}
	brut, e := io.ReadAll(io.LimitReader(rep.Body, (2<<20)+1))
	if e != nil || len(brut) > 2<<20 {
		return vide, fmt.Errorf("rapport incomplet ou trop grand")
	}
	var page pageConsultation
	if op == "lot" {
		if json.Unmarshal(brut, &page) != nil || page.Avis == nil || len(page.Avis) > 100 || page.Suite != "" && !referenceAvis(page.Suite) {
			return vide, fmt.Errorf("page de reçus invalide")
		}
		op = "simuler"
	} else {
		var r hist.Rapport
		if json.Unmarshal(brut, &r) != nil || r.Recu.Reference != args[3] {
			return vide, fmt.Errorf("reçu incohérent")
		}
		page.Avis = []hist.Rapport{r}
	}
	if page.Suite != "" && (len(page.Avis) == 0 || page.Suite != page.Avis[len(page.Avis)-1].Recu.Reference) {
		return vide, fmt.Errorf("curseur du rapport incohérent")
	}
	vus := map[string]bool{apres: true}
	for _, r := range page.Avis {
		if vus[r.Recu.Reference] || !rapportAvisValide(r, op, args[2], empreinte) {
			return vide, fmt.Errorf("le reçu ne correspond pas à la demande")
		}
		vus[r.Recu.Reference] = true
	}
	return page, nil
}
func referenceAvis(s string) bool {
	if len(s) == 0 || len(s) > 96 {
		return false
	}
	for _, r := range s {
		if !(r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z' || r >= '0' && r <= '9' || r == '_' || r == '-') {
			return false
		}
	}
	return true
}

// Les deux terminaux partagent l’affichage. La comparaison locale emprunte
// leur lecteur respectif et l'analyse d'un reçu passe toujours par l’hôte.
func commanderAvis(c *programme.Programme, reference lecteurAvis, args []string, out, errout io.Writer, structure, lignes bool) int {
	fail := func(e error) int {
		if structure {
			_ = json.NewEncoder(out).Encode(programme.RapportErreur(e))
		} else {
			fmt.Fprintln(errout, "SiAlors ·", e)
		}
		return 2
	}
	if len(args) == 0 || args[0] == "aide" {
		fmt.Fprintln(out, aideAvis)
		return 0
	}
	if lignes && args[0] != "comparer" {
		return fail(fmt.Errorf("--jsonl attend avis comparer"))
	}
	if c == nil {
		var e error
		c, e = programme.Lier(programme.Image{Corps: compilateur.Amorce2()})
		if e != nil {
			return fail(e)
		}
	}
	buf := bufio.NewWriter(out)
	enc := json.NewEncoder(buf)
	var err error
	code := 0
	if args[0] == "comparer" {
		r, e := comparerAvis(c, reference, args[1:])
		if e != nil {
			return fail(e)
		}
		switch {
		case structure:
			err = enc.Encode(r)
		case lignes:
			for _, d := range r.Details {
				if err = enc.Encode(d); err != nil {
					break
				}
			}
		default:
			fmt.Fprintf(buf, "SiAlors %s · %s → %s · Dossiers %d · Avis %d\n", r.Moteur, r.Avant.Nom, r.Apres.Nom, r.Total, r.Total*2)
			fmt.Fprintf(buf, "Catégorie principale · Action %d · Motif %d · Branche %d · Ligne %d · Identique %d\n", r.Categories["action"], r.Categories["motif"], r.Categories["branche"], r.Categories["ligne"], r.Categories["identique"])
			for _, d := range r.Details {
				imprimerEcart(buf, d)
			}
		}
	} else {
		page, e := consulterAvis(c, args)
		if e != nil {
			return fail(e)
		}
		if structure {
			if args[0] == "lot" {
				err = enc.Encode(page)
			} else {
				err = enc.Encode(page.Avis[0])
			}
		}
		for _, r := range page.Avis {
			if r.Etat == "incomplet" || r.Etat == "divergent" {
				code = 1
			}
			if structure {
				continue
			}
			fmt.Fprintf(buf, "#%s · %s · SiAlors %s · %s\n", r.Recu.Reference, r.Recu.Politique.Nom, r.Recu.Moteur, r.Etat)
			fmt.Fprintf(buf, "Reçu du %s · %s\n", r.Recu.Enregistre.Format(time.RFC3339), texteAvis(r.Recu.Decision))
			fmt.Fprintf(buf, "Règle %s · preuve conservée jusqu’au %s\n", r.Recu.Politique.Empreinte, r.Recu.Expiration.Format(time.RFC3339))
			if r.Recalcul != nil {
				fmt.Fprintln(buf, "Recalcul ·", texteAvis(*r.Recalcul))
			}
			if r.Simulation != nil {
				fmt.Fprint(buf, "Simulation sans action · ")
				imprimerEcart(buf, *r.Simulation)
			}
			if len(r.Manques) > 0 {
				fmt.Fprintln(buf, "À vérifier ·", strings.Join(r.Manques, ", "))
			}
		}
		if !structure && page.Suite != "" {
			fmt.Fprintln(buf, "Page suivante · après", page.Suite)
		}
	}
	if err != nil || buf.Flush() != nil {
		fmt.Fprintln(errout, "SiAlors · écriture interrompue")
		return 2
	}
	return code
}
