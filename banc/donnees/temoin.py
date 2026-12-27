"""Six témoins, sur les mêmes colonnes entières que les autres lecteurs."""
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


def depot(v):
    autorise, connue, identique = v
    if not autorise:
        return choix(5, "Refuser")
    if not connue:
        return choix(6, "Enregistrer")
    return choix(8) if identique else choix(7, "?")


def reservation(v):
    titulaire, numero, generation, instant, limite = v
    if not titulaire:
        return choix(7, "?")
    if numero != generation:
        return choix(8, "Écarter la réponse")
    return choix(9, "Libérer la place") if instant >= limite else choix(10)


def transmission(v):
    confirme, en_cours, contact, dedoublonne, autorise = v
    if confirme or en_cours:
        return choix(7)
    if contact and (not dedoublonne or not autorise):
        return choix(8, "?")
    if not autorise:
        return choix(9, "Suspendre")
    return choix(10, "Renvoyer avec la même clé") if contact else choix(11, "Envoyer")


def piste(v):
    rouge, travaux, libre = v
    if rouge:
        return choix(5, "Attendre")
    if not travaux:
        return choix(6)
    return choix(8, "Se déporter") if libre else choix(7, "Laisser passer")


def cible(v):
    valide, acces, compatible, compilateur = v
    if not valide:
        return choix(6, "?")
    if acces or not compatible:
        return choix(7, "SIA2")
    return choix(9) if compilateur else choix(8, "Source C")


def restaurer(v):
    copie, lisible, attendu, relu = v
    if not copie:
        return choix(6, "Conserver le poste")
    if not lisible:
        return choix(7, "?")
    return choix(9) if relu == attendu else choix(8, "Revoir le lot")


if __name__ == "__main__":
    calcul = {"echeancier": echeancier, "periode": periode, "rapprochement": rapprochement,
              "depot": depot, "reservation": reservation, "transmission": transmission,
              "piste": piste, "cible": cible, "restaurer": restaurer}[sys.argv[1]]
    lot = json.load(sys.stdin)
    for _ in range(int(sys.argv[2])):
        debut = time.perf_counter_ns()
        reponses = [calcul(x) for x in lot]
        ns = time.perf_counter_ns() - debut
        pic = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        print(ns, pic if sys.platform == "darwin" else 1024 * pic)
        print(json.dumps(reponses, ensure_ascii=False, separators=(",", ":")), flush=True)
