"""Refaire la grille de validation française sans modifier le modèle distribué."""
from pathlib import Path
from tempfile import TemporaryDirectory
from massive import empreinte, nettoyer, racine
import hashlib, json, os, subprocess, sys, tarfile

archive = Path(sys.argv[1])
with archive.open("rb") as flux:
    if hashlib.file_digest(flux,"sha256").hexdigest() != empreinte:
        raise ValueError("Archive MASSIVE 1.0 attendue")
with tarfile.open(archive) as fichier:
    jeu = sorted((json.loads(l) for l in fichier.extractfile("1.0/data/fr-FR.jsonl")), key=lambda v:int(v["id"]))
lignes = [v["partition"]+"\t"+v["intent"]+"\t"+nettoyer(v["utt"])+"\n"
          for v in jeu if v["partition"] in ("train","dev") and any(c.isalnum() for c in nettoyer(v["utt"]))]
assert len(lignes)==11514+2033
source = (racine/"classement/modele.go").read_text()
for avant, apres in [
    ("package classement","package main"),
    ('f("W"+mot, 9)','f("W"+mot, motPoids)'),
    ('f("B"+precedent+" "+mot, 8)','f("B"+precedent+" "+mot, pairePoids)'),
    ("math.Sqrt(1+math.Log(float64(len(exemples)+1)/float64(s.documents+1)))",
     "math.Pow(1+math.Log(float64(len(exemples)+1)/float64(s.documents+1)),idf)"),
    ("const tours = 8",""),
]:
    assert source.count(avant)==1
    source=source.replace(avant,apres)
with TemporaryDirectory() as f:
    d=Path(f)
    (d/"dev").write_text("".join(lignes))
    (d/"modele.go").write_text(source)
    (d/"grille.go").write_bytes((racine/"banc/qualite/testdata/reglages.go").read_bytes())
    r=subprocess.check_output(["go","run","modele.go","grille.go"],cwd=d,env=dict(os.environ,GOMAXPROCS="1"))
assert len(r.splitlines())==72
Path(sys.argv[2]).write_bytes(r)
