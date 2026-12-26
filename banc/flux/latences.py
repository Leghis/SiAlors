"""Mesures indépendantes des grandes latences. Un processus par série."""
from itertools import permutations
from pathlib import Path
from statistics import median
import hashlib
import json
import random
import subprocess
import sys
import os
import mesurer

ORDRE = list(permutations(("Dev3","Dev4","GoCompact")))*10
GRAINE = 471619

def mesurer_queues(ancien, debut=None):
    racine=Path(__file__).resolve().parents[2]
    courant=racine/"bin/mesurer-flux"
    version=subprocess.check_output([racine/"bin/sialors","version"],text=True).strip()
    if version!="SiAlors 2.0.0-dev.4" or subprocess.check_output([ancien.with_name("sialors"),"version"],text=True).strip()!="SiAlors 2.0.0-dev.3":
        raise ValueError("versions inattendues")
    os.chdir(Path(__file__).resolve().parent)
    bilan=dict(version=version,unite="ns",ordre=ORDRE,graine=GRAINE,echauffement=5,mesures=20,cas=[])
    for nom in mesurer.CAS:
        rng=random.Random(GRAINE)
        h=hashlib.sha256()
        g=hashlib.sha256()
        mesures={k:[] for k in ORDRE[0]}
        if debut:
            precedent=next(c for c in debut["cas"] if c["id"]==nom)
            assert debut["version"]==version and debut["graine"]==GRAINE and debut["ordre"]==[list(x) for x in ORDRE[:12]]
            mesures=precedent["mesures"]
            assert all(len(v)==240 for v in mesures.values())
        for j,ordre in enumerate(ORDRE):
            lots,attendus=zip(*(mesurer.creer(nom,rng) for _ in range(25)))
            for x,y in zip(lots[5:],attendus[5:]):
                h.update(x.encode())
                g.update(y.encode())
            if debut and j<12:
                if j==11:assert h.hexdigest()==precedent["entrees"] and g.hexdigest()==precedent["decisions"]
                continue
            entree=json.dumps(lots).encode()
            for moteur in ordre:
                args=[ancien if moteur=="Dev3" else courant,nom,moteur if moteur!="Dev4" else "SiAlors"]
                lignes=subprocess.check_output(args,input=entree).splitlines()
                if len(lignes)!=25:raise ValueError("lot manquant")
                for i,(ligne,attendu) in enumerate(zip(lignes,attendus)):
                    t,s=json.loads(ligne)
                    if t<=0 or s!=attendu:raise ValueError((nom,moteur,i))
                    if i>=5:mesures[moteur].append(t)
        stats={k:dict(p50=median(v),p95=sorted(v)[1139],p99=sorted(v)[1187],maximum=max(v)) for k,v in mesures.items()}
        bilan["cas"].append(dict(id=nom,entrees=h.hexdigest(),decisions=g.hexdigest(),dossiers=10000,mesures=mesures,stats=stats))
        print(nom,stats,flush=True)
    (racine/"docs/mesures/latences-v2.json").write_text(json.dumps(bilan,indent=2)+"\n")

if __name__=="__main__":
    mesurer_queues(Path(sys.argv[1]).resolve(),json.loads(Path(sys.argv[2]).read_text()) if len(sys.argv)>2 else None)
