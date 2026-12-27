"""Lire localement des relevés volontaires. Ne publie et ne conserve aucune fiche."""

import argparse
import json
from pathlib import Path
from statistics import median

VERSION = "2.0.0-dev.9"
OUTILS = ("sialors", "tableur")


def exiger(oui):
    if not oui:
        raise ValueError("Relevé incomplet, dupliqué ou incompatible avec cette édition.")


def nombre(n):
    return type(n) is int and 0 <= n <= 2**53 - 1


def verifier(d):
    exiger(type(d) is dict and d.get("format") == "sialors-essai-1" and d.get("version") == VERSION)
    if d.get("mode") == "equipe":
        exiger(set(d) == {"format", "version", "mode", "revue"})
        r = d["revue"]
        exiger(type(r) is dict and set(r) == {"lignes", "decision", "dureeMs"})
        exiger(
            type(r["lignes"]) is list
            and len(r["lignes"]) == 6
            and all(x in ("attendu", "ecart", "doute") for x in r["lignes"])
        )
        exiger(r["decision"] in ("revoir", "arreter", "poursuivre") and nombre(r["dureeMs"]))
        return d
    exiger(d.get("mode") == "solo" and set(d) == {"format", "version", "mode", "manches", "reessayer"})
    exiger(d["reessayer"] in ("oui", "non", "sans-avis"))
    exiger(type(d["manches"]) is list and len(d["manches"]) == 2)
    for m in d["manches"]:
        exiger(type(m) is dict and set(m) == {"outil", "tentatives", "erreurs", "aide", "abandon", "dureeMs"})
        exiger(m["outil"] in OUTILS and type(m["aide"]) is bool and type(m["abandon"]) is bool)
        exiger(all(nombre(m[x]) for x in ("tentatives", "erreurs", "dureeMs")))
        exiger(m["tentatives"] == m["erreurs"] + int(not m["abandon"]))
    exiger(d["manches"][0]["outil"] != d["manches"][1]["outil"])
    return d


def synthese(fiches):
    # Un abandon reste au dénominateur. Une comparaison d'erreurs s'appuie
    # seulement sur les paires terminées, y compris les résultats moins favorables.
    solos = [d for d in fiches if d["mode"] == "solo"]
    equipes = [d["revue"] for d in fiches if d["mode"] == "equipe"]
    mesures = {
        outil: [next(m for m in d["manches"] if m["outil"] == outil) for d in solos] for outil in OUTILS
    }
    paires = [t for t in zip(*mesures.values()) if not any(m["abandon"] for m in t)]
    stats = {}
    for outil, manches in mesures.items():
        temps = [m["dureeMs"] for m in manches if not m["abandon"]]
        stats[outil] = dict(
            reussitesEnDixMinutesSansAide=sum(
                not m["aide"] and not m["abandon"] and m["dureeMs"] <= 600000 for m in manches
            ),
            aides=sum(m["aide"] for m in manches),
            abandons=len(manches) - len(temps),
            erreurs=sum(m["erreurs"] for m in manches),
            medianeManchesTermineesMs=median(temps) if temps else None,
        )
    premiers = sum(d["manches"][0]["outil"] == "sialors" for d in solos)
    oui = sum(d["reessayer"] == "oui" for d in solos)
    objectif = None
    if len(solos) == len(paires) == 5 and premiers in (2, 3):
        objectif = (
            stats["sialors"]["reussitesEnDixMinutesSansAide"] >= 4
            and oui >= 2
            and stats["sialors"]["erreurs"] < stats["tableur"]["erreurs"]
        )
    return dict(
        solos=len(solos),
        siAlorsEnPremier=premiers,
        pairesTerminees=len(paires),
        moinsDErreurs=sum(a["erreurs"] < b["erreurs"] for a, b in paires),
        egalites=sum(a["erreurs"] == b["erreurs"] for a, b in paires),
        souhaitsDeRecommencer=oui,
        outils=stats,
        objectifComplet=objectif,
        revues=len(equipes),
        ecarts=sum(r["lignes"].count("ecart") for r in equipes),
        aPreciser=sum(r["lignes"].count("doute") for r in equipes),
        suites={v: sum(r["decision"] == v for r in equipes) for v in ("revoir", "arreter", "poursuivre")},
    )


def lire(fichiers):
    fiches, deja = [], set()
    for f in fichiers:
        exiger(f.is_file() and not f.is_symlink() and f.stat().st_size <= 4096)
        d = verifier(json.loads(f.read_bytes()))
        contenu = json.dumps(d, sort_keys=True)
        exiger(contenu not in deja)
        deja.add(contenu)
        fiches.append(d)
    return synthese(fiches)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("releves", type=Path, nargs="*")
    try:
        print(json.dumps(lire(p.parse_args().releves), indent=2, ensure_ascii=False))
    except (ValueError, OSError, RecursionError):
        raise SystemExit("Relevé non lu. Vérifiez l’édition, le format, la taille et les doublons.")
