"""Vérifier les deux campagnes sans jamais refaire le tirage."""

import json

from mesurer import banc
from protocole import MESURES
from tri import LOTS, VARIANTES, campagne, logique

tri = []
temps = []
for base in (MESURES, MESURES / "dev.8-confirmation"):
    f = base / "classement-v2.json"
    campagne(f, True)
    tri.append(json.loads(f.read_bytes()))
    t = base / "vigilance-temps-v2.json"
    banc(t, True)
    temps.append(json.loads(t.read_bytes())["cas"])
for nom in LOTS:
    for v in VARIANTES:
        a, b = [x[nom][v] for x in tri]
        assert logique(a["details"]) == logique(b["details"])
        assert a["local"] == b["local"] and a["second"] == b["second"]
        assert a["details"] != b["details"]
for op in temps[0]:
    a, b = [x[op] for x in temps]
    assert a.pop("bruts") != b.pop("bruts")
    del a["stats"], b["stats"]
    assert a == b
print("Deux campagnes sur les mêmes 200 messages, décisions et prévisions vérifiées.")
