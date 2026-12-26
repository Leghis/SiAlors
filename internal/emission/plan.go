// Package emission assure la provenance entre le producteur SIA2 et le
// lieur. Seul un texte issu du lexeur court peut utiliser ce chemin. Un
// programme utilisateur ne peut pas importer un paquet interne du socle.
package emission

type Plan struct{ corps string }

func DepuisLexeurCourt(s string) Plan   { return Plan{s} }
func (p Plan) Correspond(s string) bool { return p.corps != "" && s == p.corps }
func (p Plan) Corps() string            { return p.corps }
