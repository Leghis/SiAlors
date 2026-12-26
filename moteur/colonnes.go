package moteur

import "strings"

// Lecture fusionnée des colonnes scalaires, dans l'ordre de la déclaration.
// On n'accepte ici que des formes canoniques. Le lecteur complet traite
// toutes les autres représentations (négatifs, espaces, guillemets, CRLF…).
type colonne struct {
	initiale *[256]int16
	genre    byte
	choix    []string
}

func colonnes(l liaison, id int) []colonne {
	if id != 0 {
		return nil
	}
	cs := make([]colonne, len(l.indices))
	for i, j := range l.indices {
		if i+1 != j {
			return nil
		}
		d := &l.p.champs[i].dom
		switch d.typeNom {
		case "texte":
			// Seule la disposition texte, booléen a actuellement un lecteur dédié.
			if i != 0 || len(cs) != 2 || l.p.champs[1].dom.typeNom != "booléen" {
				return nil
			}
			cs[i].genre = 't'
		case "entier":
			cs[i].genre = 'n'
		case "durée":
			cs[i].genre = 'h'
		case "booléen":
			cs[i].genre = 'b'
		case "date":
			cs[i].genre = 'd'
		case "choix":
			c := colonne{genre: 'c', choix: d.valeurs, initiale: new([256]int16)}
			for k, v := range d.valeurs {
				if len(v) == 0 || k >= 32766 {
					c.initiale = nil
					break
				}
				a := v[0]
				if c.initiale[a] != 0 {
					c.initiale[a] = -1
				} else {
					c.initiale[a] = int16(k + 1)
				}
			}
			cs[i] = c
		default:
			return nil
		}
	}
	return cs
}
func petitPositif(s string) (int64, int) {
	if len(s) == 0 || s[0]-'0' > 9 {
		return 0, 0
	}
	n := int64(s[0] - '0')
	if len(s) == 1 || s[1]-'0' > 9 {
		return n, 1
	}
	n = n*10 + int64(s[1]-'0')
	if len(s) == 2 || s[2]-'0' > 9 {
		return n, 2
	}
	n = n*10 + int64(s[2]-'0')
	i := 3
	for i < len(s) && i < 18 && s[i]-'0' < 10 {
		n = n*10 + int64(s[i]-'0')
		i++
	}
	return n, i
}
func (p *planLot) scalaires(s string, v []valeur) (int, int, string) {
	i, n := 0, 0
	if p.serie.largeur > 0 {
		if len(s) <= p.serie.largeur {
			return 0, 0, ""
		}
		i = p.serie.largeur
		k, ok := p.serie.indice(s[:i])
		if !ok {
			return 0, 0, ""
		}
		n = k
	} else {
		for i < len(s) && i < 5 && s[i]-'0' < 10 {
			n = n*10 + int(s[i]-'0')
			i++
		}
		if i == 0 || i > 1 && s[0] == '0' {
			return 0, 0, ""
		}
	}
	if i >= len(s) || s[i] != ',' {
		return 0, 0, ""
	}
	cle := s[:i]
	if len(p.colonnes) == 2 && p.colonnes[0].genre == 't' {
		debut := i + 1
		i = debut
		for i < len(s) && i-debut <= MaxValeur && s[i] != ',' {
			c := s[i]
			if c < 32 || c == '"' || c == 127 {
				return 0, 0, ""
			}
			if c >= 128 {
				j := strings.IndexByte(s[i:min(len(s), debut+MaxValeur+1)], ',')
				if j < 0 || strings.IndexByte(s[i:i+j], '"') >= 0 || !valide(s[i:i+j]) {
					return 0, 0, ""
				}
				i += j
				break
			}
			i++
		}
		if i-debut > MaxValeur || len(s)-i < 5 || s[i] != ',' {
			return 0, 0, ""
		}
		var flag int64
		switch s[i+1 : i+5] {
		case "vrai":
			flag = 1
		case "faux":
		default:
			return 0, 0, ""
		}
		if i+5 < len(s) && s[i+5] != '\n' {
			return 0, 0, ""
		}
		v[0].s, v[1].n = s[debut:i], flag
		return min(i+6, len(s)), n, cle
	}
	// Deux colonnes fréquentes. Le délimiteur valide la longueur
	// exacte de chaque champ, même lorsque la dernière ligne n'a pas de LF.
	if len(p.colonnes) == 2 && p.colonnes[1].genre == 'n' && (p.colonnes[0].genre == 'n' || p.colonnes[0].genre == 'b') {
		var a int64
		if p.colonnes[0].genre == 'b' {
			if len(s)-i < 6 || s[i+5] != ',' {
				return 0, 0, ""
			}
			switch s[i+1 : i+5] {
			case "vrai":
				a = 1
			case "faux":
			default:
				return 0, 0, ""
			}
			i += 5
		} else {
			z, j := petitPositif(s[i+1:])
			i += j + 1
			if j == 0 || i >= len(s) || s[i] != ',' {
				return 0, 0, ""
			}
			a = z
		}
		b, j := petitPositif(s[i+1:])
		i += j + 1
		if j == 0 || i < len(s) && s[i] != '\n' {
			return 0, 0, ""
		}
		v[0].n, v[1].n = a, b
		return min(i+1, len(s)), n, cle
	}
	for j := range p.colonnes {
		c := &p.colonnes[j]
		if i >= len(s) || s[i] != ',' {
			return 0, 0, ""
		}
		i++
		switch c.genre {
		case 'n', 'h':
			z, k := petitPositif(s[i:])
			if k == 0 {
				return 0, 0, ""
			}
			i += k
			if c.genre == 'h' {
				if k > 9 || i+2 > len(s) || s[i] != ' ' {
					return 0, 0, ""
				}
				i++
				switch s[i] {
				case 'm':
					if !strings.HasPrefix(s[i:], "min") {
						return 0, 0, ""
					}
					i += 3
					z *= 60
				case 's':
					i++
				case 'h':
					i++
					z *= 3600
				case 'j':
					i++
					z *= 86400
				default:
					return 0, 0, ""
				}
			}
			v[j].n = z
		case 'b':
			if strings.HasPrefix(s[i:], "vrai") {
				v[j].n = 1
			} else if strings.HasPrefix(s[i:], "faux") {
				v[j].n = 0
			} else {
				return 0, 0, ""
			}
			i += 4
		case 'd':
			if len(s)-i < 10 {
				return 0, 0, ""
			}
			z, e := jourCivil(s[i : i+10])
			if e != nil {
				return 0, 0, ""
			}
			v[j].n = z.n
			i += 10
		case 'c':
			if c.initiale != nil && i < len(s) {
				k := c.initiale[s[i]]
				if k == 0 {
					return 0, 0, ""
				}
				if k > 0 {
					mot := c.choix[k-1]
					if !strings.HasPrefix(s[i:], mot) {
						return 0, 0, ""
					}
					v[j].n = int64(k - 1)
					i += len(mot)
					continue
				}
			}
			avance := 0
			for k, lit := range c.choix {
				if len(lit) > 0 && strings.HasPrefix(s[i:], lit) {
					fin := i + len(lit)
					if fin < len(s) && s[fin] != ',' && s[fin] != '\n' {
						continue
					}
					avance = len(lit)
					v[j].n = int64(k)
					break
				}
			}
			if avance == 0 {
				return 0, 0, ""
			}
			i += avance
		}
	}
	if i < len(s) {
		if s[i] != '\n' {
			return 0, 0, ""
		}
		i++
	}
	if i > maxLigneCSV {
		return 0, 0, ""
	}
	return i, n, cle
}
