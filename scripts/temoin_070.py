"""Contrôle supplémentaire avec le véritable exécutable 0.7.0, fourni en argument."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import tarfile
import tempfile
from massive import nettoyer, empreinte, langues, racine


def verifier(archive, nom, executable, repertoire):
    with archive.extractfile(f"1.0/data/{nom}.jsonl") as f:
        lignes = sorted((json.loads(l) for l in f),key=lambda l:int(l["id"]))
    sujets = sorted({l["intent"] for l in lignes if l["partition"]=="train"})
    assert len(sujets)==60
    echantillon={s:[] for s in sujets}
    tests=[]
    for l in lignes:
        if l["partition"]=="dev":
            continue
        t=nettoyer(l["utt"])
        if not any(c.isalnum() for c in t):
            continue
        categorie=l["intent"]
        if l["partition"]=="test":
            tests.append((sujets.index(categorie),t if len(t.encode())<=1024 else ""))
        elif len(echantillon[categorie])<12:
            echantillon[categorie].append(t)
    indicateurs={"Justes":0,"Erreurs":0,"Relectures":0}
    fichier=repertoire/"classement.sialors"
    jeu=repertoire/"controle.csv"
    for a in range(0,len(sujets),6):
        r=range(a,a+6)
        source=["modèle intentions"]
        source.extend(f' classe c{i} "{s}"' for i in r for s in echantillon[sujets[i]])
        source.extend(["fin","règle essai"," entrée demande : texte"," soit choix_final = classer(intentions, demande, 0)"])
        source.extend(f' si choix_final = c{i} alors proposer "s{i}"' for i in r)
        source.extend([" sinon vérifier","fin"])
        fichier.write_text("\n".join(source),encoding="utf8")
        groupe=[(i,t) for i,t in tests if i in r]
        for debut in range(0,len(groupe),200):
            sous=groupe[debut:debut+200]
            with jeu.open("w",encoding="utf8",newline="") as f:
                w=csv.writer(f)
                w.writerow(["id","demande"])
                for i,(_,s) in enumerate(sous):
                    w.writerow([i,s])
            d=json.loads(subprocess.check_output([executable,"--json","simuler",fichier,jeu]))
            assert len(d["details"])==len(sous)
            for pos,(item,(attendu,_)) in enumerate(zip(d["details"],sous)):
                assert int(item["id"])==pos
                reponse=item["apres"].get("proposition")
                indicateurs["Relectures" if not reponse else "Justes" if reponse==f"s{attendu}" else "Erreurs"]+=1
    return indicateurs


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("archive",type=Path)
    p.add_argument("executable",type=Path)
    args=p.parse_args()
    assert subprocess.check_output([args.executable,"version"],text=True).strip()=="SiAlors 0.7.0"
    with args.archive.open("rb") as f:
        assert hashlib.file_digest(f,"sha256").hexdigest()==empreinte
    attendu=json.loads((racine/"docs/mesures/massive.json").read_text())["langues"]
    with tarfile.open(args.archive) as a, tempfile.TemporaryDirectory() as d:
        for nom in langues:
            r=verifier(a,nom,args.executable,Path(d))
            print(nom,r)
            assert all(v==attendu[nom]["Mesures"]["classique6"][k] for k,v in r.items())
