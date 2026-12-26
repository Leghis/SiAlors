"""Essai bout en bout, sans service externe ni secret enregistré."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import secrets
import signal
import subprocess
import tempfile
import threading
import urllib.error
import urllib.request

racine = Path(__file__).resolve().parents[1]
cli = str(racine / "bin/sialors")
programme = str(racine / "exemples/tri/regle.sialors")
secret = secrets.token_urlsafe(40)
cle_relais = secrets.token_urlsafe(40)
receptions = []
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

class Recepteur(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        if self.headers.get("Authorization") != "Bearer " + cle_relais:
            self.send_error(401)
            return
        corps = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        assert self.headers["Idempotency-Key"] == corps["id"]
        assert not {"message", "urgent", "source", "donnees"} & set(corps)
        receptions.append(corps)
        self.send_response(503 if len(receptions)==1 else 204)
        self.end_headers()

def demander(api,route,body=None,code=200,jeton=secret):
    headers={"Authorization":"Bearer "+jeton}
    content=None
    if body is not None:
        csv=isinstance(body,str)
        content=(body if csv else json.dumps(body)).encode()
        headers["Content-Type"]="text/csv" if csv else "application/json"
    req=urllib.request.Request(api+route,content,headers)
    try:
        reponse=opener.open(req,timeout=8)
    except urllib.error.HTTPError as e:
        reponse=e
    with reponse:
        assert reponse.status==code,(route,reponse.status)
        return json.load(reponse)

def verifier():
    with tempfile.TemporaryDirectory() as rep, ThreadingHTTPServer(("127.0.0.1",0),Recepteur) as serveur:
        threading.Thread(target=serveur.serve_forever,daemon=True).start()
        env={**os.environ,"SIALORS_JETON":secret,"SIALORS_WEBHOOK_JETON":cle_relais,
             "SIALORS_WEBHOOK":f"http://127.0.0.1:{serveur.server_port}/reception"}
        proc=subprocess.Popen([cli,"--json","servir",programme,"0",rep],env=env,stdout=subprocess.PIPE,text=True)
        try:
            api=json.loads(proc.stdout.readline())["api"]
            assert api.startswith("http://127.0.0.1:")
            demander(api,"/etat",code=401,jeton="invalid")
            assert demander(api,"/etat")["regle"]=="routage"
            faits={"message":"retard de mon colis privé","urgent":"faux"}
            assert demander(api,"/decider",faits)["proposition"]=="Logistique"
            assert demander(api,"/expliquer",faits)["trace"]["etapes"][0]["type"]=="classification"
            assert demander(api,"/decider",dict(faits,message="autre"))["action"]=="vérifier"
            assert demander(api,"/simuler",(racine/"exemples/tri/lot.csv").read_text())["total"]==5
            clients = dict(env, SIALORS_PORT=api.split(":")[-1].split("/")[0])
            for exe, fichier in [("python3","client.py"),("node","client.mjs")]:
                decision = json.loads(subprocess.check_output([exe,racine/"projets/api"/fichier], env=clients, timeout=10))
                assert decision == {"action":"proposer","proposition":"Logistique","ligne":13}
            assert not list(Path(rep).iterdir())
            ev=dict(faits,id="message-001")
            assert demander(api,"/evenements",ev,202)["livraison"]=="à reprendre"
            demander(api,"/evenements",ev,409)
            assert len(receptions)==1
            subprocess.run([cli,"livrer",rep,ev["id"]],env=env,check=True,stdout=subprocess.PIPE)
            assert receptions[0]==receptions[1]
            assert demander(api,"/evenements",dict(ev,id="message-002"),201)["livraison"]=="confirmée"
            assert len(receptions)==3
            assert all("privé" not in f.read_text() and secret not in f.read_text() for f in Path(rep).glob("*.json"))
            for ext,n in [("projets/controles/messages.jsonl",3),("exemples/tri/lot.csv",5)]:
                cmd=[cli,"--json","automatiser",programme,str(racine/ext),rep]
                assert json.loads(subprocess.check_output(cmd,env=env))["total"]==n
                assert subprocess.run(cmd,env=env,stdout=subprocess.PIPE).returncode==2
            assert len(list(Path(rep).glob("*.json")))==10
            print("API locale, cinq routes, IA, stockage, CSV, JSONL, doublons, webhook, reprise et confidentialité validés.")
        finally:
            if proc.poll() is None:
                proc.send_signal(signal.SIGINT)
            try:
                proc.wait(timeout=12)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
                raise
            serveur.shutdown()
        assert proc.returncode==0

if __name__=="__main__":
    verifier()
