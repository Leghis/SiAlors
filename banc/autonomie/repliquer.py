"""Répéter les deux campagnes en ordre équilibré sur des copies préparées.

python3 -B banc/autonomie/repliquer.py ../SiAlors-dev1 .
Les deux répertoires doivent contenir les CSV issus de make comparer.
"""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from statistics import median

def replique(ancien,actuel):
    racines={"A":Path(ancien).resolve(),"B":Path(actuel).resolve()}
    resultat={"ordre":"ABBABAAB","tours":40,"series":[]}
    with TemporaryDirectory() as tmp:
        programmes={}
        for nom,cwd in racines.items():
            programmes[nom]=Path(tmp)/nom
            subprocess.run(["go","build","-trimpath","-o",programmes[nom],"./banc/autonomie"],cwd=cwd,check=True)
        for n in resultat["ordre"]:
            ligne={"edition":n}
            for test in ("autonomie","phases"):
                args=[programmes[n]]+([] if test=="autonomie" else [test])
                r=json.loads(subprocess.check_output(args,cwd=racines[n]))
                assert r["tours"]==40 and r["version"]==("2.0.0-dev.7" if n=="A" else "2.0.0-dev.8")
                ligne[test]=r
            resultat["series"].append(ligne)
    for nom in ("colis","previsions"):
        for moteur in ("SIA2Premier","SIA2Suivant","GoDirect","GoCompactPremier","GoCompact"):
            for n in ("A","B"):
                m=[v for l in resultat["series"] if l["edition"]==n for c in l["phases"]["cas"] if c["Nom"]==nom for v in c["Mesures"][moteur]["NS"]]
                print(nom,moteur,n,median(m),sorted(m)[151])
    return resultat
def synthese(r,versions=("1.0.1-rc.7","1.0.1-rc.8")):
    resultat={}
    assert r["ordre"]=="ABBABAAB" and "".join(x["edition"] for x in r["series"])==r["ordre"]
    for n in ("A","B"):
        edition=versions[0 if n=="A" else 1]
        resultat[n]={"version":edition}
        for test in ("autonomie","phases"):
            series=[x[test] for x in r["series"] if x["edition"]==n]
            assert len(series)==4 and all(x["version"]==edition and x["tours"]==40 and len(x["cas"])==(17 if test=="autonomie" else 9) for x in series)
            cas=[]
            for copies in zip(*(s["cas"] for s in series)):
                modele=copies[0]
                assert all(x["Nom"]==modele["Nom"] and x["Empreinte"]==modele["Empreinte"] for x in copies)
                c={k:v for k,v in modele.items() if k not in ("Mesures","Go","SiAlors","Rapport")}
                def groupe(liste):
                    for x in liste:
                        assert len(x["NS"])==len(x["Octets"])==40 and min(x["NS"])>0 and min(x["Octets"])>=0
                        assert x["P50"]==int(median(x["NS"])) and x["P95"]==sorted(x["NS"])[37] and x["Alloues"]==int(median(x["Octets"]))
                    ns=sorted(v for x in liste for v in x["NS"])
                    return dict(P50=median(ns),P95=ns[151],Alloues=median([v for x in liste for v in x["Octets"]]))
                if test=="autonomie":
                    for k in ["Go","SiAlors"]:c[k]=groupe([x[k]for x in copies])
                    c["Rapport"]=c["SiAlors"]["P50"]/c["Go"]["P50"]
                else:c["Mesures"]={k:groupe([x["Mesures"][k] for x in copies]) for k in modele["Mesures"]}
                cas.append(c)
            resultat[n][test]={"version":edition,"tours":160,"cas":cas}
    return resultat

if __name__=="__main__":
    r=replique(*sys.argv[1:])
    Path(sys.argv[2],"docs","mesures","repetitions-v2.json").write_text(json.dumps(r,separators=(",",":"))+"\n")
    Path(sys.argv[2],"docs","mesures","mediane160-v2.json").write_text(json.dumps(synthese(r,("2.0.0-dev.7","2.0.0-dev.8")),indent=2)+"\n")
