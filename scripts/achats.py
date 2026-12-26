"""L’agent de réassort ne peut préparer qu’un événement local."""
from services import cli, projet, port, lancer, arreter, SI
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
import json, secrets, urllib.request, urllib.error, sqlite3

with TemporaryDirectory() as tmp:
    parent=Path(tmp)
    n=port()
    url=f"http://127.0.0.1:{n}"
    d=projet(parent,"achats",{":9085":":"+str(n)})
    exe=parent/"magasin"
    cli("construire",d,exe)
    commande=[exe,"--ecouter",url,"--base","achats.db"]
    comptes=[dict(nom="agent"+str(j),role=r,jeton=secrets.token_hex(32)) for j,r in enumerate(["acheteur","responsable","controle","gestion","acheteur"])]
    def demarrer():
        return lancer(commande,dict(PATH="/sans-outils",SIALORS_COMPTES=json.dumps(comptes)),d)
    def api(route,qui=None,data=None,code=200,cle=None):
        h={}
        if qui is not None:h["Authorization"]="Bearer "+comptes[qui]["jeton"]
        if data is not None:
            h["Content-Type"]="application/json"
            h["Idempotency-Key"]=cle or secrets.token_hex(16)
        req=urllib.request.Request(url+route,headers=h,data=json.dumps(data).encode() if data is not None else None)
        try:
            with urllib.request.urlopen(req,timeout=5) as rep:r=rep.status;obj=json.load(rep)
        except urllib.error.HTTPError as ex:r=ex.code;obj=ex.read()[:120]
        assert code==r,(r,route,obj)
        return obj
    def soumettre(nom,quantite=5):
        r=api("/projets",0,dict(code=nom,reserve=quantite))
        assert r["fournisseur"]=="Chêne" and r["montant"]==(8+quantite)*20000
        return {"code":nom,"empreinte":r["empreinte"]}
    def reglage(**kw):
        s=dict(stock=12,fournisseur="Chêne",prix=20000,jours=3,plafond=300000,ouvert=True)
        s.update(kw)
        api("/situation",3,s)
    proc=demarrer()
    try:
        a,b=api("/simulation")
        assert (a["prevision"],a["quantite"],a["montant"],b["quantite"],b["montant"])==(20,8,160000,13,260000),(a,b)
        print("Simulations 0 et 5 unités de réserve · 1600 et 2600 euros",flush=True)
        api("/projets",1,dict(code="x",reserve=0),403)
        api("/controles",2,soumettre("incomplet"),409)
        for j,x in enumerate([{"prix":20100},{"fournisseur":"Autre"},{"stock":0},{"ouvert":False},{"jours":8},{"plafond":120000}]):
            z=soumettre("avant"+str(j))
            api("/accords",1,z)
            api("/controles",2,z)
            reglage(**x)
            api("/engagements",0,z,409)
            if j>=3:api("/projets",0,dict(code="refus",reserve=5),409)
            reglage()
            api("/engagements",0,z,409)
        z=soumettre("revoque")
        api("/accords",1,z);api("/controles",2,z)
        arreter(proc)
        comptes[1]["role"]="visite"
        proc=demarrer()
        api("/engagements",0,z,409)
        arreter(proc)
        comptes[1].update(role="responsable",jeton=secrets.token_hex(32))
        proc=demarrer()
        api("/engagements",0,z,409)
        z=soumettre("ordinaire",0)
        api("/accords",1,z)
        reglage(stock=100)
        api("/projets",0,dict(code="suffisant",reserve=0),409)
        reglage()
        with sqlite3.connect(d/"achats.db") as c:assert c.execute("select count(*) from sa_messages").fetchone()==(0,)
        z=soumettre("double")
        assert api("/dossiers",4)==[]
        api("/accords",1,dict(z,empreinte="factice"),409)
        api("/accords",1,z)
        api("/engagements",0,z,409)
        api("/controles",2,z)
        api("/engagements",4,z,409)
        arreter(proc)
        proc=demarrer()
        with ThreadPoolExecutor(2) as pool:
            achats=list(pool.map(lambda _:api("/engagements",0,z,cle="init"),range(2)))
        assert achats[0]==achats[1] and achats[0]["execute"]
        api("/engagements",0,z,409)
        reglage()
        z=soumettre("accord-simple",0)
        api("/accords",1,z)
        assert api("/engagements",0,z)["execute"]
    finally:
        arreter(proc)
    with sqlite3.connect(d/"achats.db") as c:
        assert c.execute("SELECT count(*),count(distinct cle) FROM sa_messages").fetchone()==(2,2)
    print("Prix, destinataire, rupture, révision, délai, budget, rôle révoqué, isolement, redémarrage, un et deux accords et doublon vérifiés.")
