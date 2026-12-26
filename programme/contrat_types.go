package programme

import (
	"encoding/json"
	"fmt"
	"io"
	"strings"
)

// La spécialisation est fixée à la liaison, même pour un document vide.
// Ce lecteur de noms ne reçoit que le littéral du programme déjà traduit.
func (a *analyse) nomJSON(n string, d int) string {
	n = strings.TrimSpace(n)
	if d >= profondeurJSON || n == "" || len(n) > maxOctetsType {
		a.err("type JSON trop long, absent ou trop profond")
	}
	a.effortType(len(n))
	if simple(n) || n == "décimal" || Temporel(n) {
		return n
	}
	base, _, compose := strings.Cut(n, "(")
	nom := strings.TrimSpace(base)
	if m, b, ok := strings.Cut(nom, "."); ok {
		if a.mod != "" || !a.imports[m] || !nomImage(m) || !nomImage(b) {
			a.err("module du type JSON non importé")
		}
	} else {
		if !nomImage(nom) {
			a.err("nom de type JSON invalide")
		}
		if nom != "liste" && nom != "option" {
			nom = qual(a.mod, nom)
		}
	}
	if a.p.prive[nom] {
		a.err("un type JSON public est attendu")
	}
	if !compose {
		return a.typeSimple(nom)
	}
	args := parts(n)
	if len(args) == 0 || typeDe(base, args...) != n || len(args) > maxLettres {
		a.err("paramètres du type JSON incorrects")
	}
	if nom != "liste" && nom != "option" && a.p.modeles[nom] == nil {
		a.err("type JSON incompatible")
	}
	for i, v := range args {
		args[i] = a.nomJSON(v, d+1)
	}
	return a.typeCompose(nom, args)
}

func (p *Programme) UniteJSON(t string) string { return p.unites[t] }

func (b brancheType) etiquette() string {
	if _, v, ok := strings.Cut(b.nom, "."); ok {
		return v
	}
	return b.nom
}

// CasJSON fournit une copie du contrat sans position, registre ni indice interne.
func (p *Programme) CasJSON(t string) []Champ {
	if p.prive[t] {
		return nil
	}
	var r []Champ
	for _, b := range p.variantes[t] {
		r = append(r, Champ{b.etiquette(), b.charge})
	}
	return r
}
func (p *Programme) brancheJSON(t, cle string) (brancheType, bool) {
	for _, b := range p.variantes[t] {
		if b.etiquette() == cle {
			return b, true
		}
	}
	return brancheType{}, false
}

// Un choix comporte exactement une propriété. Une projection ne peut
// ignorer ni une deuxième branche ni une étiquette d’unité erronée.
func (l *lecteurJSON) etiquette(t string, n int) (valeur, error) {
	var vide valeur
	x, err := l.d.Token()
	cle, ok := x.(string)
	if err != nil || !ok {
		return vide, fmt.Errorf("cas ou unité attendu pour %s", t)
	}
	l.m.facture(1 + len(cle)/8 + len(l.m.p.variantes[t]))
	l.m.reserve(len(cle))
	var v valeur
	if unite := l.m.p.unites[t]; unite != "" {
		if cle != t {
			return vide, fmt.Errorf("unité %s attendue", t)
		}
		contenu, e := l.lire(unite, n+1)
		if e != nil {
			return vide, e
		}
		v.p = l.m.objet(1, false)
		v.p.seq[0] = contenu
	} else {
		b, ok := l.m.p.brancheJSON(t, cle)
		if !ok {
			return vide, fmt.Errorf("cas inconnu pour %s", t)
		}
		if b.charge == "" {
			if l.reste <= 0 || n >= profondeurJSON {
				return vide, fmt.Errorf("limite JSON atteinte")
			}
			l.reste--
			l.m.facture(8)
			if x, e := l.d.Token(); e != nil || x != nil {
				return vide, fmt.Errorf("%s attend null", b.etiquette())
			}
			v.p = l.m.objet(1, false)
		} else {
			ancien := l.nomme
			l.nomme = true
			contenu, e := l.lire(b.charge, n+1)
			l.nomme = ancien
			if e != nil {
				return vide, fmt.Errorf("%s · %w", b.etiquette(), e)
			}
			v.p = l.m.objet(2, false)
			v.p.seq[1] = contenu
		}
		v.p.seq[0] = valeur{n: int64(b.rang)}
	}
	if x, e := l.d.Token(); e != nil || x != json.Delim('}') {
		return vide, fmt.Errorf("un seul cas ou une seule unité pour %s", t)
	}
	return v, nil
}

// DecoderAction vérifie le corps avant la transaction. Le paramètre de
// chemin ne fait jamais partie des champs acceptés dans le corps.
func (p *Programme) DecoderAction(ac *Action, brut string) (obj map[string]any, err error) {
	if ac == nil || p.Service == nil || p.Service.Actions[ac.Nom] != ac || !ac.Ecriture() || len(brut) > 65536 || !unicodeJSON(brut) {
		return nil, fmt.Errorf("corps de requête invalide")
	}
	cs := p.champs[ac.Entree]
	param := ac.Parametre()
	if param != "" {
		autres := make([]symbole, 0, len(cs))
		for _, c := range cs {
			if c.nom != param {
				autres = append(autres, c)
			}
		}
		cs = autres
	}
	// Un budget de décodage distinct protège le travail précédant l'action.
	defer func() {
		if x := recover(); x != nil {
			if _, ok := x.(string); !ok {
				panic(x)
			}
			obj = nil
			err = fmt.Errorf("limite du document HTTP atteinte")
		}
	}()
	m := machine{p: p, op: Options{Budget: Budget}}
	l := lecteurJSON{m: &m, d: json.NewDecoder(strings.NewReader(brut)), reste: noeudsJSON - 1, nomme: true, http: true}
	l.d.UseNumber()
	if x, e := l.d.Token(); e != nil || x != json.Delim('{') {
		return nil, fmt.Errorf("objet attendu")
	}
	v, e := l.structure(cs, 1)
	if e != nil {
		return nil, e
	}
	if _, e = l.d.Token(); e != io.EOF {
		return nil, fmt.Errorf("contenu après le corps")
	}
	obj = make(map[string]any, len(cs))
	for i, c := range cs {
		// Conserver l'omission dans la clé d'idempotence d'un PATCH.
		if ac.Methode == "PATCH" && est(c.t, "option") && v.p.seq[i].n < 0 {
			continue
		}
		obj[c.nom] = m.versNiveau(2, c.t, v.p.seq[i], true)
	}
	return obj, nil
}
