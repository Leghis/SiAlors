"""Extraire les compteurs d'allocation, sans mélanger les temps et le banc Python."""
import json
from pathlib import Path
from statistics import median
import sys

RACINE = Path(__file__).resolve().parents[2]
NOMS = ("Go","GoDense", "quais", "quais-direct")


def synthese(mesures):
    assert set(mesures) == set(NOMS)
    stats = {}
    for nom, lignes in mesures.items():
        assert len(lignes) == 5
        champs = {"octets", "allocations"}
        if nom not in ("Go","GoDense"):
            champs |= {"operations", "memoireLogique"}
        assert all(set(serie) == champs for serie in lignes)
        assert all(type(v) is int and v > 0 for serie in lignes for v in serie.values())
        stats[nom] = {
            champ: median(serie[champ] for serie in lignes) for champ in sorted(champs)
        }
    return stats


def extraire(source):
    resultats = {nom: [] for nom in NOMS}
    unites = {
        "B/op": "octets",
        "allocs/op": "allocations",
        "instructions/op": "operations",
        "octets-logiques/op": "memoireLogique",
    }
    for ligne in source.splitlines():
        if not ligne.startswith("BenchmarkQuais/"):
            continue
        nom, n, *valeurs = ligne.split()
        assert n == "20"
        resultats[nom.split("/")[1]].append({
            unites[k]: int(v)
            for v, k in zip(valeurs[::2], valeurs[1::2], strict=True)
            if k in unites
        })
    return {
        "lotsParSerie": 20,
        "colis": 10000,
        "mesures": resultats,
        "stats": synthese(resultats),
    }


if __name__ == "__main__":
    rapport = extraire(sys.stdin.read())
    (RACINE / "docs/mesures/allocations-v2.json").write_text(
        json.dumps(rapport, indent=2) + "\n"
    )
    print(rapport["stats"])
