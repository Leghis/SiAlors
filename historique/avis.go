// Package historique relit une décision sans détenir de connexion, d’accord
// ou de fonction d’effet. L’hôte contrôle l’identité, la durée et le stockage.
package historique

import (
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"reflect"
	"sialors/moteur"
	"sialors/programme"
	"time"
)

const Format = 1

var (
	ErrExpire   = errors.New("durée de conservation dépassée")
	ErrInvalide = errors.New("reçu absent ou altéré")
)

type Politique struct {
	Nom       string              `json:"nom"`
	Empreinte string              `json:"empreinte"`
	Modules   map[string]string   `json:"modules"`
	Schema    []moteur.EntreeAvis `json:"schema"`
}

type Recu struct {
	Format     int         `json:"format"`
	Service    string      `json:"service"`
	Reference  string      `json:"reference"`
	Moteur     string      `json:"moteur"`
	Enregistre time.Time   `json:"enregistre"`
	Expiration time.Time   `json:"expiration"`
	Politique  Politique   `json:"politique"`
	Decision   moteur.Avis `json:"decision"`
}

// Archive est réservée à la table privée. Les empreintes de faits et les
// instructions ne font pas partie du contrat de lecture.
type Archive struct {
	Titulaire string `json:"-"`
	Document  string `json:"-"`
	Integrite string `json:"-"`
	Faits     string `json:"-"`
	Image     string `json:"-"`
}
type interne struct {
	Recu  Recu   `json:"recu"`
	Faits string `json:"faits"`
	Image string `json:"image"`
}
type Rapport struct {
	Operation  string                `json:"operation"`
	Etat       string                `json:"etat"`
	Recu       Recu                  `json:"recu"`
	Manques    []string              `json:"manques,omitempty"`
	Recalcul   *moteur.Avis          `json:"recalcul,omitempty"`
	Candidate  *Politique            `json:"candidate,omitempty"`
	Simulation *moteur.Rapprochement `json:"simulation,omitempty"`
}

func somme(s string) string { return fmt.Sprintf("%x", sha256.Sum256([]byte(s))) }
func decrire(p *moteur.Programme, img programme.Image) (Politique, error) {
	schema, e := p.SchemaAvis()
	if e != nil {
		return Politique{}, e
	}
	modules := make(map[string]string, len(img.Modules))
	for nom, ir := range img.Modules {
		modules[nom] = somme(ir)
	}
	return Politique{p.Nom(), programme.EmpreinteRegle(img), modules, schema}, nil
}

// Conserver lie les seuls champs de la règle à la décision rendue par le
// service. Les octets sont autonomes même après déplacement des sources.
func Conserver(service, titulaire string, c programme.Consignation, instant time.Time, jours int) (Recu, Archive, error) {
	if service == "" || titulaire == "" || c.Reference == "" || len(c.Reference) > 96 || jours < 1 || jours > 3650 || instant.IsZero() || c.Regle == nil || !c.Image.EstDecision() || len(c.Image.Dependances) > 0 {
		return Recu{}, Archive{}, ErrInvalide
	}
	politique, e := decrire(c.Regle, c.Image)
	if e != nil {
		return Recu{}, Archive{}, e
	}
	d, e := c.Regle.AvisDe(c.Decision)
	if e != nil {
		return Recu{}, Archive{}, e
	}
	// Refuser une vue déjà déverrouillée. Un accord ne fait jamais partie du reçu.
	vierge, e := c.Regle.SansAccord()
	if e != nil {
		return Recu{}, Archive{}, ErrInvalide
	}
	if original, e := vierge.Evaluer(c.Faits); e != nil || original != c.Decision {
		return Recu{}, Archive{}, ErrInvalide
	}
	debut := instant.UTC()
	r := Recu{Format, service, c.Reference, moteur.Version, debut, debut.AddDate(0, 0, jours), politique, d}
	faits, e := json.Marshal(c.Faits)
	if e != nil || len(faits) > 256<<10 {
		return Recu{}, Archive{}, ErrInvalide
	}
	img, e := json.Marshal(c.Image)
	if e != nil || len(img) > 4<<20 {
		return Recu{}, Archive{}, ErrInvalide
	}
	rec, e := json.Marshal(interne{r, somme(string(faits)), somme(string(img))})
	if e != nil {
		return Recu{}, Archive{}, ErrInvalide
	}
	return r, Archive{titulaire, string(rec), somme(titulaire + "\x00" + string(rec)), string(faits), string(img)}, nil
}

// Lecteur est limité à une requête. Il peut partager un plan lié pour un
// lot de reçus d’une même édition sans mettre les dossiers en cache.
type Lecteur struct {
	derniere  string
	regle     *moteur.Programme
	politique Politique
}
type Candidate struct {
	p         *moteur.Programme
	politique Politique
}

func Proposer(img programme.Image) (*Candidate, error) {
	p, e := programme.LierDecision(img)
	if e != nil {
		return nil, e
	}
	p, e = p.SansAccord()
	if e != nil {
		return nil, e
	}
	politique, e := decrire(p, img)
	if e != nil {
		return nil, e
	}
	return &Candidate{p, politique}, nil
}

func (a Archive) ouvrir(service, nom, id string, maintenant time.Time) (interne, error) {
	var x interne
	if len(a.Document) > 256<<10 || somme(a.Titulaire+"\x00"+a.Document) != a.Integrite || json.Unmarshal([]byte(a.Document), &x) != nil {
		return x, ErrInvalide
	}
	r := x.Recu
	if r.Reference != id || r.Service != service || r.Politique.Nom != nom || r.Format != Format || r.Enregistre.After(maintenant) || !r.Expiration.After(r.Enregistre) {
		return x, ErrInvalide
	}
	if !maintenant.Before(r.Expiration) {
		return x, ErrExpire
	}
	return x, nil
}

// Relire n’exécute ni la politique conservée ni une candidate.
func (a Archive) Relire(service, nom, id string, maintenant time.Time) (Rapport, error) {
	x, e := a.ouvrir(service, nom, id, maintenant)
	if e != nil {
		return Rapport{}, e
	}
	r := Rapport{Operation: "relire", Etat: "lu", Recu: x.Recu}
	if a.Faits == "" {
		r.Manques = append(r.Manques, "faits")
	}
	if a.Image == "" {
		r.Manques = append(r.Manques, "politique")
	}
	if x.Recu.Moteur != moteur.Version {
		r.Manques = append(r.Manques, "moteur")
	}
	if len(r.Manques) > 0 {
		r.Etat = "incomplet"
	}
	return r, nil
}

// Analyser refuse une autre édition ou une preuve incomplète. La politique
// courante de l’application ne se substitue jamais aux instructions conservées.
func (l *Lecteur) Analyser(a Archive, service, nom, id string, maintenant time.Time, c *Candidate) (Rapport, error) {
	r, e := a.Relire(service, nom, id, maintenant)
	if e != nil {
		return Rapport{}, e
	}
	r.Operation = "recalculer"
	if c != nil {
		r.Operation = "simuler"
	}
	if r.Etat == "incomplet" {
		return r, nil
	}
	var env interne
	if json.Unmarshal([]byte(a.Document), &env) != nil {
		return Rapport{}, ErrInvalide
	}
	manque := func(n string) (Rapport, error) { r.Etat = "incomplet"; r.Manques = []string{n}; return r, nil }
	var faits map[string]string
	if len(a.Faits) > 256<<10 || somme(a.Faits) != env.Faits || json.Unmarshal([]byte(a.Faits), &faits) != nil {
		return manque("faits")
	}
	if len(a.Image) > 4<<20 || somme(a.Image) != env.Image {
		return manque("politique")
	}
	if l.regle == nil || l.derniere != env.Image {
		var img programme.Image
		if json.Unmarshal([]byte(a.Image), &img) != nil {
			return manque("politique")
		}
		p, e := Proposer(img)
		if e != nil || !reflect.DeepEqual(p.politique, r.Recu.Politique) {
			return manque("politique")
		}
		l.derniere, l.regle, l.politique = env.Image, p.p, p.politique
	}
	if !reflect.DeepEqual(l.politique, r.Recu.Politique) {
		return manque("politique")
	}
	historique, e := l.regle.Evaluer(faits)
	if e != nil {
		return manque("faits")
	}
	avant, e := l.regle.AvisDe(historique)
	if e != nil {
		return manque("branche")
	}
	r.Recalcul = &avant
	if avant != r.Recu.Decision {
		r.Etat = "divergent"
		return r, nil
	}
	r.Etat = "conforme"
	if c == nil {
		return r, nil
	}
	if _, e = moteur.CorrespondanceAvis(r.Recu.Politique.Schema, c.politique.Schema); e != nil {
		return manque("schéma de la candidate")
	}
	apres, e := c.p.Evaluer(faits)
	if e != nil {
		return manque("décision de la candidate")
	}
	avis, e := c.p.AvisDe(apres)
	if e != nil {
		return manque("branche de la candidate")
	}
	r.Candidate = &c.politique
	v := moteur.RapprocherAvis(id, avant, avis)
	r.Simulation = &v
	r.Etat = "simulé"
	return r, nil
}
