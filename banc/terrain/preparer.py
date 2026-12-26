"""Lecture locale des deux jeux UCI. Ne conserve aucun code produit ni identifiant de client."""
import csv
import datetime as dt
import hashlib
import io
import json
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

repertoire = Path(sys.argv[1])
sortie = Path(sys.argv[2])
sortie.mkdir(mode=0o700, exist_ok=False)
bilan = {}

def donnees(f, empreinte):
    data = (repertoire / f).read_bytes()
    if hashlib.sha256(data).hexdigest() != empreinte:
        raise ValueError("La copie du jeu de données a changé")
    return ZipFile(io.BytesIO(data))

def sms():
    with donnees("sms.zip","1587ea43e58e82b14ff1f5425c88e17f8496bfcdb67a583dbff9eefaf9963ce3") as z:
        lignes = z.read("SMSSpamCollection").decode("utf8").split("\n")
    groupes = [[], [], []]
    vus = {}
    total = 0
    for ligne in lignes:
        if not ligne.strip():
            continue
        total += 1
        classe, brut = ligne.split("\t",1)
        assert classe in ("ham", "spam")
        texte = " ".join("".join(" " if unicodedata.category(c).startswith("C") else c for c in brut).split())
        normal = unicodedata.normalize("NFKC",texte).casefold()
        cle = re.sub(r"[^\w]+"," ", normal).strip()
        if not cle or len(texte.encode())>1024 or len(re.findall(r"\w+",texte))>128 or not any(t.isalnum() for t in texte):
            continue
        if cle in vus:
            if vus[cle][0]!=classe: vus[cle]=("", "")
            continue
        vus[cle]=(classe,texte)
    for cle, paire in vus.items():
        if not paire[0]:continue
        famille = re.sub(r"\d+","0",cle)
        n = int(hashlib.sha256(famille.encode()).hexdigest(),16)%100
        groupes[0 if n<70 else 1 if n<85 else 2].append(paire)
    for nom,liste in zip(["train","dev","test"],groupes):
        with (sortie/(nom+".csv")).open("w",newline="",encoding="utf8") as f:
            e=csv.writer(f)
            e.writerow(["classe","phrase"])
            e.writerows(liste)
    bilan["sms"]={"bruts":total,"train":len(groupes[0]),"dev":len(groupes[1]),"test":len(groupes[2])}

def ventes():
    with donnees("retail.zip","f5385cbb54bbebf7196389109c6b0621faab0c304e3702548165e71c84aede8b") as z:
        x=io.BytesIO(z.read("Online Retail.xlsx"))
    jours=defaultdict(lambda:[0]*364)
    debut=(dt.date(2010,12,6)-dt.date(1899,12,30)).days
    lignes=admis=0
    with ZipFile(x) as z:
        chaines=["".join(v.itertext()) for v in ET.fromstring(z.read("xl/sharedStrings.xml"))]
        with z.open("xl/worksheets/sheet1.xml") as f:
            for _,row in ET.iterparse(f,events=["end"]):
                if not row.tag.endswith("}row"):continue
                if row.attrib["r"]=="1":continue
                lignes+=1
                valeurs={}
                for cell in row:
                    col=cell.attrib["r"][0]
                    if col not in "ABDEF" or not len(cell):continue
                    s=cell[0].text
                    valeurs[col]=chaines[int(s)] if cell.get("t")=="s" else s
                row.clear()
                if not all(k in valeurs for k in "ABDEF") or valeurs["A"].upper().startswith("C"):continue
                i=int(float(valeurs["E"]))-debut
                q=int(valeurs["D"])
                if 0<=i<364 and q>0 and float(valeurs["F"])>0:
                    jours[valeurs["B"]][i]+=q
                    admis+=1
    assert lignes==541909
    def activite(x):
        return sum(any(x[n:n+7]) for n in range(0,168,7))
    eligibles=[k for k,v in jours.items() if activite(v)>=12]
    retenus=sorted(eligibles,key=lambda k:(-activite(jours[k]),-sum(jours[k][:168]),k))[:100]
    for nom,semaines in [("dev",40),("test",52)]:
        (sortie/("ventes-"+nom+".json")).write_text(json.dumps([jours[k][:semaines*7] for k in retenus]))
    bilan["ventes"]={"brutes":lignes,"admissibles":admis,"eligibles":len(eligibles),"produits":len(retenus)}

sms()
ventes()
(sortie/"provenance.json").write_text(json.dumps(bilan,indent=2))
print(bilan)
