package programme

import (
	"context"
	"encoding/json"
	"fmt"
	"slices"
	"strings"
	"sync"
	"unicode/utf8"
)

// Effet est le seul pont entre la machine de calcul et les ressources hôtes.
type Refus string

func (r Refus) Error() string { return string(r) }

type Effet func(operation string, arguments []any) (any, error)

func (a *analyse) special(n string) (int, bool) {
	if n == "taches.appliquer" {
		return a.parallelisme(a.liste(")")), true
	}
	lu := false
	i, ts, sortie, ok := a.signatureEffet(n, func() string { lu = true; return a.texte() })
	if !ok {
		return 0, false
	}
	if lu && len(ts) > 0 {
		a.exige(",")
	}
	i.args = a.liste(")")
	a.verifier(i.args, ts)
	return a.produit(sortie, i), true
}
func (a *analyse) parallelisme(vs []int) int {
	if len(vs) == 3 && est(a.t(vs[0]), "liste") && a.enAttente(vs[1]) {
		a.composerTypes("taches.appliquer", variablesType{{nom: "U"}}, []symbole{{nom: "opération", t: typeDe("fonction", parts(a.t(vs[0]))[0], "$U")}}, vs[1:2])
	}
	if len(vs) != 3 || !est(a.t(vs[0]), "liste") || !est(a.t(vs[1]), "fonction") {
		a.err("taches.appliquer(liste, fonction, nombre) attendu")
	}
	a.check(vs[2], "entier")
	args := parts(a.t(vs[1]))
	if len(args) != 2 || !simple(args[0]) || !simple(args[1]) || parts(a.t(vs[0]))[0] != args[0] {
		a.err("fonction pure unaire de types simples attendue")
	}
	return a.produit(typeDe("liste", args[1]), instruction{op: "parallèle", args: vs})
}

// Les deux chemins de compilation partagent strictement les mêmes signatures
// d'effets. L'appelant fournit un littéral, jamais une expression calculée.
func (a *analyse) signatureEffet(n string, literal func() string) (instruction, []string, string, bool) {
	i := instruction{op: "effet", k: valeur{s: n}}
	var ts []string
	var sortie string
	if strings.HasPrefix(n, "réseau.") {
		if a.p.main < 0 || a.f != a.p.fonctions[a.p.main] {
			a.err("réseau réservé au programme principal")
		}
		cible := literal()
		if !slices.Contains(a.p.Droits, "connexion:"+cible) {
			a.err("déclarez requiert connexion %q", cible)
		}
		i.k.p = &objet{nom: cible}
		protocole, _, _ := strings.Cut(cible, ":")
		sortie = "texte"
		switch n {
		case "réseau.resoudre":
			if protocole != "dns" {
				a.err("destination dns:// attendue")
			}
			sortie = "liste(texte)"
		case "réseau.interroger":
			if _, ok := AdresseParametree(cible, nil); !ok {
				a.err("adresse fixe avec un paramètre {valeur} attendue")
			}
			ts = []string{"liste(texte)"}
			sortie = "résultat(texte,texte)"
		case "réseau.obtenir", "réseau.poster":
			if protocole != "http" && protocole != "https" {
				a.err("URL HTTP attendue")
			}
			if n == "réseau.poster" {
				ts = []string{"texte", "texte"}
			}
		case "réseau.envoyer", "réseau.octets", "réseau.publier", "réseau.lot":
			if !slices.Contains([]string{"tcp", "udp", "tls", "ws", "wss"}, protocole) {
				a.err("connexion tcp, tls, udp, ws ou wss attendue")
			}
			switch n {
			case "réseau.envoyer":
				ts = []string{"texte"}
			case "réseau.octets":
				ts = []string{"octets"}
				sortie = "octets"
			case "réseau.publier":
				ts = []string{"texte", "texte"}
			case "réseau.lot":
				ts = []string{"texte", "liste(texte)", "entier"}
				sortie = "liste(texte)"
				if protocole != "tcp" && protocole != "tls" {
					a.err("lot sur tcp ou tls attendu")
				}
			}
		default:
			a.err("opération réseau inconnue")
		}
	} else if ac := a.p.act(a.f.nom); ac != nil {
		tab, op, _ := strings.Cut(n, ".")
		if t := a.p.Service.Tables[tab]; t != nil {
			switch op {
			case "lire":
				ts = []string{"texte"}
				sortie = t.Type
			case "lister":
				ts = []string{"entier", "entier"}
				sortie = typeDe("liste", t.Type)
			case "compter":
				sortie = "entier"
			case "apres":
				ts = []string{"texte", "entier"}
				sortie = typeDe("liste", t.Type)
			case "filtrer":
				champs := literal()
				debut, montant, ok := strings.Cut(champs, ",")
				if !ok || TypeColonne(champType(t.Champs, debut)) != "date" || TypeColonne(champType(t.Champs, montant)) != "décimal" {
					a.err("filtrer attend les noms littéraux d’une date et d’un montant séparés par une virgule")
				}
				i.k.p = &objet{nom: champs}
				ts = []string{"date", "date", "décimal", "décimal", "option(date)", "texte", "entier", "booléen"}
				sortie = typeDe("liste", t.Type)
			case "joindre":
				champ := literal()
				index := slices.IndexFunc(t.Relations, func(r Relation) bool { return r.Champ == champ })
				if index < 0 || ac.Role == "public" {
					a.err("jointure privée non déclarée pour %s.%s", t.Nom, champ)
				}
				i.k.p = &objet{nom: champ}
				ts = []string{"texte", "entier"}
				sortie = typeDe("liste", t.Relations[index].Vue)
			case "chercher", "entre":
				champ := literal()
				typ := TypeColonne(champType(t.Champs, champ))
				if typ == "" {
					a.err("champ de recherche inconnu « %s »", champ)
				}
				i.k.p = &objet{nom: champ}
				if op == "entre" {
					if typ != "entier" && typ != "décimal" && !Temporel(typ) {
						a.err("intervalle numérique ou temporel attendu")
					}
					ts = []string{typ, typ, "entier", "entier"}
				} else {
					ts = []string{typ, "entier", "entier"}
				}
				sortie = typeDe("liste", t.Type)
			case "creer", "modifier", "supprimer":
				if !ac.Ecriture() {
					a.err("écriture interdite en lecture")
				}
				ts = []string{t.Type}
				if op == "supprimer" {
					ts[0] = "texte"
				}
				sortie = "booléen"
			default:
				a.err("opération de table inconnue")
			}
		} else if q := a.p.Service.Files[tab]; q != nil {
			if op != "envoyer" || !ac.Ecriture() {
				a.err("envoi réservé à une transaction")
			}
			ts = []string{q.Type}
			sortie = "booléen"
		} else if n == "version_droits" {
			if !ac.Ecriture() {
				a.err("révision des droits réservée à une transaction")
			}
			sortie = "texte"
		} else if n == "habilite" {
			if !ac.Ecriture() {
				a.err("vérification des accords réservée à une transaction")
			}
			ts = []string{"texte", "texte"}
			sortie = "booléen"
		} else if n == "identifiant" || n == "compte" {
			if n == "identifiant" && !ac.Ecriture() {
				a.err("identifiant réservé à une transaction")
			}
			sortie = "texte"
		} else {
			return i, nil, "", false
		}
	} else {
		return i, nil, "", false
	}
	return i, ts, sortie, true
}
func (m *machine) vers(t string, v valeur) any {
	return m.versNiveau(1, t, v, false)
}
func (m *machine) versNiveau(niveau int, t string, v valeur, nomme bool) any {
	if niveau > profondeurJSON {
		panic("valeur échangée avec l’hôte trop profonde")
	}
	switch t {
	case "date", "durée":
		s := formater(v, t)
		m.reserve(len(s))
		return s
	case "décimal":
		return json.Number(formater(v, t))
	case "texte", "octets":
		m.reserve(len(v.s))
		return v.s
	case "entier":
		return v.n
	case "booléen":
		return v.n != 0
	}
	if est(t, "option") {
		if len(v.p.seq) == 0 {
			return nil
		}
		return m.versNiveau(niveau+1, parts(t)[0], v.p.seq[0], nomme)
	}
	if est(t, "liste") {
		e := parts(t)[0]
		m.facture(len(v.p.seq))
		m.reserve(24 * len(v.p.seq))
		xs := make([]any, len(v.p.seq))
		for j, x := range v.p.seq {
			xs[j] = m.versNiveau(niveau+1, e, x, nomme)
		}
		return xs
	}
	if branches := m.p.variantes[t]; len(branches) > 0 {
		b := branches[v.p.seq[0].n]
		m.reserve(160)
		var charge any
		if b.charge != "" {
			charge = m.versNiveau(niveau+1, b.charge, v.p.seq[1], true)
		}
		return map[string]any{b.etiquette(): charge}
	}
	if u := m.p.unites[t]; nomme && u != "" {
		m.reserve(160)
		return map[string]any{t: m.versNiveau(niveau+1, u, v.p.seq[0], true)}
	}
	if len(m.p.champs[t]) == 0 {
		panic("type de sortie non transmissible à l’hôte")
	}
	m.reserve(96 + 64*len(m.p.champs[t]))
	obj := map[string]any{}
	for j, ch := range m.p.champs[t] {
		obj[ch.nom] = m.versNiveau(niveau+1, ch.t, v.p.seq[j], nomme)
	}
	return obj
}
func (m *machine) depuis(t string, v any) valeur {
	return m.depuisNiveau(1, t, v, false)
}
func (m *machine) depuisNiveau(niveau int, t string, v any, nomme bool) valeur {
	if niveau > profondeurJSON {
		panic("valeur échangée avec l’hôte trop profonde")
	}
	if est(t, "option") {
		if v == nil {
			return m.option(valeur{}, false)
		}
		return m.option(m.depuisNiveau(niveau+1, parts(t)[0], v, nomme), true)
	}
	switch t {
	case "date", "durée":
		if s, ok := v.(string); ok {
			if x, ok := lireSimple(t, s); ok {
				return x
			}
		}
		panic(t + " invalide")
	case "décimal":
		if s, ok := v.(json.Number); ok {
			if x, ok := lireSimple(t, s.String()); ok {
				return x
			}
		}
		panic("décimal exact attendu")
	case "texte", "octets":
		s, ok := v.(string)
		if !ok || len(s) > 65536 || t == "texte" && !utf8.ValidString(s) {
			panic("texte invalide ou supérieur à 64 Kio")
		}
		return m.chaine(s)
	case "entier":
		switch x := v.(type) {
		case int64:
			return valeur{n: x}
		case int:
			return valeur{n: int64(x)}
		case json.Number:
			if n, e := x.Int64(); e == nil {
				return valeur{n: n}
			}
		}
		panic("entier attendu")
	case "booléen":
		x, ok := v.(bool)
		if !ok {
			panic("booléen attendu")
		}
		return vrai(x)
	}
	if est(t, "liste") {
		xs, ok := v.([]any)
		if !ok {
			panic("liste attendue")
		}
		o := m.objet(len(xs), false)
		e := parts(t)[0]
		for i, x := range xs {
			o.seq[i] = m.depuisNiveau(niveau+1, e, x, nomme)
		}
		return valeur{p: o}
	}
	if m.p.variantes[t] != nil || nomme && m.p.unites[t] != "" {
		obj, ok := v.(map[string]any)
		if !ok || len(obj) != 1 {
			panic("une seule étiquette attendue pour " + t)
		}
		for k, x := range obj {
			if u := m.p.unites[t]; u != "" {
				if k != t {
					panic("unité " + t + " attendue")
				}
				z := m.objet(1, false)
				z.seq[0] = m.depuisNiveau(niveau+1, u, x, true)
				return valeur{p: z}
			}
			b, ok := m.p.brancheJSON(t, k)
			if !ok || b.charge == "" && x != nil {
				panic("cas invalide pour " + t)
			}
			taille := 1
			if b.charge != "" {
				taille++
			}
			z := m.objet(taille, false)
			z.seq[0].n = int64(b.rang)
			if b.charge != "" {
				z.seq[1] = m.depuisNiveau(niveau+1, b.charge, x, true)
			}
			return valeur{p: z}
		}
	}
	fields := m.p.champs[t]
	obj, ok := v.(map[string]any)
	if !ok || len(fields) == 0 || len(fields) < len(obj) {
		panic("champs invalides pour " + t)
	}
	o := m.objet(len(fields), false)
	lus := 0
	for i, ch := range fields {
		x, ok := obj[ch.nom]
		if !ok && nomme && niveau == 1 && est(ch.t, "option") {
			o.seq[i] = m.option(valeur{}, false)
			o.seq[i].n = -1
			continue
		}
		lus++
		if !ok {
			panic("champ absent " + ch.nom)
		}
		o.seq[i] = m.depuisNiveau(niveau+1, ch.t, x, nomme)
	}
	if lus != len(obj) {
		panic("champ inattendu pour " + t)
	}
	return valeur{p: o}
}
func (m *machine) effet(f *fonction, i *instruction, r []valeur) valeur {
	m.acces++
	if m.acces > 128 || m.op.Effet == nil {
		panic("accès non autorisé ou quota dépassé")
	}
	args := []any{}
	if i.k.p != nil {
		args = append(args, i.k.p.nom)
	}
	for _, j := range i.args {
		args = append(args, m.vers(f.types[j], r[j]))
	}
	v, e := m.op.Effet(i.k.s, args)
	if i.k.s == "réseau.interroger" {
		p := m.objet(2, false)
		if e != nil {
			if m.op.Contexte != nil && m.op.Contexte.Err() != nil {
				panic("tâche annulée")
			}
			p.seq[1] = m.chaine("Requête refusée ou interrompue. Vérifiez la permission, les paramètres et le service.")
			return valeur{p: p, n: 1}
		}
		p.seq[0] = m.depuis("texte", v)
		return valeur{p: p}
	}
	if e != nil {
		panic(e.Error())
	}
	return m.depuis(f.types[i.d], v)
}
func (p *Programme) Invoquer(n string, opt Options, args ...any) (out any, err error) {
	defer func() {
		if x := recover(); x != nil {
			switch v := x.(type) {
			case Refus:
				err = v
			case *Diagnostic:
				err = v
			case string:
				err = fmt.Errorf("%s", v)
			default:
				panic(x)
			}
		}
	}()
	idx, ok := p.index[n]
	if !ok {
		return nil, fmt.Errorf("fonction inconnue")
	}
	f := p.fonctions[idx]
	if f.gen || f.prive || len(f.params) != len(args) || f.sortie == "" {
		return nil, fmt.Errorf("signature incompatible")
	}
	if opt.Budget <= 0 || opt.Budget > Budget {
		opt.Budget = 250000
	}
	// Une projection directe d’un texte déjà vérifié n’a qu’un retour.
	// Même sur ce chemin, vérifier l'annulation, la taille et l'UTF-8.
	if len(args) == 1 && f.params[0].t == "texte" && f.sortie == "texte" && len(f.code) == 1 && f.code[0].pas == vmRetour && f.code[0].a == 0 && opt.Observer == nil && (opt.Contexte == nil || opt.Contexte.Err() == nil) {
		if s, ok := args[0].(string); ok && len(s) <= 65536 && utf8.ValidString(s) {
			return args[0], nil
		}
	}
	m := machine{p: p, op: opt}
	ac := p.act(n)
	nomme := ac != nil && ac.Nomme
	vals := make([]valeur, len(args))
	nums := make([]int, len(args))
	for j, v := range args {
		vals[j] = m.depuisNiveau(1, f.params[j].t, v, nomme)
		nums[j] = j
	}
	v := m.appel(idx, vals, 0, nums...)
	return m.versNiveau(1, f.sortie, v, nomme), nil
}
func (m *machine) parallele(f *fonction, i *instruction, r []valeur) valeur {
	xs := r[i.args[0]].p.seq
	fn := int(r[i.args[1]].n)
	lim := r[i.args[2]].n
	if lim < 1 || lim > 32 || len(xs) > 10000 {
		panic("1 à 32 tâches et 10 000 éléments maximum")
	}
	dst := m.objet(len(xs), false)
	if len(xs) == 0 {
		return valeur{p: dst}
	}
	parent := m.op.Contexte
	if parent == nil {
		parent = context.Background()
	}
	ctx, cancel := context.WithCancel(parent)
	defer cancel()
	budget := (m.op.Budget - m.res.Operations) / len(xs)
	mem := (64<<20 - m.res.Memoire) / len(xs)
	if budget < 1 || mem < 1 {
		panic("budget de tâches épuisé")
	}
	if m.imbrique {
		lim = 1
	}
	var wg sync.WaitGroup
	var mu sync.Mutex
	var premier error
	suivant := 0
	for range min(int(lim), len(xs)) {
		wg.Go(func() {
			defer func() {
				if x := recover(); x != nil {
					mu.Lock()
					if premier == nil {
						premier = fmt.Errorf("%v", x)
						cancel()
					}
					mu.Unlock()
				}
			}()
			for {
				mu.Lock()
				k := suivant
				suivant++
				mu.Unlock()
				if k >= len(xs) || ctx.Err() != nil {
					return
				}
				enfant := machine{p: m.p, op: Options{Budget: budget, Contexte: ctx}, imbrique: true}
				enfant.res.Memoire = 64<<20 - mem
				dst.seq[k] = enfant.appel(fn, xs, 0, k)
				mu.Lock()
				m.res.Operations += enfant.res.Operations
				m.res.Memoire += enfant.res.Memoire - (64<<20 - mem)
				mu.Unlock()
			}
		})
	}
	wg.Wait()
	if premier != nil {
		panic(premier.Error())
	}
	if ctx.Err() != nil {
		panic("tâches annulées")
	}
	return valeur{p: dst}
}
