"""Contrôle optionnel et indépendant avec openapi-spec-validator et jsonschema."""

import json
from copy import deepcopy

from avis import LECTEURS, construire_client, experience
from envois import CONTRAT, INVALIDES, REQUETES
from jsonschema import Draft202012Validator, FormatChecker
from openapi_spec_validator import validate

contrat = json.loads(CONTRAT.read_text())
validate(contrat)
op = contrat["paths"]["/envois/{code}"]["post"]


def schema(bloc):
    s = deepcopy(bloc["content"]["application/json"]["schema"])
    s["components"] = contrat["components"]
    Draft202012Validator.check_schema(s)
    return Draft202012Validator(s)


entree = schema(op["requestBody"])
sortie = schema(op["responses"]["200"])
for demande, masse, offre in REQUETES:
    entree.validate(demande)
    sortie.validate({"code": "A17", "masse": {"Grammes": masse}, "offre": offre})
# Les doublons, les suffixes et les exposants relèvent du lecteur JSON.
# Après conversion en objets, la représentation lexicale ne subsiste pas.
for brut in INVALIDES[:6] + INVALIDES[7:9]:
    assert not entree.is_valid(json.loads(brut)), brut
for faux in [
    {},
    {"Tarif": {"Grammes": 290}},
    {"AVerifier": 1},
    {"Autre": None},
    {"Tarif": {"Centimes": 290}, "AVerifier": None},
    {"Refus": None},
]:
    assert not sortie.is_valid({"code": "A17", "masse": {"Grammes": 450}, "offre": faux})
print("OpenAPI 3.1, 5 couples entrée/sortie et 14 objets incompatibles vérifiés.")

# Vérifier les réponses observées des services eux-mêmes, sans en publier
# les identifiants ni les horodatages.


def verifier_avis(contrat, lecture, recalcul, simulation, page, texte):
    validate(contrat)

    def composant(nom):
        definition = {
            "$ref": "#/components/schemas/SiAlors-Avis-" + nom,
            "components": contrat["components"],
        }
        Draft202012Validator.check_schema(definition)
        return Draft202012Validator(definition, format_checker=FormatChecker())

    rapport = composant("Rapport")
    for resultat in (lecture, recalcul, simulation):
        rapport.validate(resultat)
        assert not rapport.is_valid({**resultat, "faits": {"nom": "exemple"}})
    composant("Page").validate(page)
    candidat = composant("Proposition")
    candidat.validate({"regle": texte})
    candidat.validate({"regle": texte, "modules": {"bareme": "module bareme\nfin"}})
    for cas in [
        {},
        {"regle": ""},
        {"regle": texte, "accord": True},
        {"regle": texte, "modules": []},
        {"regle": texte, "modules": {"exemple": False}},
    ]:
        assert not candidat.is_valid(cas)


construire_client()
for modele in ["retours", "achats"]:
    experience(modele, LECTEURS[1], verifier_schema=verifier_avis)
    print("OpenAPI 3.1 ·", modele, "· relecture, recalcul, simulation et pagination conformes.")

# Vérification indépendante des changements partiels et du filtre. Les
# décimaux du contrat et des requêtes sont décodés sans flottants binaires.
from decimal import Decimal

brut = (CONTRAT.parent / "echeances-openapi.json").read_text()
validate(json.loads(brut))
contrat = json.loads(brut, parse_float=Decimal)
route = contrat["paths"]["/retours/{code}"]["patch"]
doc = deepcopy(route["requestBody"]["content"]["application/json"]["schema"])
doc["components"] = contrat["components"]
correction = Draft202012Validator(doc, format_checker=FormatChecker())
for exemple in [
    {"echeance": "2028-02-29", "attente": "2 h", "frais": Decimal("0.000001")},
    {"attente": None}, {"frais": 0}, {"echeance": None},
]:
    correction.validate(exemple)
for exemple in [
    {"echeance": "2100-02-29"}, {"echeance": "2028-01-01T12:00:00Z"},
    {"echeance": 20280101}, {"attente": "-2 s"}, {"attente": 2},
    {"frais": Decimal("0.0000001")}, {"code": "R99"},
]:
    assert not correction.is_valid(exemple), exemple
parametres = {p["name"]: p for p in contrat["paths"]["/echeances"]["get"]["parameters"]}
assert len(parametres) == 8 and not parametres["apresDate"]["required"]
assert parametres["debut"]["schema"]["format"] == "date"
assert parametres["minimum"]["schema"]["multipleOf"] == Decimal("0.000001")
print("OpenAPI 3.1 · échéances · 4 corrections, 7 refus et 8 paramètres de recherche vérifiés.")
