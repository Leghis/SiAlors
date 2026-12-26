"""Mesures reproductibles. Les audits complets se déroulent hors chronomètre."""
from datetime import date, timedelta
import json
import platform
import os
import random
import statistics
import subprocess
import sys
from pathlib import Path

SCENARIOS = {
    "site": ("Support · accusés automatiques", "id,réponse,attente"),
    "varie": ("Support · quatre réponses", "id,réponse,attente"),
    "reserve": ("Stock après commande", "id,article.stock,article.quantite"),
    "diffusion": ("Brouillons et pièces jointes", "id,message.externe,message.fichiers"),
    "rendement": ("Cadences de production", "id,lot.pieces,lot.heures"),
    "echeance": ("Échéances de contrats", "id,expiration,renouvele"),
    "export": ("Exports à relire", "id,masque,lignes"),
    "qualite": ("Contrôle de fabrication", "id,controlees,defauts"),
    "location": ("Durée des prêts", "id,depart,retour"),
    "entretien": ("Calendrier de maintenance", "id,revision,visite"),
    "achats": ("Commandes de matériel", "id,quantite,prix"),
    "tri": ("Classement local de messages", "id,message,urgent"),
    "recours": ("Agent de réclamation", "id,message,heures"),
    "colisage": ("Préparation des cartons", "id,pieces,capacite"),
    "uniques": ("Messages tous distincts", "id,message,urgent"),
    "relais": ("Relais entre deux agents", "id,incident,heures"),
}
COMMANDS = {
    "Go": ["../bin/mesurer", "go"],
    "JavaScript": ["node", "js.cjs"],
    "Python": [sys.executable, "py.py"],
    "SiAlors": ["../bin/mesurer", "sialors"],
}

def generate(scenario):
    rng = random.Random(76501)
    rows = [SCENARIOS[scenario][1]]
    for i in range(10000):
        if scenario == "site":
            row = f"{i},automatique,{i%240} min"
        elif scenario == "varie":
            r = rng.choice(["inconnue", "automatique", "aucune", "humaine"])
            row = f"{i},{r},{rng.randrange(720)} min"
        elif scenario == "reserve":
            row = f"ART-{i:05},{rng.randrange(61)},{rng.randrange(1,51)}"
        elif scenario == "diffusion":
            row = f"MSG-{i:05},{rng.choice(['vrai','faux'])},{rng.randrange(5)}"
        elif scenario == "echeance":
            expiration = date(2027,1,1)+timedelta(days=rng.randrange(180))
            row = f"CON-{i:05},{expiration.isoformat()},{rng.choice(['vrai','faux'])}"
        elif scenario == "export":
            row = f"EXP-{i:05},{rng.choice(['faux','vrai'])},{rng.randrange(1,301)}"
        elif scenario == "qualite":
            total = rng.randrange(100,1001)
            row = f"FAB-{i:05},{total},{rng.randrange(total//20+1)}"
        elif scenario in ("location","entretien"):
            debut = date(2027,1,1)+timedelta(days=rng.randrange(1096))
            fin = debut + timedelta(days=rng.randrange(12 if scenario=="location" else 141))
            row = f"CAL-{i:05},{debut},{fin}"
        elif scenario == "achats":
            row = f"CMD-{i:05},{rng.randrange(1,21)},{rng.randrange(10,601)}"
        elif scenario == "recours":
            texte=rng.choice(["colis retard","colis facture","facture montant","commande livraison suivi","colis","paiement reçu","facture paiement montant","autre"])
            row=f"REC-{i:05},{texte},{rng.randrange(97)}"
        elif scenario == "colisage":
            row=f"BOX-{i:05},{rng.randrange(1,121)},{rng.randrange(5,26)}"
        elif scenario == "relais":
            incident=rng.choice(["ordinateur écran","logiciel application","ordinateur application","logiciel application","ordinateur écran"])
            impact=rng.choice(["panne totale","simple question","demande","simple question","panne totale"])
            row=f"IT-{i:05},{incident} {impact},{rng.randrange(61)}"
        elif scenario == "uniques":
            sujet=rng.choice(["commande en retard","paiement","facture ou livraison","énigme","reçu du paiement","colis suivi","montant de la facture","retard"])
            formule=rng.choice(["Bonjour","À vérifier","Merci","URGENT","Info"])
            row=f"TXT-{i:05},{formule} référence {i} {sujet},{rng.choice(['faux','vrai'])}"
        elif scenario == "tri":
            mots = ["colis","facture","paiement","reçu","commande","montant","retard","suivi","livraison","autre","bonjour","demande"]
            texte = " ".join(rng.choices(mots,k=rng.randrange(1,6)))
            row = f"IA-{i:05},{texte},{rng.choice(['faux','vrai'])}"
        elif scenario == "rendement":
            h = rng.randrange(1,10)
            n = h*rng.randrange(6,20)
            if i%25==0:
                h = 0
            elif i%7==0 and h>1:
                n += 1
            row = f"LOT-{i:05},{n},{h}"
        else:
            raise ValueError(scenario)
        rows.append(row)
    path = Path(scenario+".csv")
    path.write_text("\n".join(rows)+"\n", encoding="utf8")
    return path, [r.split(",",1)[0] for r in rows[1:]]

def run(scenario):
    path, keys = generate(scenario)
    mesures = {k:[] for k in COMMANDS}
    reference, decisions = None, None
    for i in range(4):
        for k in list(COMMANDS)[i:]+list(COMMANDS)[:i]:
            argv=COMMANDS[k]+[str(path),scenario]+(["audit"] if i==0 else [])
            times, result, full = json.loads(subprocess.check_output(argv,env={**os.environ,"GOMAXPROCS":"4"}))
            if len(times)!=25 or result["total"]!=len(keys):
                raise RuntimeError((scenario,k,"volume"))
            if reference is None:
                reference = result
            if result!=reference:
                raise RuntimeError((scenario,k,"bilan différent"))
            if i==0:
                if [r[0] for r in full]!=keys:
                    raise RuntimeError((scenario,k,"identifiants"))
                if decisions is None:
                    decisions = full
                if full!=decisions:
                    for x,y in zip(full,decisions):
                        if x!=y: raise RuntimeError((scenario,k,x,y))
                changes=sum((a["action"],a.get("proposition"))!=(b["action"],b.get("proposition")) for _,a,b in full)
                if changes!=result["changements"]:raise RuntimeError((scenario,k,"total incohérent"))
            mesures[k].extend(times)
    attendus = {"site":4960,"varie":877,"reserve":492,"diffusion":965,"rendement":1191,
                "echeance":1652,"export":1689,"qualite":1973,
                "location":1602,"entretien":2196,"achats":2566,"tri":5195,
                "recours":1571,"colisage":2137,"relais":618,"uniques":3729}
    if scenario in attendus and reference["changements"]!=attendus[scenario]:
        raise RuntimeError("régression "+scenario)
    info = {"id":scenario,"nom":SCENARIOS[scenario][0],"dossiers":len(keys),
            "changements":reference["changements"],"avisVerifies":len(decisions)*2,
            "mesures":mesures,"medianes":{k:statistics.median(v) for k,v in mesures.items()}}
    print(scenario, info["changements"], info["medianes"],flush=True)
    return info

if __name__=="__main__":
    versions={"Go":subprocess.check_output(["go","version","../bin/mesurer"],text=True).strip().split()[-1],
              "JavaScript":subprocess.check_output(["node","-v"],text=True).strip(),
              "Python":platform.python_version(),
              "SiAlors":subprocess.check_output(["../bin/sialors","version"],text=True).strip()}
    donnees={"versions":versions,"graine":76501,"cas":[run(s) for s in SCENARIOS]}
    Path("resultats-complets.json").write_text(json.dumps(donnees,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
