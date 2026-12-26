"""Exercices locaux sur des processus isolés et des bases temporaires."""
from pathlib import Path
import concurrent.futures as futures
import json
import os
import secrets
import socket
import sqlite3
import subprocess
import tempfile
import time
import urllib.error
import urllib.request

SI = Path(__file__).resolve().parents[1] / "bin/sialors"


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def moteur(action):
    if os.getenv("SIALORS_TEST_SIA2")=="1" and action in {"construire","lancer","executer","messages","verrouiller","verifier","tester"}:
        return SI.with_name("siac")
    return SI

def cli(*args, env=None, code=0, cwd=None):
    v = subprocess.run([moteur(args[0]), *args], text=True, capture_output=True, timeout=75, env=env, cwd=cwd)
    if v.returncode != code:
        raise ValueError((args, v.stderr, v.stdout[:200]))
    return v.stdout


def projet(d, modele, substitutions):
    dossier = d / modele
    cli("creer", dossier, modele)
    p = dossier / "principal.sialors"
    source = p.read_text()
    for a,b in substitutions.items():
        source = source.replace(a,b)
    p.write_text(source)
    cli("verrouiller", dossier)
    return dossier


def lancer(cmd, env, cwd=None):
    p = subprocess.Popen(cmd, env=env, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if "prêt" not in p.stdout.readline():
        p.kill()
        raise RuntimeError(p.communicate(timeout=5)[1])
    return p


def arreter(p):
    if p.poll() is None:
        p.terminate()
    try:
        stdout, stderr = p.communicate(timeout=10)
    except subprocess.TimeoutExpired:
        p.kill()
        p.wait()
        raise
    if p.returncode:
        raise ValueError((p.returncode, stderr))
    return stdout


def attendre(condition, secondes=35):
    fin=time.monotonic()+secondes
    while time.monotonic()<fin:
        v=condition()
        if v:
            return v
        time.sleep(.01)
    raise TimeoutError("critère de validation non atteint")


def confirmation(d):
    n=port()
    url=f"tcp://127.0.0.1:{n}"
    serveur=projet(d, "messagerie", {":9081":":"+str(n)})
    cle=secrets.token_hex(32)
    env={"SIALORS_CLE_RESEAU":cle,"PATH":"/sans-outils"}
    cmd=[moteur("lancer"),"lancer",serveur,"--ecouter",url,"--base","messages.db"]
    acquis={f"preuve-{i}":f'Colis «{i}»\t"fragile"' for i in range(64)}
    def envoyer(c,k,v):
        trame=f"{cle}\t{k}\t{v}".encode()
        c.sendall(len(trame).to_bytes(4,"big")+trame)
        def lire(n):
            x=bytearray()
            while len(x)<n:
                bloc=c.recv(n-len(x))
                assert bloc
                x+=bloc
            return x
        taille=int.from_bytes(lire(4),"big")
        assert 0<taille<256
        return lire(taille).decode()
    proc=lancer(cmd,env)
    try:
        with socket.create_connection(("127.0.0.1",n),timeout=5) as c:
            for k,v in acquis.items():
                assert envoyer(c,k,v)=="OK "+k
            proc.kill()
            proc.wait(timeout=8)
    finally:
        if proc.poll() is None:arreter(proc)
    def verifier():
        db=serveur/"messages.db"
        conn=sqlite3.connect("file:"+str(db)+"?mode=ro",uri=True,timeout=3)
        try:
            assert conn.execute("PRAGMA integrity_check").fetchall()==[("ok",)]
            lignes=conn.execute("select cle,corps,resultat,etat,essais from sa_messages").fetchall()
            assert len(lignes)==len(acquis)
            assert {k:json.loads(v) for k,v,*_ in lignes}==acquis
            assert all(r==acquis[k] and etat=="livré" and essais==1 for k,v,r,etat,essais in lignes)
        finally:conn.close()
    verifier()
    proc=lancer(cmd,env)
    try:
        with socket.create_connection(("127.0.0.1",n),timeout=5) as c:
            for k,v in acquis.items():
                assert envoyer(c,k,v)=="OK "+k
                assert envoyer(c,k,v+"!")=="CONFLIT"
    finally:arreter(proc)
    verifier()
    print("64 confirmations, arrêt forcé, intégrité SQLite, 64 rejeux et 64 conflits vérifiés.",flush=True)


def messagerie(d):
    n=port()
    url="tcp://127.0.0.1:"+str(n)
    substitutions={":9081":":"+str(n)}
    serveur=projet(d, "messagerie", substitutions)
    client=projet(d, "client", substitutions)
    env={"SIALORS_CLE_RESEAU":secrets.token_hex(32),"PATH":"/sans-outils"}
    cmd=[moteur("lancer"),"lancer",serveur,"--ecouter",url,"--base","messages.db"]
    envoi=["executer",client,"--connecter",url,"--cle-reseau",url]
    cli("lancer",serveur,"--base","messages.db",env=env,code=2)
    cli("executer",client,env=env,code=2)
    db=serveur/"messages.db"
    def quantite(filtre=""):
        with sqlite3.connect("file:"+str(db)+"?mode=ro",uri=True,timeout=3) as connexion:
            return connexion.execute("select count(*) from sa_messages "+filtre).fetchone()[0]
    proc=lancer(cmd,env)
    try:
        # Une trame annoncée puis tronquée ne vaut jamais une acceptation.
        with socket.create_connection(("127.0.0.1",n)) as c:
            c.sendall((5000).to_bytes(4,"big")+b"x")
        with socket.create_connection(("127.0.0.1",n)) as c:
            c.sendall((2**32-1).to_bytes(4,"big"))
        assert quantite()==0
        debut=subprocess.Popen([moteur("executer"),*envoi],env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
        try:
            premier=attendre(lambda:quantite()>=1250)
            proc.kill()
            proc.wait(timeout=8)
            assert debut.wait(timeout=15)!=0
            acquis=quantite()
            assert premier and 0<acquis<10000
        finally:
            if debut.poll() is None:
                debut.kill()
                debut.wait()
    finally:
        if proc.poll() is None:
            arreter(proc)
    proc=lancer(cmd,env)
    try:
        debut=time.monotonic()
        assert cli(*envoi,env=env).strip()=="10000"
        attendre(lambda:quantite("where etat='livré'")==10000)
        duree=time.monotonic()-debut
        assert quantite()==10000
    finally:
        arreter(proc)
    lignes=cli("messages",serveur,"messages","--base","messages.db").splitlines()
    assert len(lignes)==10000
    memoire={}
    for s in lignes:
        m=json.loads(s)
        assert m["etat"]=="livré" and m["cle"] not in memoire
        memoire[m["cle"]]=m["resultat"]
    assert memoire=={f"lot-{k}":f"Colis {k}" for k in range(10000)}
    print(f"100 connexions, arrêt forcé à {acquis} enregistrements, puis 10 000 clés et contenus rapprochés, aucun doublon. Reprise {duree:.3f} s.", flush=True)


def boutique(d):
    n=port()
    url=f"http://127.0.0.1:{n}"
    dossier=projet(d,"boutique",{":9080":":"+str(n)})
    tokens=[secrets.token_hex(32) for _ in range(3)]
    env={"SIALORS_COMPTES":json.dumps([dict(nom=nom,role=role,jeton=token) for (nom,role),token in zip([("lea","vente"),("tom","vente"),("luc","visite")],tokens)]),"PATH":"/sans-outils"}
    exe=d/"app"
    cli("construire",dossier,exe,env=env)
    cmd=[exe,"--ecouter",url,"--base","boutique.db"]
    def appel(path,utilisateur=None,data=None,cle="essai",origin=None):
        headers={}
        if utilisateur is not None:headers["Authorization"]="Bearer "+tokens[utilisateur]
        if data is not None:
            headers["Content-Type"]="application/json"
            headers["Idempotency-Key"]=cle
            data=data.encode() if isinstance(data,str) else json.dumps(data).encode()
        if origin:headers["Origin"]=origin
        try:
            with urllib.request.urlopen(urllib.request.Request(url+path,data=data,headers=headers),timeout=6) as r:
                assert r.headers["X-Request-Id"]
                return r.status,json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code,{}
    proc=lancer(cmd,env,d)
    try:
        assert "/reservations" in appel("/_contrat")[1]["paths"]
        for path in ["/","/_ui/app.js","/_contrat","/_ui/langage.bin"]:
            with urllib.request.urlopen(url+path,timeout=5) as r:
                raw=r.read()
                assert not any(t.encode() in raw for t in tokens)
        post="/reservations"
        entree={"reference":"A","quantite":1}
        assert appel(post,None,entree)[0]==403
        assert appel(post,2,entree)[0]==403
        assert appel(post,0,entree,origin="https://example.org")[0]==403
        for incorrect in [dict(entree,prix_centimes=0),dict(entree,quantite=True),'{"reference":"A","quantite":1,"quantite":2}',dict(entree,quantite=2.5)]:
            assert appel(post,0,incorrect)[0]==400
        with futures.ThreadPoolExecutor(2) as pool:
            res=list(pool.map(lambda k:appel(post,k,entree),[0,1]))
        assert sorted(v[0] for v in res)==[200,409],res
        gagnant=next(i for i,v in enumerate(res) if v[0]==200)
        assert appel(post,gagnant,entree)==res[gagnant]
        assert appel(post,gagnant,dict(entree,reference="B"))[0]==409
        assert appel("/commandes",1-gagnant)==(200,[])
        assert appel("/commandes",gagnant)==(200,[res[gagnant][1]])
        assert appel("/articles")[1][0]["disponible"]==0
        with sqlite3.connect("file:"+str(d/"boutique.db")+"?mode=ro",uri=True) as conn:
            attendre(lambda:conn.execute("select count(*) from sa_messages where etat='livré'").fetchone()[0]==1)
    finally:
        sorties=arreter(proc)
        assert not any(t in sorties for t in tokens)
    copie=d/"restauration"
    copie.mkdir()
    (d/"principal.sialors").write_text((dossier/"principal.sialors").read_text())
    cli("sauvegarder",d,copie/"boutique.db","--base","boutique.db")
    proc=lancer(cmd,env,copie)
    try:
        assert appel(post,gagnant,entree)==res[gagnant]
        assert appel("/commandes",gagnant)==(200,[res[gagnant][1]])
        assert appel("/articles")[1][0]["disponible"]==0
    finally:arreter(proc)
    with sqlite3.connect(copie/"boutique.db") as conn:
        assert conn.execute("select etat from sa_messages").fetchall()==[("livré",)]
    print("Boutique autonome, une seule réservation et une émission, refus, données privées, reprise et restauration OK",flush=True)


if __name__=="__main__":
    with tempfile.TemporaryDirectory() as tmp:
        boutique(Path(tmp))
        confirmation(Path(tmp))
    with tempfile.TemporaryDirectory() as tmp:
        messagerie(Path(tmp))
