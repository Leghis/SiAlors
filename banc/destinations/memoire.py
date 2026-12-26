"""Profils d'allocations des trois règles et des quatre lots, à un processeur logique."""
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import runpy
from statistics import median
import subprocess
import sys
from tempfile import TemporaryDirectory

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[1]
DEST = RACINE / "docs/mesures/memoire-projets-v2.json"
scenarios = runpy.run_path(str(ICI/"mesurer.py"))
AVANT, APRES = "2.0.0-dev.3", "2.0.0-dev.4"
ORDRE = [AVANT, APRES, APRES, AVANT] * 3


def profil(ref=None):
    archive = None if ref else json.loads(DEST.read_text())
    resultat = dict(ordre=ORDRE, calculs=10, compilations=2000, cpu=1,
                    fichiers={}, mesures={v: {} for v in (AVANT, APRES)}, stats={})
    with TemporaryDirectory() as dossier:
        temp = Path(dossier)
        for ident in scenarios["PROFILS"]:
            lignes = scenarios["creer"](ident, 0)
            for suffixe, texte in [("csv", scenarios["entree"](lignes)),
                                   ("txt", scenarios["oracle"](ident, lignes))]:
                (temp/(ident+"."+suffixe)).write_text(texte)
                resultat["fichiers"][ident+"."+suffixe] = sha256(texte.encode()).hexdigest()
        if ref:
            for version, cwd in [(AVANT, ref), (APRES, RACINE)]:
                assert subprocess.check_output([cwd/"bin/sialors","version"],text=True).strip() == "SiAlors "+version
                subprocess.run(["go","test","-c","-trimpath","-o",temp/version,
                               ICI/"main.go",ICI/"main_test.go"], cwd=cwd, check=True)
            for version in ORDRE:
                mesures = resultat["mesures"][version]
                for groupe, n in [("Compilation", 2000), ("Destinations", 10)]:
                    args = [temp/version, "-test.run=^$", "-test.bench=^Benchmark"+groupe+"$",
                            "-test.benchmem", "-test.benchtime="+str(n)+"x", "-test.cpu=1"]
                    env = dict(os.environ, SIALORS_LOTS=dossier, SIALORS_TEMOIN=version[6:])
                    texte = subprocess.check_output(args, cwd=ICI, text=True, env=env)
                    for ligne in texte.splitlines():
                        if not ligne.startswith("Benchmark"):
                            continue
                        m = re.fullmatch(r"Benchmark(\S+)\s+(\d+)\s+([\d.]+) ns/op\s+(\d+) B/op\s+(\d+) allocs/op\s*",ligne)
                        assert m and int(m[2]) == n, ligne
                        mesures.setdefault(m[1], []).append([float(m[3]), int(m[4]), int(m[5])])
        else:
            resultat["mesures"] = archive["mesures"]
        for version in [AVANT, APRES]:
            m = resultat["mesures"][version]
            chiffres = resultat["stats"][version] = {}
            noms = {"Compilation/"+k for k in ("tri","relais","colisage")}
            noms.update("Destinations/"+ident+"/"+mode for ident in scenarios["PROFILS"]
                        for mode in ("Reference","SiAlors","Go") if version == APRES or ident!="tarifs")
            assert set(m) == noms, (version, set(m) ^ noms)
            for cas, serie in m.items():
                assert len(serie)==6 and all(len(x)==3 and min(x)>0 for x in serie)
                chiffres[cas] = dict(zip(("ns","octets","allocations"), map(median,zip(*serie)), strict=True))
                if not cas.endswith(("/Reference","/Go")):
                    print(version, cas, chiffres[cas]["octets"], "octets,", chiffres[cas]["allocations"], "allocations")
    if ref:
        DEST.write_text(json.dumps(resultat, indent=2)+"\n")
    else:
        assert resultat == archive


if __name__ == "__main__":
    profil(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None)
