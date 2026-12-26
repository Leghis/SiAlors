package moteur

import "errors"

var errDate = errors.New("date civile attendue au format AAAA-MM-JJ, de 0001 à 9999")

// L'encodage numérique conserve l'ordre chronologique. Aucun fuseau ni
// horloge n'intervient. La forme est la même en source, en CSV et en Go.
func jourCivil(s string) (valeur, error) {
	if len(s) != 10 || s[4] != '-' || s[7] != '-' {
		return valeur{}, errDate
	}
	for i := 0; i < 10; i++ {
		if i != 4 && i != 7 && s[i]-'0' > 9 {
			return valeur{}, errDate
		}
	}
	paire := func(i int) int { return int(s[i]-'0')*10 + int(s[i+1]-'0') }
	a, m, j := paire(0)*100+paire(2), paire(5), paire(8)
	if a == 0 || m == 0 || m > 12 || j == 0 {
		return valeur{}, errDate
	}
	fin := [...]int{0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31}[m]
	if m == 2 && a%4 == 0 && (a%100 != 0 || a%400 == 0) {
		fin++
	}
	if j > fin {
		return valeur{}, errDate
	}
	return valeur{n: int64(a*10000 + m*100 + j)}, nil
}
