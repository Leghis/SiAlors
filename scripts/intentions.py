"""Contrôle MASSIVE par le programme SiAlors. Seuls les agrégats sont conservés."""
import csv
import hashlib
import json
import os
import subprocess
import sys
import tarfile
import tempfile
import time
from collections import defaultdict
from pathlib import Path
from massive import empreinte, langues, nettoyer, racine

archive=Path(sys.argv[1])
partition=sys.argv[2]
assert partition in {"dev","test"}
with archive.open("rb") as f:
    assert hashlib.file_digest(f,"sha256").hexdigest()==empreinte
source=(racine/"projets/intelligence/intentions/principal.sialors").read_text()
rapport={"corpus":"MASSIVE 1.0","empreinte":empreinte,"partition":partition,"langues":{}}

def evaluer(archive,langue):
    with archive.extractfile(f"1.0/data/{langue}.jsonl") as f:
        items=sorted((json.loads(l) for l in f),key=lambda x:int(x["id"]))
    train,jeu=[],[]
    connus=defaultdict(set)
    for x in items:
        s=nettoyer(x["utt"])
        if not any(c.isalnum() for c in s):continue
        y=x["intent"]
        if x["partition"]=="train":
            train.append((y,s))
            connus[s.casefold()].add(y)
        elif x["partition"]==partition:
            jeu.append((y,s))
    assert len(set(c for c,_ in train))==60
    r={"apprentissage":len(train),"controle":len(jeu),"modes":{}}
    with tempfile.TemporaryDirectory() as dossier:
        p=Path(dossier)
        for nom,lignes in [("apprentissage",train),("controle",jeu)]:
            with (p/(nom+".csv")).open("w",newline="",encoding="utf8") as f:
                w=csv.writer(f)
                w.writerow(["classe","phrase"])
                w.writerows(lignes)
        for mode in ["apprendre","renforcer"]:
            (p/"principal.sialors").write_text(source.replace("ia.apprendre(","ia."+mode+"("))
            debut=time.perf_counter()
            sortie=subprocess.check_output([racine/"bin/sialors","executer",p,"--lire","apprentissage.csv","--lire","controle.csv"],text=True,timeout=80,env=dict(os.environ,GOMAXPROCS="1"))
            dt=time.perf_counter()-debut
            reponses=[s.split(",") for s in sortie.splitlines()]
            assert len(reponses)==len(jeu)
            stats={"totalMS":round(1000*dt,3)}
            for seuil in [0,40,60,80,"hybride"]:
                classes=defaultdict(lambda:[0,0,0,0])
                totaux=[0,0,0]
                for c,_ in train:classes[c]
                for (attendu,texte),(pred,score) in zip(jeu,reponses):
                    c=connus.get(texte.casefold(),set())
                    if seuil=="hybride" and len(c)==1: pred=next(iter(c))
                    elif int(score)<(60 if seuil=="hybride" else seuil):pred="inconnu"
                    j=0 if attendu==pred else 2 if pred=="inconnu" else 1
                    classes[attendu][j]+=1
                    totaux[j]+=1
                    if j==1:classes[pred][3]+=1
                assert set(classes).issubset({c for c,_ in train}) and sum(totaux)==len(jeu), (len(classes),set(classes)-{c for c,_ in train})
                f1=sum(2*v[0]/(sum(v)+v[0]) for v in classes.values() if sum(v[:3]))/sum(sum(v[:3])>0 for v in classes.values())
                z=dict(justes=totaux[0],erreurs=totaux[1],relectures=totaux[2],macroF1=round(100*f1,3))
                print(langue,mode,seuil,*totaux,z["macroF1"],round(dt,3),flush=True)
                if seuil in (0,60):z["parClasse"]={k:v[:3] for k,v in sorted(classes.items())}
                stats[str(seuil)]=z
            r["modes"][mode]=stats
    return r

with tarfile.open(archive) as f:
    for lang in langues if partition=="test" else langues[:1]:
        rapport["langues"][lang]=evaluer(f,lang)
Path(sys.argv[3]).write_text(json.dumps(rapport,ensure_ascii=False,indent=2)+"\n")
