"""Les réponses attendues sont calculées depuis les cas de départ."""
from datetime import date, timedelta
import argparse
from pathlib import Path
import random
import runpy
import sys

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent / "vigilance"))
banc = runpy.run_path(str(ICI.parent / "vigilance" / "mesurer.py"))["banc"]


def jour(d):
    return d.year * 10000 + d.month * 100 + d.day


def attendu(ligne, proposition=None, erreur=False):
    if proposition:
        return dict(action="proposer", proposition=proposition, ligne=ligne)
    return dict(action="vérifier" if erreur else "conserver", ligne=ligne)


def jeux():
    hasard = random.Random(27122026)
    lignes, sorties = [], []
    for i in range(10000):
        a = date(hasard.choice([1999, 2000, 2028, 2029, 2099, 2100]), 1, 1)
        a += timedelta(days=hasard.randrange(365))
        ecart = hasard.choice([-1, 0, 1, 15, 28, 29, 30, 31, 35])
        delai = hasard.choice([0, 60, 7199, 7200, 7201, 36000])
        lignes.append([jour(a), jour(a + timedelta(days=ecart)), delai])
        sorties.append(attendu(6, erreur=True) if ecart < 0 else
                       attendu(7, "Hors délai") if ecart > 30 else
                       attendu(8, "Relancer") if delai >= 7200 else attendu(9))
    yield "echeancier", lignes, sorties
    lignes, sorties = [], []
    for i in range(10000):
        titulaire = int(i % 4 != 0)
        decalage = hasard.randrange(-7, 39)
        date_cible = date(2028, 2, 29) + timedelta(days=decalage)
        valeur = hasard.choice([0, 9999999, 10000000, 12500000, 99999999, 100000000, 100000001, 100000002])
        lignes.append([titulaire, jour(date_cible), valeur])
        sorties.append(attendu(5) if not titulaire else attendu(6) if decalage not in range(32)
                       else attendu(7) if valeur not in range(10000000, 100000002) else attendu(8, "Inclure"))
    yield "periode", lignes, sorties
    lignes, sorties = [], []
    for i in range(10000):
        avant = hasard.randrange(0, 2_000_000_000)
        delta = hasard.choice([0, 0, 0, 0, -1, 1])
        recu, evenement, supplement = int(i % 9 != 0), int(i % 7 != 0), int(i % 5 == 0)
        lignes.append([recu, evenement, avant, avant + delta, supplement])
        sorties.append(attendu(7, erreur=True) if not (recu and evenement)
                       else attendu(8, erreur=True) if delta else attendu(9, "Examiner le complément") if supplement else attendu(10))
    yield "rapprochement", lignes, sorties


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--sortie", type=Path, default=ICI.parents[1] / "docs/mesures/donnees-v2.json")
    p.add_argument("--verifier", action="store_true")
    opts = p.parse_args()
    banc(opts.sortie, opts.verifier, jeux, ICI)
