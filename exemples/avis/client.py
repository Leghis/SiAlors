"""Lire les résultats, y compris les décisions sans changement."""

import json
import subprocess
import sys


def consulter(args):
    if (args[0], len(args)) not in {("comparer", 4), ("simuler", 5)}:
        raise ValueError("comparer origine candidate csv ou simuler URL règle référence candidate")
    commande = ["./bin/siac", "--json", "avis", *args]
    sortie = subprocess.run(commande, capture_output=True, timeout=30)
    if sortie.returncode != 0:
        raise ValueError("Lecture refusée ou preuve incomplète.")
    rapport = json.loads(sortie.stdout)
    if args[0] == "simuler":
        if rapport["etat"] != "simulé":
            raise ValueError("Simulation indisponible.")
        return [rapport["simulation"]]
    if not rapport["total"] or len(rapport["details"]) != rapport["total"]:
        raise ValueError("Rapport incomplet.")
    return rapport["details"]


if __name__ == "__main__":
    arguments = sys.argv[1:] or [
        "comparer",
        "exemples/avis/regle.sialors",
        "exemples/avis/inclusive.sialors",
        "exemples/avis/retours.csv",
    ]
    try:
        for ligne in consulter(arguments):
            print(json.dumps(ligne, ensure_ascii=False, separators=(",", ":")))
    except ValueError as e:
        sys.exit(str(e))
