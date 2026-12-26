package moteur

import (
	"slices"
	"strings"
)

// La ligne est incluse, avec son éventuel saut final. Les numéros viennent
// du même découpage sur LF que l'analyse lexicale (y compris les CRLF).
func jusqua(source string, ligne int) string {
	reste := source
	for ; ligne > 0; ligne-- {
		i := strings.IndexByte(reste, '\n')
		if i < 0 {
			return source
		}
		reste = reste[i+1:]
	}
	return source[:len(source)-len(reste)]
}

// Les contrôles et les variables communes sont des calculs purs. Les
// permissions, les seuils différents et les branches ne sont jamais copiés.
// Seule une égalité exacte des sources et des modules permet ce partage.
func locauxCommuns(a, b *Programme) int {
	if a == nil || a.origine == nil || b.origine == nil || (len(a.locaux) == 0 && len(a.controles) == 0) || !slices.Equal(a.origine.dependances, b.origine.dependances) {
		return 0
	}
	sa, sb := a.origine.source(), b.origine.source()
	// −1 indique que les préconditions seules sont communes.
	if len(a.locaux) == 0 || len(b.locaux) == 0 {
		if len(a.controles) > 0 && len(a.controles) == len(b.controles) && jusqua(sa, a.controles[len(a.controles)-1].ligne) == jusqua(sb, b.controles[len(b.controles)-1].ligne) {
			return -1
		}
		return 0
	}
	ligne := 0
	for i := range min(len(a.locaux), len(b.locaux)) {
		fin := a.lignesLocales[i]
		if fin != b.lignesLocales[i] {
			return i
		}
		partie := jusqua(sa, fin-ligne)
		if partie != jusqua(sb, fin-ligne) {
			return i
		}
		sa, sb = sa[len(partie):], sb[len(partie):]
		ligne = fin
	}
	return min(len(a.locaux), len(b.locaux))
}

// Un agent indécis dans le préfixe commun arrête les deux programmes.
// Le nombre de branches et l'indice de la décision restent propres à chacun.
func (p *Programme) comparerEtapes(x *execution, v []valeur, commun int, b *Programme, indice int) (int, error) {
	if commun == 0 {
		return p.choisir(x, v)
	}
	if arret := indice - len(b.branches); arret > 0 && arret <= commun {
		return len(p.branches) + arret, nil
	}
	return p.depuis(x, v, commun)
}
