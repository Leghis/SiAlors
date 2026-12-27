"""Décisions isolées, hors transport. Le pilote des données compare aussi les lignes conservées."""
import argparse
from itertools import product
import json
from pathlib import Path
from random import Random
import runpy

ICI = Path(__file__).resolve().parent
TEMOINS = ICI.parent/"donnees"
pilote = runpy.run_path(str(TEMOINS/"mesurer.py"))
attendu = pilote["attendu"]


def jeux():
    hasard = Random(28122026)
    # La moitié des clés est connue. Les huit combinaisons se répètent
    # dans un ordre mélangé. Énumération indépendante des témoins.
    possibilites = list(product([0, 1], repeat=3))
    sorties = [attendu(5, "Refuser")]*4 + [attendu(6, "Enregistrer")]*2 + [attendu(7, erreur=True), attendu(8)]
    ordre = list(range(8))*1250
    hasard.shuffle(ordre)
    yield "depot", [possibilites[j] for j in ordre], [sorties[j] for j in ordre]

    lignes, reponses = [], []
    for k in range(10000):
        generation = hasard.randrange(2, 50000)
        limite = hasard.randrange(10000, 2_000_000_000)
        num, personne, reste = generation, 1, hasard.randrange(1, 5001)
        cas = k % 7
        if cas == 0:
            personne, sortie = 0, attendu(7, erreur=True)
        elif cas == 1:
            num, sortie = num-1, attendu(8, "Écarter la réponse")
        elif cas in (2, 3):
            reste = 0 if cas == 2 else -hasard.randrange(1, 5001)
            sortie = attendu(9, "Libérer la place")
        else:
            sortie = attendu(10)
        lignes.append([personne, num, generation, limite-reste, limite])
        reponses.append(sortie)
    yield "reservation", lignes, reponses

    # Les bits sont, dans l'ordre, confirmation, réservation valide,
    # contact antérieur, déduplication et droits encore en vigueur.
    ordres = [attendu(9, "Suspendre"), attendu(11, "Envoyer")]*2
    ordres += [attendu(8, erreur=True)]*3 + [attendu(10, "Renvoyer avec la même clé")]
    ordres += [attendu(7)]*24
    etats = list(product([0, 1], repeat=5))
    indices = [i % 32 for i in range(10000)]
    hasard.shuffle(indices)
    yield "transmission", [etats[j] for j in indices], [ordres[j] for j in indices]


def lancer(fichier, verifier):
    pilote["banc"](fichier, verifier, jeux, TEMOINS)
    d = json.loads(fichier.read_bytes())
    assert set(d["cas"]) == {"depot", "reservation", "transmission"}
    for cas in d["cas"].values():
        assert sum(cas["distribution"].values()) == cas["dossiers"] == 10000


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--sortie", type=Path, default=ICI.parents[1]/"docs/mesures/decisions-relais-v2.json")
    p.add_argument("--verifier", action="store_true")
    args = p.parse_args()
    lancer(args.sortie, args.verifier)
