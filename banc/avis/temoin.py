"""Deux politiques locales, avant tout accès au chronomètre les entrées sont typées."""

import csv
import json
import resource
import sys
from decimal import Decimal
from time import perf_counter_ns as horloge


def avis(action, motif, branche, ligne):
    return dict(action=action, motif=motif, branche=branche, ligne=ligne)


def retours(montant, jours, inclure):
    if jours > 30:
        return avis("proposer", "Hors délai", 1, 4)
    if montant > 100000000 or (inclure and montant == 100000000):
        return avis("vérifier", "", 2, 5)
    return avis("proposer", "Revue simplifiée", 3, 6)


def support(reponse, minutes, seuil):
    if reponse == "inconnue":
        return avis("vérifier", "", 1, 4)
    if reponse == "humaine":
        return avis("conserver", "", 2, 5)
    if minutes >= seuil:
        return avis("proposer", "Prioritaire", 3, 6)
    return avis("conserver", "", 4, 7)


def traiter(dossiers, appliquer, ancien, nouveau):
    categories = dict(action=0, branche=0, identique=0, ligne=0, motif=0)
    details = []
    for ident, x, y in dossiers:
        a = appliquer(x, y, ancien)
        b = appliquer(x, y, nouveau)
        ecarts = {k: a[k] != b[k] for k in ("action", "motif", "branche", "ligne")}
        nature = next((k for k, change in ecarts.items() if change), "identique")
        categories[nature] += 1
        details.append(dict(id=ident, avant=a, apres=b, ecarts=ecarts, nature=nature))
    return dict(total=len(details), categories=categories, details=details)


if __name__ == "__main__":
    lignes = csv.reader(sys.stdin)
    next(lignes)
    if sys.argv[1] == "retours":
        dossiers = [(i, int(Decimal(x) * 1000000), int(y)) for i, x, y in lignes]
        regles = (retours, False, True)
    else:
        assert sys.argv[1] == "support"
        dossiers = [(i, x, int(y.removesuffix(" min"))) for i, x, y in lignes]
        regles = (support, 240, 120)
    assert len({i for i, *_ in dossiers if i}) == len(dossiers)
    for _ in range(int(sys.argv[2])):
        debut = horloge()
        r = traiter(dossiers, *regles)
        calcul = horloge() - debut
        debut = horloge()
        texte = json.dumps(r, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        duree = horloge() - debut
        mem = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        if sys.platform != "darwin":
            mem *= 1024
        sys.stdout.buffer.write(f"{calcul} {duree} {mem}\n".encode())
        sys.stdout.buffer.write(texte)
        sys.stdout.buffer.write(b"\n")
        del r, texte
