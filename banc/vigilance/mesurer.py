"""Évaluation séparée de quatre opérations sur des entrées synthétiques."""

import argparse
import json
import math
import platform
import subprocess
import sys
from collections import Counter
from itertools import product
from pathlib import Path
from statistics import median

from protocole import ICI, MESURES, RACINE, N, graine, jeton, series

LANGUES = ["SiAlors", "Go", "Python", "JavaScript"]
ORDRES = [v[j:] + v[:j] for v in (LANGUES, LANGUES[::-1]) for j in range(4)]
CHAUFFE = 3
PASSAGES = 15


def encode(x):
    return json.dumps(
        x, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode()


def reponse(ligne, proposer=False):
    if ligne != 11:
        return {"action": "vérifier", "ligne": ligne}
    if proposer:
        return {"action": "proposer", "proposition": "Demander un visa", "ligne": 11}
    return {"action": "conserver", "ligne": 11}


def cas():
    # Le calcul de référence sur six profils a déjà été validé par les deux
    # lecteurs avec des fichiers d'entiers. Les cibles restent chez le pilote.
    releve = json.loads((MESURES / "vigilance-v2.json").read_bytes())["controle"][
        "details"
    ]
    groupes = {k: iter(v) for k, v in releve.items()}
    xs, previsions, indicateurs, relectures = [], [], [], []
    for nom, historique, y, _ in series(graine(), N):
        l = next(groupes[nom])
        assert (y, historique[-1]) == (l[0], l[1])
        xs.append(historique)
        previsions.append(
            {
                "valeur": l[6],
                "bas": l[13],
                "haut": l[14],
                "erreur": l[12],
                "temoins": 6,
                "methode": l[8],
                "incertain": l[7],
                "version": "retours-1",
                "dernier": l[1],
                "mediane": l[2],
                "suite": l[9],
                "motif": l[10],
                "politique": "vigilance-1",
            }
        )
        indicateurs.append([6, l[9], l[14] - l[6], l[6]])
        numero = {
            "historique insuffisant": 7,
            "pointe ou rupture à vérifier": 8,
            "nouveau niveau à confirmer": 9,
            "écart récent important": 10,
            "": 11,
        }[l[10]]
        assert (numero < 11) == l[7]
        relectures.append(reponse(numero))
    yield "volume", xs, previsions
    yield "vigilance", indicateurs, relectures
    tri = json.loads((MESURES / "classement-v2.json").read_bytes())
    lignes = [
        v for nom in ("controle", "confirmation") for v in tri[nom]["second"]["details"]
    ]
    yield "messages", [v["message"] for v in lignes], [v["classique"] for v in lignes]
    # Parcourir tous les bords de seuil et d'expiration avant le mélange.
    possibilites = list(
        product(
            [0, 1],
            [0, 1],
            [0, 1],
            [-1, 0, 59, 60, 61, 99, 100, 101],
            [-1, 0, 1, 299, 300, 301],
        )
    )
    lot, attendus = [], []
    for i in range(10000):
        f, a, c, s, t = possibilites[(i * 131 + 13) % len(possibilites)]
        if i >= len(possibilites) and i % 2 == 0:
            f, a, c, s, t = 0, 0, 1, 60 + i % 41, i % 301
        lot.append([f, a, c, s, t])
        gardes = [not (f or a), bool(c), 0 <= t < 300, 60 <= s <= 100, False]
        attendus.append(reponse(7 + gardes.index(False), True))
    yield "concordance", lot, attendus


def executer(langue, operation, entrees, sorties, n, dossier=ICI):
    cible = {
        "Go": ["bin/" + dossier.name, "Go"],
        "SiAlors": ["bin/" + dossier.name, "SiAlors"],
        "Python": [sys.executable, "-B", dossier / "temoin.py"],
        "JavaScript": ["node", dossier / "temoin.mjs"],
    }[langue]
    with subprocess.Popen(
        [*cible, operation, str(n)],
        cwd=RACINE,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
    ) as p:
        try:
            p.stdin.write(entrees)
            p.stdin.close()
            ns, pics = [], []
            empreinte = encode(sorties)
            for passage in range(n):
                t, pic = (int(z) for z in p.stdout.readline().split())
                assert t > 0 and pic > 0
                courant = json.loads(p.stdout.readline())
                if courant != sorties or encode(courant) != empreinte:
                    assert len(courant) == len(sorties)
                    i = next(
                        i
                        for i, a in enumerate(courant)
                        if encode(a) != encode(sorties[i])
                    )
                    raise AssertionError(
                        (langue, operation, passage, i, courant[i], sorties[i])
                    )
                ns.append(t)
                pics.append(pic)
            assert not p.stdout.read() and p.wait(timeout=30) == 0
            return {"ns": ns, "picOctets": max(pics)}
        finally:
            if p.poll() is None:
                p.kill()


def resume(passages):
    premiers = [p["ns"][0] for p in passages]
    v = [n for p in passages for n in p["ns"][CHAUFFE:]]
    assert len(v) == len(ORDRES) * PASSAGES and all(
        x > 0 for p in passages for x in p["ns"]
    )
    return {
        "premier": median(premiers),
        "p50": median(v),
        "p95": sorted(v)[math.ceil(0.95 * len(v)) - 1],
        "p99": sorted(v)[math.ceil(0.99 * len(v)) - 1],
        "picOctets": max(p["picOctets"] for p in passages),
    }


def banc(path, verifier, jeux=cas, dossier=ICI):
    if verifier:
        d = json.loads(path.read_text())
        assert (d["version"], d["ordres"], d["chauffe"], d["mesures"]) == (
            "2.0.0-dev.8",
            ORDRES,
            CHAUFFE,
            PASSAGES,
        )
    else:
        d = {
            "version": "2.0.0-dev.8",
            "ordres": ORDRES,
            "chauffe": CHAUFFE,
            "mesures": PASSAGES,
            "unite": "ns",
            "systeme": platform.system() + " " + platform.machine(),
            "logiciels": {
                "Go": subprocess.check_output(["go", "version"], text=True).strip(),
                "JavaScript": subprocess.check_output(
                    ["node", "--version"], text=True
                ).strip(),
                "Python": platform.python_version(),
            },
            "cas": {},
        }
    for op, lot, attendus in jeux():
        entrees = encode(lot)
        branches = Counter(
            str(l["ligne"])
            if "ligne" in l and "classe" not in l
            else l.get("classe", l.get("methode"))
            for l in attendus
        )
        informations = {
            "dossiers": len(lot),
            "entrees": jeton(entrees),
            "reponses": jeton(encode(attendus)),
            "distribution": dict(branches),
        }
        if verifier:
            r = d["cas"][op]
            assert all(r[k] == v for k, v in informations.items())
            for l in LANGUES:
                executer(l, op, entrees, attendus, 1, dossier)
                assert resume(r["bruts"][l]) == r["stats"][l]
        else:
            bruts = {k: [] for k in LANGUES}
            for i, ordre in enumerate(ORDRES, 1):
                for langage in ordre:
                    bruts[langage].append(
                        executer(langage, op, entrees, attendus, CHAUFFE + PASSAGES, dossier)
                    )
                print(op, "· permutation", i, "sur", len(ORDRES), flush=True)
            stats = {l: resume(v) for l, v in bruts.items()}
            r = {**informations, "bruts": bruts, "stats": stats}
            d["cas"][op] = r
        print(
            op,
            len(lot),
            "lignes conformes",
            {l: round(v["p50"] / 1e6, 4) for l, v in r["stats"].items()},
            flush=True,
        )
    if not verifier:
        path.write_bytes(encode(d) + b"\n")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--sortie", type=Path, default=MESURES / "vigilance-temps-v2.json")
    p.add_argument("--verifier", action="store_true")
    a = p.parse_args()
    banc(a.sortie, a.verifier)
