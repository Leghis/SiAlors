package programme

import (
	"fmt"
	"sialors/compilateur"
	"slices"
	"strings"
)

type Projet struct {
	Source  string
	Modules map[string]string
}

func (p Projet) Compiler() (*Programme, error) { return Compiler(p.Source, p.Modules) }
func EstProgramme(s string) bool {
	for l := range strings.SplitSeq(strings.TrimPrefix(s, "\ufeff"), "\n") {
		for f := range strings.FieldsSeq(l) {
			if f == "programme" || f == "service" {
				return true
			}
			break
		}
	}
	return false
}

// Charger ne résout que les imports directs déclarés, sans recherche réseau.
func Charger(s string, lire func(string) (string, error)) (Projet, error) {
	p := Projet{Source: s, Modules: map[string]string{}}
	ls, e := analyser(s)
	if e != nil {
		return p, erreurUnite("programme.sialors", s, e)
	}
	total := len(s)
	vus := map[string]bool{}
	for _, l := range ls {
		if l.m[0].Mot != "utiliser" {
			break
		}
		if len(l.m) != 2 || l.m[1].Cite || !ident(l.m[1].Mot) || !NomLocal(l.m[1].Mot) {
			return p, &Diagnostic{position{"programme.sialors", l.n, l.m[0].Col}, "nom de module simple attendu"}
		}
		n := l.m[1].Mot
		if vus[n] {
			return p, &Diagnostic{position{"programme.sialors", l.n, l.m[1].Col}, "import répété"}
		}
		vus[n] = true
		if Natif(n) {
			continue
		}
		v, ok := Standard(n)
		if !ok {
			if lire == nil {
				return p, erreurImport(s, n, fmt.Errorf("ouvrez %s.sialors dans le même dossier", n))
			}
			v, e = lire(n)
			if e != nil {
				return p, erreurImport(s, n, e)
			}
		}
		total += len(v)
		if total > MaxSource || len(p.Modules) >= 32 {
			return p, fmt.Errorf("limite de modules dépassée")
		}
		p.Modules[n] = v
	}
	for n := range vus {
		s := p.Modules[n]
		if !EstDecision(s) || !strings.Contains(s, "utiliser") {
			continue
		}
		c, e := Lier(Image{Corps: compilateur.Amorce2()})
		if e != nil {
			return p, e
		}
		_, e = c.TraduireDecision(s, func(dep string) (string, error) {
			if vus[dep] || Natif(dep) {
				return "", fmt.Errorf("module de règle en conflit %s", dep)
			}
			if v, ok := p.Modules[dep]; ok {
				return v, nil
			}
			if lire == nil || len(p.Modules) >= 32 {
				return "", fmt.Errorf("module de règle indisponible %s", dep)
			}
			v, err := lire(dep)
			if err != nil {
				return "", err
			}
			total += len(v)
			if total > MaxSource {
				return "", fmt.Errorf("limite du projet dépassée")
			}
			p.Modules[dep] = v
			return v, nil
		})
		if e != nil {
			return p, erreurImport(s, n, e)
		}
	}
	return p, nil
}
func Formater(s string) (string, error) {
	if _, e := analyser(s); e != nil {
		return "", e
	}
	var b strings.Builder
	d := 0
	for _, brut := range strings.Split(strings.TrimSpace(s), "\n") {
		l := strings.TrimSpace(brut)
		m, _ := analyser(l)
		if len(m) == 0 {
			if l != "" {
				b.WriteString(strings.Repeat("  ", d))
			}
			b.WriteString(l + "\n")
			continue
		}
		ts := m[0].m
		first := ts[0].Mot
		if first == "privé" && len(ts) > 1 {
			first = ts[1].Mot
		}
		if first == "fin" || first == "sinon" {
			d = max(0, d-1)
		}
		b.WriteString(strings.Repeat("  ", d) + l + "\n")
		if slices.Contains([]string{"programme", "service", "table", "écran", "file", "action", "structure", "pour", "si", "tant", "module", "test", "selon", "sinon"}, first) || first == "fonction" && !slices.ContainsFunc(ts, func(t mot) bool { return !t.Cite && t.Mot == "=" }) {
			d++
		}
		if d > 64 {
			return "", fmt.Errorf("trop de blocs")
		}
	}
	return b.String(), nil
}
func (p *Programme) Nom() string {
	if p.Service != nil {
		return p.Service.Nom
	}
	return p.fonctions[p.main].nom
}
func (p *Programme) Symboles() []string {
	ns := []string{}
	for n := range p.regles {
		ns = append(ns, n)
	}
	for n, m := range p.modeles {
		if !p.prive[n] {
			ns = append(ns, n)
			for _, c := range m.champs {
				ns = append(ns, c.nom)
			}
		}
	}
	for n, cs := range p.champs {
		if strings.Contains(n, "(") {
			continue
		}
		if !strings.Contains(n, ".") && !p.prive[n] {
			ns = append(ns, n)
			for _, c := range cs {
				ns = append(ns, c.nom)
			}
		}
	}
	for _, f := range p.fonctions {
		if f.prive {
			continue
		}
		if f.sortie != "" {
			ns = append(ns, f.nom)
		}
		if f.mod == "" {
			for _, s := range f.locaux {
				ns = append(ns, s.nom)
			}
		}
	}
	return ns
}
