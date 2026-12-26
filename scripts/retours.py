"""Application multi-fichier fermée, essais réels HTTP locaux, données fictives."""
from pathlib import Path
from tempfile import TemporaryDirectory
from decimal import Decimal
import json
import secrets
import shutil
import subprocess
import urllib.error
import urllib.request
from services import arreter, lancer, port

racine=Path(__file__).resolve().parents[1]
dossier=racine/"projets/services/retours"
siac=racine/"bin/siac"

def verifier():
    with TemporaryDirectory(prefix="retours-v2-") as td:
        base=Path(td)
        src=base/"sources"
        app=base/"seul"
        app.mkdir()
        src.mkdir()
        ecoute=port()
        url=f"http://127.0.0.1:{ecoute}"
        for fichier in ("principal.sialors","garantie.sialors"):
            (src/fichier).write_text((dossier/fichier).read_text().replace(":9086",":"+str(ecoute)))
        env={"PATH":"/sans-outils"}
        def cli(*args,code=0):
            r=subprocess.run([siac,*args],text=True,cwd=base,capture_output=True,env=env,timeout=60)
            assert r.returncode==code,(args,r.stderr[:300])
            return r.stdout if code==0 else r.stderr
        cli("verrouiller",src)
        cli("tester",src)
        exe=app/"retours"
        cli("compiler",src,exe)
        regle=src/"garantie.sialors"
        regle.write_text(regle.read_text().replace('Hors délai','Hors délai.'))
        cli("compiler",src,app/"refuse",code=2)
        assert not (app/"refuse").exists()
        shutil.rmtree(src)
        assert list(app.iterdir())==[exe]
        commande=[exe,"--ecouter",url,"--base","retours.db"]
        jeton=secrets.token_hex(32)
        def ouvrir(role):
            contexte=dict(env,SIALORS_COMPTES=json.dumps([{"nom":"exemple","role":role,"jeton":jeton}]))
            return lancer(commande,contexte,app)
        def requete(m,chemin,statut,contenu=None):
            entetes={"Authorization":"Bearer "+jeton}
            if contenu is not None:
                entetes.update({"Content-Type":"application/json","Idempotency-Key":"demande-1"})
            req=urllib.request.Request(url+chemin,data=contenu,headers=entetes,method=m)
            try:
                with urllib.request.urlopen(req,timeout=5) as r:
                    assert r.status==statut
                    return json.loads(r.read(),parse_float=Decimal)
            except urllib.error.HTTPError as e:
                assert e.code==statut,(chemin,e.code,statut)
        demande=b'{"code":"R1","montant":100.000001,"jours":30}'
        srv=ouvrir("gestion")
        try:
            assert "/retours/{code}" in requete("GET","/_contrat",200)["paths"]
            recu=requete("POST","/retours",200,demande)
            assert recu["action"]=="vérifier" and recu["ligne"]==5 and recu["montant"]==Decimal("100.000001")
            assert len(recu["empreinte"])==64
            assert requete("PATCH","/retours/R1",200,b'{"note":"Relire"}')["note"]=="Relire"
            requete("POST","/retours",409,demande.replace(b"100.000001",b"90"))
        finally:
            arreter(srv)
        srv=ouvrir("lecture")
        try:
            requete("POST","/retours",403,demande)
        finally:
            arreter(srv)
        srv=ouvrir("gestion")
        try:
            assert requete("POST","/retours",200,demande)==recu
            assert requete("GET","/retours/R1",200)["note"]=="Relire"
            assert requete("GET","/total",200)==1
        finally:
            arreter(srv)
        print("Règle verrouillée, service autonome, refus après révocation, reprise unique et précision au millionième vérifiés.")
if __name__=="__main__":
    verifier()
