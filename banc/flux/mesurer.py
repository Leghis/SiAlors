"""Entrées nouvelles à chaque lot. Rejouer depuis banc/flux après make flux."""
import sys, json, random, subprocess, hashlib
from statistics import median
from pathlib import Path

CAS=("capteurs","commandes","froid","expeditions","retards","energie","attente","stock","equipes","report","cartons","thermostat","palettes","garantie","franchise","alerte","tarifs","plafond")

def creer(nom, rng):
    if nom=="tarifs":
        xs=[0,499,500,501,1999,2000,2001,4000]+[rng.randrange(4001) for _ in range(9992)]
        avis=[(290,490,-1)[int(x>500)+int(x>2000)] for x in xs]
    elif nom=="plafond":
        xs=[0,1,23,24,25]+[rng.randrange(1001) for _ in range(9995)]
        avis=[v-(v-24 if v>24 else 0) for v in xs]
    elif nom=="capteurs":
        # Médiane 101, écart absolu médian 3, rayon 15.
        xs=[85,86,87,115,116,117]+[rng.randrange(60,143) for _ in range(9994)]
        avis=[int(x<86 or x>116) for x in xs]
    elif nom=="franchise":
        xs=[0,1,999,1000,1001,1002,50000]+[rng.choice([999,1000,1001,rng.randrange(50001)]) for _ in range(9993)]
        avis=[x-min(x,1000) for x in xs]
    elif nom=="alerte":
        xs=[0,1,44,45,46,1440]+[rng.choice([44,45,46,rng.randrange(1441)]) for _ in range(9994)]
        avis=["faux" if x<45 else "vrai" for x in xs]
    elif nom=="froid":
        xs=[0,1,2,8,9,24,25]+[rng.choice([1,2,8,9,24,25,rng.randrange(41)]) for _ in range(9993)]
        avis=[(1,1,0,0,0,0,0,0,0)[v] if v<=8 else 2+int(v>=25) for v in xs]
    elif nom=="expeditions":
        xs=[0,49,50,51,499,500,501,2999,3000,3001]+[rng.randrange(rng.choice([51,501,3001,12000001])) for _ in range(9990)]
        avis=[290+min(450,max(0,x-50))+2*min(2500,max(0,x-500))+3*max(0,x-3000) for x in xs]
    elif nom=="attente":
        xs=[0,31,32,33,79,80,81,127,128,129]+[rng.choice([31,32,79,80,127,128,rng.randrange(301)]) for _ in range(9990)]
        avis=[int(v>=32)+int(v>=80)+int(v>=128) for v in xs]
    elif nom=="stock":
        xs=[0,1,11,12,13,35,36,37,48,100]+[rng.randrange(rng.choice([13,37,1001])) for _ in range(9990)]
        avis=[max(0,36-v)+12*(v<12) for v in xs]
    elif nom=="retards":
        xs=[0,14,15,16,59,60,61,179,180,181]+[rng.randrange(rng.choice([16,61,181,1441])) for _ in range(9990)]
        avis=[(v>=15)+(v>=60)+(v>=180) for v in xs]
    elif nom=="energie":
        xs=[0,1,99,100,101,599,600,601]+[rng.randrange(rng.choice([101,601,2500,2000000])) for _ in range(9992)]
        avis=[500+12*min(100,v)+18*min(500,max(v-100,0))+25*max(v-600,0) for v in xs]
    elif nom=="equipes":
        xs=[0,1,19,20,21,59,60,61]+[rng.randrange(rng.choice([2,22,62,501])) for _ in range(9992)]
        avis=[int(v>0)+int(v>20)+2*int(v>60) for v in xs]
    elif nom=="palettes":
        xs=[0,1,23,24,25,47,48,49,12000000]+[rng.randrange(12000001) for _ in range(9991)]
        avis=[divmod(x,24)[0] for x in xs]
    elif nom=="garantie":
        xs=[0,1,28,29,30,31,32,365]+[rng.choice([28,29,30,31,rng.randrange(120)]) for _ in range(9992)]
        avis=[30-min(30,x) for x in xs]
    elif nom=="cartons":
        xs=[0,1,11,12,13,23,24,25,12000000]+[rng.randrange(12000001) for _ in range(9991)]
        avis=[x-12*(x//12) for x in xs]
    elif nom=="thermostat":
        xs=[0,19,20,21,79,80,81,500]+[rng.choice([19,20,80,81,rng.randrange(501)]) for _ in range(9992)]
        avis=[abs(x-max(20,min(80,x))) for x in xs]
    elif nom=="report":
        xs=[0,1,127,128,129,256,257]+[rng.randrange(rng.choice([129,130,50001])) for _ in range(9993)]
        avis=[max(0,v-128) for v in xs]
    elif nom=="commandes":
        xs=[0,1,19,20,199,200]+[rng.randrange(rng.choice([22,245,4901])) for _ in range(9994)]
        avis=[0 if x==0 else (490+125*x if x<=19 else 250+110*x if x<=199 else 95*x) for x in xs]
    def lignes(v):return "\n".join(map(str,v))+"\n"
    return lignes(xs),lignes(avis)

def mesurer():
    version=subprocess.check_output(["../../bin/sialors","version"],text=True).strip()
    bilan={"version":version,"graine":10391,"unite":"ns","tours":40,"cas":[]}
    for nom in CAS:
        rng=random.Random(bilan["graine"])
        entrees=hashlib.sha256()
        decisions=hashlib.sha256()
        modes=["SiAlors","Reference","Go","JavaScript","Python","GoCompact"]
        if nom=="capteurs":modes.append("GoPrepare")
        m={k:[]for k in modes}
        for j in range(4):
            lots,attendus=zip(*(creer(nom,rng) for _ in range(15)))
            for x,y in zip(lots[5:],attendus[5:]):
                entrees.update(x.encode());decisions.update(y.encode())
            for k in modes[j:]+modes[:j]:
                cmd={"JavaScript":["node","temoin.mjs",nom],"Python":[sys.executable,"temoin.py",nom]}.get(k,["../../bin/mesurer-flux",nom,k])
                lignes=subprocess.check_output(cmd,input=json.dumps(lots).encode()).splitlines()
                if len(lignes)!=len(lots):raise ValueError("lot absent")
                for i,(brut,attendu) in enumerate(zip(lignes,attendus)):
                    t,s=json.loads(brut)
                    if t<=0 or s!=attendu:raise ValueError((nom,k,j,i,"réponse différente"))
                    if i>=5:m[k].append(t)
        stats={k:dict(p50=median(v),p95=sorted(v)[37])for k,v in m.items()}
        bilan["cas"].append(dict(id=nom,entrees=entrees.hexdigest(),decisions=decisions.hexdigest(),dossiers=10000,mesures=m,stats=stats))
        print(nom,stats)
    Path("../../docs/mesures/flux-v2.json").write_text(json.dumps(bilan,indent=2)+"\n")

if __name__=="__main__":mesurer()
