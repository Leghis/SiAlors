"""Contrôle métier synthétique. Exécute exactement le même CSV dans les deux modes."""
import csv
import json
from pathlib import Path
import subprocess
import tempfile
import sys

racine = Path(__file__).resolve().parents[1]
dossier = racine / "projets/assistance"
source = (dossier / "tri.sialors").read_text(encoding="utf8")
with (dossier / "controle.csv").open(encoding="utf8") as f:
    cas = list(csv.DictReader(f))
assert len(cas)==36 and len({c['message'] for c in cas})==36
resultats={}
with tempfile.TemporaryDirectory() as tmp:
    programme=Path(tmp)/"essai.sialors"
    jeu=Path(tmp)/"demandes.csv"
    with jeu.open("w", encoding="utf8",newline="") as f:
        w=csv.writer(f)
        w.writerow(["id","message"])
        for i,c in enumerate(cas):
            w.writerow([i,c["message"]])
    for mode,txt in [("classique",source.replace("demande enrichi","demande")),("enrichi",source)]:
        programme.write_text(txt,encoding="utf8")
        b=json.loads(subprocess.check_output([racine/"bin/sialors","--json","simuler",programme,jeu]))
        assert b["total"]==len(cas) and len(b["details"])==len(cas)
        lignes=[]
        for i,(a,c) in enumerate(zip(b["details"],cas)):
            assert int(a["id"])==i
            choix=a["apres"].get("proposition","inconnu")
            lignes.append(dict(c,choix=choix))
        justes=sum(r['choix']!='inconnu' and r['choix']==r['attendu'] for r in lignes)
        relire=sum(r['choix']=='inconnu' for r in lignes)
        erreurs=len(cas)-justes-relire
        resultats[mode]=dict(justes=justes,relire=relire,erreurs=erreurs,details=lignes)
        print(mode,justes,erreurs,relire)
chemin=racine/"docs/mesures/assistance.json"
s=json.dumps(resultats,ensure_ascii=False,indent=2)+"\n"
if sys.argv[1:]==["--ecrire"]:
    chemin.write_text(s,encoding="utf8")
else:
    assert s==chemin.read_text(encoding="utf8")
