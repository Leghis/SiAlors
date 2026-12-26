package programme

import (
	"errors"
	"fmt"
	"strings"
	"unicode"
	"unicode/utf8"
)

// NommerDiagnostic substitue le nom logique du fichier principal. Aucun
// chemin de l’hôte n’est incorporé à une image ou à un rapport d’exécution.
func NommerDiagnostic(err error, nom string) error {
	var d *Diagnostic
	if nom != "" && errors.As(err, &d) && d.Fichier == "programme.sialors" {
		copie := *d
		copie.Fichier = nom
		return &copie
	}
	return err
}

func positionImport(source, nom string) (int, int) {
	l := 0
	for ligne := range strings.SplitSeq(source, "\n") {
		l++
		code, _, _ := strings.Cut(ligne, "#")
		mots := strings.Fields(code)
		if len(mots) == 2 && mots[0] == "utiliser" && mots[1] == nom {
			return l, utf8.RuneCountInString(code[:strings.LastIndex(code, nom)]) + 1
		}
	}
	return 1, 1
}
func erreurImport(s, nom string, e error) error {
	l, col := positionImport(s, nom)
	return &Diagnostic{position{"programme.sialors", l, col}, fmt.Sprintf("module %s : %v", nom, e)}
}
func erreurUnite(nom, src string, e error) error {
	if info, ok := e.(interface{ PositionSource() (int, int, string) }); ok {
		ligne, col, msg := info.PositionSource()
		return situer(&Diagnostic{position{nom, ligne, col}, msg}, src)
	}
	var d *Diagnostic
	if errors.As(e, &d) {
		copie := *d
		copie.Fichier = nom
		return situer(&copie, src)
	}
	var l, col int
	if n, _ := fmt.Sscanf(e.Error(), "ligne %d, colonne %d", &l, &col); n >= 1 {
		_, msg, ok := strings.Cut(e.Error(), " : ")
		if !ok {
			_, msg, ok = strings.Cut(e.Error(), " · ")
		}
		if ok {
			return situer(&Diagnostic{position{nom, l, max(1, col)}, msg}, src)
		}
	}
	return fmt.Errorf("%s · %w", nom, e)
}

// La position est calculée uniquement en cas d’erreur, à partir de la
// source en cours. La liaison d’une image externe n’utilise pas ce texte.
func situer(d *Diagnostic, src string) *Diagnostic {
	if src == "" || d.Ligne < 1 {
		return d
	}
	for i := 1; i < d.Ligne; i++ {
		var ok bool
		_, src, ok = strings.Cut(src, "\n")
		if !ok {
			return d
		}
	}
	ligne, _, _ := strings.Cut(src, "\n")
	ligne = strings.TrimPrefix(ligne, "\ufeff")
	msg := d.Message
	cible := ""
	if _, reste, ok := strings.Cut(msg, "« "); ok {
		cible, _, _ = strings.Cut(reste, " »")
	} else if _, typeRecu, ok := strings.Cut(msg, ", reçu "); ok {
		cible = typeRecu
	} else if strings.HasPrefix(msg, "cas ") && strings.Contains(msg, " manquant pour ") {
		cible = "fin"
	} else if strings.HasPrefix(msg, "fonction générique ") {
		cible, _, _ = strings.Cut(strings.TrimPrefix(msg, "fonction générique "), " ")
	} else if strings.Contains(msg, "permission") || strings.Contains(msg, "déclarez requiert") {
		cible = "."
	} else if strings.Contains(msg, "incompatible avec JSON") {
		cible = "json"
	}
	if _, m, ok := strings.Cut(cible, "."); ok && m != "" {
		cible = m
	}
	// Les chaînes et commentaires ne servent jamais à localiser un nom.
	debut, mot, col, valeur := 0, 0, 0, 0
	cite, echappe := false, false
	for i, r := range ligne {
		col++
		if cite {
			if echappe {
				echappe = false
				continue
			}
			if r == '\\' {
				echappe = true
			} else if r == '"' {
				cite = false
			}
			continue
		}
		if r == '#' {
			break
		}
		if unicode.IsSpace(r) {
			continue
		}
		if debut == 0 {
			debut = col
		}
		if r == '"' {
			if cible == "texte" && valeur == 0 {
				valeur = col
			}
			cite = true
			continue
		}
		if valeur == 0 && (cible == "entier" || cible == "décimal") && r >= '0' && r <= '9' {
			avant, _ := utf8.DecodeLastRuneInString(ligne[:i])
			if !unicode.IsLetter(avant) && !unicode.IsDigit(avant) && avant != '_' {
				valeur = col
			}
		}
		if cible != "" && strings.HasPrefix(ligne[i:], cible) {
			ident := func(r rune) bool { return unicode.IsLetter(r) || r == '_' || unicode.IsDigit(r) }
			avant, _ := utf8.DecodeLastRuneInString(ligne[:i])
			apres, _ := utf8.DecodeRuneInString(ligne[i+len(cible):])
			if cible == "." || !ident(avant) && !ident(apres) {
				mot = col
				break
			}
		}
	}
	if mot > 0 {
		d.Col = mot
	} else if valeur > 0 {
		d.Col = valeur
	} else if (d.Col <= 1 || d.Col > col+1) && debut > 0 {
		d.Col = debut
	}
	return d
}

// DiagnosticDecision rattache une erreur du moteur de règles à ses sources
// en mémoire. Ne pas appeler en l'absence de sources (application distribuée).
func DiagnosticDecision(err error, source string, modules map[string]string) error {
	if err == nil {
		return nil
	}
	var d *Diagnostic
	if errors.As(err, &d) {
		return err
	}
	if len(modules) > 0 {
		if apres, ok := strings.CutPrefix(err.Error(), "module "); ok {
			nom, reste, ok := strings.Cut(apres, " : ")
			if src, vu := modules[nom]; ok && vu && NomLocal(nom) {
				return erreurUnite(nom+".sialors", src, errors.New(reste))
			}
		}
	}
	return erreurUnite("programme.sialors", source, err)
}

// Le champ erreur reste lisible par les clients historiques. Les autres
// champs évitent de dépendre de la ponctuation pour positionner le curseur.
func RapportErreur(e any) map[string]any {
	r := map[string]any{"erreur": fmt.Sprint(e)}
	var d *Diagnostic
	if err, ok := e.(error); ok && errors.As(err, &d) {
		r["fichier"], r["ligne"], r["colonne"] = d.Fichier, d.Ligne, d.Col
	}
	return r
}
