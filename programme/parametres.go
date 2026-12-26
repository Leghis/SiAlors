package programme

import (
	"net/url"
	"strings"
	"unicode/utf8"
)

// Le droit porte sur le modèle entier. Seules des valeurs de paramètres
// explicitement prévues sont substituables, dans l'ordre de déclaration.
func AdresseParametree(cible string, args []any) (string, bool) {
	if !Destination(cible) {
		return "", false
	}
	avant, query, ok := strings.Cut(cible, "?")
	if !ok || strings.ContainsAny(avant, "{}#") || !strings.HasPrefix(avant, "https://") && !strings.HasPrefix(avant, "http://127.0.0.1:") {
		return "", false
	}
	elements := strings.Split(query, "&")
	vus := map[string]bool{}
	n := 0
	for i, part := range elements {
		k, v, ok := strings.Cut(part, "=")
		if !ok || k == "" || vus[k] || strings.ContainsAny(k, "{};%+") || url.QueryEscape(k) != k {
			return "", false
		}
		vus[k] = true
		if v != "{valeur}" {
			if strings.ContainsAny(v, "{};") {
				return "", false
			}
			continue
		}
		n++
		if n > 8 {
			return "", false
		}
		if args == nil {
			continue
		} // contrôle statique du modèle
		if n > len(args) {
			return "", false
		}
		s, ok := args[n-1].(string)
		if !ok || len(s) > 256 || !utf8.ValidString(s) || strings.ContainsAny(s, "\x00\r\n") {
			return "", false
		}
		elements[i] = k + "=" + url.QueryEscape(s)
	}
	if n == 0 || args != nil && n != len(args) {
		return "", false
	}
	s := avant + "?" + strings.Join(elements, "&")
	return s, len(s) <= 2048
}
