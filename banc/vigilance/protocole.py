"""Séries synthétiques. Aucune cible ou étiquette n'est envoyée au candidat."""

import hashlib
import json
from pathlib import Path
import random
import runpy
import sys

RACINE = Path(__file__).resolve().parents[2]
ICI = Path(__file__).resolve().parent
MESURES = RACINE / "docs/mesures"
GEL = ICI / "gel.json"
SEUIL = 60
N = 1000
corpus = runpy.run_path(str(RACINE / "banc/v2/previsions.py"))["corpus"]
PROFILS = ["Hausse", "Stationnaire", "Pointes isolées", "Cycle", "Rupture", "Baisse"]
FICHIERS = [
    "banc/vigilance/protocole.py",
    "banc/v2/previsions.py",
    "intelligence/tendance.go",
    "intelligence/stable.go",
    "intelligence/calcul.go",
    "intelligence/arbitrage.go",
    "intelligence/confrontation.go",
    "classement/modele.go",
    "classement/formes.go",
    "moteur/ia.go",
    "moteur/prudence.go",
    "moteur/agents.go",
    "programme/intelligence.go",
    "conduite/supervision.go",
    "projets/intelligence/retours/principal.sialors",
    "projets/intelligence/reclamation/local.sialors",
    "projets/intelligence/reclamation/second.sialors",
]


def jeton(contenu):
    return hashlib.sha256(contenu).hexdigest()


def reglages():
    return {
        "version": "2.0.0-dev.6",
        "minimum": SEUIL,
        "nombreParProfil": N,
        "fichiers": {p: jeton((RACINE / p).read_bytes()) for p in FICHIERS},
    }


def graine():
    spec = json.loads(GEL.read_text())
    assert spec["reglages"] == reglages(), "Les réglages ont changé depuis le gel."
    return spec["graine"]


def series(seed, n):
    ruptures = []
    source = list(corpus(seed, n, ruptures))
    assert [k for k, _ in source] == PROFILS * n and len(ruptures) == n
    return [
        (k, x[:23], x[23], ruptures[i // 6] if k == "Rupture" else 0)
        for i, (k, x) in enumerate(source)
    ]


def jumeaux(seed, n):
    # Même historique jusqu'au premier doublement. Seul le lendemain
    # permet de distinguer une pointe unique d'une hausse persistante.
    rng = random.Random(seed + 1)
    for i in range(n):
        niveau = rng.randint(30, 800)
        historique = [niveau + rng.randint(-2, 2) for j in range(22)] + [2 * niveau]
        yield "Pointe unique", historique, niveau, 1
        yield "Doublement", historique, 2 * niveau, 1


if __name__ == "__main__":
    if sys.argv[1:] == ["--figer"]:
        import secrets

        spec = {"reglages": reglages()}
        with GEL.open("x") as f:
            spec["graine"] = 10000000 + secrets.randbelow(90000000)
            json.dump(spec, f, ensure_ascii=False, indent=2)
            f.write("\n")
    print("Graine de contrôle", graine())
