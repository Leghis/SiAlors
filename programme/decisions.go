package programme

import (
	"fmt"
	"sialors/internal/emission"
	"sialors/moteur"
	"strings"
)

// Les plans partagent le conteneur SIA2. L'opération D ouvre une unité
// déclarative. Les programmes et les plans n'acceptent pas le même lanceur.
func EstDecision(s string) bool {
	for ligne := range strings.SplitSeq(s, "\n") {
		for premier := range strings.FieldsSeq(ligne) {
			if premier == "règle" || premier == "workflow" {
				return true
			}
			break
		}
	}
	return false
}
func (img Image) EstDecision() bool {
	ligne, _, _ := strings.Cut(strings.TrimPrefix(img.Corps, "SIA2\n"), "\n")
	_, op, ok := strings.Cut(ligne, ":")
	return ok && strings.HasPrefix(op, "D")
}

func (c *Programme) TraduireDecision(source string, lire func(string) (string, error)) (Image, error) {
	// La grammaire officielle produit des cadres bornés et canoniques.
	// Les plans autonomes seront décodés directement lors de la liaison.
	// Une demande d’import, un diagnostic ou une variante repasse par
	// l’importeur complet avec les numéros de ligne d’origine.
	if c != nil && c.natif && c.edition == nil && c.EstCompilateur() {
		if r, ok := planCourt(source, Budget); ok {
			return Image{Corps: r.Sortie, emission: emission.DepuisLexeurCourt(r.Sortie), Modules: map[string]string{}}, nil
		}
	}
	total := 0
	img := Image{Modules: map[string]string{}, unites: map[string]uniteImage{}}
	var importer func(string, string) (string, error)
	importer = func(nom, s string) (string, error) {
		total += len(s)
		if total > moteur.MaxSource {
			return "", fmt.Errorf("règle et modules trop longs")
		}
		for ligne := range strings.SplitSeq(s, "\n") {
			if len(ligne) > moteur.MaxLigne {
				return "", fmt.Errorf("ligne de décision trop longue")
			}
		}
		ir, ls, e := c.traduireUnite("@SIA2-DECISION\n" + strings.TrimPrefix(s, "\ufeff"))
		if e != nil {
			return "", e
		}
		img.unites[nom] = uniteImage{ir, ls, s}
		internes := map[string]bool{}
		for _, l := range ls {
			if l.Operandes[0] == "D10" && len(l.Operandes) == 2 {
				internes[l.Operandes[1]] = true
			}
		}
		for _, l := range ls {
			if l.Operandes[0] != "D9" {
				continue
			}
			if len(l.Operandes) != 2 || !NomLocal(l.Operandes[1]) || !nomImage(l.Operandes[1]) {
				return "", fmt.Errorf("ligne %d · nom de module interdit", l.Ligne)
			}
			n := l.Operandes[1]
			if _, ok := img.Modules[n]; ok || internes[n] {
				continue
			}
			if lire == nil || len(img.Modules) >= moteur.MaxModules {
				return "", fmt.Errorf("module indisponible %s", n)
			}
			img.Modules[n] = ""
			contenu, e := lire(n)
			if e != nil {
				return "", erreurImport(s, n, e)
			}
			img.Modules[n], e = importer(n, contenu)
			if e != nil {
				return "", fmt.Errorf("module %s · %w", n, e)
			}
		}
		return ir, nil
	}
	var e error
	img.Corps, e = importer("", source)
	return img, e
}
func LierDecision(img Image) (*moteur.Programme, error) {
	if len(img.Dependances) != 0 {
		return nil, fmt.Errorf("une règle ne peut contenir aucune application")
	}
	if len(img.Modules) == 0 {
		if img.emission.Correspond(img.Corps) {
			if p, err, ok := moteur.LierEmission(img.emission); ok {
				return p, err
			}
		} else if p, err, ok := moteur.LierPlanCourt(img.Corps); ok {
			return p, err
		}
	}
	dec := func(nom, s string) ([]moteur.InstructionDecision, error) {
		ls, e := img.lignes(nom, s)
		if e != nil {
			return nil, e
		}
		if len(ls) == 0 {
			return nil, fmt.Errorf("plan vide")
		}
		return ls, nil
	}
	if len(img.Modules) > moteur.MaxModules {
		return nil, fmt.Errorf("trop de modules")
	}
	a, e := dec("", img.Corps)
	if e != nil {
		return nil, e
	}
	mods := map[string][]moteur.InstructionDecision{}
	total := len(img.Corps)
	for n, x := range img.Modules {
		total += len(x)
		if total > MaxImage || !nomImage(n) || !NomLocal(n) {
			return nil, fmt.Errorf("module de décision invalide")
		}
		mods[n], e = dec(n, x)
		if e != nil {
			return nil, e
		}
	}
	return moteur.LierDecision(a, mods)
}
