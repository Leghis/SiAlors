"""Test chronologique. Les cibles de la période 24 ne sont jamais transmises aux moteurs."""
import json, tempfile, random, subprocess, shutil, statistics
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
def corpus(graine=393037, nombre=500, ruptures=None):
    rng=random.Random(graine)
    for i in range(nombre):
        niveau=rng.randint(60,450)
        pente=rng.choice([1,2,3,4,6,9])
        yield "Hausse", [niveau+j*pente+rng.randint(-2,2) for j in range(24)]
        yield "Stationnaire", [niveau+rng.randint(-6,6) for _ in range(24)]
        yield "Pointes isolées", [niveau+rng.randint(-2,2)+(350 if rng.random()<.09 else 0) for _ in range(24)]
        cycle=[rng.randrange(61) for _ in range(rng.randint(3,8))]
        yield "Cycle", [niveau+cycle[(i+j)%len(cycle)]+rng.randint(-1,1) for j in range(24)]
        debut=rng.randint(16,22)
        if ruptures is not None:
            ruptures.append(23-debut)
        changement=rng.choice([-1,1])*rng.randint(niveau//4,3*niveau//4)
        yield "Rupture", [niveau+(changement if j>=debut else 0)+rng.randint(-3,3) for j in range(24)]
        yield "Baisse", [niveau+(23-j)*pente+rng.randint(-4,4) for j in range(24)]

def donnees():
    series=list(corpus())
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp)
        shutil.copy(ROOT/"banc/v2/previsions.sialors",tmp)
        def calculer(cli):
            res=[]
            for i in range(0,len(series),400):
                (tmp/"historique.txt").write_text("".join(str(n)+"\n" for _,xs in series[i:i+400] for n in xs[:-1]))
                res.extend(subprocess.check_output([ROOT/"bin"/cli,"executer","previsions.sialors","--lire","historique.txt"],cwd=tmp,text=True,timeout=25).splitlines())
            return res
        sorties=[calculer(cli) for cli in ("siac","sialors")]
        assert sorties[0]==sorties[1] and len(series)==len(sorties[0])==3000
    groupes={}
    for (genre,xs),s in zip(series,sorties[0],strict=True):
        prev,doute,methode,stable=s.split("|")
        assert doute in ("vrai","faux")
        groupes.setdefault(genre,[]).append([xs[-1],xs[-2],int(stable),int(prev),doute=="vrai",methode])
    res=[]
    for genre,lignes in groupes.items():
        def ecart(j):return round(statistics.mean(abs(v[0]-v[j]) for v in lignes),4)
        res.append(dict(nom=genre,cas=len(lignes),naif=ecart(1),stable=ecart(2),tendance=ecart(3),incertains=sum(v[4]for v in lignes),resultats=lignes))
    return dict(version=subprocess.check_output([ROOT/"bin/siac","version"],text=True).strip(),graine=393037,cas=res)

if __name__=="__main__":
    d=donnees()
    (ROOT/"docs/mesures/previsions-v2.json").write_text(json.dumps(d,ensure_ascii=False,separators=(",",":"))+"\n")
    for c in d['cas']:print({k:v for k,v in c.items() if k!="resultats"})
