"""Comparer les résultats JSON à ceux du binaire de référence fourni en argument."""
from pathlib import Path
import json
import subprocess
import sys

ancien = Path(sys.argv[1]).resolve()
nouveau = Path("bin/sialors").resolve()
n = lignes = 0

def controle(*args):
    global n, lignes
    def exec_json(bin):
        return json.loads(subprocess.check_output([bin, "--json", *args]))
    a, b = exec_json(ancien), exec_json(nouveau)
    if a != b:
        raise ValueError((args, a, b))
    if isinstance(a, dict) and "simuler" in args:
        lignes += a["total"]
    n += 1

# Le corpus des règles a son propre historique. Les programmes autonomes
# de la galerie sont confrontés aux lecteurs qui connaissent leurs modules.
for f in sorted(Path("exemples").glob("*/*.sialors")):
    if f.parent.name == "panorama":
        continue
    controle("verifier",f)
    controle("tester",f)
for f in sorted(Path("exemples").glob("*/*.csv")):
    if f.name == "tickets.csv":
        controle("simuler", f.parent/"apres.sialors", f)
        controle("simuler", f.parent/"avant.sialors", f)
        controle("comparer", f.parent/"avant.sialors",f.parent/"apres.sialors",f)
    else:
        controle("simuler", f.parent/"regle.sialors", f)
controle("--module","projets/achats/tarif.sialors","tester","projets/achats/commande.sialors")
print(n,"résultats JSON identiques,",lignes,"lignes en simulation.")

def fonctions_absentes(version):
    """Dépendances connues des programmes de la galerie, par édition."""
    debut = {"0.9.0", "1.0.0"} | {f"1.0.1-rc.{i}" for i in range(1, 8)}
    avant_dates = debut | {"1.0.1-rc.8"} | {f"2.0.0-dev.{i}" for i in range(1, 7)}
    limites = {}
    if version in avant_dates:
        limites["fevrier"] = "fonction « temps.lireDate » inconnue"
    if version in debut:
        for programme in ("canopee", "conduite", "relief", "triangle"):
            limites[programme] = "fonction « quotient » inconnue"
        limites["meteo"] = "fonction « json.decoder » inconnue"
        limites["velos"] = limites["tri"] = "fonction « json.encoder » inconnue"
    if version == "0.9.0":
        for programme in ("ciel", "sonar", "velos"):
            limites[programme] = "module ia : fichier ordinaire absent"
    return limites


def verifier_galerie():
    version = subprocess.check_output([ancien, "version"], text=True).split()[1]
    absentes = fonctions_absentes(version)
    partages = 0
    limites = []
    for f in sorted(Path("exemples/panorama").glob("*.sialors")):
        if f.stem in absentes:
            # Contrôler aussi la raison précise du refus sur les éditions
            # antérieures à la fonction, puis vérifier le programme actuel.
            essai = subprocess.run([ancien, "--json", "verifier", f], capture_output=True)
            raison = json.loads(essai.stdout).get("erreur", "")
            if essai.returncode == 0 or absentes[f.stem] not in raison:
                raise ValueError((version, f, raison))
            for action in ("verifier", "tester", "executer"):
                subprocess.check_output([nouveau, "--json", action, f])
            limites.append(f.stem)
            continue
        controle("verifier", f)
        controle("tester", f)
        if f.stem not in {"signal", "echo"}:
            # Les services réseau restent arrêtés. Seule la sortie des
            # programmes autonomes est comparée, sans temps ni compteurs.
            a, b = (subprocess.check_output([cli, "executer", f]) for cli in (ancien, nouveau))
            if a != b:
                raise ValueError(("sortie différente", f))
        partages += 1
    if sorted(absentes) != limites or partages + len(limites) != 25:
        raise ValueError(("galerie incomplète", limites))
    print(partages, "programmes communs de la galerie. Dépendance absente dans",
          version, "·", ", ".join(limites) or "aucune")


if "--galerie" in sys.argv[2:]:
    verifier_galerie()
