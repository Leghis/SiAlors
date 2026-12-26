"""Relit les mesures publiées, sans Internet ni donnée d'utilisateur."""
import json
from pathlib import Path
from statistics import median
from math import isfinite

racine = Path(__file__).resolve().parents[1]


def lire(n):
    return json.loads((racine / "docs/mesures" / (n+".json")).read_text(encoding="utf8"))


duel, general = lire("duel"), lire("comparatif")
assert len(duel["cas"]) == len(general["cas"]) == 16
assert duel["version"] == general["versions"]["SiAlors"]
for d, g in zip(duel["cas"], general["cas"]):
    assert d["id"] == g["id"] and d["changements"] == g["changements"]
    assert d["dossiers"] == 10000 and g["avisVerifies"] == 20000
    for jeu in [d, g]:
        assert len(jeu["mesures"]) == 4
        for nom, serie in jeu["mesures"].items():
            assert len(serie)==100 and all(isfinite(n) and n>0 for n in serie)
            if jeu is d:
                assert d["stats"][nom]=={"p50":median(serie),"p95":sorted(serie)[94]}
            else:
                assert g["medianes"][nom]==median(serie)
r = lire("massive")
assert r["partition"]=="test" and len(r["langues"])==6
for langue, rapport in r["langues"].items():
    m = rapport["Mesures"]
    n = m["bayes60"]["Dossiers"]
    assert n==2974 and rapport["Apprentissage"]==11514
    for v in m.values():
        assert v["Dossiers"]==v["Justes"]+v["Erreurs"]+v["Relectures"]
    assert m["enrichi60"]["Justes"]-m["bayes60"]["Justes"]==m["corrigés"]["Dossiers"]-m["perdus"]["Dossiers"]
    assert m["inéditsBayes"]["Dossiers"]==m["inéditsEnrichi"]["Dossiers"]
    for x in ["classique6","enrichi6","enrichi60"]:
        assert m[x]["Dossiers"]==n
    precedent=m["enrichi60"]
    for seuil in (20,40,60,80):
        v=m["seuil"+str(seuil)]
        assert v["Dossiers"]==n and v["Relectures"]>=precedent["Relectures"]
        assert v["Justes"]<=precedent["Justes"] and v["Erreurs"]<=precedent["Erreurs"]
        precedent=v
print("12 800 durées et agrégats des six langues cohérents.")

programmes = lire("programmes")
assert programmes["version"] == duel["version"]
assert [c["id"] for c in programmes["cas"]] == ["cumul", "energie", "inventaire", "remises"]
for c in programmes["cas"]:
    assert set(c["mesures"]) == {"SiAlors", "Reference", "Go", "Python", "JavaScript"}
    for k, v in c["mesures"].items():
        assert len(v) == 100 and all(isfinite(x) and x > 0 for x in v)
        assert c["stats"][k] == {"p50": median(v), "p95": sorted(v)[94]}
    if c["id"] == "inventaire":
        assert len(c["sorties"]) == 97 and sum(map(int, c["sorties"])) == 10000
print("2 000 durées des programmes et 97 compteurs vérifiés.")

for archive in ["services", "services-avant"]:
    services = lire(archive)
    assert services["version"] == (duel["version"] if archive=="services" else "SiAlors 0.9.0")
    assert (services["connexions"], services["octets"], services["demandes"]) == (100,64,10000)
    assert set(services["cas"]) == {"echo","file"}
    for operation, temoins in services["cas"].items():
        assert {"SiAlors","Go","Python","JavaScript"} <= set(temoins)
        if operation == "file" and archive == "services":
            assert "GoLots" in temoins
        for series in temoins.values():
            assert len(series) == 4
            for s in series:
                assert 0 < s["p50Ns"] <= s["p95Ns"] <= s["dureeNs"]
                assert s["verifies"] == 10000
                assert abs(s["debit"] - 1e13 / s["dureeNs"]) <= 1
                assert min(s[k] for k in ["rssObserveKio","rssDepartKio","rssReposKio"]) > 0
print("Deux campagnes réseau vérifiées, dont le témoin Go par lots.")

repos=lire("repos")
assert repos["version"]==duel["version"]
for operation in ("echo","file"):
    serie=repos[operation]
    assert len(serie["reposKio"])==10 and min(serie["reposKio"])>0
    assert serie["connexionsRestantes"]==[0]*10 and serie["apres4sKio"]>0
print("20 vagues et fermeture des connexions vérifiées.")

ia=lire("intelligence")
assert ia["version"]==duel["version"] and ia["unite"]=="ns"
assert [c["id"] for c in ia["cas"]]==["anomalies","offres","stable","rythme","seuils","derive"]
for c in ia["cas"]:
    assert c["dossiers"]==10000
    assert set(c["mesures"])=={"SiAlors","Go","Python","JavaScript"}
    for nom,v in c["mesures"].items():
        assert len(v)==100 and min(v)>0 and all(map(isfinite,v))
        assert c["stats"][nom]=={"p50":median(v),"p95":sorted(v)[94]}
for partition in ("dev","test"):
    rapport=lire("intentions-"+partition)
    assert rapport["partition"]==partition and len(rapport["langues"])==(1 if partition=="dev" else 6)
    for langue,jeu in rapport["langues"].items():
        assert jeu["apprentissage"]==11514
        assert jeu["controle"]==(2033 if partition=="dev" else 2974)
        for mode in ["apprendre","renforcer"]:
            for seuil,v in jeu["modes"][mode].items():
                if not isinstance(v,dict):
                    continue
                assert 0<=v["macroF1"]<=100
                if seuil in ("0","60"):
                    assert len(v["parClasse"])==60
                    assert list(map(sum,zip(*v["parClasse"].values())))==[v["justes"],v["erreurs"],v["relectures"]]
                assert v["justes"]+v["erreurs"]+v["relectures"]==jeu["controle"]
endurance=lire("endurance")
assert sum(r["Semaines"] for r in endurance["series"].values())==60000
for r in endurance["series"].values():
    assert 0<=r["Couverts"]<=r["Semaines"]==r["Normaux"]+r["Ruptures"]
    assert 0<=r["Alertes"]<=r["Ruptures"] and 0<=r["Fausses"]<=r["Normaux"]
assert endurance["classement"]["demandes"]==1000000 and endurance["classement"]["ecarts"]==0
cycle=lire("cycles")
assert 0<=cycle["DetectesSansCycle"]<=cycle["Detectes"]<=cycle["Incidents"]<cycle["Semaines"]
assert 0<=cycle["Fausses"]<=cycle["Semaines"]-cycle["Incidents"]
print("2 400 temps supplémentaires, classement, prévisions chronologiques et incidents vérifiés.")

autonomie=lire("autonomie")
assert "SiAlors "+autonomie["version"]==duel["version"] and autonomie["tours"]==40
assert [sum(c["Phase"]==x for c in autonomie["cas"]) for x in ("compilation","execution","algorithme")]==[9,6,2]
for c in autonomie["cas"]:
    assert len(bytes.fromhex(c["Empreinte"]))==32
    for moteur in ["Go","SiAlors"]:
        s=c[moteur]
        assert len(s["NS"])==len(s["Octets"])==40
        assert min(s["NS"])>0 and min(s["Octets"])>=0
        assert s["P50"]==int(median(s["NS"])) and s["P95"]==sorted(s["NS"])[37]
        assert s["Alloues"]==int(median(s["Octets"]))
    assert abs(c["Rapport"]-c["SiAlors"]["P50"]/c["Go"]["P50"])<1e-8
dev,test=lire("terrain-dev"),lire("terrain-test")
assert dev["empreinte"]==test["empreinte"] and dev["choix"]==test["choix"]
for groupe,n in [(dev,1600),(test,1200)]:
    for m in groupe["sms"].values():
        assert m["cas"]==m["justes"]+m["relectures"]+m["manques"]+m["faussesAlertes"]
        assert m["cout"]==10*m["faussesAlertes"]+3*m["manques"]+m["relectures"]
    for m in groupe["ventes"].values():
        assert m["cas"]==n and m["mae"]==m["erreurAbsolue"]/n
print("17 duels internes, 1 360 mesures, partitions et bilans réels vérifiés.")

base,phases=lire("base-rc7"),lire("phases")
assert base["version"]=="1.0.1-rc.7" and phases["version"]==autonomie["version"]
assert len(base["cas"])==17 and phases["tours"]==40
for a,b in zip(base["cas"],autonomie["cas"]):
    assert (a["Phase"],a["Nom"],a["Dossiers"])==(b["Phase"],b["Nom"],b["Dossiers"])
    assert a["Empreinte"]==b["Empreinte"],a["Nom"]
assert [v["Nom"] for v in phases["cas"]]==["colis","previsions","achats"]+[c["id"] for c in ia["cas"]]
for j,c in enumerate(phases["cas"]):
    assert len(bytes.fromhex(c["Empreinte"]))==32
    cles={"SIA2Premier","SIA2Suivant"}
    if j<2:
        cles.update({"GoDirect","GoPremier","GoSuivant","GoCompact","GoCompactPremier"})
    if j==2:
        cles={"Go","SIA2","Edition"}
        assert 0<c["Lignes"]<4096
    assert set(c["Mesures"])==cles
    for s in c["Mesures"].values():
        assert len(s["NS"])==len(s["Octets"])==40
        assert min(s["NS"])>0 and min(s["Octets"])>=0
        assert s["P50"]==int(median(s["NS"])) and s["P95"]==sorted(s["NS"])[37]
        assert s["Alloues"]==int(median(s["Octets"]))
print("17 empreintes répliquées, premières exécutions, éditions et 1 160 mesures supplémentaires vérifiées.")

# Répétitions équilibrées, en plus des premières séries de quarante.
import runpy
import hashlib
import random
agregat=lire("mediane160")
assert runpy.run_path(str(racine/"banc/autonomie/repliquer.py"))["synthese"](lire("repetitions"))==agregat
for cle,jeu,etapes in [("A",base,lire("phases-rc7")),("B",autonomie,phases)]:
    for nom,banc in [("autonomie",jeu),("phases",etapes)]:
        assert [(x["Nom"],x["Empreinte"]) for x in agregat[cle][nom]["cas"]]==[(x["Nom"],x["Empreinte"]) for x in banc["cas"]]
print("20 160 observations complémentaires en ordre équilibré, médianes et P95 vérifiés.")
flux=lire("flux")
assert flux["version"]==duel["version"] and flux["tours"]==40 and [x["id"] for x in flux["cas"]]==["capteurs","commandes","froid","expeditions","retards","energie","attente","stock","equipes","report","cartons","thermostat"]
generer=runpy.run_path(str(racine/"banc/flux/mesurer.py"))["creer"]
for c in flux["cas"]:
    entrees,avis=hashlib.sha256(),hashlib.sha256()
    rng=random.Random(flux["graine"])
    for i in range(60):
        x,y=generer(c["id"],rng)
        if i%15>=5:
            assert x.count("\n")==y.count("\n")==c["dossiers"]==10000
            entrees.update(x.encode())
            avis.update(y.encode())
    assert c["entrees"]==entrees.hexdigest() and c["decisions"]==avis.hexdigest()
    assert set(c["mesures"])=={"SiAlors","Go","GoCompact","JavaScript","Python","Reference"}|({"GoPrepare"} if c["id"]=="capteurs" else set())
    for nom,v in c["mesures"].items():
        assert len(v)==40 and min(v)>0 and all(map(isfinite,v))
        assert c["stats"][nom]=={"p50":median(v),"p95":sorted(v)[37]}
print("Douze flux irréguliers, empreintes de 4 800 000 résultats et 2 920 durées vérifiées.")

alternance=lire("alternance")
assert alternance["demandes"]==10000 and alternance["tours"]==12 and alternance["connexions"]==100
assert set(alternance["cas"])=={"RC7","RC8","GoLots"}
for serie in alternance["cas"].values():
    assert len(serie)==12
    for t in serie:
        assert t["verifies"]==10000 and t["p99Ns"]>=t["p95Ns"]>=t["p50Ns"]>0
        assert t["debit"]==round(1e13/t["dureeNs"])
print("36 passages alternés et 360 000 dépôts SQLite vérifiés.")

from itertools import permutations
longue=lire("latences")
assert longue["version"]==flux["version"] and longue["graine"]==471619
assert longue["ordre"]==[list(x) for x in permutations(["RC7","RC8","GoCompact"])]*10
assert longue["echauffement"]==5 and longue["mesures"]==20 and longue["unite"]=="ns"
assert [c["id"] for c in longue["cas"]]==[c["id"] for c in flux["cas"]]
for c in longue["cas"]:
    entrees,avis=hashlib.sha256(),hashlib.sha256()
    rng=random.Random(longue["graine"])
    for i in range(1500):
        x,y=generer(c["id"],rng)
        if i%25>=5:
            assert x.count("\n")==y.count("\n")==c["dossiers"]==10000
            entrees.update(x.encode())
            avis.update(y.encode())
    assert c["entrees"]==entrees.hexdigest() and c["decisions"]==avis.hexdigest()
    assert set(c["mesures"])==set(c["stats"])=={"RC7","RC8","GoCompact"}
    for nom,v in c["mesures"].items():
        assert len(v)==1200 and min(v)>0 and all(map(isfinite,v))
        assert c["stats"][nom]==dict(p50=median(v),p95=sorted(v)[1139],p99=sorted(v)[1187],maximum=max(v))
print("43 200 mesures, empreintes des 144 000 000 résultats attendus et rangs P95 et P99 vérifiés.")

ecritures=lire("ecritures")
assert ecritures["version"]==flux["version"] and ecritures["demandes"]==10000 and ecritures["connexions"]==100 and ecritures["tours"]==24
assert ecritures["ordre"]==[list(x) for x in permutations(["SiAlors","SIA2","GoMultiple"])]*4
assert set(ecritures["cas"])=={"SiAlors","SIA2","GoMultiple"}
for serie in ecritures["cas"].values():
    assert len(serie)==24
    for t in serie:
        assert t["verifies"]==10000 and t["p99Ns"]>=t["p95Ns"]>=t["p50Ns"]>0
        assert t["debit"]==round(1e13/t["dureeNs"])
print("720 000 dépôts supplémentaires vérifiés avec les deux compilateurs et les insertions multiples en Go.")

rejeux=lire("rejeux")
assert rejeux["tours"]==12 and rejeux["demandes"]==10000 and rejeux["connexions"]==100
assert set(rejeux["cas"])=={"RC7","RC8","GoMultiple"}
for serie in rejeux["cas"].values():
    assert len(serie)==12
    for t in serie:
        assert t["verifies"]==10000 and t["conflits"]==1000 and t["p99Ns"]>=t["p95Ns"]>=t["p50Ns"]>0
        assert t["debit"]==round(1e13/t["dureeNs"])
print("324 000 rejeux et 36 000 conflits contrôlés après dépôt.")
sources=lire("sources")
assert sources["version"]==autonomie["version"] and sources["tours"]==40
assert [x["Nom"] for x in sources["cas"]]==["1","16","128"]
for cas in sources["cas"]:
    assert set(cas["Mesures"])=={"Go","SIA2"}
    for m in cas["Mesures"].values():
        assert len(m["NS"])==len(m["Octets"])==40
        assert min(m["NS"])>0 and min(m["Octets"])>0
        assert m["P50"]==int(median(m["NS"])) and m["P95"]==sorted(m["NS"])[37]
        assert m["Alloues"]==int(median(m["Octets"]))
    n=int(cas["Nom"])
    h=hashlib.sha256()
    for i in range(4,44):
        tarifs=[]
        appels=[]
        attendu=[]
        for j in range(n):
            seuil=1+(i*17+j*7)%113
            taux=1+(i+j*5)%17
            tarifs.append(f"fonction atelier_{j}(x : entier) : entier\n  si x < {seuil} alors\n    retourner x * {taux}\n  fin\n  retourner x * {taux+1} + {i+1}\nfin\n")
            x=(i*73+j*13)%151
            appels.append(f"  afficher atelier_{j}({x})\n")
            attendu.append(str(x*taux if x<seuil else x*(taux+1)+i+1)+"\n")
        source="".join(tarifs)+f"programme commandes_{i}\n"+"".join(appels)+"fin\n"
        for bloc in (source,"".join(attendu)):
            h.update((str(len(bloc.encode()))+":"+bloc).encode())
    assert h.hexdigest()==cas["Empreinte"]
print("120 sources distinctes et leurs sorties de référence vérifiées.")

livraison=lire("livraison")
assert livraison["series"]==3 and livraison["ordre"]==[["RC7","RC8"],["RC8","RC7"]]*33
assert livraison["echauffements"]==2 and set(livraison["outils"])=={"RC7","RC8"}
assert set(livraison["cas"])=={"colisage","achats","compilateur"}
for cle,suffixe in [("RC7","-1.0.1-rc.7"),("RC8","")]:
    fiche=lire("distribution-sia2"+suffixe)
    binaire=next(b for b in fiche["executables"] if b["nom"]=="siac")
    assert livraison["outils"][cle]=={"version":fiche["version"],"sha256":binaire["sha256"]}
    for nom,cas in livraison["cas"].items():
        # Le compilateur 2.0 a étendu la grammaire. Le relevé de la RC8
        # reste attaché aux octets exacts mesurés lors de sa diffusion.
        source=racine/cas["source"]
        if nom=="compilateur":
            assert cas["source"]=="compilateur/independant.sialors"
            source=racine/"docs/mesures/independant-rc8.sialors"
        elif nom=="achats":
            # Le service avec politique détachée est postérieur à ce relevé.
            assert cas["source"]=="projets/services/achats/principal.sialors"
            source=racine/"banc/autonomie/achats-dev4.sialors"
        assert hashlib.sha256(source.read_bytes()).hexdigest()==cas["sha256"]
        assert set(cas["mesures"])=={"RC7","RC8"}
        serie=cas["mesures"][cle]
        assert len(bytes.fromhex(serie["sha256"]))==32
        if nom=="compilateur":
            assert serie["sha256"]==binaire["sha256"]
        ns=serie["ns"]
        assert len(ns)==66 and all(type(t)==int and t>0 for t in ns)
        valeurs=[v for i,v in enumerate(ns) if i%22>=2]
        assert len(valeurs)==60
        assert serie["p50"]==median(valeurs) and serie["p95"]==sorted(valeurs)[56]
print("396 commandes Mac, signature locale comprise. Durées et empreintes contrôlées.")

courtes=lire("courtes")
assert courtes["version"]==autonomie["version"] and courtes["tours"]==40
assert [c["Nom"] for c in courtes["cas"]]==["colisage","tri","relais"]
for c in courtes["cas"]:
    nom=c["Nom"]
    source=(racine/"projets/controles"/(nom+".sialors")).read_text()
    h=hashlib.sha256()
    vus=set()
    for j in range(4,44):
        if nom=="colisage":
            v=source.replace("complets >= 4","complets >= "+str(j+5)).replace("pieces = 40,","pieces = "+str(50+10*j)+",")
        elif nom=="tri":
            v=source.replace("classe livraison","classe quai_"+str(j)).replace("motif = livraison","motif = quai_"+str(j)).replace("Logistique","Quai "+str(j))
        else:
            v=source.replace("entier = 24","entier = "+str(26+2*j)).replace("heures = 12\n  alors proposer","heures = "+str(j+13)+"\n  alors proposer")
        assert v not in vus and v!=source
        vus.add(v)
        h.update((str(len(v.encode()))+":"+v).encode())
    assert c["Empreinte"]==h.hexdigest()
    assert set(c["Mesures"])=={"Go","SIA2"}
    for m in c["Mesures"].values():
        assert len(m["NS"])==len(m["Octets"])==40
        assert min(m["NS"])>0 and min(m["Octets"])>0
        assert m["P50"]==int(median(m["NS"])) and m["P95"]==sorted(m["NS"])[37]
        assert m["Alloues"]==int(median(m["Octets"]))
print("120 variantes de règles, empreintes et distributions des deux lecteurs vérifiées.")

editions=lire("editions")
assert editions["version"]==courtes["version"] and editions["tours"]==40 and len(editions["cas"])==3
for x,y in zip(editions["cas"],courtes["cas"]):
    assert x["Nom"]==y["Nom"] and x["Empreinte"]==y["Empreinte"] and 0<x["Lignes"]<=128
    assert set(x["Mesures"])=={"Go","SIA2"}
    for m in x["Mesures"].values():
        assert len(m["NS"])==len(m["Octets"])==40 and min(m["NS"])>0
        assert m["P50"]==int(median(m["NS"])) and m["P95"]==sorted(m["NS"])[37]
        assert m["Alloues"]==int(median(m["Octets"]))
deux=lire("deux")
assert all(deux[k]==duel[k]for k in ("version","go","machine","graine","unite","series"))
assert len(deux["cas"])==16
for x,y in zip(deux["cas"],duel["cas"]):
    assert all(x[k]==y[k]for k in ("nom","id","dossiers","changements"))
    assert set(x["stats"])==set(x["mesures"])=={"SiAlors2","Go2"}
    for k,v in x["mesures"].items():
        assert len(v)==100 and all(t>0 and isfinite(t)for t in v)
        assert x["stats"][k]=={"p50":median(v),"p95":sorted(v)[94]}
rafales=lire("rafales")
assert rafales["version"]==duel["version"] and rafales["tours"]==12
assert rafales["ordre"]==[list(t)for t in permutations(["RC7","RC8","GoMultiple"])]*2
assert set(rafales["cas"])==set(rafales["ordre"][0])
for serie in rafales["cas"].values():
    assert len(serie)==12
    for essai in serie:
        ns=essai["latences"]
        assert len(ns)==essai["verifies"]==10000 and min(ns)>0
        assert essai["debit"]==round(1e13/essai["dureeNs"])
        assert len(essai["phases"])==6
        i=0
        for phase,(clients,n) in zip(essai["phases"],[(1,40),(8,320),(32,1280),(100,8000),(8,320),(1,40)]):
            assert phase["clients"]==clients and phase["demandes"]==n
            v=sorted(ns[i:i+n])
            i+=n
            assert phase["p50Ns"]==median(v) and phase["p95Ns"]==v[(n*95-1)//100] and phase["p99Ns"]==v[(n*99-1)//100]
        assert i==10000 and essai["p50Ns"]==median(ns)
        assert essai["p95Ns"]==sorted(ns)[9499] and essai["p99Ns"]==sorted(ns)[9899]
print("120 modifications, 3 200 mesures à deux processeurs et 360 000 reçus à charge variable vérifiés.")

continu=lire("continu")
assert continu["version"]==duel["version"] and continu["tours"]==24
assert continu["ordre"]==rafales["ordre"]*2 and set(continu["cas"])==set(rafales["cas"])
for serie in continu["cas"].values():
    assert len(serie)==24
    for essai in serie:
        assert essai["verifies"]==10000 and essai["conflits"]==0 and essai["debit"]==round(1e13/essai["dureeNs"])
        assert 0<essai["p50Ns"]<=essai["p95Ns"]<=essai["p99Ns"]
print("720 000 dépôts supplémentaires en continu, avec les deux versions de siac et Go optimisé.")
