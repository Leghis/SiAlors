"""Migration de 0.9.0, 1.0.0, 1.0.1-rc.1, 1.0.1-rc.2, 1.0.1-rc.3, 1.0.1-rc.4, 1.0.1-rc.5, 1.0.1-rc.6, 1.0.1-rc.7, 1.0.1-rc.8, 2.0.0-dev.1, 2.0.0-dev.2, 2.0.0-dev.3, 2.0.0-dev.4, 2.0.0-dev.5, 2.0.0-dev.6, 2.0.0-dev.7 ou 2.0.0-dev.8 sur des données synthétiques dans un dossier privé."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, os, secrets, shutil, sqlite3, subprocess, sys, urllib.request
from services import arreter, lancer, port, attendre

root=Path(__file__).resolve().parents[1]
with TemporaryDirectory() as tmp:
    d=Path(tmp)
    ancien=d/"ancien"
    (ancien/"bin").mkdir(parents=True)
    shutil.copy2(Path(sys.argv[1]).resolve(),ancien/"bin/sialors")
    version=subprocess.check_output([ancien/"bin/sialors","version"],text=True).strip()
    assert version in ("SiAlors 0.9.0","SiAlors 1.0.0","SiAlors 1.0.1-rc.1","SiAlors 1.0.1-rc.2","SiAlors 1.0.1-rc.3","SiAlors 1.0.1-rc.4","SiAlors 1.0.1-rc.5","SiAlors 1.0.1-rc.6","SiAlors 1.0.1-rc.7","SiAlors 1.0.1-rc.8","SiAlors 2.0.0-dev.1","SiAlors 2.0.0-dev.2","SiAlors 2.0.0-dev.3","SiAlors 2.0.0-dev.4","SiAlors 2.0.0-dev.5","SiAlors 2.0.0-dev.6","SiAlors 2.0.0-dev.7","SiAlors 2.0.0-dev.8")
    if version!="SiAlors 0.9.0":
        shutil.copy2(Path(sys.argv[2]).resolve(),ancien/"bin/siac")
    dest=d/"installation"
    si=dest/"courant/sialors"
    activer=[root/"scripts/activer.sh"]
    def installer(src):
        subprocess.run([*activer,src,dest],check=True,timeout=15)
    def cli(*args,env=None,rc=0):
        r=subprocess.run([si,*args],text=True,capture_output=True,env=env,timeout=12,cwd=root)
        assert r.returncode==rc,(r.returncode,r.stderr[:100])
        return r.stdout
    installer(ancien)
    assert cli("version").strip()==version
    etat=d/"workflow"
    etat.mkdir(mode=0o700)
    env=dict(PATH="/sans-kit",SIALORS_CLE_FLUX=secrets.token_hex(40),SIALORS_RELECTEUR="lea",SIALORS_CAPACITE="escalade")
    def workflow(op,rc=0,ident="A1",config=env,heures="30"):
        sortie=cli("--json","workflow",op,"exemples/recours/regle.sialors",etat,ident,"v1","auteur","message=montant du paiement","heures="+heures,env=config,rc=rc)
        if not rc:return json.loads(sortie)
    assert workflow("lancer")["etat"]=="en attente"
    workflow("lancer",ident="A2")
    workflow("valider",ident="A2")
    boutique=d/"boutique"
    n=port()
    url=f"http://127.0.0.1:{n}"
    cli("creer",boutique,"boutique")
    source=boutique/"principal.sialors"
    source.write_text(source.read_text().replace(":9080",":"+str(n)))
    cli("verrouiller",boutique)
    token=secrets.token_hex(32)
    comptes=json.dumps([dict(role="vente",nom="lea",jeton=token)])
    def serveur(dossier):
        return lancer([si,"lancer",dossier,"--ecouter",url,"--base","boutique.db"],dict(PATH="/aucun-sdk",SIALORS_COMPTES=comptes),dossier)
    def api(route,post=False):
        req=urllib.request.Request(url+route,data=b'{"reference":"A","quantite":1}' if post else None,
             headers={"Content-Type":"application/json","Authorization":"Bearer "+token,"Idempotency-Key":"essaiversions"})
        with urllib.request.urlopen(req,timeout=4) as r:return json.load(r)
    proc=serveur(boutique)
    try:
        recu=api("/reservations",True)
        with sqlite3.connect("file:"+str(boutique/"boutique.db")+"?mode=ro",uri=True) as conn:
            attendre(lambda:conn.execute("select count(*) from sa_messages where etat='livré'").fetchone()==(1,))
    finally:arreter(proc)
    copie=d/"retour"
    shutil.copytree(boutique,copie,ignore=shutil.ignore_patterns("*.db*"))
    cli("sauvegarder",boutique,copie/"boutique.db","--base","boutique.db")
    debut=si.resolve()
    # Paquet incomplet, puis interruption après la copie du premier exécutable.
    manque=d/"incomplet"
    (manque/"bin").mkdir(parents=True)
    shutil.copy2(root/"bin/sialors",manque/"bin/sialors")
    assert subprocess.run([*activer,manque,dest],timeout=8,capture_output=True).returncode!=0
    assert si.resolve()==debut
    envtest=d/"interruption.sh"
    envtest.write_text(activer[0].read_text().replace('cmp "$f" "$stage/$nom"','kill -TERM $$'))
    assert subprocess.run(["/bin/sh",envtest,root,dest],timeout=8,capture_output=True).returncode!=0
    assert si.resolve()==debut and cli("version").strip()==version
    installer(root)
    assert cli("version").strip()=="SiAlors 2.0.0-dev.9"
    workflow("valider",2)
    workflow("migrer",2,ident="A2")
    workflow("migrer",2,config=dict(env,SIALORS_RELECTEUR="auteur"))
    workflow("migrer",2,heures="31")
    assert workflow("migrer")["etat"]=="en attente"
    workflow("migrer",2)
    workflow("reprendre",2)
    assert workflow("valider")["etat"]=="validé"
    assert workflow("reprendre")["nouveau"]
    workflow("reprendre",2)
    def controle(dossier):
        proc=serveur(dossier)
        try:
            assert api("/reservations",True)==recu
            assert api("/commandes")==[recu]
            assert api("/articles")[0]["disponible"]==0
        finally:arreter(proc)
        with sqlite3.connect(dossier/"boutique.db") as c:
            assert c.execute("select count(*) from sa_messages").fetchone()==(1,)
    controle(boutique)
    installer(ancien)
    workflow("valider",2)
    controle(copie)
    print(f"Installation interrompue, état {version}, reprise unique, restauration SQLite et retour vérifiés.")
