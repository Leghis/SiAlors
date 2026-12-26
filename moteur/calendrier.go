package moteur

import (
	"errors"
	"time"
)

var errDateLimite = errors.New("date calculée hors de la période 0001 à 9999")

func operationDate(nom string) bool { return nom == "jours_entre" || nom == "ajouter_jours" }

// Une date n'a pas de fuseau utilisateur. Les deux instants sont toujours
// des minuits UTC. Les secondes Unix évitent la saturation de time.Duration
// sur des intervalles de plusieurs siècles.
func minuit(n int64) time.Time {
	return time.Date(int(n/10000), time.Month(n/100%100), int(n%100), 0, 0, 0, 0, time.UTC)
}

// Les cycles grégoriens de 400 ans contiennent 146097 jours.
// Commencer en mars place le 29 février à la fin de chaque année.
// Le jour 0 correspond au 1er mars de l'année 0.
func ordinal(d int64) int64 {
	an, mois, jour := d/10000, d/100%100, d%100
	if mois < 3 {
		an--
		mois += 12
	}
	return an*365 + an/4 - an/100 + an/400 + (153*(mois-3)+2)/5 + jour - 1
}
func ecartJours(a, b int64) (int64, error) { return ordinal(b) - ordinal(a), nil }
func avancer(date, delta int64) (int64, error) {
	if delta < -3652058 || delta > 3652058 {
		return 0, errDateLimite
	}
	z := ordinal(date) + delta
	if z < 306 || z > 306+3652058 {
		return 0, errDateLimite
	}
	bloc := z / 146097
	reste := z % 146097
	an := (reste - reste/1460 + reste/36524 - reste/146096) / 365
	jour := reste - (365*an + an/4 - an/100)
	indice := (5*jour + 2) / 153
	j := jour - (153*indice+2)/5 + 1
	m := indice + 3
	an += bloc * 400
	if m > 12 {
		m -= 12
		an++
	}
	return an*10000 + m*100 + j, nil
}
func (a *analyse) calendrier(prof int, pos position) (expression, error) {
	nom := a.voir()
	a.pos += 2
	date := domaine{typeNom: "date"}
	attendu, sortie, f := date, typeEntier, ecartJours
	if nom == "ajouter_jours" {
		attendu, sortie, f = typeEntier, date, avancer
	}
	gauche, err := a.lire(1, prof+1, date)
	if err != nil {
		return expression{}, err
	}
	if gauche.dom.typeNom != "date" {
		return expression{}, a.erreur("%s attend une date en premier", nom)
	}
	if err = a.exige(","); err != nil {
		return expression{}, err
	}
	droite, err := a.lire(1, prof+1, attendu)
	if err != nil {
		return expression{}, err
	}
	if !droite.dom.identique(attendu) {
		return expression{}, a.erreur("%s attend un second argument de type %s", nom, attendu)
	}
	if err = a.exige(")"); err != nil {
		return expression{}, err
	}
	r := expression{dom: sortie, cout: gauche.cout + droite.cout + 1, profondeur: max(gauche.profondeur, droite.profondeur)}
	r.calcul = operationCalculee(gauche, droite, f, pos)
	return r, nil
}
