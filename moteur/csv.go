package moteur

import (
	"encoding/csv"
	"errors"
	"fmt"
	"io"
	"strings"
	"unicode/utf8"
)

const maxLigneCSV = 64 << 10

var errLigneCSV = errors.New("ligne CSV trop longue (64 Kio maximum)")

type lecteurCSV struct {
	reste      string
	cellules   [maxEntrees + 1]string
	largeur    int
	cite       *csv.Reader
	guillemets bool
}

// Un fichier avec des guillemets échappés requiert la reconstruction des
// valeurs. Les autres champs peuvent référencer directement la source.
func ouvrirCSV(src string) (*lecteurCSV, error) {
	if len(src) > MaxCSV || !utf8.ValidString(src) {
		return nil, fmt.Errorf("CSV invalide, UTF-8 et 8 Mio maximum")
	}
	r := &lecteurCSV{reste: strings.TrimPrefix(src, "\ufeff")}
	r.guillemets = strings.IndexByte(src, '"') >= 0
	if r.guillemets && strings.Contains(src, `""`) {
		// Un champ ne peut pas contenir de saut de ligne. Borner aussi
		// les colonnes avant que csv.Reader alloue ses index. Les paires
		// de guillemets échappés ne modifient pas l'état de citation.
		num := 0
		for line := range strings.Lines(src) {
			num++
			if len(line) > maxLigneCSV {
				return nil, errLigneCSV
			}
			ouvert := false
			n := 1
			for i := 0; i < len(line); i++ {
				switch line[i] {
				case '"':
					ouvert = !ouvert
				case ',':
					if !ouvert {
						n++
						if n > len(r.cellules) {
							return nil, fmt.Errorf("trop de colonnes CSV à la ligne %d", num)
						}
					}
				}
			}
			if ouvert {
				return nil, fmt.Errorf("guillemets déséquilibrés à la ligne CSV %d, un dossier par ligne attendu", num)
			}
		}
		r.cite = csv.NewReader(strings.NewReader(r.reste))
		r.cite.ReuseRecord = true
	} else if len(src) != len(r.reste) && len(src) > maxLigneCSV && strings.IndexByte(src[:maxLigneCSV], '\n') < 0 {
		// La marque UTF-8 fait partie de la limite physique.
		return nil, errLigneCSV
	}
	return r, nil
}

// Sans guillemets doublés, chaque champ cité a une unique fermeture,
// immédiatement suivie d'une virgule ou de la fin de l'enregistrement.
func (r *lecteurCSV) ligneCitee() ([]string, error) {
	for len(r.reste) > 0 {
		// Un seul passage, avec une fenêtre bornée même sans fin de ligne.
		ligne := r.reste[:min(maxLigneCSV, len(r.reste))]
		if ligne[0] == '\n' {
			r.reste = r.reste[1:]
			continue
		}
		if ligne[0] == '\r' && (len(ligne) == 1 || ligne[1] == '\n') {
			r.reste = r.reste[min(2, len(ligne)):]
			continue
		}
		n, i := 0, 0
		for {
			if n >= len(r.cellules) {
				return nil, csv.ErrFieldCount
			}
			debut := i
			if i < len(ligne) && ligne[i] == '"' {
				i++
				debut = i
				for i < len(ligne) && ligne[i] != '"' && ligne[i] != '\n' {
					i++
				}
				if i == len(ligne) || ligne[i] != '"' {
					return nil, csv.ErrQuote
				}
				r.cellules[n] = ligne[debut:i]
				i++
				if i < len(ligne) && ligne[i] == '\r' && (i+1 == len(ligne) || ligne[i+1] == '\n') {
					i++
				}
				if i < len(ligne) && ligne[i] != ',' && ligne[i] != '\n' {
					return nil, csv.ErrQuote
				}
			} else {
				for i < len(ligne) && ligne[i] != ',' && ligne[i] != '\n' {
					if ligne[i] == '"' {
						return nil, csv.ErrBareQuote
					}
					i++
				}
				fin := i
				if fin > debut && ligne[i-1] == '\r' && (i == len(ligne) || ligne[i] == '\n') {
					fin--
				}
				r.cellules[n] = ligne[debut:fin]
			}
			n++
			if i == len(ligne) {
				if i < len(r.reste) {
					return nil, errLigneCSV
				}
				r.reste = ""
				break
			}
			if ligne[i] == '\n' {
				r.reste = r.reste[i+1:]
				break
			}
			i++
		}
		if r.largeur == 0 {
			r.largeur = n
		}
		if n != r.largeur {
			return nil, csv.ErrFieldCount
		}
		return r.cellules[:n], nil
	}
	return nil, io.EOF
}

// Le tableau de cellules est réutilisé jusqu'au prochain appel. Les
// chaînes simples sont des vues immuables sur le CSV fourni par l'hôte.
func (r *lecteurCSV) lire() ([]string, error) {
	if r.cite != nil {
		return r.cite.Read()
	}
	if r.guillemets {
		return r.ligneCitee()
	}
	for len(r.reste) > 0 {
		ligne := r.reste[:min(maxLigneCSV, len(r.reste))]
		// La lecture s'arrête après 64 Kio, même sans séparateur.
		i, debut, n := 0, 0, 0
		for i < len(ligne) {
			c := ligne[i]
			if c == '\n' {
				break
			}
			if c == ',' {
				if n >= len(r.cellules)-1 {
					return nil, csv.ErrFieldCount
				}
				r.cellules[n] = ligne[debut:i]
				n++
				debut = i + 1
			}
			i++
		}
		if i == maxLigneCSV && i < len(r.reste) {
			return nil, errLigneCSV
		}
		if i == len(ligne) {
			r.reste = ""
		} else {
			r.reste = r.reste[i+1:]
		}
		if i > 0 && ligne[i-1] == '\r' {
			i--
		}
		if i == 0 {
			continue
		}
		r.cellules[n] = ligne[debut:i]
		n++
		if r.largeur == 0 {
			r.largeur = n
		}
		if n != r.largeur {
			return nil, csv.ErrFieldCount
		}
		return r.cellules[:n], nil
	}
	return nil, io.EOF
}
