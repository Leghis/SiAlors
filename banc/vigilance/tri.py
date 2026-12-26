"""Qualification du tri avec deux politiques locales et deux lots séparés."""

import argparse
import csv
import json
import math
import re
import subprocess
import tempfile
from collections import Counter
from pathlib import Path
from statistics import median

from protocole import ICI, MESURES, RACINE, graine, jeton

CLASSES = [
    "livraison",
    "facture",
    "securite",
    "hors-sujet",
    "ambigu",
    "contradiction",
    "exclusion",
]
NOMS = ["enrichi", "classique", "supervision"]
DOSSIER = RACINE / "projets/intelligence/reclamation"
VARIANTES = ["second", "equilibre"]
LOTS = ["controle", "confirmation"]


def verifier_sources():
    assert graine() > 0
    for ligne in (ICI / "tri.sha256").read_text().splitlines():
        h, f = ligne.split()
        assert jeton((RACINE / f).read_bytes()) == h, f

    def normalise(texte):
        return " ".join(re.findall(r"[^\W_]+", texte.lower()))

    apprentissage = set()
    for name in ["local", *VARIANTES]:
        code = (DOSSIER / f"{name}.sialors").read_text()
        apprentissage.update(
            normalise(m) for m in re.findall(r'classe \w+ "([^"]+)"', code)
        )
    vus = set(apprentissage)
    for nom in LOTS:
        lignes = courrier(nom)
        assert Counter(c for c, _ in lignes) == dict(
            zip(CLASSES, [24, 20, 8, 12, 12, 12, 12], strict=True)
        )
        for _, texte in lignes:
            cle = normalise(texte)
            assert cle not in vus, cle
            vus.add(cle)


def courrier(nom):
    return list(csv.reader((DOSSIER / f"{nom}.csv").read_text().splitlines()))[1:]


def delais(v):
    return {
        "mediane": median(v),
        "p95": sorted(v)[math.ceil(0.95 * len(v)) - 1],
        "p99": sorted(v)[math.ceil(0.99 * len(v)) - 1],
    }


def nature(cible, pred):
    if pred == "inconnu":
        return "relectures"
    if pred == cible:
        return "justes"
    if cible not in CLASSES[:3] or "securite" in (cible, pred):
        return "graves"
    return "autres"


def compter(lignes, k):
    label = NOMS[k]
    comptes = {nom: 0 for nom in ["justes", "graves", "autres", "relectures"]}
    chronos = []
    for l in lignes:
        comptes[nature(l["attendu"], l[label]["classe"])] += 1
        chronos += l["ns"][k][4:]
    assert len(lignes) == sum(comptes.values())
    return {
        "n": len(lignes),
        **comptes,
        **delais(chronos),
        "premiersNS": sum(x["ns"][k][0] for x in lignes),
        "totalNS": sum(chronos),
    }


def verifier(lot, nom, config):
    assert lot["version"] == "2.0.0-dev.6" and lot["jeu"] == nom
    assert lot["politique"] == "reclamations-" + str(1 + VARIANTES.index(config))
    assert lot["preparationNS"] > 0 and lot["local"] != lot["second"]
    lignes = lot["details"]
    for n, (d, (cible, texte)) in enumerate(zip(lignes, courrier(nom), strict=True), 1):
        assert (d["id"], d["message"], d["attendu"]) == (f"C{n:03d}", texte, cible)
        assert len(d["ns"]) == 3
        for j, k in enumerate(NOMS):
            r = d[k]
            assert 0 <= r["score"] <= 100 and r["classe"] in [*CLASSES[:3], "inconnu"]
            assert len(d["ns"][j]) == 44 and all(
                isinstance(x, int) and x > 0 for x in d["ns"][j]
            )
            if cible in CLASSES[-2:]:
                assert (
                    r["classe"] == "inconnu"
                    and r["score"] == 0
                    and r["motif"] in ("sujets incompatibles", "expression à relire")
                )
            if r["classe"] != "inconnu":
                assert r["score"] >= 60
        x, y = d["enrichi"]["classe"], d["classique"]["classe"]
        assert d["supervision"]["classe"] == (x if x == y else "inconnu")
    return {
        p: {
            k: compter([d for d in lignes if d["attendu"] == p or p == "tous"], j)
            for j, k in enumerate(NOMS)
        }
        for p in [*CLASSES, "tous"]
    }


def mesurer(nom, config):
    with tempfile.TemporaryDirectory() as dossier:
        f = Path(dossier) / "resultat.json"
        subprocess.run(
            [RACINE / "bin/vigilance", "qualite", f, nom, config],
            cwd=RACINE,
            check=True,
            timeout=30,
        )
        return json.loads(f.read_text())


def logique(lignes):
    return [{k: v for k, v in d.items() if k != "ns"} for d in lignes]


def campagne(sortie, controle):
    verifier_sources()
    resultat = (
        json.loads(sortie.read_text())
        if controle
        else {"version": "2.0.0-dev.6", "unite": "ns", "chauffe": 4, "mesures": 40}
    )
    for nom in LOTS:
        lot = resultat.setdefault(nom, {})
        for v in VARIANTES:
            neuf = mesurer(nom, v)
            if controle:
                ref = lot[v]
                assert logique(ref["details"]) == logique(neuf["details"])
                for champ in ["local", "second", "politique"]:
                    assert neuf[champ] == ref[champ]
                assert verifier(ref, nom, v) == ref["comptes"]
            else:
                lot[v] = neuf
                neuf["comptes"] = verifier(neuf, nom, v)
            print(nom, v, lot[v]["comptes"]["tous"]["supervision"])
        assert [d["enrichi"] for d in lot["second"]["details"]] == [
            d["enrichi"] for d in lot["equilibre"]["details"]
        ]
    if not controle:
        sortie.write_text(
            json.dumps(resultat, ensure_ascii=False, separators=(",", ":")) + "\n"
        )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--sortie", type=Path, default=MESURES / "classement-v2.json")
    p.add_argument("--verifier", action="store_true")
    a = p.parse_args()
    campagne(a.sortie, a.verifier)
