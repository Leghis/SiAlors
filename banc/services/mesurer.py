"""Comparer des applications locales. Les témoins de dépôt font un INSERT par accusé."""
from pathlib import Path
import json
import os
import secrets
import socket
import sqlite3
import statistics
import subprocess
import sys
import tempfile
import time

racine=Path(__file__).resolve().parents[2]
ici=Path(__file__).resolve().parent
banc=racine/"bin/mesurer-services"
si=racine/"bin/sialors"
langages=["SiAlors","Go","JavaScript","Python"]


def rss(proc):
    return int(subprocess.check_output(["ps","-p",str(proc.pid),"-o","rss="]))


def run(path,lang,mode):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port=str(sock.getsockname()[1])
    addr="127.0.0.1:"+port
    env={**os.environ,"GOMAXPROCS":"1","SIALORS_CLE_RESEAU":secrets.token_hex(16),"NODE_NO_WARNINGS":"1"}
    rejeu=mode=="rejeu"
    rafales=mode=="rafales"
    if rejeu or rafales:mode="file"
    args={"GoMultiple":[banc,"serveur",addr,mode,"multiple"],"GoLots":[banc,"serveur",addr,mode,"groupe"],"Go":[banc,"serveur",addr,mode],"JavaScript":["node",ici/"temoin.mjs",port,mode],"Python":[sys.executable,ici/"temoin.py",port,mode]}
    if rejeu and lang=="GoMultiple":args[lang][-1]="rejeu"
    if lang in ("SiAlors","SIA2"):
        modele="messagerie" if mode=="file" else "echo"
        s=(racine/"projets/services"/modele/"principal.sialors").read_text()
        lignes=[l for l in s.splitlines() if not l.strip().startswith("écouter") or "écouter tcp" in l]
        (path/"principal.sialors").write_text("\n".join(lignes).replace("127.0.0.1:9081",addr).replace("127.0.0.1:9082",addr))
        args[lang]=[si if lang=="SiAlors" else si.with_name("siac"),"lancer",".","--ecouter","tcp://"+addr]
        if mode=="file":
            args[lang]+=["--base","messages.db"]
    proc=subprocess.Popen(args[lang],cwd=path,env=env,stdout=subprocess.PIPE,text=True)
    try:
        if "prêt" not in proc.stdout.readline():
            raise RuntimeError("démarrage refusé")
        if rejeu:
            subprocess.run([banc,"client",addr,"file"],env=env,stdout=subprocess.DEVNULL,timeout=90,check=True)
        mem=[rss(proc)]
        client=subprocess.Popen([banc,"client",addr,"rejeu" if rejeu else "rafales" if rafales else mode],stdout=subprocess.PIPE,env=env)
        limite=time.monotonic()+90
        while True:
            try:
                sortie=client.communicate(timeout=.05)[0]
                break
            except subprocess.TimeoutExpired:
                mem.append(rss(proc))
                if time.monotonic()>limite:
                    client.kill()
                    client.wait()
                    raise TimeoutError("client")
        if client.returncode!=0:
            raise RuntimeError("réponses en échec")
        duree,ns=json.loads(sortie)
        mem.append(rss(proc))
        if mode=="file":
            natif=lang in ("SiAlors","SIA2")
            fichier=path/("messages.db" if natif else "essai.db")
            with sqlite3.connect("file:"+str(fichier)+"?mode=ro",uri=True) as conn:
                donnees=conn.execute("SELECT cle,corps FROM "+("sa_messages" if natif else "messages")).fetchall()
                assert len(donnees)==10000
                for cle,valeur in donnees:
                    if natif:valeur=json.loads(valeur)
                    assert valeur==cle+"x"*14
                if natif:
                    while conn.execute("SELECT count(*) FROM sa_messages WHERE etat='livré'").fetchone()[0]!=10000:
                        if time.monotonic()>limite:raise TimeoutError("file")
                        time.sleep(.01)
                    lignes=conn.execute("SELECT cle,resultat,essais FROM sa_messages").fetchall()
                    assert len(lignes)==10000 and all(r==k+"x"*14 and n==1 for k,r,n in lignes)
        time.sleep(.15)
        repos=rss(proc)
    finally:
        proc.terminate()
        proc.wait(timeout=10)
    assert len(ns)==10000 and min(ns)>0
    s=sorted(ns)
    bilan={"conflits":1000 if rejeu else 0,"dureeNs":duree,"debit":round(1e13/duree),"p50Ns":statistics.median(ns),"p95Ns":s[9499],"p99Ns":s[9899],
            "rssDepartKio":mem[0],"rssObserveKio":max(mem),"rssReposKio":repos,"verifies":len(ns)}
    if rafales:
        bilan["latences"]=ns
        bilan["phases"]=[]
        i=0
        for clients,tours in ((1,40),(8,40),(32,40),(100,80),(8,40),(1,40)):
            n=clients*tours
            v=sorted(ns[i:i+n])
            bilan["phases"].append(dict(clients=clients,demandes=n,p50Ns=statistics.median(v),p95Ns=v[(95*n-1)//100],p99Ns=v[(99*n-1)//100]))
            i+=n
        assert i==len(ns)
    return bilan


def mesurer():
    data={"version":subprocess.check_output([si,"version"],text=True).strip(),"connexions":100,"octets":64,"demandes":10000,"cas":{}}
    for mode in ("echo","file"):
        ordre=langages+(["GoLots"] if mode=="file" else [])
        res={l:[] for l in ordre}
        for i in range(4):
            for l in ordre[i:]+ordre[:i]:
                with tempfile.TemporaryDirectory() as d:
                    r=run(Path(d),l,mode)
                    res[l].append(r)
                    print(mode,l,r["debit"],r["p95Ns"],flush=True)
        data["cas"][mode]=res
    (racine/"docs/mesures/services.json").write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")


if __name__=="__main__":
    mesurer()
