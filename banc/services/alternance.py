"""Contrôle spécifique du débit sur disque. Fournir l'exécutable RC7."""
from pathlib import Path
from itertools import permutations
from statistics import median
import json
import subprocess
import sys
import tempfile
import mesurer

def essai(ancien,rejeu=False):
    actuel=mesurer.si
    bins={"RC7":ancien,"RC8":actuel}
    for nom,b in bins.items():
        v=subprocess.check_output([b,"version"],text=True).strip()
        if v!="SiAlors 1.0.1-rc."+nom[-1]:raise ValueError(v)
    donnees={k:[] for k in ("RC7","RC8","GoMultiple" if rejeu else "GoLots")}
    try:
        for n,ordre in enumerate(list(permutations(donnees))*2):
            for k in ordre:
                mesurer.si=bins.get(k,actuel)
                with tempfile.TemporaryDirectory() as dossier:
                    valeur=mesurer.run(Path(dossier),k if k.startswith("Go") else "SiAlors","rejeu" if rejeu else "file")
                    donnees[k].append(valeur)
                    print(n,k,valeur["debit"],flush=True)
    finally:
        mesurer.si=actuel
    for k,v in donnees.items():
        print(k,median(x["debit"]for x in v),median(x["p95Ns"]for x in v))
    return {"cas":donnees,"demandes":10000,"connexions":100,"tours":12}
if __name__=="__main__":
    rejeu="--rejeu" in sys.argv
    d=essai(Path(sys.argv[1]).resolve(),rejeu)
    (mesurer.racine/"docs/mesures"/("rejeux.json" if rejeu else "alternance.json")).write_text(json.dumps(d,indent=2)+"\n")
