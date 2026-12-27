// Package conduite pilote un workflow suspendu. L'application authentifie
// les acteurs, protège les reçus et décide des éventuels effets externes.
package conduite

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"sialors/hote"
	"sialors/moteur"
	"sync"
	"time"
)

var (
	ErrDoublon  = errors.New("étape déjà enregistrée")
	ErrAbsence  = errors.New("dossier absent")
	ErrIdentite = errors.New("identifiant, révision ou auteur invalide")
	ErrPortee   = errors.New("dossier, règle ou révision modifiés")
	ErrRecu     = errors.New("reçu invalide ou clé incorrecte")
	ErrDroit    = errors.New("relecteur distinct et habilité requis")
	ErrEtat     = errors.New("transition interdite dans cet état")
	ErrExpire   = errors.New("délai de validation dépassé")
	ErrStockage = errors.New("stockage indisponible")
)

type Dossier struct {
	ID, Revision, Auteur string
	Donnees              map[string]string
}
type Bilan struct {
	Supervision *RecuIA         `json:"supervision,omitempty"`
	ID          string          `json:"id"`
	Etat        string          `json:"etat"`
	Capacite    string          `json:"capacite,omitempty"`
	Trace       moteur.Trace    `json:"trace"`
	Avis        moteur.Decision `json:"avis"`
	// Vrai seulement pour l'appel qui vient de créer le résultat protégé.
	Nouveau bool `json:"nouveau"`
}
type registre interface {
	lire(string) ([]byte, error)
	creer(string, []byte) error
}
type Pilote struct {
	p          *moteur.Programme
	r          registre
	cle        []byte
	droit      hote.Habilitation
	maintenant func() time.Time
}
type preuve struct {
	Supervision *RecuIA          `json:"supervision,omitempty"`
	Type        string           `json:"type"`
	Dossier     string           `json:"dossier"`
	Debut       int64            `json:"debut"`
	Parent      string           `json:"parent,omitempty"`
	Relecteur   string           `json:"relecteur,omitempty"`
	Decision    *moteur.Decision `json:"decision,omitempty"`
}
type enveloppe struct {
	Recu  json.RawMessage `json:"recu"`
	Sceau string          `json:"sceau"`
}
type memoire struct {
	mu       sync.Mutex
	fichiers map[string][]byte
}

func (m *memoire) lire(n string) ([]byte, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	b, ok := m.fichiers[n]
	if !ok {
		return nil, ErrAbsence
	}
	return b, nil
}
func (m *memoire) creer(n string, b []byte) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.fichiers[n] != nil {
		return ErrDoublon
	}
	m.fichiers[n] = b
	return nil
}

// EnMemoire isole les reçus dans cette instance, pour l'atelier et les tests.
func EnMemoire(p *moteur.Programme, cle []byte, droit hote.Habilitation) (*Pilote, error) {
	return nouveau(p, &memoire{fichiers: map[string][]byte{}}, cle, droit)
}
func nouveau(p *moteur.Programme, r registre, cle []byte, droit hote.Habilitation) (*Pilote, error) {
	if !p.EstWorkflow() || len(cle) < 32 || len(cle) > 256 || droit == nil {
		return nil, fmt.Errorf("workflow, clé de 32 à 256 octets et politique d’accès requis")
	}
	q, e := p.AvecCapacites()
	if e != nil {
		return nil, e
	}
	for _, ex := range q.Tester() {
		if !ex.OK {
			return nil, fmt.Errorf("exemple en échec : %s", ex.Nom)
		}
	}
	return &Pilote{p: q, r: r, cle: append([]byte(nil), cle...), droit: droit, maintenant: time.Now}, nil
}
func identifiant(s string) bool {
	if len(s) < 1 || len(s) > 64 {
		return false
	}
	for i := 0; i < len(s); i++ {
		c := s[i]
		if !(c >= 'A' && c <= 'Z' || c >= 'a' && c <= 'z' || c >= '0' && c <= '9' || c == '_' || c == '-') {
			return false
		}
	}
	return true
}
func (p *Pilote) sceau(role string, b []byte) string {
	mac := hmac.New(sha256.New, p.cle)
	mac.Write([]byte("sialors/0.7/" + role + "\x00"))
	mac.Write(b)
	return hex.EncodeToString(mac.Sum(nil))
}
func (p *Pilote) charger(nom, portee, parent string) (preuve, string, error) {
	b, e := p.r.lire(nom)
	if e != nil {
		return preuve{}, "", e
	}
	var env enveloppe
	var x preuve
	if len(b) > 8192 || json.Unmarshal(b, &env) != nil || !hmac.Equal([]byte(env.Sceau), []byte(p.sceau(nom, env.Recu))) || json.Unmarshal(env.Recu, &x) != nil || x.Parent != parent {
		return preuve{}, "", ErrRecu
	}
	if x.Dossier != portee {
		return preuve{}, "", ErrPortee
	}
	return x, env.Sceau, nil
}
func (p *Pilote) ecrire(nom string, x preuve) error {
	b, e := json.Marshal(x)
	if e != nil {
		return ErrRecu
	}
	data, e := json.Marshal(enveloppe{b, p.sceau(nom, b)})
	if e != nil || len(data) > 8192 {
		return ErrRecu
	}
	return p.r.creer(nom, data)
}
func (p *Pilote) valide(debut int64) bool {
	now := p.maintenant().UTC()
	t := time.Unix(0, debut)
	return !now.Before(t) && now.Before(t.Add(hote.DureeMax))
}

// Traiter rejoue les étapes pures sur des données que l'hôte doit fournir
// à nouveau. Les reçus authentifiés ne contiennent jamais le texte reçu.
// Chaque transition crée un nom distinct, sans réécriture des précédentes.
func (p *Pilote) Traiter(op string, d Dossier, acteur string) (Bilan, error) {
	return p.traiter(op, d, acteur, nil)
}

func (p *Pilote) traiter(op string, d Dossier, acteur string, c *PolitiqueIA) (Bilan, error) {
	if p == nil || p.p == nil || !identifiant(d.ID) || !identifiant(d.Auteur) || !identifiant(d.Revision) {
		return Bilan{}, ErrIdentite
	}
	switch op {
	case "lancer", "migrer", "etat", "valider", "refuser", "revoquer", "reprendre":
	default:
		return Bilan{}, ErrEtat
	}

	if c != nil {
		res, lien, err := p.preparerIA(d, *c)
		if err != nil {
			return Bilan{}, err
		}
		return p.transition(op, d, acteur, res, lien)
	}
	avis, t, e := p.p.Expliquer(d.Donnees)
	if e != nil {
		return Bilan{}, e
	}
	cap := p.p.CapaciteRequise(avis.Ligne)
	res := Bilan{ID: d.ID, Etat: "terminé", Avis: avis, Trace: t, Capacite: cap}
	if cap != "" {
		res.Etat = "en attente"
	} else if avis.Action == "vérifier" {
		res.Etat = "à relire"
	}
	b, e := json.Marshal(struct {
		Version, Programme string
		Dossier            Dossier
	}{moteur.Version, t.Empreinte, d})
	if e != nil {
		return Bilan{}, ErrIdentite
	}
	lien := p.sceau("dossier", b)

	return p.transition(op, d, acteur, res, lien)
}

func (p *Pilote) transition(op string, d Dossier, acteur string, res Bilan, lien string) (Bilan, error) {
	cap, avis, t := res.Capacite, res.Avis, res.Trace
	cle := "flux-" + hex.EncodeToString([]byte(d.ID))
	debut, visa, fin := cle+"-debut.json", cle+"-visa.json", cle+"-fin.json"
	if op == "lancer" {
		x := preuve{Type: "début", Dossier: lien, Debut: p.maintenant().UnixNano(), Supervision: res.Supervision}
		x.Supervision.dater(x.Debut)
		if cap == "" {
			x.Decision = &avis
		}
		if err := p.ecrire(debut, x); err != nil {
			return Bilan{}, err
		}
		return res, nil
	}
	initial, parent, e := p.charger(debut, lien, "")
	// Seules les éditions qualifiées et un dossier encore en attente
	// peuvent transférer le reçu. Un échec d'authentification reste définitif.
	// La réservation du nom de visa exclut une validation tardive en parallèle.
	if res.Supervision == nil && errors.Is(e, ErrPortee) && cap != "" {
		for _, version := range []string{"2.0.0-dev.8", "2.0.0-dev.7", "2.0.0-dev.6", "2.0.0-dev.5", "2.0.0-dev.4", "2.0.0-dev.3", "2.0.0-dev.2", "2.0.0-dev.1", "1.0.1-rc.8", "1.0.1-rc.7", "1.0.1-rc.6", "1.0.1-rc.5", "1.0.1-rc.4", "1.0.1-rc.3", "1.0.1-rc.2", "1.0.1-rc.1", "1.0.0", "0.9.0"} {
			ancien, err := json.Marshal(struct {
				Version, Programme string
				Dossier            Dossier
			}{version, t.Empreinte, d})
			if err != nil {
				return Bilan{}, ErrIdentite
			}
			initial, parent, e = p.charger(debut, p.sceau("dossier", ancien), "")
			if !errors.Is(e, ErrPortee) {
				break
			}
		}
		if e != nil {
			return Bilan{}, e
		}
		if initial.Type != "début" || initial.Decision != nil {
			return Bilan{}, ErrEtat
		}
		if op == "migrer" {
			if !identifiant(acteur) || acteur == d.Auteur || !p.droit(acteur, cap) {
				return Bilan{}, ErrDroit
			}
			if !p.valide(initial.Debut) || !res.Supervision.valable(p.maintenant()) {
				return Bilan{}, ErrExpire
			}
			e = p.ecrire(visa, preuve{Type: "migration", Dossier: lien, Parent: parent, Debut: initial.Debut, Relecteur: acteur})
			if e != nil {
				return Bilan{}, e
			}
			return res, nil
		}
		marker, sceau, err := p.charger(visa, lien, parent)
		if errors.Is(err, ErrAbsence) {
			return Bilan{}, ErrPortee
		}
		if err != nil {
			return Bilan{}, err
		}
		if marker.Type != "migration" || marker.Debut != initial.Debut || marker.Relecteur == d.Auteur || !identifiant(marker.Relecteur) {
			return Bilan{}, ErrRecu
		}
		parent = sceau
		visa = cle + "-visa-1.json"
	}
	if e != nil {
		return Bilan{}, e
	}
	if op == "migrer" {
		return Bilan{}, ErrEtat
	}
	res.Supervision.dater(initial.Debut)
	if (initial.Supervision == nil) != (res.Supervision == nil) || (res.Supervision != nil && *res.Supervision != *initial.Supervision) {
		return Bilan{}, ErrRecu
	}
	if initial.Type != "début" {
		return Bilan{}, ErrRecu
	}
	if cap == "" {
		if op != "etat" {
			return Bilan{}, ErrEtat
		}
		return res, nil
	}
	choix, sceauVisa, e := p.charger(visa, lien, parent)
	if errors.Is(e, ErrAbsence) {
		if !p.valide(initial.Debut) || !res.Supervision.valable(p.maintenant()) {
			return Bilan{}, ErrExpire
		}
		if op == "etat" {
			return res, nil
		}
		if op != "valider" && op != "refuser" {
			return Bilan{}, ErrEtat
		}
		if !identifiant(acteur) || acteur == d.Auteur || !p.droit(acteur, cap) {
			return Bilan{}, ErrDroit
		}
		if !p.valide(initial.Debut) || !res.Supervision.valable(p.maintenant()) {
			return Bilan{}, ErrExpire
		}
		res.Etat = "validé"
		if op == "refuser" {
			res.Etat = "refusé"
		}
		if e = p.ecrire(visa, preuve{Type: res.Etat, Dossier: lien, Parent: parent, Debut: initial.Debut, Relecteur: acteur}); e != nil {
			return Bilan{}, e
		}
		return res, nil
	}
	if e != nil {
		return Bilan{}, e
	}
	res.Etat = choix.Type
	if choix.Type == "refusé" {
		if op != "etat" {
			return Bilan{}, ErrEtat
		}
		return res, nil
	}
	if choix.Type != "validé" || choix.Relecteur == d.Auteur || !identifiant(choix.Relecteur) || choix.Debut != initial.Debut {
		return Bilan{}, ErrRecu
	}
	dernier, _, e := p.charger(fin, lien, sceauVisa)
	if e == nil {
		if dernier.Type == "révoqué" {
			if op != "etat" {
				return Bilan{}, ErrEtat
			}
			res.Etat = "révoqué"
			return res, nil
		}
		if dernier.Type != "terminé" || dernier.Decision == nil {
			return Bilan{}, ErrRecu
		}
		if op != "etat" {
			return Bilan{}, ErrDoublon
		}
		res.Etat = "terminé"
		if res.Supervision != nil {
			// La consultation d’un reçu ne rejoue jamais un outil supervisé.
			res.Avis = *dernier.Decision
			res.Trace.Action = res.Avis.Action
			res.Trace.Etapes = []moteur.Etape{{Type: "reçu", Ligne: res.Avis.Ligne, Etat: "relu"}}
			return res, nil
		}
		q, err := p.p.AvecCapacites(cap)
		if err != nil {
			return Bilan{}, err
		}
		confirme, trace, err := q.Expliquer(d.Donnees)
		if err != nil || confirme != *dernier.Decision {
			return Bilan{}, ErrRecu
		}
		res.Trace = trace
		res.Avis = confirme
		return res, nil
	}
	if !errors.Is(e, ErrAbsence) {
		return Bilan{}, e
	}
	if !p.valide(initial.Debut) || !res.Supervision.valable(p.maintenant()) {
		return Bilan{}, ErrExpire
	}
	if op == "etat" {
		return res, nil
	}
	if op == "revoquer" {
		if acteur != choix.Relecteur {
			return Bilan{}, ErrDroit
		}
		if e = p.ecrire(fin, preuve{Type: "révoqué", Dossier: lien, Parent: sceauVisa, Debut: initial.Debut}); e != nil {
			return Bilan{}, e
		}
		res.Etat = "révoqué"
		return res, nil
	}
	if op != "reprendre" {
		return Bilan{}, ErrEtat
	}
	q, e := p.p.AvecCapacites(cap)
	if e != nil {
		return Bilan{}, e
	}
	var final moteur.Decision
	var tr moteur.Trace
	if res.Supervision != nil {
		final, tr, e = p.reprendreIA(q, d, choix, res)
		if e != nil {
			return Bilan{}, e
		}
	} else {
		final, tr, e = q.Expliquer(d.Donnees)
		if e != nil || final.Ligne != avis.Ligne || final.Action != "proposer" {
			return Bilan{}, ErrPortee
		}
	}
	if !p.droit(choix.Relecteur, cap) {
		return Bilan{}, ErrDroit
	}
	if !p.valide(initial.Debut) || !res.Supervision.valable(p.maintenant()) {
		return Bilan{}, ErrExpire
	}
	if e = p.ecrire(fin, preuve{Type: "terminé", Dossier: lien, Parent: sceauVisa, Debut: initial.Debut, Decision: &final}); e != nil {
		return Bilan{}, e
	}
	res.Etat = "terminé"
	res.Nouveau = true
	res.Avis = final
	res.Trace = tr
	return res, nil
}
