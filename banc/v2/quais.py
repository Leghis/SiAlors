"""180 lots inédits de dix mille colis. Contrôle indépendant des 10 008 sorties."""
from hashlib import sha256
import json
from pathlib import Path
import random
from statistics import median
import subprocess
import sys
from time import perf_counter_ns

REPERTOIRE = Path(__file__).resolve().parent
FICHIER = REPERTOIRE.parents[1]/"docs/mesures/quais-v2.json"
GRAINE = 6504129
MODES = ("SiAlors", "Go", "Python", "JavaScript", "Reference", "SiAlorsDirect","Dev4", "GoDense", "Dev4Direct")


def texte(lignes):
    return "\n".join(map(str,lignes))+"\n"


# Les trois autres charges gardent les mêmes programmes et les mêmes
# contrôles. Les résultats attendus sont reconstruits par filtrage stable.
PROFILS = ("decalage", "disperses", "pointe")
AUTRES = FICHIER.with_name("variations-v2.json")


def donnees(profil="", graine=GRAINE):
    rng=random.Random(graine)
    for _ in range(len(MODES)):
        lots=[]
        for _ in range(15 if profil else 25):
            if profil == "decalage":
                codes=list(range(9810001,9820001))
            elif profil == "disperses":
                codes=rng.sample(range(100001, 1_000_000_000), 10000)
            elif profil == "pointe":
                # 9 300 colis à un quai, puis cent pour chacun des sept autres.
                codes=[8*i for i in range(1,9301)]+[i*8+j for i in range(100) for j in range(1,8)]
            else:
                assert not profil
                codes=list(range(1,10001))
            rng.shuffle(codes)
            poids=[0]+[rng.randint(1,50000) for _ in codes]
            if profil:
                lignes=[c*100000+w for c,w in zip(codes,poids[1:],strict=True)]
            else:
                lignes=[c*100000+poids[c] for c in codes]
            # Le vérificateur calcule les totaux par pas de huit sur les poids
            # originaux. Pour les lignes de détail, il filtre les entrées.
            resultat=[]
            for n in range(8):
                details=[x for c,x in zip(codes,lignes,strict=True) if c%8==n]
                assert details
                resultat.append(sum(x%100000 for x in details) if profil else sum(poids[n::8]))
                resultat.extend(details)
            assert len(resultat)==10008
            lots.append((texte(lignes),texte(resultat)))
        yield lots


def traiter(s):
    index={}
    groupes=[[] for _ in range(8)]
    for v in s.splitlines():
        numero,masse=divmod(int(v),100000)
        if numero in index:
            raise ValueError("clé en double")
        colis=(numero,masse)
        index[numero]=colis
        groupes[numero%8].append(colis)
    reponse=[]
    for g in groupes:
        reponse.append(sum(c[1] for c in g))
        for code,_ in g:
            i,w=index[code]
            reponse.append(i*100000+w)
    return texte(reponse)


def synthese(m, nombre=180):
    assert set(m)==set(MODES)
    stats={}
    for k,vs in m.items():
        assert len(vs)==nombre and all(type(n)==int and n>0 for n in vs)
        stats[k]={"p50":median(vs),"p95":sorted(vs)[(len(vs)*95-1)//100],"p99":sorted(vs)[(len(vs)*99-1)//100],"maximum":max(vs)}
    return stats


def exercice(profil, graine, releve=None):
    entrees,attendus=sha256(),sha256()
    mesures={k:[] for k in MODES}
    ordres=[]
    for j,lots in enumerate(donnees(profil, graine)):
        for x,y in lots[5:]:
            entrees.update(x.encode())
            attendus.update(y.encode())
        ordre=list(MODES[j:]+MODES[:j])
        ordres.append(ordre)
        if releve is not None:
            continue
        corpus=json.dumps([x for x,_ in lots]).encode()
        for k in ordre:
            cmd={"Dev4":["../../bin/quais-avant","SiAlors"],
                 "Dev4Direct":["../../bin/quais-avant","SiAlorsDirect"],
                 "Python":[sys.executable,"quais.py","--temoin"],
                 "JavaScript":["node","quais.mjs"]}.get(k,["../../bin/quais",k])
            lignes=subprocess.check_output(cmd,cwd=REPERTOIRE,input=corpus,timeout=45).splitlines()
            for i,(r,(_,attendu)) in enumerate(zip(lignes,lots,strict=True)):
                ns,v=json.loads(r)
                if v!=attendu:
                    raise ValueError((k,j,i,"réponses différentes"))
                if i>=5:
                    mesures[k].append(ns)
    if releve is not None:
        mesures=releve["mesures"]
    nombre=90 if profil else 180
    version=subprocess.check_output([REPERTOIRE.parents[1]/"bin/siac","version"],text=True).strip()
    d={"version":version,"graine":graine,"unite":"ns","ordres":ordres,"lots":nombre,"echauffements":45,
       "colis":10000,"lignes":10008,"entrees":entrees.hexdigest(),"sorties":attendus.hexdigest(),
       "mesures":mesures,"stats":synthese(mesures,nombre)}
    if releve is not None:
        assert d==releve
    return d


def campagne(valider=False):
    d=exercice("",GRAINE,json.loads(FICHIER.read_text()) if valider else None)
    if not valider:
        FICHIER.write_text(json.dumps(d,indent=2)+"\n")
    return d


def variations(valider=False):
    releves=json.loads(AUTRES.read_text()) if valider else {}
    if valider:
        assert list(releves)==list(PROFILS)
    resultats={p:exercice(p,GRAINE+i+1,releves.get(p)) for i,p in enumerate(PROFILS)}
    if not valider:
        AUTRES.write_text(json.dumps(resultats,indent=2)+"\n")
    return resultats


if __name__=="__main__":
    if sys.argv[1:]==["--temoin"]:
        for s in json.load(sys.stdin):
            t=perf_counter_ns()
            v=traiter(s)
            print(json.dumps([perf_counter_ns()-t,v]))
    else:
        print(campagne()["stats"],flush=True)
        for profil,v in variations().items():
            print(profil,v["stats"],flush=True)
