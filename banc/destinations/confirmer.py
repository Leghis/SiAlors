"""Confirmer les mesures sur les mêmes colis et les mêmes requêtes LSP.

Sans argument, recalcule les empreintes et les statistiques du second passage.
Avec le dossier de mesure dev.3, rejoue les quatre profils et les deux éditeurs.
La première campagne n’est jamais remplacée.
"""
import json
from pathlib import Path
import runpy
import subprocess
import sys
from tempfile import TemporaryDirectory

ICI = Path(__file__).resolve().parent
ROOT = ICI.parents[1]
DONNEES = ROOT / "docs/mesures"
SECONDE = DONNEES / "dev.4-confirmation"
NOMS = ("destinations-v2.json", "editeurs-v2.json")


def comparer(dossier):
    for n in NOMS:
        a,b = [json.loads((d/n).read_text()) for d in [DONNEES,dossier]]
        assert a["cas"] and b["cas"]
        for x, y in zip(a["cas"], b["cas"], strict=True):
            assert x["mesures"].keys() == y["mesures"].keys()
            for ligne in x, y:
                ligne.pop("mesures")
                ligne.pop("stats")
        # Inclut graines, ordres, identités, décisions, requêtes et curseurs.
        assert a == b, n


def campagne(reference=None):
    destinations = runpy.run_path(str(ICI / "mesurer.py"))["campagne"]
    editeurs = runpy.run_path(str(ICI / "editeurs.py"))["campagne"]
    if reference is None:
        destinations(valider=True, fichier=SECONDE/NOMS[0])
        editeurs(fichier=SECONDE/NOMS[1])
        comparer(SECONDE)
    else:
        for d, v in [(ROOT, "2.0.0-dev.4"), (reference, "2.0.0-dev.3")]:
            assert subprocess.check_output([d/"bin/siac","version"], text=True).strip() == "SiAlors "+v+" · SIA2"
        with TemporaryDirectory(dir=DONNEES) as t:
            dossier = Path(t)
            destinations(fichier=dossier/NOMS[0])
            editeurs(reference, fichier=dossier/NOMS[1])
            comparer(dossier)
            SECONDE.mkdir(exist_ok=True)
            for n in NOMS:
                (dossier/n).replace(SECONDE/n)
    print("Même corpus, mêmes sorties et mêmes requêtes sur les deux campagnes.")


if __name__ == "__main__":
    campagne(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None)
