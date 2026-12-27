package services

// Le contrat de l'instance privée ajoute le certificat ET le jeton dans une
// seule exigence OpenAPI. Les deux groupes séparés signifieraient « ou ».
func contratRelais(paths map[string]map[string]any, definitions, securite map[string]any) {
	type objet = map[string]any
	securite["certificat"] = objet{"type": "mutualTLS"}
	requis := []any{objet{"certificat": []string{}, "jeton": []string{}}}
	texte := objet{"type": "string"}
	nombre := objet{"type": "integer", "minimum": 0}
	ref := objet{"type": "string", "pattern": motifCle}
	entete := objet{"description": "Identité de l’hôte qui répond", "schema": texte}
	for _, p := range paths {
		for methode, v := range p {
			op := v.(objet)
			op["security"] = requis
			entetes := objet{"X-SiAlors-Hote": entete}
			if methode != "get" {
				entetes["X-SiAlors-Suivi"] = objet{"description": "Référence stable du dépôt. Utiliser GET /_suivi/{id}.", "schema": ref}
			}
			rep := op["responses"].(objet)
			rep["200"].(objet)["headers"] = entetes
			rep["400"] = objet{"description": "Paramètres ou données non valides"}
			rep["403"] = objet{"description": "Accès refusé"}
			rep["404"] = objet{"description": "Objet absent pour ce titulaire"}
			rep["409"] = objet{"description": "Condition de l’action non satisfaite"}
			rep["503"] = objet{"description": "Service temporairement indisponible"}
			if methode != "get" {
				rep["409"] = objet{"description": "Condition de l’action non satisfaite ou clé déjà utilisée avec un autre contenu"}
				rep["503"] = objet{"description": "File pleine ou stockage indisponible. Conserver la même clé et les mêmes données."}
			}
		}
	}
	schema := func(champs []string, attributs objet) objet {
		return objet{"type": "object", "required": champs, "properties": attributs, "additionalProperties": false}
	}
	etape := schema([]string{"generation", "hote", "evenement", "apresMs"}, objet{"generation": nombre, "hote": texte, "evenement": texte, "apresMs": nombre})
	message := schema([]string{"rang", "file", "etat", "generation", "essais", "reprises", "bloque", "dureeMs", "etapes"}, objet{
		"rang": nombre, "file": texte, "generation": nombre, "essais": nombre, "reprises": nombre, "bloque": objet{"type": "boolean"},
		"dureeMs": nombre, "etapes": objet{"type": "array", "items": etape},
		"etat": objet{"type": "string", "enum": []string{"attente", "actif", "incertain", "incident", "suspendu", "livré"}},
	})
	definitions["Suivi_relais"] = schema([]string{"suivi", "origine", "messages"}, objet{
		"suivi": ref, "origine": texte, "messages": objet{"type": "array", "items": message},
	})
	paths["/_suivi/{id}"] = objet{"get": objet{
		"operationId": "suivi_relais", "security": requis,
		"parameters": []any{objet{"name": "id", "in": "path", "required": true, "schema": ref}},
		"responses": objet{
			"200": objet{"description": "Même titulaire et même rôle", "headers": objet{"X-SiAlors-Hote": entete},
				"content": objet{"application/json": objet{"schema": objet{"$ref": "#/components/schemas/Suivi_relais"}}}},
			"403": objet{"description": "Accès refusé"}, "404": objet{"description": "Suivi absent"}, "503": objet{"description": "Stockage indisponible"},
		},
	}}
}
