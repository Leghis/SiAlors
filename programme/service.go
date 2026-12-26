package programme

import (
	"fmt"
	"maps"
	"net"
	"net/url"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

// Les documents clients ne reçoivent que les champs du contrat public.
type Champ struct {
	Nom  string `json:"nom"`
	Type string `json:"type"`
}

// Relation borne la jointure à une clé et à une projection explicites.
type Relation struct{ Champ, Table, Vue string }

type Table struct {
	Nom, Type, Cle string
	Privee         bool
	Index          []string
	Relations      []Relation `json:",omitempty"`
	Champs         []Champ
	Initial        []map[string]any
}
type File struct {
	Nom, Type, Fonction, Incidents, Ordre, Cible string
	Limite, Taches, Essais                       int
	Dedoublonne                                  bool
}
type Action struct {
	Nomme                                      bool // contrat étendu des actions à champs composés
	Nom, Methode, Chemin, Role, Entree, Sortie string
	Champs                                     []Champ
}
type Vue struct{ Genre, Libelle, Action, Champ string }
type Ecran struct {
	Libelles, Monnaies map[string]string
	Nom, Titre, Chemin string
	Vues               []Vue
}
type Ecoute struct {
	Protocole, Adresse, Cible string
	File                      bool
}
type Minuterie struct {
	Secondes int
	Fonction string
}
type Service struct {
	Nom, Pilote, Base string
	Tables            map[string]*Table
	Files             map[string]*File
	Actions           map[string]*Action
	Ecrans            []Ecran
	Ecoutes           []Ecoute
	Minuteries        []Minuterie
	Limite            int
}

func (a *analyse) service() *Service {
	if a.p.Service == nil {
		a.p.Service = &Service{Tables: map[string]*Table{}, Files: map[string]*File{}, Actions: map[string]*Action{}, Limite: 128}
	}
	return a.p.Service
}
func (a *analyse) nombre(mini, maxi int) int {
	n, e := strconv.Atoi(a.voir())
	if e != nil || n < mini || n > maxi {
		a.err("entier de %d à %d attendu", mini, maxi)
	}
	a.j++
	return n
}

var cheminSimple = regexp.MustCompile(`^/([a-zA-Z0-9_-]+(/[a-zA-Z0-9_-]+)*)?$`)

func (a *analyse) chemin() string {
	x := a.texte()
	if len(x) > 140 || !cheminSimple.MatchString(x) || strings.HasPrefix(x, "/_") {
		a.err("chemin local simple attendu, sans paramètres")
	}
	return x
}
func MethodeEcriture(m string) bool {
	switch m {
	case "POST", "PUT", "PATCH", "DELETE":
		return true
	}
	return false
}
func (a *Action) Ecriture() bool { return MethodeEcriture(a.Methode) }

var variableRoute = regexp.MustCompile(`^(/[a-zA-Z0-9_-]+)+/\{([a-zA-Z_][a-zA-Z0-9_]*)\}$`)

// Parametre est unique et terminal. Les écrans et les sockets gardent
// leurs adresses littérales.
func (a *Action) Parametre() string {
	if !strings.Contains(a.Chemin, "{") {
		return ""
	}
	m := variableRoute.FindStringSubmatch(a.Chemin)
	if m == nil {
		return ""
	}
	return m[2]
}
func Temporel(t string) bool { return t == "date" || t == "durée" }
func TypeColonne(t string) string {
	if est(t, "option") && strings.HasSuffix(t, ")") {
		t = t[7 : len(t)-1]
	}
	if simple(t) || t == "décimal" || Temporel(t) {
		return t
	}
	return ""
}
func (a *analyse) contrat(f *fonction) {
	s := a.service()
	if f.gen || len(f.params) > 1 {
		a.err("une action reçoit au plus une structure")
	}
	a.exige("requiert")
	role := a.nom()
	a.suite()
	a.exige("route")
	m := a.voir()
	if m != "GET" && !MethodeEcriture(m) {
		a.err("route GET, POST, PUT, PATCH ou DELETE attendue")
	}
	a.j++
	ac := &Action{Nom: f.nom, Role: role, Methode: m, Chemin: a.texte(), Sortie: f.sortie}
	if ac.Ecriture() {
		a.exige("en")
		a.exige("transaction")
	}
	if len(f.params) > 0 {
		ac.Entree = f.params[0].t
		ac.Champs = a.p.Champs(ac.Entree)
		if len(ac.Champs) == 0 {
			a.err("une structure d’entrée publique est attendue")
		}
	}
	if ac.Ecriture() && role == "public" {
		a.err("une écriture exige un rôle authentifié")
	}
	s.Actions[f.nom] = ac
}
func (p *Programme) Champs(t string) []Champ {
	if len(p.champs[t]) == 0 {
		return nil
	}
	cs := make([]Champ, 0, len(p.champs[t]))
	for _, ch := range p.champs[t] {
		cs = append(cs, Champ{ch.nom, ch.t})
	}
	return cs
}
func (a *analyse) ressource(k string) {
	s := a.service()
	a.j++
	n := a.nom()
	if s.Tables[n] != nil || s.Files[n] != nil || Natif(n) || a.imports[n] {
		a.err("nom de ressource déjà utilisé")
	}
	switch k {
	case "table":
		a.exige("de")
		t := a.typeNom()
		tab := &Table{Nom: n, Type: t, Privee: a.prend("privée"), Champs: a.p.Champs(t)}
		if len(tab.Champs) == 0 {
			a.err("table de structures attendue")
		}
		a.suite()
		a.exige("clé")
		tab.Cle = a.nom()
		a.suite()
		for a.prend("index") {
			champ := a.nom()
			tab.Index = append(tab.Index, champ)
			if a.prend("vers") {
				cible := a.nom()
				a.exige("avec")
				tab.Relations = append(tab.Relations, Relation{champ, cible, a.nom()})
			}
			a.suite()
		}
		for a.prend("initial") {
			if tab.Privee {
				a.err("initial interdit sur table privée")
			}
			row := map[string]any{}
			for j, c := range tab.Champs {
				if j != 0 {
					a.exige(",")
				}
				switch c.Type {
				case "date", "durée":
					s, err := TempsCanonique(c.Type, a.texte())
					if err != nil {
						a.err("%s", err)
					}
					row[c.Nom] = s
				case "texte":
					row[c.Nom] = a.texte()
				case "décimal":
					valeur, er := NombreDecimal(a.voir())
					if er != nil {
						a.err("valeur initiale décimale invalide")
					}
					row[c.Nom] = valeur
					a.j++
				case "entier":
					row[c.Nom] = int64(a.nombre(0, 2147483647))
				case "booléen":
					if a.prend("vrai") {
						row[c.Nom] = true
					} else {
						a.exige("faux")
						row[c.Nom] = false
					}
				default:
					a.err("type de colonne non pris en charge")
				}
			}
			tab.Initial = append(tab.Initial, row)
			a.suite()
		}
		s.Tables[n] = tab
	case "file":
		a.exige("de")
		q := &File{Nom: n, Type: a.typeNom(), Taches: 1, Essais: 3, Limite: 10000, Incidents: "incidents"}
		a.suite()
		a.exige("conserver")
		a.exige("sur")
		a.exige("disque")
		a.suite()
		for a.voir() != "fin" {
			switch {
			case a.prend("limite"):
				q.Limite = a.nombre(1, 100000)
				a.exige("messages")
			case a.prend("traiter"):
				q.Taches = a.nombre(1, 8)
				a.exige("en")
				a.exige("parallèle")
			case a.prend("réessayer"):
				q.Essais = a.nombre(0, 10)
				a.exige("fois")
			case a.prend("ordre"):
				a.exige("par")
				q.Ordre = a.nom()
			case a.prend("sinon"):
				a.exige("envoyer")
				a.exige("vers")
				q.Incidents = a.nom()
			case a.prend("livrer"):
				q.Cible = a.texte()
				if !Destination(q.Cible) || !strings.HasPrefix(q.Cible, "https://") {
					a.err("destination HTTPS exacte attendue")
				}
				q.Dedoublonne = a.prend("dédupliquer")
			case a.prend("à"):
				a.exige("chaque")
				x := a.nom()
				a.exige("appeler")
				q.Fonction = a.nom()
				a.exige("(")
				a.exige(x)
				a.exige(")")
			default:
				a.err("option de file attendue")
			}
			a.suite()
		}
		s.Files[n] = q
	case "écran":
		e := Ecran{Nom: n, Chemin: a.chemin(), Libelles: map[string]string{}, Monnaies: map[string]string{}}
		a.suite()
		a.exige("titre")
		e.Titre = a.texte()
		a.suite()
		for a.voir() != "fin" {
			if a.prend("libellé") {
				champ := a.nom()
				e.Libelles[champ] = a.texte()
				a.suite()
				continue
			}
			if a.prend("monnaie") {
				champ := a.nom()
				devise := a.texte()
				if !regexp.MustCompile("^[A-Z]{3}$").MatchString(devise) {
					a.err("code de devise attendu")
				}
				e.Monnaies[champ] = devise
				a.suite()
				continue
			}
			v := Vue{Genre: a.voir()}
			a.j++
			switch v.Genre {
			case "tableau", "graphique", "formulaire", "bouton":
				v.Libelle = a.texte()
				if v.Genre == "formulaire" || v.Genre == "bouton" {
					a.exige("appelle")
				} else {
					a.exige("depuis")
				}
				v.Action = a.nom()
				if v.Genre == "graphique" {
					a.exige("valeur")
					v.Champ = a.nom()
				}
			default:
				a.err("composant public attendu, aucun accès aux secrets dans un écran")
			}
			e.Vues = append(e.Vues, v)
			a.suite()
		}
		s.Ecrans = append(s.Ecrans, e)
	case "service":
		if s.Nom != "" || a.p.main >= 0 {
			a.err("un seul point d’entrée attendu")
		}
		s.Nom = n
		a.suite()
		for a.voir() != "fin" {
			switch {
			case a.prend("base"):
				if s.Base != "" {
					a.err("une seule base par service")
				}
				s.Pilote = a.voir()
				a.j++
				if s.Pilote != "sqlite" && s.Pilote != "postgres" {
					a.err("base sqlite ou postgres attendue")
				}
				s.Base = a.texte()
				if !NomLocal(s.Base) || s.Pilote == "sqlite" && !strings.HasSuffix(s.Base, ".db") {
					a.err("nom local de base .db ou variable attendue")
				}
			case a.prend("limite"):
				s.Limite = a.nombre(1, 256)
				a.exige("connexions")
			case a.prend("toutes"):
				a.exige("les")
				x := a.nombre(1, 86400)
				a.exige("s")
				a.exige("appeler")
				s.Minuteries = append(s.Minuteries, Minuterie{x, a.nom()})
			case a.prend("écouter"):
				v := Ecoute{Protocole: a.voir()}
				a.j++
				if v.Protocole == "websocket" {
					v.Adresse = a.chemin()
				} else {
					v.Adresse = a.texte()
					h, port, e := net.SplitHostPort(v.Adresse)
					num, er := strconv.Atoi(port)
					if e != nil || h != "127.0.0.1" || er != nil || num < 1 || num > 65535 {
						a.err("écoute locale attendue, exemple 127.0.0.1:9080")
					}
				}
				switch v.Protocole {
				case "http", "https":
				case "tcp", "tls", "udp", "websocket":
					if a.prend("vers") {
						v.File = true
					} else {
						a.exige("appeler")
					}
					v.Cible = a.nom()
				default:
					a.err("protocole inconnu")
				}
				s.Ecoutes = append(s.Ecoutes, v)
			default:
				a.err("base, écoute, limite ou minuterie attendue")
			}
			a.suite()
		}
	}
	a.exige("fin")
	a.suite()
}
func (p *Programme) act(n string) *Action {
	if p.Service == nil {
		return nil
	}
	return p.Service.Actions[n]
}
func (p *Programme) Signature(n string) ([]string, string) {
	j, ok := p.index[n]
	if !ok {
		return nil, ""
	}
	f := p.fonctions[j]
	if f.prive || f.gen || p.act(n) != nil {
		return nil, ""
	}
	var ts []string
	for _, x := range f.params {
		ts = append(ts, x.t)
	}
	return ts, f.sortie
}
func champType(cs []Champ, n string) string {
	for _, c := range cs {
		if c.Nom == n {
			return c.Type
		}
	}
	return ""
}
func simple(t string) bool { return t == "texte" || t == "booléen" || t == "entier" }
func (p *Programme) valideService() error {
	s := p.Service
	if s.Nom == "" || p.main >= 0 || len(s.Ecoutes) == 0 || len(s.Ecoutes) > 12 || len(s.Minuteries) > 8 || len(s.Files) > 16 {
		return fmt.Errorf("service unique avec 1 à 12 écoutes attendu, 8 minuteries et 16 files au maximum")
	}
	if len(s.Tables)+len(s.Files)+len(s.Actions) > 0 && s.Base == "" {
		return fmt.Errorf("base requise pour les données du service")
	}
	for _, t := range s.Tables {
		if champType(t.Champs, t.Cle) != "texte" {
			return fmt.Errorf("clé texte requise pour %s", t.Nom)
		}
		for _, c := range t.Champs {
			if TypeColonne(c.Type) == "" || len(c.Nom) > 54 {
				return fmt.Errorf("colonne incompatible %s", c.Nom)
			}
		}
		for _, i := range t.Index {
			if champType(t.Champs, i) == "" {
				return fmt.Errorf("index inconnu %s", i)
			}
		}
		liens := map[string]bool{}
		for _, l := range t.Relations {
			cible := s.Tables[l.Table]
			if liens[l.Champ] || cible == nil || cible == t || !t.Privee || !cible.Privee || champType(t.Champs, l.Champ) != "texte" {
				return fmt.Errorf("relation privée invalide sur %s.%s", t.Nom, l.Champ)
			}
			liens[l.Champ] = true
			if !slices.Equal(p.Champs(l.Vue), []Champ{{"source", t.Type}, {"cible", cible.Type}}) {
				return fmt.Errorf("la vue %s exige les champs source (%s) et cible (%s)", l.Vue, t.Type, cible.Type)
			}
		}
		if len(t.Nom) > 40 {
			return fmt.Errorf("nom de table trop long")
		}
	}
	if s.Base != "" {
		p.Droits = append(p.Droits, "base:"+s.Base)
	}
	for _, q := range s.Files {
		args, ret := p.Signature(q.Fonction)
		if !slices.Equal(args, []string{q.Type}) || ret != "texte" && ret != "booléen" {
			return fmt.Errorf("file %s : fonction pure de %s vers texte ou booléen attendue", q.Nom, q.Type)
		}
		if q.Ordre != "" && !cle(champType(p.Champs(q.Type), q.Ordre)) {
			return fmt.Errorf("champ d’ordre absent")
		}
		if q.Cible != "" {
			p.Droits = append(p.Droits, "connexion:"+q.Cible)
		}
	}
	vus := map[string]bool{}
	web := false
	besoinWeb := len(s.Actions)+len(s.Ecrans) > 0
	for _, e := range s.Ecoutes {
		if vus[e.Adresse] {
			return fmt.Errorf("adresse en double")
		}
		vus[e.Adresse] = true
		if e.Protocole != "websocket" {
			p.Droits = append(p.Droits, "écoute:"+e.Protocole+"://"+e.Adresse)
		} else {
			besoinWeb = true
		}
		if e.Protocole == "http" || e.Protocole == "https" {
			web = true
			continue
		}
		if e.File {
			q := s.Files[e.Cible]
			if q == nil || q.Type != "texte" {
				return fmt.Errorf("file de texte attendue pour l’écoute")
			}
		} else {
			ts, r := p.Signature(e.Cible)
			if len(ts) != 1 || r != ts[0] || r != "texte" && r != "octets" {
				return fmt.Errorf("gestionnaire %s de texte ou octets attendu", e.Cible)
			}
		}
	}
	if besoinWeb && !web {
		return fmt.Errorf("une écoute HTTP ou HTTPS est requise")
	}
	for _, tm := range s.Minuteries {
		ts, r := p.Signature(tm.Fonction)
		if len(ts) != 1 || ts[0] != "entier" || r != "texte" {
			return fmt.Errorf("minuterie : fonction pure de entier vers texte attendue")
		}
	}
	routes := map[string]bool{}
	gabarits := map[string]string{}
	// Les deux lecteurs signalent la même première action, y compris
	// quand plusieurs contrats ont été modifiés dans un seul document.
	for _, nom := range slices.Sorted(maps.Keys(s.Actions)) {
		ac := s.Actions[nom]
		refus := func(format string, args ...any) error {
			msg := fmt.Sprintf(format, args...)
			if id, ok := p.index[nom]; ok {
				return &Diagnostic{p.fonctions[id].debut, "action « " + nom + " » · " + msg}
			}
			return fmt.Errorf("%s", msg)
		}
		param := ac.Parametre()
		if len(ac.Chemin) > 140 || strings.HasPrefix(ac.Chemin, "/_") || !cheminSimple.MatchString(ac.Chemin) && param == "" {
			return refus("route invalide · %s", ac.Chemin)
		}
		if param != "" {
			if champType(ac.Champs, param) != "texte" {
				return refus("paramètre %s absent ou non textuel", param)
			}
			base, _, _ := strings.Cut(ac.Chemin, "{")
			if autre := gabarits[base]; autre != "" && autre != param {
				return refus("paramètre de route ambigu pour %s", base)
			}
			gabarits[base] = param
		}
		route := ac.Methode + " " + ac.Chemin
		if vus[ac.Chemin] || routes[route] {
			return refus("route en double · %s", route)
		}
		routes[route] = true
		for _, c := range ac.Champs {
			if !simple(c.Type) && c.Type != "décimal" && !Temporel(c.Type) {
				if !ac.Ecriture() && TypeColonne(c.Type) == "" {
					return refus("utilisez un champ simple ou facultatif pour le paramètre GET %s", c.Nom)
				}
				ac.Nomme = true
			}
		}
		if ac.Entree != "" && !p.typeJSON(ac.Entree) {
			return refus("entrée incompatible avec JSON pour %s", ac.Nom)
		}
		if !p.typeJSON(ac.Sortie) {
			return refus("réponse incompatible avec JSON pour %s", ac.Nom)
		}
	}
	for _, ac := range s.Actions {
		vus[ac.Chemin] = true
	}
	for _, e := range s.Ecrans {
		if vus[e.Chemin] || len(e.Vues) == 0 {
			return fmt.Errorf("écran vide ou route en double")
		}
		vus[e.Chemin] = true
		visibles := map[string]string{}
		for _, v := range e.Vues {
			ac := s.Actions[v.Action]
			if ac == nil {
				return fmt.Errorf("action publique inconnue : %s", v.Action)
			}
			for _, c := range ac.Champs {
				visibles[c.Nom] = c.Type
			}
			if v.Genre == "tableau" || v.Genre == "graphique" {
				if ac.Methode != "GET" || ac.Entree != "" || !est(ac.Sortie, "liste") {
					return fmt.Errorf("une vue attend une action GET sans paramètre qui retourne une liste")
				}
				cs := p.Champs(parts(ac.Sortie)[0])
				if len(cs) == 0 {
					return fmt.Errorf("une vue attend des lignes structurées")
				}
				for _, c := range cs {
					visibles[c.Nom] = c.Type
				}
				if v.Genre == "graphique" && champType(p.Champs(parts(ac.Sortie)[0]), v.Champ) != "entier" {
					return fmt.Errorf("le graphique exige un champ entier")
				}
			} else if ac.Methode != "POST" || ac.Parametre() != "" || slices.ContainsFunc(ac.Champs, func(c Champ) bool { return !simple(c.Type) }) {
				return fmt.Errorf("un formulaire exige une transaction POST fixe à champs simples")
			}
		}
		for champ := range e.Libelles {
			if visibles[champ] == "" {
				return fmt.Errorf("champ d’écran inconnu : %s", champ)
			}
		}
		for champ := range e.Monnaies {
			if visibles[champ] != "entier" {
				return fmt.Errorf("centimes entiers attendus")
			}
		}
	}
	slices.Sort(p.Droits)
	p.Droits = slices.Compact(p.Droits)
	return nil
}
func Destination(s string) bool {
	u, e := url.Parse(s)
	if e != nil || len(s) > 512 || u.User != nil || u.Fragment != "" || u.Hostname() == "" || strings.ContainsAny(s, " \t\n\r\\") {
		return false
	}
	switch u.Scheme {
	case "https", "wss":
		return true
	case "http", "ws":
		return u.Hostname() == "127.0.0.1"
	case "tcp", "udp", "tls":
		return u.Port() != "" && u.Path == "" && u.RawQuery == ""
	case "dns":
		return u.Port() == "" && u.Path == "" && u.RawQuery == ""
	}
	return false
}
