package moteur

import "strconv"

// LireTemps utilise les mêmes représentations que les règles. Une date
// n'est jamais exprimée en secondes Unix ni en jours écoulés.
func LireTemps(typ, s string) (int64, bool) {
	if len(s) > MaxValeur || typ != "date" && typ != "durée" {
		return 0, false
	}
	if typ == "durée" {
		i := 0
		for i < len(s) && s[i] >= '0' && s[i] <= '9' {
			i++
		}
		if i == 0 {
			return 0, false
		}
		for i < len(s) && s[i] == ' ' {
			i++
		}
		if unite(s[i:]) == 0 {
			return 0, false
		}
	}
	d := domaine{typeNom: typ}
	v, e := d.decoder(nil, s)
	return v.n, e == nil
}

// EcrireTemps contrôle aussi les valeurs venant d'un pilote de base.
func EcrireTemps(typ string, n int64) (string, bool) {
	switch typ {
	case "durée":
		if n >= 0 {
			return strconv.FormatInt(n, 10) + " s", true
		}
	case "date":
		if n < 10101 || n > 99991231 {
			return "", false
		}
		var s [10]byte
		for i := 9; i >= 0; i-- {
			if i == 4 || i == 7 {
				s[i] = '-'
				continue
			}
			s[i] = '0' + byte(n%10)
			n /= 10
		}
		texte := string(s[:])
		_, e := jourCivil(texte)
		return texte, e == nil
	}
	return "", false
}

// AjouterJours et JoursEntre partagent l'arithmétique grégorienne des règles.
func AjouterJours(jour, nombre int64) (int64, error) {
	if _, ok := EcrireTemps("date", jour); !ok {
		return 0, errDate
	}
	return avancer(jour, nombre)
}
func JoursEntre(a, b int64) (int64, error) {
	if _, ok := EcrireTemps("date", a); !ok {
		return 0, errDate
	}
	if _, ok := EcrireTemps("date", b); !ok {
		return 0, errDate
	}
	return ecartJours(a, b)
}
