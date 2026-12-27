"""Décisions isolées, hors transport. Le pilote des données compare aussi les lignes conservées."""

import argparse
from itertools import product
import json
from pathlib import Path
from random import Random
import runpy

ICI = Path(__file__).resolve().parent
TEMOINS = ICI.parent / "donnees"
pilote = runpy.run_path(str(TEMOINS / "mesurer.py"))
attendu = pilote["attendu"]


def jeux():
    hasard = Random(2712202609)
    # Chaque combinaison est représentée aussi souvent. Les sorties
    # attendues sont énumérées indépendamment des quatre programmes.
    for nom, n, avis in [
        (
            "piste",
            3,
            [attendu(6)] * 2
            + [attendu(7, "Laisser passer"), attendu(8, "Se déporter")]
            + [attendu(5, "Attendre")] * 4,
        ),
        (
            "cible",
            4,
            [attendu(6, erreur=True)] * 8
            + [attendu(7, "SIA2")] * 2
            + [attendu(8, "Source C"), attendu(9)]
            + [attendu(7, "SIA2")] * 4,
        ),
    ]:
        combinaisons = list(product([0, 1], repeat=n))
        ordre = list(range(2**n)) * (10000 // 2**n)
        hasard.shuffle(ordre)
        yield nom, [combinaisons[i] for i in ordre], [avis[i] for i in ordre]

    # Des compteurs identiques, une pièce manquante ou un excédent.
    lignes, sorties = [], []
    for i in range(10000):
        compteur = hasard.randrange(1, 10**9)
        copie, lecture, delta, avis = [
            (0, 0, 0, attendu(6, "Conserver le poste")),
            (1, 0, 0, attendu(7, erreur=True)),
            (1, 1, -1, attendu(8, "Revoir le lot")),
            (1, 1, 1, attendu(8, "Revoir le lot")),
            (1, 1, 0, attendu(9)),
        ][i % 5]
        lignes.append([copie, lecture, compteur, compteur + delta])
        sorties.append(avis)
    yield "restaurer", lignes, sorties


def lancer(fichier, verifier):
    pilote["banc"](fichier, verifier, jeux, TEMOINS)
    d = json.loads(fichier.read_bytes())
    assert set(d["cas"]) == {"piste", "cible", "restaurer"}
    for cas in d["cas"].values():
        assert sum(cas["distribution"].values()) == cas["dossiers"] == 10000


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "--sortie", type=Path, default=ICI.parents[1] / "docs/mesures/decisions-distribution-v2.json"
    )
    p.add_argument("--verifier", action="store_true")
    args = p.parse_args()
    lancer(args.sortie, args.verifier)
