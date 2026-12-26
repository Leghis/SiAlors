"""Ne publie que des agrégats. En test, exige la politique figée par dev."""
import csv
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parents[2]
DATA=Path(sys.argv[1])
MODE=sys.argv[2]
MESURES=ROOT/"docs/mesures"
assert MODE in ("test","dev")
BASE=(ROOT/"projets/intelligence/intentions/principal.sialors").read_text()

def predire(methode,politique=None):
    with tempfile.TemporaryDirectory() as tmp:
        d=Path(tmp)
        for n,dest in [("train","apprentissage"),(MODE,"controle")]:
            shutil.copyfile(DATA/(n+".csv"),d/(dest+".csv"))
        source=BASE.replace("ia.apprendre(",f"ia.{methode}(")
        if politique:
            a,b=politique
            source=source.replace("ia.classer(modele, demande.phrase, 0)",f'ia.orienter(modele, demande.phrase, {a}, "spam", {b})')
        (d/"principal.sialors").write_text(source)
        args=[ROOT/"bin/siac","executer",d,"--lire","apprentissage.csv","--lire","controle.csv"]
        r=subprocess.run(args,env={"PATH":"/aucun-outil","GOMAXPROCS":"1"},capture_output=True,timeout=45)
        if r.returncode:raise ValueError(f"exécution interrompue, méthode {methode}, code {r.returncode}")
        return [(p,int(s)) for p,s in csv.reader(r.stdout.decode().splitlines())]

def bilan(y,p,seuils):
    a,b=seuils
    fp=fn=justes=relire=0
    for vrai,(classe,s) in zip(y,p,strict=True):
        if classe=="inconnu" or s<(b if classe=="spam" else a):
            relire+=1
        elif classe==vrai:justes+=1
        elif vrai=="ham":fp+=1
        else:fn+=1
    return dict(cout=10*fp+3*fn+relire,faussesAlertes=fp,manques=fn,relectures=relire,justes=justes,
                cas=len(y),indesirables=y.count("spam"),seuils=[a,b])

def rang(t):
    return (t["cout"],t["faussesAlertes"],t["relectures"],t["seuils"])

def empreinte():
    h=hashlib.sha256()
    for p in [DATA/"train.csv",DATA/"dev.csv",DATA/"ventes-dev.json",ROOT/"classement/modele.go",ROOT/"classement/formes.go",ROOT/"intelligence/stable.go",ROOT/"intelligence/calcul.go"]:
        h.update(hashlib.sha256(p.read_bytes()).digest())
    return h.hexdigest()

def evaluer():
    developpement=MESURES/"terrain-dev.json"
    preuves=dict(empreinte=empreinte(),partition=MODE,provenance=json.loads((DATA/"provenance.json").read_text()))
    if MODE=="test":
        selection=json.loads(developpement.read_text())
        if selection["empreinte"]!=preuves["empreinte"]:raise ValueError("réglage non reproductible")
        choix=selection["choix"]
    with (DATA/(MODE+".csv")).open() as f:
        y=[r["classe"] for r in csv.DictReader(f)]
    assert set(y)=={"ham","spam"}
    scores={}
    for m in ["apprendre","renforcer","apprendreFormes"]:
        p=predire(m)
        scores[m]=bilan(y,p,(0,0))
        if MODE=="dev":
            reglages=[bilan(y,p,(a,b)) for a in range(0,91,5) for b in range(a,91,5)]
            scores[m+"Regle"]=min(reglages,key=rang)
    if MODE=="dev":
        preferer=min((m for m in scores if m.endswith("Regle")),key=lambda m:rang(scores[m]))
        choix=dict(methode=preferer.removesuffix("Regle"),seuils=scores[preferer]["seuils"])
    m=choix["methode"]
    scores["politique"]=bilan(y,predire(m,choix["seuils"]),(0,0))
    scores["politique"]["seuils"]=choix["seuils"]
    if MODE=="dev":assert scores["politique"]==scores[preferer]
    ventes=json.loads(subprocess.check_output(["go","run","./banc/terrain",MODE],cwd=ROOT,input=(DATA/("ventes-"+MODE+".json")).read_bytes()))
    preuves.update(sms=scores,choix=choix,ventes=ventes)
    print(json.dumps(preuves,ensure_ascii=False))
    (MESURES/("terrain-"+MODE+".json")).write_text(json.dumps(preuves,indent=2,ensure_ascii=False)+"\n")

if __name__=='__main__':evaluer()
