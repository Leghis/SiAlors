"""Reproduction du comparatif des avis et validation de l’intégralité des sorties."""

import argparse
import json
import os
import platform
import subprocess
import sys
from collections import Counter
from decimal import Decimal
from hashlib import sha256
from math import ceil
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[2]
ICI = Path(__file__).resolve().parent
SORTIE = ROOT / "docs/mesures/avis-v2.json"
VOIES = ["SiAlors", "Go", "Python", "JavaScript"]
ORDRE = [a[j:] + a[:j] for a in (VOIES, VOIES[::-1]) for j in range(len(a))]
EDITION = "2.0.0-dev.9"
PASSAGES = 15
CHAUFFE = 2
SITUATIONS = [
    ("retours", 1),
    ("retours", 5),
    ("retours", 10000),
    ("support", 1),
    ("support", 6),
    ("support", 10000),
]


def lot(nom, n):
    if nom == "retours":
        entete = "id,montant,jours"
        petit = (ROOT / "exemples/avis/retours.csv").read_text().splitlines()[1:]
        montants = [
            "100.00",
            "100.01",
            "100.000000",
            "100.000001",
            "0.000001",
            "99.999999",
            "2199.95",
            "100.00",
        ]

        def ligne(i):
            return f"R{i},{montants[(i * 3 + 5) % len(montants)]},{(i * 7 + 19) % 38}"

        temoin = "R10000,100.00,30"
    else:
        entete = "id,réponse,attente"
        petit = [
            "42,aucune,70 min",
            "43,automatique,120 min",
            "44,aucune,190 min",
            "45,aucune,270 min",
            "46,humaine,300 min",
            "47,inconnue,340 min",
        ]
        etats = ["automatique", "inconnue", "aucune", "humaine"]
        delais = [0, 60, 119, 120, 121, 170, 239, 240, 241, 250, 400]

        def ligne(i):
            return f"T{i},{etats[(i * 7) % 4]},{delais[(i * 3) % len(delais)]} min"

        temoin = "T10000,automatique,120 min"
    copie = petit[:n]
    if n == 1 and nom == "support":
        copie = [petit[1]]
    if n > len(petit):
        copie.extend(ligne(i) for i in range(len(petit) + 1, n))
        copie.append(temoin)
    assert len(copie) == n
    return ("\n".join([entete, *copie]) + "\n").encode("utf-8")


def attendu(nom, brut):
    # Oracle déclaratif indépendant, valeurs décimales exactes et ensembles de cas.
    def avis(action, motif, branche, ligne):
        return dict(action=action, motif=motif, branche=branche, ligne=ligne)

    revue = avis("proposer", "Revue simplifiée", 3, 6)
    retour_verifier = avis("vérifier", "", 2, 5)
    delai = avis("proposer", "Hors délai", 1, 4)
    courant = avis("conserver", "", 4, 7)
    prioritaire = avis("proposer", "Prioritaire", 3, 6)
    stabilite = {"inconnue": avis("vérifier", "", 1, 4), "humaine": avis("conserver", "", 2, 5)}
    compteur = Counter(dict(action=0, branche=0, identique=0, ligne=0, motif=0))
    details = []
    for ligne in brut.decode().splitlines()[1:]:
        ident, x, y = ligne.split(",")
        if nom == "retours":
            prix = Decimal(x)
            if int(y) not in range(31):
                a, b = delai, delai
            elif prix == Decimal("100"):
                a, b = revue, retour_verifier
            else:
                a = b = revue if prix < 100 else retour_verifier
        elif x in stabilite:
            a = b = stabilite[x]
        else:
            minutes = int(y.split()[0])
            a, b = [(courant, courant), (courant, prioritaire), (prioritaire, prioritaire)][
                (minutes // 60 >= 2) + (minutes // 60 >= 4)
            ]
        nature = "action" if a != b else "identique"
        compteur[nature] += 1
        ecarts = dict(
            action=a["action"] != b["action"],
            motif=a["motif"] != b["motif"],
            branche=a["branche"] != b["branche"],
            ligne=a["ligne"] != b["ligne"],
        )
        details.append(dict(id=ident, avant=a, apres=b, ecarts=ecarts, nature=nature))
    assert len(set(x["id"] for x in details)) == len(details)
    return dict(total=len(details), categories=compteur, details=details)


def encoder(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()


def statistiques(s):
    assert s and all(type(n) is int and n > 0 for n in s)
    return dict(
        p50=median(s),
        p95=sorted(s)[ceil(0.95 * len(s)) - 1],
        p99=sorted(s)[ceil(0.99 * len(s)) - 1],
        maximum=max(s),
    )


def analyser(mesures):
    t = {"premierCalcul": [], "premierRapport": [], "calcul": [], "rapport": [], "memoireMax": []}
    for groupe in mesures:
        assert len(groupe) == 1 + CHAUFFE + PASSAGES
        t["premierCalcul"].append(groupe[0][0])
        t["premierRapport"].append(groupe[0][1])
        t["memoireMax"].append(max(x[2] for x in groupe))
        for a, b, rss in groupe:
            assert all(type(k) is int and k > 0 for k in (a, b, rss))
        for a, b, _ in groupe[1 + CHAUFFE :]:
            t["calcul"].append(a)
            t["rapport"].append(b)
    return {k: statistiques(v) for k, v in t.items()}


def passage(voie, nom, brut, oracle):
    commandes = {
        "SiAlors": [ROOT / "bin/avis", "SiAlors"],
        "Go": [ROOT / "bin/avis", "Go"],
        "Python": [sys.executable, "-B", ICI / "temoin.py"],
        "JavaScript": ["node", ICI / "temoin.mjs"],
    }
    total = 1 + CHAUFFE + PASSAGES
    # Les opérateurs reçoivent les mêmes octets. Le parent lit chaque résultat
    # complet, pas une empreinte ni un échantillon des différences.
    mesures = []
    with subprocess.Popen(
        [*commandes[voie], nom, str(total)],
        cwd=ROOT,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        env=dict(os.environ, GOMAXPROCS="1"),
    ) as p:
        try:
            p.stdin.write(brut)
            p.stdin.close()
            for i in range(total):
                ns = list(map(int, p.stdout.readline().split()))
                rep = p.stdout.readline()
                if rep != oracle:
                    raise ValueError(f"Rapport différent, voie {voie}, {nom}, passage {i + 1}")
                mesures.append(ns)
            assert not p.stdout.read() and p.wait(timeout=30) == 0
        except BaseException:
            p.kill()
            raise
    return mesures


def verifier_clients(nom, brut, sorties):
    tab = (
        ["exemples/avis/regle.sialors", "exemples/avis/inclusive.sialors"]
        if nom == "retours"
        else ["exemples/support/avant.sialors", "exemples/support/apres.sialors"]
    )
    from tempfile import TemporaryDirectory

    with TemporaryDirectory() as d:
        csv = Path(d) / "lot.csv"
        csv.write_bytes(brut)
        for pilote in ["sialors", "siac"]:
            out = subprocess.check_output(
                [ROOT / "bin" / pilote, "--jsonl", "avis", "comparer", *tab, csv], cwd=ROOT
            )
            assert out == b"".join(encoder(x) + b"\n" for x in sorties), pilote
            obj = json.loads(
                subprocess.check_output(
                    [ROOT / "bin" / pilote, "--json", "avis", "comparer", *tab, csv], cwd=ROOT
                )
            )
            assert obj["details"] == sorties and obj["total"] == len(sorties) and obj["moteur"] == EDITION
            assert obj["categories"] == {
                k: sum(x["nature"] == k for x in sorties)
                for k in ("action", "motif", "branche", "ligne", "identique")
            }


def campagne(valider=False, court=False, chemin=SORTIE):
    if not __debug__:
        raise RuntimeError("Les assertions de vérification sont obligatoires")
    ancien = json.loads(chemin.read_text()) if valider else None
    ordre = ORDRE[:1] if court else ORDRE
    meta = dict(
        moteur=EDITION,
        unite="ns",
        memoire="octets, pic RSS du processus",
        ordre=ordre,
        chauffe=CHAUFFE,
        passages=PASSAGES,
        cas=[],
    )
    if not valider:
        assert (
            subprocess.check_output([ROOT / "bin/sialors", "version"], text=True).strip()
            == "SiAlors " + EDITION
        )
        meta["outils"] = {
            "Python": platform.python_version(),
            "JavaScript": subprocess.check_output(["node", "--version"], text=True).strip(),
            "Go": subprocess.check_output(["go", "env", "GOVERSION"], text=True).strip(),
        }
    else:
        meta["outils"] = ancien["outils"]
    for index, (nom, n) in enumerate(SITUATIONS):
        brut = lot(nom, n)
        rep = attendu(nom, brut)
        if n == 10000:
            assert rep["categories"]["action"] > 200 and rep["details"][-1]["nature"] == "action"
            assert rep["categories"]["identique"] > 200
        oracle = encoder(rep) + b"\n"
        if valider:
            mesures = ancien["cas"][index]["mesures"]
            assert set(mesures) == set(VOIES)
        else:
            verifier_clients(nom, brut, rep["details"])
            mesures = {k: [] for k in VOIES}
            for groupe in ordre:
                for voie in groupe:
                    mesures[voie].append(passage(voie, nom, brut, oracle))
        assert all(len(v) == len(ordre) for v in mesures.values())
        stats = {k: analyser(v) for k, v in mesures.items()}
        item = dict(
            id=nom + "-" + str(n),
            dossiers=n,
            avis=2 * n,
            entrees=sha256(brut).hexdigest(),
            sorties=sha256(oracle[:-1]).hexdigest(),
            octets=len(oracle) - 1,
            categories=rep["categories"],
            relectures=[
                sum(x[k]["action"] == "vérifier" for x in rep["details"]) for k in ("avant", "apres")
            ],
            erreurs=0,
            mesures=mesures,
            stats=stats,
        )
        meta["cas"].append(item)
        print(
            item["id"], item["categories"], {k: x["calcul"]["p50"] for k, x in stats.items()}, flush=True
        )
    if valider:
        assert meta == ancien
    elif not court:
        chemin.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    return meta


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--verifier", action="store_true")
    p.add_argument("--court", action="store_true")
    p.add_argument("--sortie", type=Path, default=SORTIE)
    args = p.parse_args()
    campagne(args.verifier, args.court, args.sortie)
