package moteur

import "math"

// chiffres lit un préfixe non signé en base 10. Vérifier la borne avant
// multiplication laisse aussi représenter la magnitude de MinInt64.
func chiffres(s string, limite uint64) (uint64, int, bool) {
	var n uint64
	i := 0
	for i < len(s) && s[i] >= '0' && s[i] <= '9' {
		d := uint64(s[i] - '0')
		if n > limite/10 || n == limite/10 && d > limite%10 {
			return 0, i, false
		}
		n = n*10 + d
		i++
	}
	return n, i, i > 0
}

const echelle = 1_000_000

// decimal renvoie des millionièmes exacts, sans conversion flottante.
func decimal(s string) (int64, bool) {
	negatif := len(s) > 0 && s[0] == '-'
	limite := uint64(math.MaxInt64)
	if negatif {
		s = s[1:]
		limite++
	}
	entier, i, ok := chiffres(s, limite/echelle)
	if !ok {
		return 0, false
	}
	var fraction uint64
	if i < len(s) {
		if s[i] != '.' || len(s)-i > 7 {
			return 0, false
		}
		reste := s[i+1:]
		f, n, ok := chiffres(reste, echelle-1)
		if !ok || n != len(reste) {
			return 0, false
		}
		for ; n < 6; n++ {
			f *= 10
		}
		fraction = f
	}
	magnitude := entier*echelle + fraction
	if magnitude > limite {
		return 0, false
	}
	if negatif {
		if magnitude == 1<<63 {
			return math.MinInt64, true
		}
		return -int64(magnitude), true
	}
	return int64(magnitude), true
}
