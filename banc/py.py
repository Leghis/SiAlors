"""Témoin CPython. Le CSV de chaque scénario a trois colonnes fixes."""
from datetime import date, timedelta
from collections import Counter
from math import exp,log,floor
import re
import json
import sys
import time

source = open(sys.argv[1], encoding="utf8").read()
scenario = sys.argv[2]
headers = {
    "recours":"id,message,heures","colisage":"id,pieces,capacite","relais":"id,incident,heures",
    "location":"id,depart,retour","entretien":"id,revision,visite",
    "achats":"id,quantite,prix","tri":"id,message,urgent","uniques":"id,message,urgent",
    "echeance": "id,expiration,renouvele", "export": "id,masque,lignes",
    "qualite": "id,controlees,defauts",
    "site": "id,réponse,attente", "varie": "id,réponse,attente",
    "reserve": "id,article.stock,article.quantite",
    "diffusion": "id,message.externe,message.fichiers",
    "rendement": "id,lot.pieces,lot.heures",
}
def decision(line, action, label=""):
    d = dict(ligne=line, action=action)
    if label:
        d["proposition"] = label
    return d

codes = [decision(4,"vérifier"),decision(5,"conserver"),decision(6,"proposer","Prioritaire"),
         decision(7,"conserver"),decision(8,"vérifier"),decision(9,"conserver"),
         decision(9,"vérifier"),decision(10,"proposer","Réassort" if scenario=="reserve" else "Renfort"),
         decision(11,"conserver"),decision(4,"conserver"),decision(5,"proposer","Prévenir le responsable"),
         decision(6,"conserver"),decision(5,"vérifier"),decision(6,"vérifier"),decision(5,"proposer","Inspection")]
codes.extend([decision(6,"proposer","Prolongation"),decision(6,"proposer","Prévoir un contrôle"),
              decision(10,"vérifier"),decision(11,"vérifier"),decision(12,"proposer","Priorité"),
              decision(13,"proposer","Logistique"),decision(14,"proposer","Facturation")])
groupes=[Counter(s.split()) for s in ["colis livraison retard commande colis suivi","facture paiement montant facture paiement reçu"]]
vocab=set(groupes[0])|set(groupes[1])
poids={t:tuple(round(log((g[t]+1)/(sum(g.values())+len(vocab)))*1e6) for g in groupes) for t in vocab}
noms_mots=re.compile(r"[^\W_]+")
codes.extend([decision(18,"vérifier"),decision(20,"vérifier"),decision(21,"conserver"),
              decision(8,"proposer","Palette"),decision(9,"proposer","Compléter un carton"),decision(10,"conserver"),
              decision(27,"vérifier"),decision(28,"vérifier"),decision(30,"proposer","Rappeler"),decision(31,"conserver")])
def apprendre(pa, pb):
    groupes=[Counter(pa.split()),Counter(pb.split())]
    vocab=set(groupes[0])|set(groupes[1])
    return {t:tuple(round(log((g[t]+1)/(sum(g.values())+len(vocab)))*1e6) for g in groupes) for t in vocab}
domaine=apprendre("ordinateur écran","logiciel application")
impact=apprendre("panne totale","simple question")
def outil(lex,texte):
    delta=0
    for mot in noms_mots.findall(texte.lower()):
        a,b=lex.get(mot,(0,0))
        delta+=a-b
    if delta==0 or floor(0.5+100/(1+exp(-abs(delta)/1e6)))<80:return -1
    return 0 if delta>0 else 1
names = [c["action"] + (' "' + c["proposition"] + '"' if "proposition" in c else "") for c in codes]
allowed = {"inconnue","aucune","humaine","automatique"}

def policies(r,v):
    if scenario=="recours":
        h=int(v)
        if h<0:raise ValueError
        sujet=outil(poids,r)
        if sujet<0:return 22,22
        ecart=h-(48,24)[sujet]
        return (23 if ecart>=24 else 24),(23 if ecart>=0 else 24)
    if scenario=="colisage":
        n,c=int(r),int(v)
        if min(n,c)<1:raise ValueError
        pleins,reste=divmod(n,c)
        def trier(limite):return 25 if pleins>=limite else (26 if reste else 27)
        return trier(6),trier(4)
    if scenario=="relais":
        h=int(v)
        if h<0:raise ValueError
        sujet=outil(domaine,r)
        if sujet<0:return 28,28
        urgence=outil(impact,r)
        if urgence<0:return 29,29
        marge=(48,24)[sujet]//(2 if urgence==0 else 1)-h
        return (30 if marge<=-6 else 31),(30 if marge<=0 else 31)
    if scenario in ("tri","uniques"):
        if v not in ("vrai","faux"):raise ValueError
        ecart=0
        for mot in noms_mots.findall(r.lower()):
            a,b=poids.get(mot,(0,0))
            ecart+=a-b
        score=floor(0.5+100/(1+exp(-abs(ecart)/1e6))) if ecart else 0
        choix=19 if v=="vrai" else (20 if ecart>0 else 21)
        return (choix if score>=60 else 18),(choix if score>=80 else 18)
    if scenario in ("location","entretien"):
        a,b=date.fromisoformat(r),date.fromisoformat(v)
        if a>b:raise ValueError
        if scenario=="location":
            n=(b-a).days
            return (15 if n>7 else 3),(15 if n>5 else 3)
        return (16 if b>=a+timedelta(days=90) else 3),(16 if b>=a+timedelta(days=60) else 3)
    if scenario=="achats":
        a,b=int(r),int(v)
        if a<=0 or b<=0:raise ValueError
        return (17 if a*b>=5000 else 8),(17 if a*b>=2500 else 8)
    if scenario in ("site","varie"):
        if r not in allowed or not v.endswith(" min"): raise ValueError
        t = int(v[:-4])
        if t < 0: raise ValueError
        if r=="inconnue": return 0,0
        if r=="humaine": return 1,1
        return (2 if t>=240 else 3), (2 if t>=120 else 3)
    if scenario=="echeance":
        if v not in ("vrai","faux") or len(r)!=10 or r[4]!="-" or r[7]!="-": raise ValueError
        date.fromisoformat(r)
        if v=="vrai": return 9,9
        return (10 if r<="2027-01-31" else 11), (10 if r<="2027-03-31" else 11)
    n = int(v)
    if scenario=="export":
        if n<=0 or r not in ("vrai","faux"): raise ValueError
        if r=="faux": return 12,12
        return (13 if n>=200 else 3), (13 if n>=100 else 3)
    if scenario=="qualite":
        a=int(r)
        if not 1<=a<=1000000 or not 0<=n<=a: raise ValueError
        return (14 if 100*n>=3*a else 11), (14 if 100*n>=2*a else 11)
    if n<0: raise ValueError
    if scenario=="diffusion":
        if r not in ("vrai","faux"): raise ValueError
        if r=="faux": return 5,5
        return (4 if n>1 else 5), (4 if n>0 else 5)
    x = int(r)
    if x<0: raise ValueError
    if scenario=="reserve":
        if n==0: raise ValueError
        if x<n: return 6,6
        return (7 if x-n<2 else 8), (7 if x-n<5 else 8)
    if n==0 or x%n: return 6,6
    return (7 if x//n<10 else 8), (7 if x//n<12 else 8)

def compare(src, notes=None):
    rows = src.splitlines()
    if rows[0] != headers[scenario]: raise ValueError
    ids, counts, details, changes = set(), {}, [], 0
    for i in range(1,len(rows)):
        k,r,v = rows[i].split(",")
        if not k or k in ids: raise ValueError
        ids.add(k)
        a,b = policies(r,v)
        if notes is not None: notes.append([k,codes[a],codes[b]])
        key = names[b]
        counts[key] = counts.get(key,0)+1
        if names[a]!=key:
            changes+=1
            if changes<=200: details.append(dict(id=k,avant=codes[a],apres=codes[b]))
    return dict(total=len(ids),changements=changes,decisions=counts,details=details,tronque=changes>200)

times=[]
for i in range(-12,25):
    start=time.perf_counter_ns()
    result=compare(source)
    elapsed=time.perf_counter_ns()-start
    if result["total"]!=10000: raise RuntimeError
    if i>=0: times.append(elapsed/1e6)
notes=None
if len(sys.argv)>3:
    notes=[]
    compare(source,notes)
print(json.dumps([times,result,notes],ensure_ascii=False))
