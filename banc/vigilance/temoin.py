"""Témoin spécialisé sur 23 périodes unitaires et le modèle classique du banc."""

import collections
import json
import math
import re
import resource
import sys
import time
from pathlib import Path


def milieu(t):
    return t[(len(t) - 1) // 2] + t[len(t) // 2]


def pente(x):
    def division(a, b):
        return a // b if a >= 0 else -((-a) // b)

    coef = 1000000
    p = sorted(
        division((x[j] - x[i]) * coef, j - i) for i in range(8) for j in range(i + 1, 9)
    )
    m = division(milieu(p), 2)
    v = sorted(n * coef + (9 - i) * m for i, n in enumerate(x))
    return max(0, (v[4] + coef // 2) // coef)


def volume(x):
    if len(x) != 23 or min(x) < 0 or max(x) > 1000000000:
        raise ValueError

    def methode(k, n):
        if k == 0:
            return (milieu(sorted(x[max(0, n - 12) : n])) + 1) // 2
        if k == 1:
            return x[n - 1]
        if k == 2:
            return pente(x[n - 9 : n])
        return x[n - k + 1]

    pertes = [sum(abs(x[i] - methode(k, i)) for i in range(9, 17)) for k in range(10)]
    options = [
        k
        for k in range(1, 10)
        if pertes[k] * 4 < 3 * pertes[0] and (k < 3 or 2 * pertes[k] < pertes[0])
    ]
    elu = min([0, *options], key=pertes.__getitem__)

    def estimer(n):
        nb = 0
        for s in range(1, min(8, n - 9) + 1):
            avant = sorted(x[max(0, n - s - 12) : n - s])
            apres = x[n - s : n]
            a, b = min(apres), max(apres)
            if b - a > max(6, a // 8):
                break
            centre = (milieu(avant) + 1) // 2
            r = max(4, centre // 10, 3 * milieu(sorted(abs(y - centre) for y in avant)))
            if a > centre + r or b < centre - r:
                nb = s
                valeur = (sum(apres) + s // 2) // s
                repete = (
                    avant[-1] > centre + r if a > centre + r else avant[0] < centre - r
                )
        if nb and elu > 2:
            phase = x[n - nb - elu + 1]
            if abs(phase - x[n - nb]) <= max(4, phase // 10):
                nb = 0
        if nb > 2:
            return valeur, nb, "changement de niveau"
        if nb == 2:
            return (
                (methode(0, n), 2, "pointes répétées")
                if repete
                else (valeur, 2, "palier provisoire")
            )
        k = 0 if nb == 1 and elu != 2 else elu
        return (
            methode(k, n),
            nb,
            ["médiane locale", "dernière période", "pente médiane", "cycle"][min(k, 3)],
        )

    erreurs = [abs(x[i] - estimer(i)[0]) for i in range(17, 23)]
    v, s, m = estimer(23)
    r = max(erreurs)
    motif = ""
    if s == 1:
        motif = "pointe ou rupture à vérifier"
    elif s in (2, 3):
        motif = "nouveau niveau à confirmer"
    elif (not s or v < 12) and r * 2 > v:
        motif = "écart récent important"
    return {
        "valeur": v,
        "bas": max(0, v - r),
        "haut": v + r,
        "erreur": sum(erreurs) // 6,
        "temoins": 6,
        "methode": m,
        "incertain": bool(motif),
        "version": "retours-1",
        "dernier": x[-1],
        "mediane": methode(0, 23),
        "suite": s,
        "motif": motif,
        "politique": "vigilance-1",
    }


def apprendre():
    def mots(s):
        return re.findall(r"[^\W_]+", s.lower())

    code = Path("projets/intelligence/reclamation/second.sialors").read_text()
    classes = {}
    for k, s in re.findall(r'classe (\w+) "(.*?)"', code):
        classes.setdefault(k, collections.Counter()).update(mots(s))
    interdits = [" " + s + " " for s in re.findall(r'écarter "(.*?)"', code)]
    qui = {m: k for k, compte in classes.items() for m in compte}
    poids = {
        m: [
            round(math.log((1 + c[m]) / (len(qui) + sum(c.values()))) * 1e6)
            for c in classes.values()
        ]
        for m in qui
    }

    def appliquer(texte):
        xs = mots(texte)
        if len(xs) > 128 or len(texte.encode()) > 1024:
            raise ValueError
        s = " " + " ".join(xs) + " "

        def abstention(motif, score=0):
            return {"classe": "inconnu", "score": score, "motif": motif, "ligne": 35}

        if any(n in s for n in interdits):
            return abstention("expression à relire")
        cles = [m for m in xs if m in qui]
        if len({qui[m] for m in cles}) > 1:
            return abstention("sujets incompatibles")
        v = [sum(poids[m][i] for m in cles) for i in range(len(classes))]
        z = max(v)
        if v.count(z) != 1:
            return abstention("classement incertain")
        score = math.floor(100 / sum(math.exp((y - z) / 1e6) for y in v) + 0.5)
        if score < 60:
            return abstention("classement incertain", score)
        return {
            "classe": list(classes)[v.index(z)],
            "score": score,
            "motif": "",
            "ligne": 35,
        }

    return appliquer


def vigilance(inputs):
    n, s, r, v = inputs
    if not (0 <= n <= 6 and 0 <= s <= 8 and r >= 0 and v >= 0):
        raise ValueError
    if n < 3:
        return {"action": "vérifier", "ligne": 7}
    if s == 1:
        return {"action": "vérifier", "ligne": 8}
    if s in (2, 3):
        return {"action": "vérifier", "ligne": 9}
    if (s == 0 or v < 12) and r > v // 2:
        return {"action": "vérifier", "ligne": 10}
    return {"action": "conserver", "ligne": 11}


def concordance(inputs):
    refus, ambigu, accord, score, age = inputs
    if refus or ambigu:
        return {"action": "vérifier", "ligne": 7}
    if not accord:
        return {"action": "vérifier", "ligne": 8}
    if not 0 <= age < 300:
        return {"action": "vérifier", "ligne": 9}
    if not 60 <= score <= 100:
        return {"action": "vérifier", "ligne": 10}
    return {"action": "proposer", "ligne": 11, "proposition": "Demander un visa"}


if __name__ == "__main__":
    lot = json.load(sys.stdin)
    operation = {
        "volume": volume,
        "messages": apprendre(),
        "vigilance": vigilance,
        "concordance": concordance,
    }[sys.argv[1]]
    for _ in range(int(sys.argv[2])):
        t = time.perf_counter_ns()
        res = [operation(x) for x in lot]
        dt = time.perf_counter_ns() - t
        rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        print(dt, rss if sys.platform == "darwin" else rss * 1024)
        print(json.dumps(res, ensure_ascii=False, separators=(",", ":")), flush=True)
