"""Deuxième campagne complète, indépendante des chronométrages précédents."""
import json
from pathlib import Path
import runpy
import sys

racine = Path(__file__).resolve().parents[2]
autonomie = runpy.run_path(str(racine / "banc/autonomie/repliquer.py"))
versions = ("2.0.0-dev.4", "2.0.0-dev.5")

if __name__ == "__main__":
    r = autonomie["replique"](sys.argv[1], racine)
    t = autonomie["synthese"](r, versions)
    sortie = racine / "docs/mesures"
    for nom, chiffres in (("confirmation", r), ("seconde", t)):
        (sortie / (nom + "-v2.json")).write_text(
            json.dumps(chiffres, separators=(",", ":")) + "\n"
        )
