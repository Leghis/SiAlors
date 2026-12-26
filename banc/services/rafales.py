"""Même service, de 1 à 100 clients actifs puis retour au repos."""
from itertools import permutations
import json
from pathlib import Path
from statistics import median
import subprocess
import sys
import tempfile
import mesurer

def campagne(ancien, continu=False):
    actuel=mesurer.si
    outils={"Dev3":ancien,"Dev4":actuel.with_name("siac")}
    for nom,p in outils.items():
        version=subprocess.check_output([p,"version"],text=True).strip()
        if version!="SiAlors "+("2.0.0-dev.3" if nom=="Dev3" else "2.0.0-dev.4")+" · SIA2":
            raise ValueError(version)
    cas={k:[]for k in ("Dev3","Dev4","GoMultiple")}
    ordre=list(permutations(cas))*(4 if continu else 2)
    try:
        for tour in ordre:
            for k in tour:
                mesurer.si=outils.get(k,actuel)
                with tempfile.TemporaryDirectory() as d:
                    cas[k].append(mesurer.run(Path(d),"GoMultiple" if k=="GoMultiple" else "SIA2","file" if continu else "rafales"))
    finally:
        mesurer.si=actuel
    for k,v in cas.items():
        print(k,*(median(x[f]for x in v)for f in ("debit","p50Ns","p95Ns","p99Ns")))
    return dict(version="SiAlors 2.0.0-dev.4",ordre=ordre,cas=cas,tours=len(ordre),demandes=10000,connexions=100)

if __name__=="__main__":
    continu=sys.argv[2:]==["--continu"]
    d=campagne(Path(sys.argv[1]).resolve(),continu)
    sortie="continu-v2.json" if continu else "rafales-v2.json"
    (mesurer.racine/"docs/mesures"/sortie).write_text(json.dumps(d,separators=(",",":"))+"\n")
