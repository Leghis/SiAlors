"""Exemple sans dépendance. Relit un résultat local sans enregistrer le message."""
import json
import os
import urllib.request

port = int(os.environ.get("SIALORS_PORT", "8787"))
url = f"http://127.0.0.1:{port}/v1/expliquer"
faits = {"message": "Mon colis est en retard", "urgent": "faux"}
requete = urllib.request.Request(
    url, data=json.dumps(faits).encode(),
    headers={"Content-Type": "application/json",
             "Authorization": "Bearer " + os.environ["SIALORS_JETON"]})
client = urllib.request.build_opener(urllib.request.ProxyHandler({}))
with client.open(requete, timeout=5) as reponse:
    resultat = json.load(reponse)
print(json.dumps(resultat["decision"], ensure_ascii=False))
