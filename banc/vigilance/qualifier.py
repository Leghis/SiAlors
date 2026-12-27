"""Comparer les prévisions avant d’examiner les cibles de contrôle."""

import argparse
import json
import shutil
import statistics
import subprocess
import tempfile
from collections import Counter
from pathlib import Path

from protocole import ICI, MESURES, RACINE, N, graine, jeton, jumeaux, series

SORTIE = MESURES / "vigilance-v2.json"


def lancer(racine, version, lot, detail=False):
    lignes = []
    source = (
        ICI / "diagnostic.sialors" if detail else ICI.parent / "v2/previsions.sialors"
    )
    for cli in ["siac", "sialors"]:
        exe = racine / "bin" / cli
        identite = subprocess.check_output([exe, "version"], text=True).strip()
        assert identite.split()[1] == version, identite
        sorties = []
        with tempfile.TemporaryDirectory() as d:
            shutil.copy(source, d)
            for i in range(0, len(lot), 400):
                # Le processus ne reçoit que 23 entiers passés par série.
                texte = "".join(
                    f"{n}\n" for _, xs, _, _ in lot[i : i + 400] for n in xs
                )
                (Path(d) / "historique.txt").write_text(texte)
                sorties.extend(
                    subprocess.check_output(
                        [exe, "executer", source.name, "--lire", "historique.txt"],
                        text=True,
                        timeout=40,
                        cwd=d,
                    ).splitlines()
                )
        assert len(sorties) == len(lot)
        lignes.append(sorties)
    assert lignes[0] == lignes[1]
    valeurs = []
    for l in lignes[0]:
        v, doute, methode, mediane, *reste = l.split("|")
        assert doute in ("vrai", "faux")
        r = [int(v), doute == "vrai", methode, int(mediane)]
        if detail:
            dernier, suite, motif, erreur, n, bas, haut, vserie, politique = reste
            assert vserie == "retours-1" and politique == "vigilance-1" and int(n) == 6
            assert bool(motif) == r[1] and 0 <= int(bas) <= r[0] <= int(haut)
            r.extend(
                [int(dernier), int(suite), motif, int(erreur), int(bas), int(haut)]
            )
        valeurs.append(r)
    return valeurs


def erreurs(lot):
    if not lot:
        return {
            "n": 0,
            "erreur": None,
            "reference": None,
            "dernier": None,
            "mediane": None,
        }

    def ecart(i):
        return round(statistics.mean(abs(l[0] - l[i]) for l in lot), 6)

    return {
        "n": len(lot),
        "erreur": ecart(6),
        "reference": ecart(3),
        "dernier": ecart(1),
        "mediane": ecart(2),
    }


def resume(lot):
    a = [x for x in lot if not x[4]]
    b = [x for x in lot if not x[7]]
    return {
        "tous": erreurs(lot),
        "sansAlerteDev3": erreurs(a),
        "sansAlerteDev6": erreurs(b),
        "sansAlerteCommuns": erreurs([x for x in b if not x[4]]),
        "aRelireDev3": len(lot) - len(a),
        "aRelireDev6": len(lot) - len(b),
        "nouvellesAlertes": sum(x[7] for x in a),
        "alertesLevees": sum(x[4] for x in b),
        "parMotif": dict(Counter(x[10] for x in lot if x[7])),
        "derniereMeilleure": sum(abs(x[0] - x[1]) < abs(x[0] - x[6]) for x in lot),
    }


def comparer(titre, lot, ancien, actuel, controle):
    groupes = {}
    for (nom, xs, y, duree), a, b, c in zip(lot, ancien, actuel, controle, strict=True):
        assert b[:4] == c
        assert b[3] == a[3] == int(statistics.median(xs[-12:]) + 0.5)
        assert b[4] == xs[-1]
        ligne = [
            y,
            xs[-1],
            a[3],
            a[0],
            a[1],
            a[2],
            b[0],
            b[1],
            b[2],
            b[5],
            b[6],
            duree,
            b[7],
            b[8],
            b[9],
        ]
        groupes.setdefault(nom, []).append(ligne)
    if titre == "jumeaux":
        for a, b in zip(*groupes.values(), strict=True):
            assert a[1:] == b[1:]
    chiffres = {}
    for nom, g in groupes.items():
        chiffres[nom] = resume(g)
        if nom == "Rupture":
            chiffres[nom]["parDuree"] = [
                resume([l for l in g if l[11] == d]) for d in range(1, 8)
            ]
    return {
        "calculs": chiffres,
        "global": resume([v for g in groupes.values() for v in g]),
        "entrees": jeton(
            json.dumps(lot, ensure_ascii=False, separators=(",", ":")).encode()
        ),
        "details": groupes,
    }


def construire(dev3=None, dev5=None, temoin=None):
    seed = graine()
    edition = "2.0.0-dev.9"
    d = {
        "version": edition,
        "graine": seed,
        "colonnes": [
            "cible",
            "dernier",
            "mediane",
            "dev3",
            "alerte3",
            "methode3",
            "dev6",
            "alerte6",
            "methode6",
            "suite",
            "motif",
            "dureeReelle",
            "erreurPasse",
            "bas",
            "haut",
        ],
    }
    ensembles = [
        ("historique", series(393037, 500)),
        ("controle", series(seed, N)),
        ("jumeaux", list(jumeaux(seed, N))),
    ]
    for titre, lot in ensembles:
        courant = lancer(RACINE, edition, lot, True)
        controle = lancer(RACINE, edition, lot)
        if dev3 is not None:
            ancien = lancer(dev3, "2.0.0-dev.3", lot)
            assert ancien == lancer(dev5, "2.0.0-dev.5", lot)
        else:
            lignes = temoin[titre]["details"]
            it = {k: iter(v) for k, v in lignes.items()}
            ancien = [
                [a[3], a[4], a[5], a[2]] for a in [next(it[nom]) for nom, *_ in lot]
            ]
        result = comparer(titre, lot, ancien, courant, controle)
        if titre == "historique":
            for sous, colonnes in [
                ("dev.3/", [0, 1, 2, 3, 4, 5]),
                ("dev.5/", [0, 1, 2, 3, 4, 5]),
                ("", [0, 1, 2, 6, 7, 8]),
            ]:
                historique = json.loads(
                    (MESURES / (sous + "previsions-v2.json")).read_text()
                )
                for groupe in historique["cas"]:
                    assert groupe["resultats"] == [
                        [x[i] for i in colonnes]
                        for x in result["details"][groupe["nom"]]
                    ]
        for nom, infos in result["calculs"].items():
            print(
                titre,
                nom,
                infos["tous"]["erreur"],
                "relectures",
                infos["aRelireDev3"],
                infos["aRelireDev6"],
                "sans alerte",
                infos["sansAlerteDev3"]["reference"],
                infos["sansAlerteDev6"]["erreur"],
                flush=True,
            )
        d[titre] = result
    profil = d["controle"]["calculs"]["Rupture"]
    base = profil["sansAlerteDev3"]["reference"]
    obtenu = profil["sansAlerteDev6"]["erreur"]
    d["objectif"] = {
        "reduction": None if obtenu is None else round(100 * (base - obtenu) / base, 4),
        "erreurDiviseeParDeux": obtenu is not None and obtenu * 2 <= base,
        "relecturesRuptures": profil["aRelireDev6"] <= profil["aRelireDev3"],
        "relecturesGlobales": d["controle"]["global"]["aRelireDev6"]
        <= d["controle"]["global"]["aRelireDev3"],
    }
    print(d["objectif"])
    return d


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    choix = parser.add_mutually_exclusive_group()
    choix.add_argument("--reprendre", action="store_true", help="Recalculer contre les lignes historiques figées de la dev.8")
    choix.add_argument("--references", nargs=2, type=Path, metavar=("DEV3", "DEV5"))
    args = parser.parse_args()
    if args.references or args.reprendre:
        if args.reprendre:
            precedent = json.loads((MESURES/"dev.8/vigilance-v2.json").read_bytes())
            assert precedent["version"] == "2.0.0-dev.8"
            resultat = construire(temoin=precedent)
            assert resultat == {**precedent, "version": "2.0.0-dev.9"}
        else:
            resultat = construire(*(p.resolve() for p in args.references))
        SORTIE.write_text(
            json.dumps(resultat, ensure_ascii=False, separators=(",", ":")) + "\n"
        )
    else:
        attendu = json.loads(SORTIE.read_text())
        assert construire(temoin=attendu) == attendu
