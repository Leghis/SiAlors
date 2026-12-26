package programme

import (
	"encoding/json"
	"fmt"
	"io"
	"sialors/moteur"
	"strings"
)

// Decoder ne tolère ni les clés répétées, ni les conversions implicites.
// Le navigateur ne reçoit que les noms et les types publics.
func Decoder(cs []Champ, brut string) (map[string]any, error) {
	invalid := fmt.Errorf("objet JSON ou type de champ invalide")
	if len(brut) > 65536 || !unicodeJSON(brut) || len(cs) > 64 {
		return nil, invalid
	}
	d := json.NewDecoder(strings.NewReader(brut))
	d.UseNumber()
	x, e := d.Token()
	if e != nil || x != json.Delim('{') {
		return nil, invalid
	}
	m := map[string]any{}
	for d.More() {
		tok, e := d.Token()
		k, ok := tok.(string)
		if e != nil || !ok {
			return nil, invalid
		}
		if _, ok := m[k]; ok {
			return nil, fmt.Errorf("champ en double")
		}
		v, e := d.Token()
		if e != nil {
			return nil, invalid
		}
		switch champType(cs, k) {
		case "date", "durée":
			s, ok := v.(string)
			if !ok {
				return nil, invalid
			}
			m[k], e = TempsCanonique(champType(cs, k), s)
			if e != nil {
				return nil, invalid
			}
		case "décimal":
			n, ok := v.(json.Number)
			if !ok {
				return nil, invalid
			}
			m[k], e = NombreDecimal(n.String())
			if e != nil {
				return nil, invalid
			}
		case "entier":
			n, ok := v.(json.Number)
			if !ok {
				return nil, invalid
			}
			i, err := n.Int64()
			if err != nil {
				return nil, invalid
			}
			m[k] = i
		case "texte":
			s, ok := v.(string)
			if !ok || len(s) > 4096 || strings.ContainsRune(s, 0) {
				return nil, invalid
			}
			m[k] = s
		case "booléen":
			b, ok := v.(bool)
			if !ok {
				return nil, invalid
			}
			m[k] = b
		default:
			return nil, fmt.Errorf("champ inattendu")
		}
	}
	f, e := d.Token()
	if e != nil || f != json.Delim('}') || len(m) != len(cs) {
		return nil, invalid
	}
	if _, e = d.Token(); e != io.EOF {
		return nil, invalid
	}
	return m, nil
}

// TempsCanonique valide une entrée et unifie les durées équivalentes.
func TempsCanonique(t, s string) (string, error) {
	n, ok := moteur.LireTemps(t, s)
	if !ok {
		return "", fmt.Errorf("%s invalide", t)
	}
	z, _ := moteur.EcrireTemps(t, n)
	return z, nil
}

// DecimalJSON conserve tous les millionièmes du nombre signé.
func DecimalJSON(n int64) json.Number { return json.Number(formater(valeur{n: n}, "décimal")) }
func NombreDecimal(s string) (json.Number, error) {
	n, ok := moteur.DecimalExact(s)
	if !ok {
		return "", fmt.Errorf("décimal exact attendu")
	}
	return DecimalJSON(n), nil
}
