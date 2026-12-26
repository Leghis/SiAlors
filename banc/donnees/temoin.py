"""Trois témoins, sur les mêmes colonnes entières que les autres lecteurs."""
from datetime import date, timedelta
import json
import resource
import sys
import time


def choix(ligne, motif=""):
    if motif == "?":
        return {"action": "vérifier", "ligne": ligne}
    if motif:
        return {"action": "proposer", "ligne": ligne, "proposition": motif}
    return {"action": "conserver", "ligne": ligne}


def echeancier(v):
    a, b, attente = v
    limite = date(a // 10000, a // 100 % 100, a % 100) + timedelta(days=30)
    if b < a:
        return choix(6, "?")
    if b > limite.year * 10000 + limite.month * 100 + limite.day:
        return choix(7, "Hors délai")
    return choix(8, "Relancer") if attente >= 7200 else choix(9)


def periode(v):
    compte, jour, prix = v
    if not compte:
        return choix(5)
    if not 20280229 <= jour <= 20280331:
        return choix(6)
    if not 10_000_000 <= prix <= 100_000_001:
        return choix(7)
    return choix(8, "Inclure")


def rapprochement(v):
    recu, evenement, avant, apres, supplement = v
    if not recu or not evenement:
        return choix(7, "?")
    if avant != apres:
        return choix(8, "?")
    return choix(9, "Examiner le complément") if supplement else choix(10)


if __name__ == "__main__":
    calcul = {"echeancier": echeancier, "periode": periode, "rapprochement": rapprochement}[sys.argv[1]]
    lot = json.load(sys.stdin)
    for _ in range(int(sys.argv[2])):
        debut = time.perf_counter_ns()
        reponses = [calcul(x) for x in lot]
        ns = time.perf_counter_ns() - debut
        pic = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        print(ns, pic if sys.platform == "darwin" else 1024 * pic)
        print(json.dumps(reponses, ensure_ascii=False, separators=(",", ":")), flush=True)
