package intelligence

import "strings"

// AvisDate décrit un classement sans conserver le message. Les dates sont
// des secondes UTC fournies par l'hôte, jamais par le texte à classer.
type AvisDate struct {
	Reference string `json:"reference"`
	Politique string `json:"politique"`
	Emis      int64  `json:"emis"`
	Version   string `json:"version"`
	Classe    string `json:"classe"`
	Score     int64  `json:"score"`
	Relire    bool   `json:"relire"`
}

type PolitiqueAvis struct {
	Reference, Version, Local, Second string
	Maintenant, Validite, Minimum     int64
	Classes                           []string
	Refus, Ambigu                     bool
}

func version(s string) bool {
	return len(s) > 0 && len(s) <= 128 && !strings.HasPrefix(s, ".") && !strings.HasSuffix(s, ".") && etiquette(strings.ReplaceAll(s, ".", "-"))
}

// Confronter ne confère aucun droit. Une décision sensible doit encore
// recevoir la validation de l'application. À l'échéance exacte, l'avis est caduc.
func Confronter(c PolitiqueAvis, a, b AvisDate) Orientation {
	attente := func(m string) Orientation { return Orientation{Motif: m, Relire: true} }
	if c.Refus {
		return attente("refus de la règle")
	}
	if c.Ambigu || a.Relire || b.Relire {
		return attente("relecture demandée")
	}
	if !version(c.Reference) || !version(c.Version) || !version(c.Local) || !version(c.Second) || c.Local == c.Second || c.Minimum < 1 || c.Minimum > 100 || c.Maintenant < 0 || c.Validite < 1 || c.Validite > 900 {
		return attente("politique invalide")
	}
	if a.Reference != c.Reference || b.Reference != c.Reference || a.Politique != c.Version || b.Politique != c.Version || a.Version != c.Local || b.Version != c.Second {
		return attente("référence ou version différente")
	}
	for _, v := range [...]AvisDate{a, b} {
		if v.Emis < 0 || v.Emis > c.Maintenant || c.Maintenant-v.Emis >= c.Validite {
			return attente("avis périmé ou daté dans le futur")
		}
		if v.Score < c.Minimum || v.Score > 100 {
			return attente("score insuffisant ou invalide")
		}
	}
	if a.Classe != b.Classe {
		return attente("désaccord entre les avis")
	}
	r := Concilier(Dossier{Classes: c.Classes, Classe: a.Classe}, nil)
	if !r.Relire {
		r.Motif = "avis concordants"
	}
	return r
}
