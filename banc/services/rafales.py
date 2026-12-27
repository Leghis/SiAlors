"""Même service, de 1 à 100 clients actifs puis retour au repos."""
from argparse import ArgumentParser
from itertools import permutations
import json
from pathlib import Path
from statistics import median
import subprocess
import tempfile
import mesurer

def campagne(ancien, continu=False):
    actuel=mesurer.si
    outils={"Dev7":ancien,"Dev8":actuel.with_name("siac")}
    for nom,p in outils.items():
        version=subprocess.check_output([p,"version"],text=True).strip()
        if version!="SiAlors "+("2.0.0-dev.7" if nom=="Dev7" else "2.0.0-dev.8")+" · SIA2":
            raise ValueError(version)
    cas={k:[]for k in ("Dev7","Dev8","GoMultiple")}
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
    return dict(version="SiAlors 2.0.0-dev.8",ordre=ordre,cas=cas,tours=len(ordre),demandes=10000,connexions=100)

if __name__=="__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("ancien",type=Path)
    parser.add_argument("--continu",action="store_true")
    serie=parser.add_mutually_exclusive_group()
    serie.add_argument("--confirmation",action="store_true")
    serie.add_argument("--controle",action="store_true",help="relecture isolée des écarts de débit, sans remplacer les deux campagnes")
    args=parser.parse_args()
    d=campagne(args.ancien.resolve(),args.continu)
    sortie="continu-v2.json" if args.continu else "rafales-v2.json"
    dossier=mesurer.racine/"docs/mesures"
    if args.confirmation or args.controle:
        dossier=dossier/("dev.8-confirmation" if args.confirmation else "dev.8-controle")
        dossier.mkdir(exist_ok=True)
    (dossier/sortie).write_text(json.dumps(d,separators=(",",":"))+"\n")
