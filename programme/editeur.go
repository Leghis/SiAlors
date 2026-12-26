package programme

import (
	"bufio"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/url"
	"path"
	"sialors/moteur"
	"slices"
	"sort"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf16"
	"unicode/utf8"
)

type objetLSP = map[string]any
type curseur struct {
	Ligne int `json:"line"`
	Col   int `json:"character"`
}
type requete struct {
	ID      json.RawMessage `json:"id"`
	Methode string          `json:"method"`
	P       struct {
		Document struct{ URI, Text string } `json:"textDocument"`
		Changes  []struct{ Text string }    `json:"contentChanges"`
		Position curseur
		Nouveau  string `json:"newName"`
		Context  struct{ IncludeDeclaration bool }
	} `json:"params"`
}

func plage(l, c, n int) objetLSP { return objetLSP{"start": curseur{l, c}, "end": curseur{l, c + n}} }
func envoyer(w io.Writer, rep objetLSP) error {
	rep["jsonrpc"] = "2.0"
	b, e := json.Marshal(rep)
	if e != nil {
		return e
	}
	_, e = fmt.Fprintf(w, "Content-Length: %d\r\n\r\n%s", len(b), b)
	return e
}

// Les documents sont conservés en mémoire. Une URI de client ne donne jamais
// au serveur de langage la permission de lire le disque ou de lancer du code.
func Editeur(in io.Reader, out io.Writer) error {
	return servirEditeur(in, out, func(docs map[string]string, uri string) error { _, e := analyseEditeur(docs, uri); return e }, traiterEditeur)
}

// Dans la machine siac, seul le compilateur embarqué lit la source.
// Les documents ne partagent ni contenu compilé ni permissions.
func (c *Programme) EditeurAutonome(in io.Reader, out io.Writer) error {
	d := c.Document()
	courant := ""
	return servirEditeur(in, out, func(docs map[string]string, uri string) error {
		s, ouvert := docs[uri]
		if !ouvert {
			d.Oublier()
			courant = ""
			return nil
		}
		if moduleSeul(s) {
			if courant == uri {
				d.Oublier()
				courant = ""
			}
			return nil
		}
		if uri != courant {
			if courant != "" {
				d.Oublier()
			}
			courant = uri
		}
		_, e := d.ValiderProjet(s, lecteurOuvert(docs, uri))
		return e
	}, func(_ map[string]string, q requete) (any, error) {
		if q.Methode == "initialize" {
			return objetLSP{"capabilities": objetLSP{"textDocumentSync": 1}}, nil
		}
		return nil, nil
	})
}

// La racine est comparée octet pour octet. Ni normalisation de ../ ni
// déduction de chemin sur le disque à partir d’une URI reçue du client.
func dossierDocument(uri string) string { return uri[:strings.LastIndexByte(uri, '/')+1] }
func uriModule(docs map[string]string, dir, nom string) string {
	cible := dir + nom
	if _, ok := docs[cible]; !ok {
		return dir + url.PathEscape(nom)
	}
	return cible
}
func lecteurOuvert(docs map[string]string, uri string) func(string) (string, error) {
	return func(n string) (string, error) {
		cible := uriModule(docs, dossierDocument(uri), n+".sialors")
		s, ok := docs[cible]
		if !ok || !NomLocal(n) || cible == uri {
			return "", fmt.Errorf("ouvrez %s.sialors dans le même dossier", n)
		}
		return s, nil
	}
}
func moduleSeul(s string) bool {
	for v := range strings.SplitSeq(strings.TrimPrefix(s, "\ufeff"), "\n") {
		v = strings.TrimSpace(v)
		if v == "" || strings.HasPrefix(v, "#") {
			continue
		}
		return (strings.HasPrefix(v, "module ") || strings.HasPrefix(v, "module\t")) && !EstProgramme(s) && !EstDecision(s)
	}
	return false
}
func etendue(s string, ligne, col int) objetLSP {
	// Les colonnes du langage comptent les runes, LSP compte les unités UTF-16.
	l, c := max(0, ligne-1), max(0, col-1)
	for range l {
		var ok bool
		_, s, ok = strings.Cut(s, "\n")
		if !ok {
			break
		}
	}
	ligneSource, _, _ := strings.Cut(s, "\n")
	debut, largeur := 0, 0
	ident := func(r rune) bool { return unicode.IsLetter(r) || unicode.IsDigit(r) || r == '_' }
	for _, r := range strings.TrimSuffix(ligneSource, "\r") {
		if c > 0 {
			debut += utf16.RuneLen(r)
			c--
			continue
		}
		if !ident(r) {
			if largeur == 0 {
				largeur = utf16.RuneLen(r)
			}
			break
		}
		largeur += utf16.RuneLen(r)
	}
	return plage(l, debut, largeur)
}
func publierDossier(out io.Writer, docs map[string]string, uri string, verifier func(map[string]string, string) error) error {
	dir := dossierDocument(uri)
	noms := []string{}
	for n := range docs {
		if dossierDocument(n) == dir {
			noms = append(noms, n)
		}
	}
	slices.Sort(noms)
	erreurs := map[string][]objetLSP{}
	ajouter := func(n, msg string, l, col int) {
		for _, d := range erreurs[n] {
			if d["message"] == msg {
				return
			}
		}
		erreurs[n] = append(erreurs[n], objetLSP{"severity": 1, "source": "SiAlors", "message": msg, "range": etendue(docs[n], l, col)})
	}
	if _, ok := docs[uri]; !ok {
		verifier(docs, uri)
		noms = append(noms, uri)
	}
	for _, nom := range noms {
		if _, ok := docs[nom]; !ok {
			continue
		}
		err := verifier(docs, nom)
		if err == nil {
			continue
		}
		var d *Diagnostic
		if errors.As(err, &d) {
			if d.Fichier != "programme.sialors" && d.Fichier != "" {
				cible := uriModule(docs, dir, d.Fichier)
				if _, ok := docs[cible]; ok && cible != nom {
					ajouter(cible, d.Error(), d.Ligne, d.Col)
					l, c := positionImport(docs[nom], strings.TrimSuffix(d.Fichier, ".sialors"))
					ajouter(nom, "Corrigez "+d.Error(), l, c)
					continue
				}
			}
			ajouter(nom, NommerDiagnostic(err, path.Base(nom)).Error(), d.Ligne, d.Col)
		} else {
			l, c := 1, 1
			fmt.Sscanf(err.Error(), "ligne %d, colonne %d", &l, &c)
			ajouter(nom, err.Error(), l, c)
		}
	}
	for _, nom := range noms {
		ds := erreurs[nom]
		if ds == nil {
			ds = []objetLSP{}
		}
		if err := envoyer(out, objetLSP{"method": "textDocument/publishDiagnostics", "params": objetLSP{"uri": nom, "diagnostics": ds}}); err != nil {
			return err
		}
	}
	return nil
}
func servirEditeur(in io.Reader, out io.Writer, verifier func(map[string]string, string) error, traiter func(map[string]string, requete) (any, error)) error {
	docs := map[string]string{}
	r := bufio.NewReader(in)
	for {
		n := 0
		for ix := 0; ; ix++ {
			l, e := r.ReadSlice('\n')
			if e == io.EOF && ix == 0 {
				return nil
			}
			if e != nil || ix > 20 {
				return fmt.Errorf("en-tête LSP invalide")
			}
			s := strings.TrimSpace(string(l))
			if s == "" {
				break
			}
			if k, v, ok := strings.Cut(s, ":"); ok && strings.EqualFold(k, "Content-Length") {
				n, _ = strconv.Atoi(strings.TrimSpace(v))
			}
		}
		if n <= 0 || n > 2<<20 {
			return fmt.Errorf("taille LSP invalide")
		}
		b := make([]byte, n)
		if _, e := io.ReadFull(r, b); e != nil {
			return e
		}
		var q requete
		if e := json.Unmarshal(b, &q); e != nil {
			return e
		}
		uri := q.P.Document.URI
		if q.Methode == "exit" {
			return nil
		}
		if q.Methode == "textDocument/didClose" || q.Methode == "textDocument/didChange" || q.Methode == "textDocument/didOpen" {
			if len(uri) == 0 || len(uri) > 4096 {
				return fmt.Errorf("URI de document invalide")
			}
			if q.Methode == "textDocument/didClose" {
				delete(docs, uri)
			} else {
				text := q.P.Document.Text
				if len(q.P.Changes) > 0 {
					text = q.P.Changes[len(q.P.Changes)-1].Text
				}
				_, existe := docs[uri]
				if len(docs) >= 64 && !existe || len(text) > MaxSource || !utf8.ValidString(text) {
					return fmt.Errorf("limite de l’éditeur atteinte")
				}
				docs[uri] = text
			}
			if err := publierDossier(out, docs, uri, verifier); err != nil {
				return err
			}
			continue
		}
		if q.ID == nil {
			continue
		}
		rep := objetLSP{"id": q.ID}
		v, e := traiter(docs, q)
		if e != nil {
			rep["error"] = objetLSP{"code": -32602, "message": e.Error()}
		} else {
			rep["result"] = v
		}
		if e = envoyer(out, rep); e != nil {
			return e
		}
	}
}
func analyseEditeur(docs map[string]string, uri string) (*Programme, error) {
	s := docs[uri]
	if moduleSeul(s) {
		return nil, nil
	}
	lire := lecteurOuvert(docs, uri)
	if !EstProgramme(s) {
		sources := map[string]string{}
		// Limiter les modules de règles à ceux réellement demandés.
		var charger func(string)
		charger = func(src string) {
			for li := range strings.SplitSeq(src, "\n") {
				mots := strings.Fields(li)
				if len(mots) < 2 || mots[0] != "utiliser" {
					continue
				}
				n := mots[1]
				if _, ok := sources[n]; ok || len(sources) >= moteur.MaxModules {
					continue
				}
				if v, err := lire(n); err == nil {
					sources[n] = v
					charger(v)
				}
			}
		}
		if strings.Contains(s, "utiliser") {
			charger(s)
		}
		_, e := moteur.CompilerProjet(s, sources)
		return nil, DiagnosticDecision(e, s, sources)
	}
	p, e := Charger(s, lire)
	if e != nil {
		return nil, e
	}
	return p.Compiler()
}
func unites(s string) int {
	n := 0
	for _, r := range s {
		n += utf16.RuneLen(r)
	}
	return n
}
func traiterEditeur(docs map[string]string, q requete) (any, error) {
	uri := q.P.Document.URI
	s := docs[uri]
	switch q.Methode {
	case "initialize":
		return objetLSP{"capabilities": objetLSP{"textDocumentSync": 1, "hoverProvider": true, "definitionProvider": true, "referencesProvider": true, "renameProvider": true, "documentFormattingProvider": true, "completionProvider": objetLSP{}}}, nil
	case "shutdown":
		return nil, nil
	case "textDocument/formatting":
		v, e := Formater(s)
		if e != nil {
			return nil, e
		}
		ls := strings.Split(s, "\n")
		return []any{objetLSP{"newText": v, "range": objetLSP{"start": curseur{}, "end": curseur{len(ls) - 1, unites(ls[len(ls)-1])}}}}, nil
	}
	p, e := analyseEditeur(docs, uri)
	if q.Methode == "textDocument/completion" {
		mots := strings.Fields("programme fonction variable retourner soit devient pour chaque dans fin si alors sinon tant que afficher vérifier type variante cas selon ordonné nombre structure champ test règle entrée proposer requiert lecture taille somme trier liste dictionnaire ensemble service écouter connexion requiert route action table index initial clé privée base transaction file réessayer traiter parallèle ordre conserver livrer écran libellé monnaie tableau formulaire graphique réseau taches ia prevoir delai anomalie rythme choisir apprendre renforcer classer evaluer empreinte habilite version_droits prevoirStable arbitrer confronter tendance surveiller decider consigner apres entre compter chercher GET POST PUT PATCH DELETE clé appliquer reduire indexer regrouper quotient minimum maximum decoder decoderType projeter encoder encoderType date durée temps lireDate lireDuree ajouterJours joursEntre secondes option fourni présent valide valeur ou_sinon filtrer joindre vers avec")
		if p != nil {
			mots = append(mots, p.Symboles()...)
		}
		sort.Strings(mots)
		items := []any{}
		for j, n := range mots {
			if j == 0 || n != mots[j-1] {
				items = append(items, objetLSP{"label": n})
			}
		}
		return items, nil
	}
	if e != nil || p == nil {
		return nil, nil
	}
	type region struct {
		uri     string
		l, c, n int
		mot     string
	}
	zones := map[position]region{}
	var def position
	for u, txt := range docs {
		if dossierDocument(u) != dossierDocument(uri) {
			continue
		}
		nom := path.Base(u)
		if u == uri {
			nom = "programme.sialors"
		} else if nom == "programme.sialors" {
			continue
		}
		ls := strings.Split(txt, "\n")
		for line, x := range ls {
			jetons, _ := moteur.LigneSource(strings.TrimSuffix(x, "\r"), line+1)
			for _, j := range jetons {
				at := position{nom, line + 1, j.Col}
				d, ok := p.refs[at]
				if !ok {
					continue
				}
				c := unites(string([]rune(x)[:j.Col-1]))
				n := unites(j.Mot)
				zones[at] = region{u, line, c, n, j.Mot}
				if u == uri && q.P.Position.Ligne == line && q.P.Position.Col >= c && q.P.Position.Col < c+n {
					def = d
				}
			}
		}
	}
	if def.Ligne == 0 {
		return nil, nil
	}
	if q.Methode == "textDocument/hover" {
		for _, f := range p.fonctions {
			for _, v := range f.locaux {
				if v.def == def {
					return objetLSP{"contents": v.nom + " · " + strings.ReplaceAll(v.t, "$", "")}, nil
				}
			}
			if f.debut == def {
				return objetLSP{"contents": f.nom + " · retourne " + strings.ReplaceAll(f.sortie, "$", "")}, nil
			}
		}
	}
	var refs = []any{}
	edits := objetLSP{}
	if q.Methode == "textDocument/rename" {
		l, e := analyser(q.P.Nouveau)
		if e != nil || len(l) != 1 || len(l[0].m) != 1 || !ident(q.P.Nouveau) || l[0].m[0].Mot != q.P.Nouveau {
			return nil, fmt.Errorf("nom simple attendu")
		}
		for _, n := range p.Symboles() {
			if n == q.P.Nouveau {
				return nil, fmt.Errorf("nom déjà utilisé")
			}
		}
		if _, e := Compiler("programme renommage\nsoit "+q.P.Nouveau+" = 1\nfin", nil); e != nil {
			return nil, e
		}
	}
	for at, d := range p.refs {
		if def != d {
			continue
		}
		z, ok := zones[at]
		if !ok {
			continue
		}
		rg := plage(z.l, z.c, z.n)
		loc := objetLSP{"uri": z.uri, "range": rg}
		if at == def && q.Methode == "textDocument/definition" {
			return loc, nil
		}
		if at != def || q.P.Context.IncludeDeclaration {
			refs = append(refs, loc)
		}
		a, _ := edits[z.uri].([]any)
		edits[z.uri] = append(a, objetLSP{"range": rg, "newText": q.P.Nouveau})
	}
	if q.Methode == "textDocument/rename" {
		return objetLSP{"changes": edits}, nil
	}
	if q.Methode == "textDocument/references" {
		return refs, nil
	}
	return nil, nil
}
