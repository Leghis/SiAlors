//go:build js && wasm

package main

import (
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"sialors/conduite"
	"sialors/moteur"
	"sialors/programme"
	"strconv"
	"syscall/js"
)

type questionIA struct {
	Operation, Programme, Regle, Second, Message, Politique string
	Volumes                                                 []int64
}

// Utilise la fonction typée du projet puis la règle destinée au planning.
// La règle et le diagnostic doivent s'accorder sur le passage de la main.
func planning(q questionIA) (any, error) {
	if len(q.Volumes) != 23 {
		return nil, fmt.Errorf("23 relevés attendus")
	}
	valeurs := make([]any, len(q.Volumes))
	for i, n := range q.Volumes {
		if n < 0 || n > 1_000_000_000 {
			return nil, fmt.Errorf("volume hors limites")
		}
		valeurs[i] = n
	}
	p, _, err := traduireWeb(q.Programme)
	if err != nil {
		return nil, err
	}
	d, err := p.Invoquer("examiner", programme.Options{}, valeurs)
	if err != nil {
		return nil, err
	}
	x, ok := d.(map[string]any)
	if !ok {
		return nil, fmt.Errorf("diagnostic attendu")
	}
	faits := map[string]string{}
	for _, k := range []string{"temoins", "suite", "valeur", "haut"} {
		n, ok := x[k].(int64)
		if !ok || n < 0 {
			return nil, fmt.Errorf("indicateur absent")
		}
		faits[k] = strconv.FormatInt(n, 10)
	}
	faits["volume"] = faits["valeur"]
	faits["rayon"] = strconv.FormatInt(x["haut"].(int64)-x["valeur"].(int64), 10)
	delete(faits, "haut")
	delete(faits, "valeur")
	r, err := moteur.Compiler(q.Regle)
	if err != nil {
		return nil, err
	}
	avis, _, err := r.Expliquer(faits)
	if err != nil {
		return nil, err
	}
	incertain, ok := x["incertain"].(bool)
	if !ok || incertain != (avis.Action == "vérifier") || (!incertain && avis.Action != "conserver") {
		return nil, fmt.Errorf("diagnostic et règle incompatibles")
	}
	return map[string]any{"moteur": moteur.Version, "diagnostic": x, "avis": avis}, nil
}

type dossierWeb struct {
	pilote    *conduite.Pilote
	dossier   conduite.Dossier
	politique conduite.PolitiqueIA
	avancer   func()
	droit     bool
	dernier   conduite.Bilan
}

func ouvrirIA(q questionIA) (*dossierWeb, error) {
	if len(q.Message) == 0 || len(q.Message) > 400 {
		return nil, conduite.ErrIdentite
	}
	a, err := moteur.Compiler(q.Programme)
	if err != nil {
		return nil, err
	}
	b, err := moteur.Compiler(q.Second)
	if err != nil {
		return nil, err
	}
	w := &dossierWeb{
		dossier:   conduite.Dossier{ID: "R14", Revision: "r1", Auteur: "depot", Donnees: map[string]string{"message": q.Message, "numero": "14"}},
		politique: conduite.PolitiqueIA{Second: b, Version: q.Politique, Capacite: "escalade", Minimum: 60, Validite: 300},
		droit:     true,
	}
	var cle [32]byte
	if _, err = rand.Read(cle[:]); err != nil {
		return nil, err
	}
	w.pilote, w.avancer, err = conduite.AtelierIA(a, cle[:], func(acteur, capacite string) bool {
		return w.droit && acteur == "lecture" && capacite == "escalade"
	})
	return w, err
}

func (w *dossierWeb) tenter(op string) (any, error) {
	if w == nil || w.pilote == nil {
		return nil, conduite.ErrAbsence
	}
	switch op {
	case "expirer":
		w.avancer()
		op = "reprendre"
	case "retirer":
		w.droit = false
		op = "reprendre"
	case "lancer", "valider", "refuser", "reprendre", "revoquer", "etat":
	default:
		return nil, conduite.ErrEtat
	}
	b, err := w.pilote.Superviser(op, w.dossier, "lecture", w.politique)
	if err != nil {
		if w.dernier.Supervision == nil {
			return nil, err
		}
		b = w.dernier
		b.Nouveau = false
		switch {
		case errors.Is(err, conduite.ErrDroit):
			b.Etat = "droit retiré"
		case errors.Is(err, conduite.ErrExpire):
			b.Etat = "expiré"
		case errors.Is(err, conduite.ErrDoublon):
			b.Etat = "déjà traité"
		default:
			return nil, err
		}
	} else {
		w.dernier = b
	}
	// Ne pas exposer le lien du registre, l'identité des acteurs ni un
	// nom d'outil qui n'a pas été exécuté. Conserver les deux versions.
	r := *b.Supervision
	r.Local.Reference, r.Second.Reference = "", ""
	if b.Avis.Action != "proposer" {
		r.Outil = ""
	}
	return map[string]any{"moteur": moteur.Version, "etat": b.Etat, "avis": b.Avis, "supervision": r, "nouveau": b.Nouveau}, nil
}

func installerVigilance() {
	var w *dossierWeb
	js.Global().Set("sialorsVigilance", js.FuncOf(func(_ js.Value, args []js.Value) any {
		repondre := func(x any) string { v, _ := json.Marshal(x); return string(v) }
		var q questionIA
		if len(args) != 1 || args[0].Type() != js.TypeString || len(args[0].String()) > 32<<10 || json.Unmarshal([]byte(args[0].String()), &q) != nil {
			return repondre(programme.RapportErreur("Requête invalide."))
		}
		var x any
		var err error
		if q.Operation == "prevoir" {
			w = nil
			x, err = planning(q)
		} else {
			if q.Operation == "lancer" {
				w, err = ouvrirIA(q)
			}
			if err == nil {
				x, err = w.tenter(q.Operation)
			}
		}
		if err != nil {
			return repondre(programme.RapportErreur(err))
		}
		return repondre(x)
	}))
}
