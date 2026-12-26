package programme

import (
	"fmt"
	"slices"
	"strings"
	"unicode"
	"unicode/utf8"
)

func (p *Programme) EstCompilateur() bool {
	return p != nil && p.Service == nil && p.Nom() == "assembleur" && slices.Equal(p.Droits, []string{"lecture:source.sialors"})
}

// Traduire présente au compilateur un seul fichier virtuel en lecture.
// Aucun chemin de l’hôte, effet de service ou droit du projet n’est transmis.
func (p *Programme) Traduire(source string) (string, error) {
	ir, _, e := p.traduireUnite(source)
	return ir, e
}
func (p *Programme) traduireUnite(source string) (string, []pasImage, error) {
	if !p.EstCompilateur() {
		return "", nil, fmt.Errorf("contrat du compilateur SIA2 invalide")
	}
	if len(source) > MaxSource || !utf8.ValidString(source) {
		return "", nil, fmt.Errorf("source trop longue ou UTF-8 invalide")
	}
	source = strings.TrimPrefix(strings.ReplaceAll(source, "\r\n", "\n"), "\ufeff")
	for ligne := range strings.SplitSeq(source, "\n") {
		if len(ligne) > 2048 {
			return "", nil, fmt.Errorf("ligne de plus de 2048 octets")
		}
	}
	for _, r := range source {
		if r >= 32 && r < 127 {
			continue
		}
		if r != '\n' && r != '\t' && (unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || r == '\u2028' || r == '\u2029') {
			return "", nil, fmt.Errorf("caractère de contrôle interdit")
		}
	}
	if p.natif && p.edition == nil {
		if r, ok := traductionNative(source, Budget); ok {
			lignes, e := decoderImage(r.Sortie)
			if e != nil {
				return "", nil, e
			}
			return r.Sortie, lignes, nil
		}
	}
	r, e := p.Executer(Options{Acces: func(d, s string) (string, error) {
		if d != "lecture:source.sialors" {
			return "", fmt.Errorf("droit interdit au compilateur")
		}
		return source, nil
	}})
	if e != nil {
		return "", nil, e
	}
	ls, e := decoderUnite(r.Sortie, p.edition)
	if e != nil {
		return "", nil, e
	}
	return r.Sortie, ls, nil
}

// TraduireProjet conserve les sources uniquement pour le verrou de dépendances.
// L'exécutable reçoit seulement l'image et ses modules compilés.
func (p *Programme) TraduireProjet(source string, lire func(string) (string, error)) (Image, Projet, error) {
	var vide Projet
	ir, ls, e := p.traduireUnite(source)
	if e != nil {
		return Image{}, vide, erreurUnite("programme.sialors", source, e)
	}
	noms, e := importsDecodes(ls)
	if e != nil {
		return Image{}, vide, erreurUnite("programme.sialors", source, e)
	}
	img := Image{Corps: ir, Modules: map[string]string{}, unites: map[string]uniteImage{"": {ir, ls, source}}}
	q := Projet{source, map[string]string{}}
	taille := len(source)
	for _, n := range noms {
		if Natif(n) {
			continue
		}
		s, ok := Standard(n)
		if !ok {
			if lire == nil {
				return Image{}, vide, erreurImport(source, n, fmt.Errorf("ouvrez %s.sialors dans le même dossier", n))
			}
			s, e = lire(n)
			if e != nil {
				return Image{}, vide, erreurImport(source, n, e)
			}
		}
		taille += len(s)
		if taille > MaxSource || len(q.Modules) >= 32 {
			return Image{}, vide, fmt.Errorf("limite de modules dépassée")
		}
		q.Modules[n] = s
		if EstDecision(s) {
			r, err := p.TraduireDecision(s, func(dep string) (string, error) {
				if slices.Contains(noms, dep) || Natif(dep) {
					return "", fmt.Errorf("module de règle en conflit %s", dep)
				}
				if v, ok := q.Modules[dep]; ok {
					return v, nil
				}
				if lire == nil || len(q.Modules) >= 32 {
					return "", fmt.Errorf("module indisponible %s", dep)
				}
				v, er := lire(dep)
				if er != nil {
					return "", er
				}
				taille += len(v)
				if taille > MaxSource {
					return "", fmt.Errorf("limite du projet dépassée")
				}
				q.Modules[dep] = v
				return v, nil
			})
			if err != nil {
				return Image{}, vide, erreurUnite(n+".sialors", s, err)
			}
			if len(r.Modules) > 0 {
				if img.Dependances == nil {
					img.Dependances = map[string]map[string]string{}
				}
				img.Dependances[n] = r.Modules
			}
			img.Modules[n] = r.Corps
			img.unites[n] = uniteImage{ir: r.Corps, source: s}
			continue
		}
		code, lignes, err := p.traduireUnite(s)
		e = err
		img.Modules[n] = code
		img.unites[n] = uniteImage{code, lignes, s}
		if e != nil {
			return Image{}, vide, erreurUnite(n+".sialors", s, e)
		}
	}
	return img, q, nil
}
