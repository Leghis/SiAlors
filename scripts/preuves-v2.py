"""Recalculer les preuves de la branche de développement sans dépendance réseau."""
import hashlib
from itertools import permutations
import json
from math import isfinite
from pathlib import Path
import random
import runpy
from statistics import median

root = Path(__file__).resolve().parents[1]
def lire(nom):
    return json.loads((root/"docs/mesures"/(nom+"-v2.json")).read_text())
dev="2.0.0-dev.9"
version="SiAlors "+dev
synthese=runpy.run_path(str(root/"banc/autonomie/repliquer.py"))["synthese"]
for brut,bilan in (("repetitions","mediane160"),("confirmation","seconde")):
    assert synthese(lire(brut),("2.0.0-dev.8",dev))==lire(bilan)
for version_id in ("A","B"):
    for etape in ("autonomie","phases"):
        a,b=[lire(k)[version_id][etape]["cas"] for k in ("mediane160","seconde")]
        assert [(x["Nom"],x["Empreinte"]) for x in a]==[(x["Nom"],x["Empreinte"]) for x in b]
for bilan in ("mediane160", "seconde"):
    campagne = lire(bilan)
    for etape in ("autonomie", "phases"):
        avant, apres = (campagne[v][etape]["cas"] for v in ("A", "B"))
        for a, b in zip(avant, apres, strict=True):
            assert (a["Nom"], a["Empreinte"]) == (b["Nom"], b["Empreinte"]), (bilan, etape, a["Nom"])
print("Deux campagnes de compilation, chacune avec 4 séries de 40 par chemin et par version. Empreintes identiques entre les versions.")

def durees(t,n):
    assert len(t)==n and all(isfinite(v) and v>0 for v in t)
    return dict(p50=median(t),p95=sorted(t)[(n*95-1)//100])

ref=lire("comparatif")
assert ref["versions"]["SiAlors"]==version and len(ref["cas"])==16
for nom,coeurs in (("duel","14"),("deux","2")):
    rapport=lire(nom)
    assert rapport["version"]==version and rapport["series"]==100
    for a,c in zip(ref["cas"],rapport["cas"],strict=True):
        for k in ("id","dossiers","changements"):
            assert a[k]==c[k]
        assert c["dossiers"]==10000 and a["avisVerifies"]==20000
        assert set(c["mesures"])=={m+n for n in coeurs for m in ("Go","SiAlors")}
        for k,t in c["mesures"].items():
            assert c["stats"][k]==durees(t,100)
print("16 situations, 9 600 mesures à un, deux et quatre processeurs vérifiées.")

assert runpy.run_path(str(root/"banc/v2/previsions.py"))["donnees"]()==lire("previsions")
print("3 000 prévisions reproduites avec les deux lecteurs.")
def verifier_stockage(nom, n, source):
    test=lire(source+nom)
    assert test["version"]==version and test["tours"]==n
    assert (test["demandes"], test["connexions"]) == (10000, 100)
    assert test["ordre"]==[list(p) for p in permutations(("Dev8","Dev9","GoMultiple"))]*(n//6)
    assert set(test["cas"])==set(test["ordre"][0])
    for mesures in test["cas"].values():
        assert len(mesures)==n
        for essai in mesures:
            assert essai["verifies"]==10000 and essai["conflits"]==0
            assert essai["debit"]==round(1e13/essai["dureeNs"])
            assert essai["p99Ns"]>=essai["p95Ns"]>=essai["p50Ns"]>0
            if nom=="rafales":
                ns=essai["latences"]
                assert len(ns)==10000 and min(ns)>0
                i=0
                for ph,(clients,nb) in zip(essai["phases"],[(1,40),(8,320),(32,1280),(100,8000),(8,320),(1,40)],strict=True):
                    assert (ph["clients"],ph["demandes"])==(clients,nb)
                    t=ns[i:i+nb]
                    assert ph["p50Ns"]==median(t)
                    for p in (95,99):
                        assert ph[f"p{p}Ns"]==sorted(t)[(nb*p-1)//100]
                    i+=nb
                assert (essai["p50Ns"],essai["p95Ns"],essai["p99Ns"])==(median(ns),sorted(ns)[9499],sorted(ns)[9899])
    return test

for nom, n in (("continu", 24), ("rafales", 12)):
    depart, retour = [verifier_stockage(nom, n, prefixe) for prefixe in ("", "dev.9-confirmation/")]
    assert depart.pop("cas") != retour.pop("cas")
    assert depart == retour
    controle=verifier_stockage(nom,n,"dev.9-controle/")
    del controle["cas"]
    assert controle==depart
print("1 080 000 reçus supplémentaires au contrôle isolé.")
print("2 160 000 reçus vérifiés en deux campagnes, avec les rangs des rafales.")

quais=runpy.run_path(str(root/"banc/v2/quais.py"))["campagne"](valider=True)
assert quais["version"]==version+" · SIA2" and quais["lots"]==180
print("Huit quais, 180 lots, neuf chemins et 1 801 440 lignes par chemin vérifiés.")
essais=runpy.run_path(str(root/"banc/v2/quais.py"))["variations"](valider=True)
assert len(essais)==3 and all(v["lots"]==90 and v["version"]==quais["version"] for v in essais.values())
print("Trois profils supplémentaires sur les huit quais, 2 702 160 lignes par chemin vérifiées.")
banc=runpy.run_path(str(root/"banc/flux/mesurer.py"))
assert len(banc["CAS"])==18
for nom,n,graine in [("flux",40,10391),("latences",1200,471619)]:
    test=lire(nom)
    assert tuple(x["id"]for x in test["cas"])==banc["CAS"]
    assert test["version"]==version and test["graine"]==graine and test["unite"]=="ns"
    if n==1200:
        assert test["ordre"]==[list(c)for c in permutations(("Dev8","Dev9","GoCompact"))]*10
    for c in test["cas"]:
        rng=random.Random(graine)
        entrees,sorties=hashlib.sha256(),hashlib.sha256()
        groupes,taille=(60,25) if n==1200 else (4,15)
        for i in range(groupes*taille):
            x,y=banc["creer"](c["id"],rng)
            if i%taille>=5:
                assert x.count("\n")==y.count("\n")==c["dossiers"]==10000
                entrees.update(x.encode())
                sorties.update(y.encode())
        assert c["entrees"]==entrees.hexdigest() and c["decisions"]==sorties.hexdigest()
        modes={"Dev8","Dev9","GoCompact"} if n==1200 else {"SiAlors","Reference","Go","JavaScript","Python","GoCompact"}
        if n==40 and c["id"]=="capteurs":
            modes.add("GoPrepare")
        assert set(c["mesures"])==set(c["stats"])==modes
        for k,t in c["mesures"].items():
            stats=durees(t,n)
            if n==1200:
                stats.update(p99=sorted(t)[1187],maximum=max(t))
            assert stats==c["stats"][k]
    print(n,"fichiers par situation, empreintes et rangs contrôlés.")

# Garder la première série comme référence. Les données de cette série viennent
# d’être régénérées ligne à ligne. La seconde doit avoir les mêmes empreintes.
initial=lire("latences")
deuxieme=lire("dev.9-confirmation/latences")
anciens=initial.pop("cas")
nouveaux=deuxieme.pop("cas")
assert initial==deuxieme and initial["echauffement"]==5 and initial["mesures"]==20
for a,b in zip(anciens,nouveaux,strict=True):
    premiere,autre=a.pop("mesures"),b.pop("mesures")
    a.pop("stats")
    stats=b.pop("stats")
    assert a==b and premiere!=autre and set(premiere)==set(autre)==set(stats)
    for k,t in autre.items():
        bilan=durees(t,1200)
        bilan.update(p99=sorted(t)[1187],maximum=max(t))
        assert stats[k]==bilan
print("Deuxième campagne sur 18 situations et 21 600 fichiers, mêmes empreintes, mêmes rotations et rangs vérifiés.")

allocations=lire("allocations")
assert (allocations["lotsParSerie"],allocations["colis"])==(20,10000)
assert runpy.run_path(str(root/"banc/v2/memoire.py"))["synthese"](allocations["mesures"])==allocations["stats"]
print("Compteurs mémoire des quatre programmes vérifiés sur cinq séries.")

nouveaux=runpy.run_path(str(root/"banc/destinations/mesurer.py"))["campagne"](valider=True)
assert nouveaux["version"]==version+" · SIA2" and nouveaux["reference"]=="2.0.0-dev.8"
runpy.run_path(str(root/"banc/destinations/editeurs.py"))["campagne"]()
print("240 lots de colis et de tarifs, positions et délais sur 480 sessions d'édition vérifiés.")
runpy.run_path(str(root/"banc/destinations/memoire.py"))["profil"]()

avis=runpy.run_path(str(root/"banc/avis/mesurer.py"))["campagne"]
def protocole_avis(fichier):
    r=avis(valider=True,chemin=root/"docs/mesures"/fichier)
    assert r["moteur"]==dev and len(r["cas"])==6
    for c in r["cas"]:
        assert c["erreurs"]==0 and c["avis"]==2*c["dossiers"]
        del c["mesures"],c["stats"]
    return r
assert protocole_avis("avis-v2.json")==protocole_avis("dev.9-confirmation/avis-v2.json")
print("Calcul et JSON sur deux métiers, six tailles et quatre langages, deux campagnes conformes.")

# Les cibles restent chez le contrôleur de prévisions.
import subprocess
import sys
for script in ("qualifier.py","verifier.py"):
    subprocess.run([sys.executable,"-B",root / "banc/vigilance" / script],cwd=root,check=True)
subprocess.run([sys.executable,"-B",root / "banc/donnees/verifier.py"],cwd=root,check=True)
subprocess.run([sys.executable,"-B",root / "banc/relais/verifier.py"],cwd=root,check=True)
for script in ("verifier.py", "conduite.py", "mesurer.py"):
    subprocess.run([sys.executable, "-B", root / "banc/distribution" / script], cwd=root, check=True)
for serie in ("", "dev.9-confirmation/"):
    fichier = root / "docs/mesures" / serie / "decisions-distribution-v2.json"
    subprocess.run([sys.executable, "-B", root / "banc/distribution/decisions.py", "--verifier", "--sortie", fichier], cwd=root, check=True)
