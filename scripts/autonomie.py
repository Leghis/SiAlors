"""Preuve d'auto-compilation et de propagation de la grammaire SIA2."""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
compilateur = ROOT / "bin/siac"
source = ROOT / "compilateur/independant.sialors"

def lancer(*args,entree=b"",rc=0):
    r = subprocess.run(args,input=entree,capture_output=True,env={"PATH":"/sans-outils","LC_ALL":"C"},timeout=45)
    if r.returncode!=rc:
        raise ValueError((args,r.returncode,r.stderr[:500]))
    return (r.stderr if rc else r.stdout).decode()

def signature(p):
    if sys.platform=="darwin":
        lancer("/usr/bin/codesign","--verify","--strict",p)
    return hashlib.sha256(p.read_bytes()).hexdigest()

with tempfile.TemporaryDirectory(prefix="autonomie-") as d:
    os.chdir(d)
    c1,c2,c3,c4,app=[Path(d)/n for n in ("C1","C2","C3","C4","app")]
    lancer(compilateur,"reconstruire",source,c1)
    lancer(c1,"reconstruire",source,c2)
    assert signature(compilateur)==signature(c1)==signature(c2)
    print("SIA2 · C0 = C1 = C2",signature(c2))
    assert lancer(c2,"instructions",source)==(ROOT/"compilateur/independant.sia").read_text()
    lancer(c2,"reconstruire",source,c2,rc=2)
    variante=Path("variante.sialors")
    variante.write_text(source.read_text().replace('si x = "afficher" alors','si x = "afficher" ou x = "montrer" alors'))
    lancer(c2,"reconstruire",variante,c3)
    lancer(c3,"reconstruire",variante,c4)
    assert signature(c3)==signature(c4)!=signature(c2)
    calcul=Path("calcul.sialors")
    calcul.write_text('programme calcul\n  # temoin-prive-de-qualification\n  montrer (7 + 4) * 3\nfin\n')
    lancer(c2,"compiler",calcul,app,rc=2)
    assert not app.exists()
    lancer(c4,"compiler",calcul,app)
    signature(app)
    assert b"temoin-prive-de-qualification" not in app.read_bytes()
    calcul.unlink()
    assert lancer(app)=="33\n"
    print("SIA2 · C3 = C4, nouveau mot reconnu uniquement après reconstruction, exécution sans source")
    calcul.write_text('utiliser fichiers\nprogramme lecture_test\n  afficher fichiers.lire("stock.csv")\nfin\n')
    e=lancer(c2,"compiler",calcul,"interdit",rc=2)
    assert "ligne 3" in e and not Path("interdit").exists(),e
    message=json.dumps({"jsonrpc":"2.0","method":"textDocument/didOpen","params":{"textDocument":{"uri":"file:///calcul.sialors","text":calcul.read_text()}}}).encode()
    flux=lancer(c2,"editeur",entree=f"Content-Length: {len(message)}\r\n\r\n".encode()+message)
    diag=json.loads(flux.split("\r\n\r\n",1)[1])["params"]["diagnostics"][0]
    assert diag["range"]["start"]["line"]==2 and diag["message"] in e
    calcul.write_text(calcul.read_text().replace("  afficher",'  requiert lecture "stock.csv"\n  afficher'))
    lancer(c2,"compiler",calcul,"lecture")
    Path("stock.csv").write_text("12")
    lancer("./lecture",rc=2)
    assert lancer("./lecture","--lire","stock.csv")=="12\n"
    Path("lien.sialors").symlink_to(calcul)
    lancer(c2,"compiler","lien.sialors","interdit",rc=2)
    print("Droits, refus d'écrasement, lien symbolique, diagnostic de l'éditeur vérifiés.")
    for nom,entrees,sorties in [
        ("froid",[1,2,8,9,24,25],[1,0,0,2,2,3]),
        ("attente",[31,32,79,80,127,128],[0,1,1,2,2,3]),
        ("equipes",[0,1,20,21,60,61],[0,1,1,2,2,4]),
        ("cartons",[0,11,12,13,23,24],[0,11,0,1,11,0]),
        ("thermostat",[0,19,20,80,81,500],[20,1,0,0,1,420]),
        ("report",[0,127,128,129,255,256],[0,0,0,1,127,128]),
        ("stock",[0,11,12,35,36,37],[48,37,24,1,0,0]),
        ("retards",[14,15,59,60,179,180],[0,1,1,2,2,3]),
        ("energie",[99,100,101,599,600,601],[1688,1700,1718,10682,10700,10725]),
        ("expeditions",[50,51,500,501,3000,3001],[290,291,740,742,5740,5743]),
    ]:
        sortie=Path(d)/nom
        lancer(c2,"compiler",ROOT/"banc/flux"/(nom+".sialors"),sortie)
        signature(sortie)
        f=Path("mesures.txt")
        f.write_text("".join(str(x)+"\n" for x in entrees)*100)
        lancer(sortie,rc=2)
        assert lancer(sortie,"--lire",f)=="".join(str(x)+"\n" for x in sorties)*100
        f.write_text(f.read_text()+"501g\n")
        assert "601" in lancer(sortie,"--lire",f,rc=2)
    print("Dix programmes de flux autonomes, seuils, permission et erreur tardive vérifiés.")
    achat=ROOT/"projets/achats/commande.sialors"
    lancer(c2,"compiler",achat,"achat")
    assert json.loads(lancer("./achat","quantite=10","prix=500"))["action"]=="vérifier"
    assert json.loads(lancer("./achat","quantite=10","prix=500","--autoriser","engagement"))["action"]=="proposer"
    lancer("./achat","quantite=10","prix=500","--autoriser","autre",rc=2)
    lancer("./achat","quantite=10","quantite=5","prix=500",rc=2)
    workflow=ROOT/"projets/controles/relais.sialors"
    lancer(c2,"compiler",workflow,"relais")
    assert json.loads(lancer("./relais","incident=ordinateur écran","heures=48","--trace"))["decision"]["action"]=="vérifier"
    assert json.loads(lancer("./relais","incident=logiciel application panne totale","heures=12"))["action"]=="proposer"
    print("Module de règle, capacité et deux agents vérifiés.")
