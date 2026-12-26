"""Contrôle optionnel et indépendant avec openapi-spec-validator et jsonschema."""
from copy import deepcopy
import json
from jsonschema import Draft202012Validator
from openapi_spec_validator import validate
from envois import CONTRAT, INVALIDES, REQUETES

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
    {}, {"Tarif": {"Grammes": 290}}, {"AVerifier": 1}, {"Autre": None},
    {"Tarif": {"Centimes": 290}, "AVerifier": None}, {"Refus": None},
]:
    assert not sortie.is_valid({"code": "A17", "masse": {"Grammes": 450}, "offre": faux})
print("OpenAPI 3.1, 5 couples entrée/sortie et 14 objets incompatibles vérifiés.")
