"""Mesure les deux implémentations avec un budget CPU identique, en alternance."""
from pathlib import Path
import json
import math
import os
import platform
from statistics import median
import subprocess
import sys

sys.dont_write_bytecode = True
from experience import SCENARIOS, generate

commandes = [("SiAlors1","sialors",1), ("Go1","specialise",1),
             ("SiAlors4","sialors",4), ("Go4","specialise",4)]


def jouer(nom):
    fichier, ids = generate(nom)
    attentes = json.loads(subprocess.check_output(["../bin/mesurer", "go", fichier, nom, "audit"]))[1:]
    if [ligne[0] for ligne in attentes[1]] != ids:
        raise ValueError("identifiants")
    temps = {c[0]:[] for c in commandes}
    for i in range(4):
        rotation=i%len(commandes)
        for nom_run, moteur, coeurs in commandes[rotation:]+commandes[:rotation]:
            args = ["../bin/mesurer", moteur, fichier, nom]
            if i == 0:
                args.append("audit")
            brut = subprocess.check_output(args,env={**os.environ, "GOMAXPROCS":str(coeurs)})
            mesures, bilan, details = json.loads(brut)
            if len(mesures)!=25 or bilan!=attentes[0] or (i==0 and details!=attentes[1]):
                raise ValueError((nom,nom_run,"résultats divergents"))
            if not all(math.isfinite(t) and t>0 for t in mesures):
                raise ValueError("durée")
            temps[nom_run].extend(mesures)
    stats={n:{"p50":median(v),"p95":sorted(v)[94]} for n,v in temps.items()}
    print(nom, *[round(stats[n]["p50"],4) for n,_,_ in commandes],flush=True)
    return {"id":nom,"nom":SCENARIOS[nom][0],"dossiers":len(ids),
            "changements":attentes[0]["changements"],"stats":stats,"mesures":temps}


if __name__ == "__main__":
    deux=sys.argv[1:]==["--deux"]
    if deux:
        # Quatre passages, le même ordre alterné deux fois.
        commandes=[("SiAlors2","sialors",2),("Go2","specialise",2)]
    data={"version":subprocess.check_output(["../bin/sialors","version"],text=True).strip(),
          "go":subprocess.check_output(["go","version","../bin/mesurer"],text=True).split()[-1],
          "machine":platform.machine(),"graine":76501,"unite":"ms","series":100,
          "cas":[jouer(n) for n in SCENARIOS]}
    for c in (["2"] if deux else ["1","4"]):
        print("GOMAXPROCS",c,"SiAlors devant",
              sum(r["stats"]["SiAlors"+c]["p50"]<r["stats"]["Go"+c]["p50"] for r in data["cas"]))
    Path("../docs/mesures/deux-v2.json" if deux else "resultats-duel.json").write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
