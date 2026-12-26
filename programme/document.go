package programme

import (
	"fmt"
	"sialors/internal/emission"
	"sialors/moteur"
	"strings"
	"sync"
)

// Document garde les traductions de lignes d'un seul fichier ouvert.
// Les symboles, les types, les droits et la liaison sont revérifiés à chaque
// modification. Aucune exécution de l'application n'est réutilisée.
type Document struct {
	mu       sync.Mutex
	original *Programme
	memoire  memoireEdition
	espace   espaceLiaison
	court    notesPlan
}
type memoireEdition struct {
	operandes               []ligneDecodee
	traduction, plan, ligne int
	transitions             []transition
	lignes                  []ligneRetenue
	index, succes           int
}
type ligneRetenue struct {
	id, pile, nombres, operations, octets int
	bloc, code                            string
	mots                                  []string
}

func (c *Programme) Document() *Document {
	d := &Document{original: c}
	d.memoire.ligne = c.purPourEdition("analyserLigne", 4)
	d.memoire.traduction = c.purPourEdition("traduire", 2)
	d.memoire.plan = c.purPourEdition("plan", 1)
	return d
}

// Autoriser uniquement les fonctions de texte et leurs dépendances pures.
// Une variante du compilateur a toujours la possibilité de passer par le
// chemin ordinaire. Aucun droit n'est créé en ouvrant un document.
func (c *Programme) purPourEdition(nom string, params int) int {
	id, ok := c.index[nom]
	if !ok {
		return -1
	}
	f := c.fonctions[id]
	if params == 4 {
		ch := c.champs[f.sortie]
		if len(f.params) != 4 || f.params[0].t != "texte" || f.params[1].t != "texte" || f.params[2].t != "entier" || f.params[3].t != "booléen" || len(ch) != 3 || ch[0].t != "texte" || ch[1].t != "texte" || ch[2].t != "entier" {
			return -1
		}
	} else if f.sortie != "texte" || len(f.params) != params || f.params[0].t != "liste(texte)" || params == 2 && f.params[1].t != "texte" {
		return -1
	}
	vus := make([]bool, len(c.fonctions))
	liste := []int{id}
	vus[id] = true
	for len(liste) > 0 {
		n := liste[0]
		liste = liste[1:]
		for _, i := range c.fonctions[n].code {
			switch i.pas {
			case vmAppel:
				if !vus[i.a] {
					vus[i.a] = true
					liste = append(liste, i.a)
				}
			case vmAcces, vmEffet, vmParallele, vmIndirect, vmAfficher, vmModifier, vmAjouter, vmGrouper:
				return -1
			case vmOutil:
				if !strings.HasPrefix(i.k.s, "textes.") && i.k.s != "taille" && i.k.s != "texte" && i.k.s != "intervalle" && i.k.s != "valeur" {
					return -1
				}
			}
		}
	}
	return id
}

// Valider renvoie le nombre de lignes traduites réutilisées.
func (d *Document) Valider(s string) (int, error) { return d.ValiderProjet(s, nil) }

// ValiderProjet résout les dépendances déclarées avec la seule fonction fournie.
// Les noms, types et droits sont liés à nouveau, y compris si le texte
// principal n'a pas changé.
func (d *Document) ValiderProjet(s string, lire func(string) (string, error)) (int, error) {
	d.mu.Lock()
	defer d.mu.Unlock()
	if len(s) > MaxSource {
		return 0, fmt.Errorf("document trop volumineux")
	}
	if d.original == nil || !d.original.EstCompilateur() {
		return 0, fmt.Errorf("compilateur invalide")
	}
	c := *d.original
	mem := &d.memoire
	mem.index, mem.succes = 0, 0
	c.edition = mem
	defer func() {
		if mem.index < len(mem.transitions) {
			clear(mem.transitions[mem.index:])
			mem.transitions = mem.transitions[:mem.index]
		}
		if mem.index < len(mem.lignes) {
			clear(mem.lignes[mem.index:])
			mem.lignes = mem.lignes[:mem.index]
		}
	}()
	if EstDecision(s) {
		if _, n, e, ok := d.planOuvert(s); ok {
			mem.operandes = nil
			return n, DiagnosticDecision(e, s, nil)
		}
		var sources map[string]string
		if lire != nil {
			module := lire
			lire = func(n string) (string, error) {
				v, e := module(n)
				if e == nil {
					if sources == nil {
						sources = map[string]string{}
					}
					sources[n] = v
				}
				return v, e
			}
		}
		img, e := c.TraduireDecision(s, lire)
		if e != nil {
			return mem.succes, DiagnosticDecision(e, s, sources)
		}
		_, e = LierDecision(img)
		return mem.succes, DiagnosticDecision(e, s, sources)
	}
	d.court = notesPlan{}
	// Le chemin local qualifié relit les modules sans mélanger leurs
	// transitions. Valider(s) conserve ses notes d'unité isolée.
	if lire != nil && c.natif {
		c.edition = nil
	}
	img, _, e := c.TraduireProjet(s, lire)
	if e != nil {
		return mem.succes, e
	}
	_, e = lier(img, &d.espace)
	return mem.succes, e
}
func (d *Document) Oublier() {
	d.mu.Lock()
	defer d.mu.Unlock()
	d.court = notesPlan{}
	d.espace = espaceLiaison{}
	d.memoire.operandes = nil
	d.memoire.transitions = nil
	d.memoire.lignes = nil
}

func (m *machine) traduireLigne(id int, r []valeur, fin int, args []int) valeur {
	mem := m.p.edition
	if mem.ligne >= 0 {
		if id == mem.ligne && mem.index < 4096 {
			return m.transitionLigne(mem, r, fin, args)
		}
		return m.appel(id, r, fin, args...)
	}
	if (id != mem.traduction && id != mem.plan) || mem.index >= 4096 {
		return m.appel(id, r, fin, args...)
	}
	if mem.index == len(mem.lignes) {
		mem.lignes = append(mem.lignes, ligneRetenue{})
	}
	e := &mem.lignes[mem.index]
	mem.index++
	mots := r[args[0]].p.seq
	bloc := ""
	if len(args) == 2 {
		bloc = r[args[1]].s
	}
	hit := e.mots != nil && id == e.id && len(mots) == len(e.mots) && e.bloc == bloc && len(m.pile) == e.pile && len(m.nombres) == e.nombres
	if hit {
		for k, v := range mots {
			if v.s != e.mots[k] {
				hit = false
				break
			}
		}
	}
	if hit && e.operations <= m.op.Budget-m.res.Operations && e.octets <= 64<<20-m.res.Memoire {
		m.facture(e.operations)
		m.reserve(e.octets)
		mem.succes++
		return valeur{s: e.code}
	}
	*e = ligneRetenue{}
	avant, h, n := m.res, len(m.pile), len(m.nombres)
	v := m.appel(id, r, fin, args...)
	if len(m.pile) == h && n == len(m.nombres) && len(v.s) <= 16384 && len(mots) <= 192 {
		taille := len(bloc)
		for _, x := range mots {
			taille += len(x.s)
		}
		if taille > 2048 {
			return v
		}
		*e = ligneRetenue{id: id, pile: h, nombres: n, bloc: strings.Clone(bloc), code: strings.Clone(v.s), mots: make([]string, len(mots)), operations: m.res.Operations - avant.Operations, octets: m.res.Memoire - avant.Memoire}
		for k, x := range mots {
			e.mots[k] = strings.Clone(x.s)
		}
	}
	return v
}

// La clé comprend l'intégralité des arguments de la fonction pure. Un
// changement de structure invalide donc les lignes dont le contexte change.
// Aucune valeur mutable ni référence vers l'arène n'est conservée.
type transition struct {
	brut, bloc                        string
	niveau, regles                    int64
	pile, nombres, operations, octets int
	code, suite                       string
	profondeur                        int64
}

func (m *machine) transitionLigne(mem *memoireEdition, r []valeur, fin int, args []int) valeur {
	if mem.index == len(mem.transitions) {
		mem.transitions = append(mem.transitions, transition{})
	}
	t := &mem.transitions[mem.index]
	mem.index++
	brut, bloc, niveau, regles := r[args[0]].s, r[args[1]].s, r[args[2]].n, r[args[3]].n
	h, n := len(m.pile), len(m.nombres)
	if t.operations > 0 && t.pile == h && t.nombres == n && t.brut == brut && t.bloc == bloc && t.niveau == niveau && t.regles == regles && t.operations <= m.op.Budget-m.res.Operations && t.octets <= 64<<20-m.res.Memoire {
		m.facture(t.operations)
		m.reserve(t.octets)
		// Le coût logique de cet objet est déjà inclus dans la transition.
		p := m.travail.objet(3)
		p.seq[0].s, p.seq[1].s, p.seq[2].n = t.code, t.suite, t.profondeur
		p.partage = true
		if t.code != "" {
			mem.succes++
		}
		return valeur{p: p}
	}
	*t = transition{}
	avant := m.res
	v := m.appel(mem.ligne, r, fin, args...)
	if len(m.pile) == h && len(m.nombres) == n && len(brut) <= 2048 && len(bloc) <= 64 && v.p != nil && len(v.p.seq) == 3 {
		s := v.p.seq
		if len(s[0].s) <= 4096 && len(s[1].s) <= 64 {
			*t = transition{brut: strings.Clone(brut), bloc: strings.Clone(bloc), niveau: niveau, regles: regles, pile: h, nombres: n, operations: m.res.Operations - avant.Operations, octets: m.res.Memoire - avant.Memoire, code: strings.Clone(s[0].s), suite: strings.Clone(s[1].s), profondeur: s[2].n}
		}
	}
	return v
}

// CompilerDecision relie systématiquement la totalité d'un document de
// règles. La mémoire d'édition ne contient aucun droit ni résultat exécuté.
func (d *Document) CompilerDecision(s string) (*moteur.Programme, int, error) {
	d.mu.Lock()
	defer d.mu.Unlock()
	c := d.original
	if c == nil || !c.EstCompilateur() {
		return nil, 0, fmt.Errorf("compilateur invalide")
	}
	if p, n, e, ok := d.planOuvert(s); ok {
		return p, n, e
	}
	img, err := c.TraduireDecision(s, nil)
	if err != nil {
		return nil, 0, err
	}
	p, err := LierDecision(img)
	return p, 0, err
}

func (d *Document) planOuvert(s string) (*moteur.Programme, int, error, bool) {
	if !d.original.natif {
		return nil, 0, nil, false
	}
	r, ok := planDocument(s, Budget, &d.court)
	if !ok {
		return nil, 0, nil, false
	}
	p, e := LierDecision(Image{Corps: r.Sortie, emission: emission.DepuisLexeurCourt(r.Sortie)})
	// Un refus de liaison n'invalide pas la traduction des lignes
	// intactes. Les symboles, droits, types et valeurs sont toujours reliés.
	return p, d.court.succes, e, true
}
