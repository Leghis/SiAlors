package services

import (
	"sialors/historique"
	"sialors/moteur"
)

// Les routes de consultation ont un contrat distinct des actions métier.
// L’analyse est une lecture, y compris lorsqu’une règle arrive par POST.
func contratAvis(paths map[string]map[string]any, schemas map[string]any) {
	type objet = map[string]any
	const prefixe = "SiAlors-Avis-"
	ref := func(n string) objet { return objet{"$ref": "#/components/schemas/" + prefixe + n} }
	structure := func(n string, champs objet, requis ...string) {
		schemas[prefixe+n] = objet{"type": "object", "additionalProperties": false, "properties": champs, "required": requis}
	}
	texte := objet{"type": "string"}
	positif := objet{"type": "integer", "minimum": 1}
	drapeau := objet{"type": "boolean"}
	cle := objet{"type": "string", "pattern": motifCle}
	regle := objet{"type": "string", "minLength": 1, "x-max-utf8-bytes": 80}
	date := objet{"type": "string", "format": "date-time"}
	empreinte := objet{"type": "string", "pattern": "^[0-9a-f]{64}$"}
	liste := func(x objet) objet { return objet{"type": "array", "items": x} }
	choix := func(n ...string) objet { return objet{"type": "string", "enum": n} }
	structure("Entree", objet{"nom": texte, "type": texte, "choix": liste(texte)}, "nom", "type")
	structure("Politique", objet{"nom": texte, "empreinte": empreinte, "modules": objet{"type": "object", "additionalProperties": empreinte}, "schema": liste(ref("Entree"))}, "nom", "empreinte", "modules", "schema")
	structure("Decision", objet{"action": texte, "motif": texte, "branche": positif, "ligne": positif}, "action", "motif", "branche", "ligne")
	structure("Ecarts", objet{"action": drapeau, "motif": drapeau, "branche": drapeau, "ligne": drapeau}, "action", "motif", "branche", "ligne")
	structure("Paire", objet{"id": cle, "avant": ref("Decision"), "apres": ref("Decision"), "ecarts": ref("Ecarts"), "nature": choix("action", "motif", "branche", "ligne", "identique")}, "id", "avant", "apres", "ecarts", "nature")
	structure("Recu", objet{"format": objet{"const": historique.Format}, "service": texte, "reference": cle, "moteur": texte, "enregistre": date, "expiration": date, "politique": ref("Politique"), "decision": ref("Decision")}, "format", "service", "reference", "moteur", "enregistre", "expiration", "politique", "decision")
	structure("Rapport", objet{"operation": choix("relire", "recalculer", "simuler"), "etat": choix("lu", "conforme", "simulé", "incomplet", "divergent"), "recu": ref("Recu"), "manques": liste(texte), "recalcul": ref("Decision"), "candidate": ref("Politique"), "simulation": ref("Paire")}, "operation", "etat", "recu")
	structure("Page", objet{"avis": objet{"type": "array", "items": ref("Rapport"), "maxItems": 100}, "suite": cle}, "avis")
	source := objet{"type": "string", "minLength": 1, "x-max-utf8-bytes": moteur.MaxSource}
	structure("Proposition", objet{"regle": source, "modules": objet{"type": "object", "maxProperties": moteur.MaxModules, "propertyNames": regle, "additionalProperties": source}}, "regle")
	contenu := func(n string) objet { return objet{"application/json": objet{"schema": ref(n)}} }
	param := func(k string, typ objet) objet {
		return objet{"in": "path", "name": k, "required": true, "schema": typ}
	}
	const base = "/_avis/{regle}"
	for _, route := range []struct{ methode, suffixe, operation, titre string }{
		{"get", "/{reference}", "relire", "Relire le reçu sans exécuter la règle"},
		{"get", "/{reference}/recalculer", "recalculer", "Contrôler la décision historique"},
		{"post", "/{reference}/simuler", "simuler", "Comparer une autre règle sur les mêmes faits"},
		{"post", "/simuler", "lot", "Simuler sur une page de reçus actifs"},
	} {
		roles := []string{"analyse_avis"}
		if route.operation == "relire" {
			roles = append(roles, "lecture_avis")
		}
		ps := []objet{param("regle", regle)}
		reponse := "Rapport"
		if route.operation == "lot" {
			reponse = "Page"
			ps = append(ps, objet{"in": "query", "name": "apres", "schema": cle}, objet{"in": "query", "name": "limite", "schema": objet{"type": "integer", "minimum": 1, "maximum": 100, "default": 50}})
		} else {
			ps = append(ps, param("reference", cle))
		}
		reponses := objet{"200": objet{"description": "Vérifier le champ etat de chaque reçu", "content": contenu(reponse)}}
		for statut, raison := range map[string]string{
			"400": "Appel incorrect ou écriture demandée", "403": "Droit insuffisant", "404": "Reçu absent", "409": "Reçu altéré", "410": "Durée de conservation dépassée", "default": "Lecture interrompue",
		} {
			reponses[statut] = objet{"description": raison}
		}
		op := objet{"operationId": "avis." + route.operation, "summary": route.titre, "parameters": ps, "responses": reponses,
			"security": []objet{{"jeton": []string{}}}, "x-roles": roles, "x-lecture-seule": true,
			"description": "Le rôle fixe le titulaire. Un accord ou une clé d’idempotence ne sont pas admis. Vérifier les pièces manquantes avant de conclure."}
		if route.methode == "post" {
			op["requestBody"] = objet{"required": true, "content": contenu("Proposition"), "x-max-utf8-bytes": moteur.MaxSource}
			reponses["413"] = objet{"description": "Document trop volumineux"}
			reponses["415"] = objet{"description": "Document JSON requis"}
			reponses["422"] = objet{"description": "Règle refusée"}
		}
		paths[base+route.suffixe] = objet{route.methode: op}
	}
}
