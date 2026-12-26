package intelligence

import (
	"slices"
	"unicode"
	"unicode/utf8"
)

// Dossier ne transporte ni texte, ni identité, ni droit. Le système appelant
// lie l'empreinte à la révision de la demande et à la politique utilisée.
type Dossier struct {
	Reference [32]byte
	Classes   []string
	Refus     bool
	Ambigu    bool
	Classe    string
	Relire    bool
	Expertise *Exigence
}

type Exigence struct {
	Version string
	Seuil   int
	DelaiMS int
}

// Proposition est le seul résultat admissible pour un avis facultatif.
// Il n'existe aucun champ d'action, de fonction ou de capacité.
type Proposition struct {
	Schema    int
	Version   string
	Reference [32]byte
	Classe    string
	Score     int
	DureeMS   int
}

type Orientation struct {
	Classe string
	Motif  string
	Relire bool
}

func etiquette(s string) bool {
	if len(s) == 0 || len(s) > 128 || !utf8.ValidString(s) || s == "inconnu" {
		return false
	}
	for _, r := range s {
		if !unicode.IsLetter(r) && !unicode.IsDigit(r) && r != '_' && r != '-' {
			return false
		}
	}
	return true
}

// Concilier est une fonction pure. Un avis optionnel peut suspendre un
// classement. Il ne lève jamais un refus ou une demande de relecture.
func Concilier(d Dossier, avis *Proposition) Orientation {
	attente := func(s string) Orientation { return Orientation{Motif: s, Relire: true} }
	if d.Refus {
		return attente("refus de la règle")
	}
	if d.Ambigu || d.Relire {
		return attente("relecture demandée")
	}
	if len(d.Classes) < 2 || len(d.Classes) > 64 || !slices.Contains(d.Classes, d.Classe) {
		return attente("classe hors périmètre")
	}
	for i, c := range d.Classes {
		if !etiquette(c) || slices.Contains(d.Classes[:i], c) {
			return attente("classes invalides")
		}
	}
	if d.Expertise == nil {
		return Orientation{Classe: d.Classe, Motif: "classement local"}
	}
	x := d.Expertise
	if !etiquette(x.Version) || x.Seuil < 1 || x.Seuil > 100 || x.DelaiMS < 1 || x.DelaiMS > 10000 || d.Reference == [32]byte{} {
		return attente("politique invalide")
	}
	if avis == nil || avis.Schema != 1 || avis.Version != x.Version || avis.Reference != d.Reference || avis.DureeMS < 0 || avis.DureeMS > x.DelaiMS {
		return attente("avis indisponible ou périmé")
	}
	if avis.Score < x.Seuil || avis.Score > 100 || avis.Classe != d.Classe {
		return attente("désaccord ou incertitude")
	}
	return Orientation{Classe: d.Classe, Motif: "avis concordants"}
}
