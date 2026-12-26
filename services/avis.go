package services

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sialors/historique"
	"sialors/programme"
	"strings"
	"time"
)

// Le consommateur de la file, les données métier et les permissions
// d'engagement ne sont jamais accessibles depuis le lecteur.
const joursAvisDefaut = 90

func (t *transaction) preparerAvis() error {
	for _, req := range []string{
		"CREATE TABLE IF NOT EXISTS sa_politiques (service TEXT NOT NULL, empreinte TEXT NOT NULL, image TEXT NOT NULL, PRIMARY KEY(service,empreinte))",
		"CREATE TABLE IF NOT EXISTS sa_avis (service TEXT NOT NULL, titulaire TEXT NOT NULL, regle TEXT NOT NULL, reference TEXT NOT NULL, echeance BIGINT NOT NULL, empreinte TEXT NOT NULL, recu TEXT NOT NULL, integrite TEXT NOT NULL, faits TEXT NOT NULL, PRIMARY KEY(service,titulaire,regle,reference))",
		"CREATE INDEX IF NOT EXISTS sa_expiration_avis ON sa_avis(service,echeance)",
		"CREATE INDEX IF NOT EXISTS sa_usage_politique ON sa_avis(service,empreinte)",
	} {
		if _, e := t.exec(req); e != nil {
			return e
		}
	}
	return t.expirerAvis(time.Now())
}

func (t *transaction) expirerAvis(now time.Time) error {
	service := t.b.p.Service.Nom
	r, e := t.exec("DELETE FROM sa_avis WHERE service=? AND echeance<=?", service, now.Unix())
	if e != nil {
		return e
	}
	n, e := r.RowsAffected()
	if n == 0 || e != nil {
		return e
	}
	_, e = t.exec("DELETE FROM sa_politiques WHERE service=? AND NOT EXISTS (SELECT 1 FROM sa_avis a WHERE a.service=sa_politiques.service AND a.empreinte=sa_politiques.empreinte)", service)
	return e
}
func (t *transaction) consigner(compte string, c programme.Consignation, now time.Time) error {
	if !identifiant(c.Reference) {
		return ErrEntree
	}
	r, a, e := historique.Conserver(t.b.p.Service.Nom, hash(compte), c, now.Truncate(time.Second), t.b.joursAvis)
	if e != nil {
		return ErrEntree
	}
	if e = t.expirerAvis(now); e != nil {
		return e
	}
	result, e := t.exec("INSERT INTO sa_politiques(service,empreinte,image) VALUES(?,?,?) ON CONFLICT(service,empreinte) DO NOTHING", r.Service, r.Politique.Empreinte, a.Image)
	if e != nil {
		return e
	}
	n, e := result.RowsAffected()
	if e != nil {
		return e
	}
	if n == 0 {
		var texte string
		if e = t.une("SELECT image FROM sa_politiques WHERE service=? AND empreinte=?", r.Service, r.Politique.Empreinte).Scan(&texte); e != nil || texte != a.Image {
			return ErrConflit
		}
	}
	result, e = t.exec("INSERT INTO sa_avis(service,titulaire,regle,reference,echeance,empreinte,recu,integrite,faits) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(service,titulaire,regle,reference) DO NOTHING", r.Service, a.Titulaire, r.Politique.Nom, r.Reference, r.Expiration.Unix(), r.Politique.Empreinte, a.Document, a.Integrite, a.Faits)
	if e != nil {
		return e
	}
	if n, e = result.RowsAffected(); e != nil || n != 1 {
		return ErrConflit
	}
	return nil
}

const avisDepuis = " FROM sa_avis a LEFT JOIN sa_politiques p ON a.service=p.service AND a.empreinte=p.empreinte WHERE a.service=? AND a.titulaire=? AND a.regle=?"
const avecPreuve = "SELECT a.reference,a.echeance,a.recu,a.integrite,a.faits,COALESCE(p.image,'')"
const recuSeul = "SELECT a.reference,a.echeance,a.recu,a.integrite,CASE WHEN a.faits='' THEN '' ELSE 'présents' END,CASE WHEN p.image IS NULL OR p.image='' THEN '' ELSE 'présente' END"

type lectureAvis struct {
	titulaire   string
	b           *Base
	nom         string
	maintenant  time.Time
	operation   string
	proposition *historique.Candidate
	lecteur     historique.Lecteur
}

// Le titulaire est fixé par l’hôte et jamais par la requête. Un rôle
// sans délégation ne peut porter que sur les propres reçus du compte.
func (b *Base) perimetreAvis(c Compte, op string) string {
	droit, titulaire, delegue := strings.Cut(c.Role, ":")
	if !delegue {
		titulaire = c.Nom
	}
	if c.Nom == "" || b.roles[c.Nom] != c.Role || !identifiant(titulaire) || !(droit == "analyse_avis" || droit == "lecture_avis" && op == "relire") {
		return ""
	}
	return hash(titulaire)
}

func (b *Base) ouvrirAvis(c Compte, nom, op string, proposition *historique.Candidate) (*lectureAvis, error) {
	titulaire := b.perimetreAvis(c, op)
	if titulaire == "" {
		return nil, ErrRefus
	}
	if !programme.NomLocal(nom) || len(nom) > 80 || !b.p.ConsigneAvis() {
		return nil, ErrEntree
	}
	if op != "relire" && op != "recalculer" && op != "simuler" || (op == "simuler") != (proposition != nil) {
		return nil, ErrEntree
	}
	return &lectureAvis{b: b, titulaire: titulaire, nom: nom, maintenant: time.Now().UTC(), operation: op, proposition: proposition}, nil
}

func (l *lectureAvis) lire(row interface{ Scan(...any) error }, attendu string) (historique.Rapport, error) {
	var ref string
	var limite int64
	a := historique.Archive{Titulaire: l.titulaire}
	if e := row.Scan(&ref, &limite, &a.Document, &a.Integrite, &a.Faits, &a.Image); e != nil {
		if errors.Is(e, sql.ErrNoRows) {
			return historique.Rapport{}, ErrAbsent
		}
		return historique.Rapport{}, e
	}
	if attendu != "" && ref != attendu {
		return historique.Rapport{}, historique.ErrInvalide
	}
	if l.maintenant.Unix() >= limite {
		return historique.Rapport{}, historique.ErrExpire
	}
	service := l.b.p.Service.Nom
	var r historique.Rapport
	var e error
	if l.operation == "relire" {
		r, e = a.Relire(service, l.nom, ref, l.maintenant)
	} else {
		r, e = l.lecteur.Analyser(a, service, l.nom, ref, l.maintenant, l.proposition)
	}
	if e == nil && r.Recu.Expiration.Unix() != limite {
		return historique.Rapport{}, historique.ErrInvalide
	}
	return r, e
}

func (l *lectureAvis) dossier(ctx context.Context, id string) (historique.Rapport, error) {
	if !identifiant(id) {
		return historique.Rapport{}, ErrEntree
	}
	entete := avecPreuve
	if l.operation == "relire" {
		entete = recuSeul
	}
	req := (&transaction{b: l.b}).sql(entete + avisDepuis + " AND a.reference=?")
	return l.lire(l.b.db.QueryRowContext(ctx, req, l.b.p.Service.Nom, l.titulaire, l.nom, id), id)
}

type pageAvis struct {
	Avis  []historique.Rapport `json:"avis"`
	Suite string               `json:"suite,omitempty"`
}

// Une page garde l’ordre des références et limite la taille de la réponse.
// Le curseur est la dernière référence renvoyée, jamais un accord.
func (l *lectureAvis) page(ctx context.Context, apres string, limite int) (pageAvis, error) {
	if l.operation != "simuler" || limite < 1 || limite > 100 || apres != "" && !identifiant(apres) {
		return pageAvis{}, ErrEntree
	}
	req := (&transaction{b: l.b}).sql(avecPreuve + avisDepuis + " AND a.echeance>? AND a.reference>? ORDER BY a.reference LIMIT ?")
	rows, e := l.b.db.QueryContext(ctx, req, l.b.p.Service.Nom, l.titulaire, l.nom, l.maintenant.Unix(), apres, limite+1)
	if e != nil {
		return pageAvis{}, e
	}
	defer rows.Close()
	res := pageAvis{Avis: []historique.Rapport{}}
	taille := 0
	for rows.Next() {
		if len(res.Avis) == limite {
			res.Suite = res.Avis[len(res.Avis)-1].Recu.Reference
			break
		}
		avis, e := l.lire(rows, "")
		if e != nil {
			return pageAvis{}, e
		}
		taille += len(serial(avis))
		if taille > 1<<20 {
			if len(res.Avis) == 0 {
				return pageAvis{}, fmt.Errorf("rapport trop volumineux")
			}
			res.Suite = res.Avis[len(res.Avis)-1].Recu.Reference
			break
		}
		res.Avis = append(res.Avis, avis)
	}
	return res, rows.Err()
}
