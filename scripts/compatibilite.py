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

for f in sorted(Path("exemples").glob("*/*.sialors")):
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
