"""Vérifier les effets sur deux machines Linux et conserver seulement les agrégats."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack, closing
from datetime import datetime, timezone
import hashlib
import http.client
import json
import math
import os
from pathlib import Path
import re
import ssl
import tempfile
import threading
import time

from destinataire import Destinataire, coupure
from invites import INIT, NOYAU, Invite, charger
from prive import (BOUCLE, HOTES, RACINE, Installation, attendre, certificats, client_tls,
                   dsn, environnement_service, executer, exiger, propre)

PROJET = RACINE/"banc/relais/service"
MARQUEUR = "FICTIF_INTERDIT_DANS_LE_JOURNAL"
BAIL = 1500


def maintenant():
    return time.perf_counter_ns()


def ms(debut):
    return round((maintenant()-debut)/1e6, 3)


def demande(i, lot=None, canal="archive"):
    return {"code": f"R{i//2:06d}", "lot": lot or f"G{i//2 % 256:03d}", "jours": i % 45,
            "montant": [99, 100, 101, 250][i % 4], "canal": canal, "note": MARQUEUR}


def cle(i):
    return f"CLE_PRIVEE_{i//2:06d}"


def suite(d):
    if d["jours"] > 30:
        return "hors délai"
    return "à vérifier" if d["montant"] > 100 else "reçu"


def percentiles(v):
    x = sorted(v)
    return {f"p{p}Ms": round(x[math.ceil(len(x)*p/100)-1], 3) for p in (50, 95, 99)}


def verifier_recu(d, r):
    exiger(r["code"] == d["code"] and r["suite"] == suite(d), "reçu inexact")
    exiger(re.fullmatch("[A-Za-z0-9_-]{24,96}", r["suivi"]), "format de suivi invalide")
    return r["suivi"]


def progression(c, compte, ref, etat=None, evenement=None, delai=20):
    def examiner():
        s = c.obtenir("/_suivi/"+ref, compte)
        exiger(s["suivi"] == ref and len(s["messages"]) == 1, "nombre de messages")
        m = s["messages"][0]
        if etat and m["etat"] != etat:
            return None
        if evenement and not any(e["evenement"] == evenement for e in m["etapes"]):
            return None
        return m
    return attendre(examiner, delai, message=f"suivi {etat} {evenement}")


def refuser_tls(vm, contexte, nom=None):
    with closing(vm.connexion(contexte, nom)) as c:
        try:
            c.obtenir("/_statut")
        except (ssl.SSLError, ConnectionResetError, http.client.RemoteDisconnected):
            return
    raise AssertionError("une identité non autorisée a été acceptée")


def confirmer_schema(c, compte, ref):
    from jsonschema import Draft202012Validator
    from openapi_spec_validator import validate
    api = c.obtenir("/_contrat")
    validate(api)
    modele = api["components"]["schemas"]["Suivi_relais"]
    Draft202012Validator(modele).validate(c.obtenir("/_suivi/"+ref, compte))
    for chemins in api["paths"].values():
        for action in chemins.values():
            exiger(action["security"] == [{"certificat": [], "jeton": []}], "contrat d'accès incomplet")


def controler_installation(i):
    i.admin("initialiser", *HOTES, comptes=i.comptes)
    i.admin("initialiser", *HOTES, comptes=i.comptes, succes=False)
    i.admin("droits", comptes=[], user=HOTES[0], succes=False)
    # Un autre programme, même avec le même contrat réseau, ne doit pas pouvoir reprendre la base.
    autre = i.d/"variante"
    autre.mkdir()
    s = (i.projet/"principal.sialors").read_text()
    (autre/"principal.sialors").write_text(s.replace("jours > 30", "jours > 31"))
    i.admin("etat", autre=autre, succes=False)
    env = {**propre(), **environnement_service(i.d, HOTES[0], i.port)}
    args = [i.cli, "lancer", i.projet, "--base", "BASE_PRIVEE", "--ecouter", "https://127.0.0.1:9443",
            "--connecter", "https://10.0.2.56:9444/archives", "--connecter", "https://10.0.2.56:9444/bordereaux"]
    for options in [["--hote", HOTES[1]], ["--hote", HOTES[0], "--interface", "0.0.0.0"],
                    ["--hote", HOTES[0], "--interface", "192.0.2.1"],
                    ["--interface", "10.0.2.15"], ["--hote", HOTES[0], "--bail-ms", "99"],
                    ["--hote", HOTES[0], "--connecter", "https://10.0.2.56:9444/inconnu"]]:
        executer(*args, *options, env=env, succes=False)
    executer(*args[:-2], "--hote", HOTES[0], env=env, succes=False)
    executer(*args, "--hote", HOTES[0], env={**env, "BASE_PRIVEE": env["BASE_PRIVEE"].replace("verify-full", "require")}, succes=False)
    executer(*args, env={**env, "SIALORS_COMPTES": json.dumps(i.comptes)}, succes=False)
    exiger(i.sql("SELECT count(*) FROM sialors_relais.sa_suivi") == "0", "action à l'ouverture")


def premiere_coupure(i, a, b, dest):
    d, compte = demande(0, "perte"), i.comptes[0]
    recu, libere = dest.barrieres["perte"]
    with coupure(a) as (c, perdu):
        c.emettre("/retours", compte, cle(0), d)
        exiger(perdu.wait(8), "réponse non interceptée")
        attendu = i.sql("SELECT reponse FROM sialors_relais.sa_requetes")
        ref = verifier_recu(d, json.loads(attendu))
        exiger(recu.wait(8) and dest.nombre(ref) == 1, "pas d'effet avant la coupure")
        debut = maintenant()
        a.arreter()
        libere.set()
    try:
        c.getresponse()
    except (OSError, http.client.HTTPException):
        pass
    else:
        raise AssertionError("le client a reçu la réponse malgré la coupure")
    finally:
        c.close()
    demarrage = b.demarrer()
    with closing(b.connexion()) as c:
        r = c.obtenir("/retours", compte, cle(0), d)
        duree = ms(debut)
        exiger(c.octets == attendu.encode() and r["suivi"] == ref, "réponse différente du dépôt")
        m = progression(c, compte, ref, "livré")
        livraison = ms(debut)
        exiger(m["reprises"] == 1 and m["generation"] == 2 and m["essais"] == 2, "reprise absente")
        exiger([e["hote"] for e in m["etapes"] if e["evenement"] == "envoi"] == list(HOTES), "trajet inattendu")
        exiger(dest.nombre(ref) == 1 and len(dest.appels[ref]) == 2, "déduplication de la livraison")
        exiger(dest.appels[ref][0][1] == dest.appels[ref][1][1], "clé perdue à la reprise")
    redemarrage = a.demarrer()
    return (d, r, attendu.encode(), a.nom), dict(
        autreHotePretMs=demarrage, recuApresArretMs=duree, livraisonObserveeApresArretMs=livraison,
        redemarrageMs=redemarrage, delaiDepotLivraisonMs=m["dureeMs"], etapes=m["etapes"],
        tentatives=2, effets=1, reponseBloquee=True)


def course(i, a, b, dest):
    # Le même titulaire utilise simultanément la même clé sur les deux systèmes.
    compte, d = i.comptes[1], demande(1, "retard")
    barriere = threading.Barrier(2, timeout=10)

    def envoyer(vm):
        with closing(vm.connexion()) as c:
            c.obtenir("/_statut")
            barriere.wait()
            r = c.obtenir("/retours", compte, cle(1), d)
            return r, c.octets, c.identifiant

    with ThreadPoolExecutor(2) as eq:
        ra, rb = eq.map(envoyer, (a, b))
    exiger(ra[:2] == rb[:2] and ra[2] != rb[2], "concurrence entre deux hôtes")
    ref = verifier_recu(d, ra[0])
    recu, libere = dest.barrieres["retard"]
    exiger(recu.wait(8), "envoi retardé manquant")
    with closing(a.connexion()) as c:
        origine = c.obtenir("/_suivi/"+ref, compte)["origine"]
        m = progression(c, compte, ref, "livré")
        libere.set()
        fin = progression(c, compte, ref, "livré", "périmé")
        exiger(m["generation"] == 2 == fin["generation"] and m["dureeMs"] == fin["dureeMs"], "validation tardive")
        exiger(m["reprises"] == 1 and dest.nombre(ref) == 1 and len(dest.appels[ref]) == 2, "effet dupliqué")
        exiger(len({h for h, _ in dest.appels[ref]}) == 2, "reprise par le même hôte")
        exiger(i.etat()["archives"]["utilises"] == 0, "double libération de la place")
    return (d, ra[0], ra[1], origine), dict(destinataires=1, tentatives=2, effets=1, etapes=fin["etapes"])


def en_charge(i, invites, dest, n, clients, fixe):
    debut = None

    def synchroniser():
        # Le dernier arrivant déclenche l'horloge commune avant de libérer
        # les clients. Le coût des premières connexions reste hors mesure.
        nonlocal debut
        debut = maintenant()

    arrivee = threading.Barrier(clients+1, action=synchroniser, timeout=25)

    def serie(j):
        etapes = []
        with ExitStack() as pile:
            cs = [pile.enter_context(closing(h.connexion())) for h in invites]
            for c in cs:
                c.obtenir("/_statut")
            arrivee.wait()
            for tour, k in enumerate(range(j+2, n, clients)):
                d = demande(k)
                # Le pas est pair. La parité du numéro de dossier seul
                # laisserait chaque client sur le même hôte tout le long.
                c = cs[((j+2)//2+j + (0 if fixe else tour)) % 2]
                t = maintenant()
                r = c.obtenir("/retours", i.comptes[k % 2], cle(k), d)
                etapes.append((k, (d, r, c.octets, c.host), ms(t)))
        return etapes

    with ThreadPoolExecutor(clients) as eq:
        groupes = [eq.submit(serie, j) for j in range(clients)]
        arrivee.wait()
        blocs = [g.result() for g in groupes]
        duree = ms(debut)
    # Attendre le dernier accusé. Les deux premiers dépôts ont été contrôlés
    # séparément avec les pannes et sont exclus de cette fenêtre.
    def termines():
        return i.sql("SELECT utilises FROM sialors_relais.sa_capacite WHERE nom='archives'") == "0"
    attendre(termines, 300, .15, "achèvement de la file")
    complet = ms(debut)
    echantillons = sorted(e for lot in blocs for e in lot)
    exiger(len(echantillons) == n-2, "dépôts chronométrés manquants")
    transitions = sum(a[1][-1] != b[1][-1] for lot in blocs for a, b in zip(lot, lot[1:]))
    attendu = 0 if fixe else (n - 2 - sum(bool(lot) for lot in blocs))
    exiger(transitions == attendu, "changements d’hôte par client")
    stats = {"demandes": n-2, "clients": clients, "dureeMs": duree,
             "clientFixe": fixe, "changementsHote": transitions,
             "depotsParSeconde": round((n-2)*1000/duree, 2),
             "derniereLivraisonObserveeMs": complet,
             "livraisonsParSeconde": round((n-2)*1000/complet, 2),
             **percentiles([dt for _, _, dt in echantillons])}
    return [r for _, r, _ in echantillons], stats

def verifier_integralite(i, invites, dest, depot, clients):
    n = len(depot)
    refs = [verifier_recu(d, r) for d, r, _, _ in depot]
    exiger(len(set(refs)) == n, "référence partagée")
    # Une comparaison par reçu et par effet, sans échantillonnage ni réduction
    # à un total. Inclure les deux demandes soumises aux fautes.
    local = i.sql("""SELECT r.titulaire,r.c_code,r.c_suivi,r.c_suite,s.origine,q.reponse
        FROM sialors_relais.metier_retours r
        JOIN sialors_relais.sa_suivi s ON r.c_suivi=s.suivi
        JOIN sialors_relais.sa_requetes q ON q.cle=s.cle
        ORDER BY r.c_code COLLATE "C",r.titulaire COLLATE "C";""").splitlines()
    exiger(len(local) == n, "nombre de lignes locales différent")
    for k, ligne in enumerate(local):
        d, r, brut, hote = depot[k]
        champs = ligne.split("|")
        exiger(champs == [i.comptes[k % 2]["nom"], d["code"], refs[k], suite(d), hote, brut.decode()],
               "ligne, contenu du reçu ou titulaire différent")
    attendu = sorted((refs[k], d["lot"], suite(d), "/archives") for k, (d, *_reste) in enumerate(depot))
    exiger(sorted(dest.lignes()) == attendu, "effets du destinataire")
    for ref in refs:
        exiger(len({clef for _, clef in dest.appels[ref]}) == 1, "clé externe divergente")
    par_hote = {h.nom: sum(r[3] == h.nom for r in depot) for h in invites}
    par_livreur = {h: int(v) for h, v in [x.split("|") for x in i.sql(
        "SELECT hote,count(*) FROM sialors_relais.sa_messages WHERE etat='livré' GROUP BY hote").splitlines()]}
    exiger(set(par_livreur) == set(HOTES) and sum(par_livreur.values()) == n, "répartition du travail")
    # Comparer l'ordre de validation de la file à l'ordre effectivement vu
    # par le destinataire. Deux groupes appartenant à deux titulaires restent indépendants.
    groupes, attendu_groupes = {}, {}
    for ligne in i.sql("SELECT suivi,groupe FROM sialors_relais.sa_messages ORDER BY seq").splitlines():
        suivi, groupe = ligne.split("|")
        groupes[suivi] = groupe
        attendu_groupes.setdefault(groupe, []).append(suivi)
    observes = {}
    for (ref, *_) in dest.lignes():
        observes.setdefault(groupes[ref], []).append(ref)
    exiger(observes == attendu_groupes, "ordre des livraisons par groupe")
    courant = i.etat()["archives"]
    exiger(courant["livres"] == n and courant["utilises"] == 0, "capacité finale")
    exiger(set(i.sql("SELECT count(*) FROM sialors_relais.sa_requetes UNION ALL "
                    "SELECT count(*) FROM sialors_relais.sa_messages UNION ALL "
                    "SELECT count(*) FROM sialors_relais.sa_suivi").splitlines()) == {str(n)}, "dépôt supplémentaire")

    def verifier(j):
        compteurs = 0
        with ExitStack() as pile:
            par_nom = {h.nom: pile.enter_context(closing(h.connexion())) for h in invites}
            for k in range(j, n, clients):
                d, r, brut, hote = depot[k]
                c = par_nom[HOTES[1-HOTES.index(hote)]]
                titulaire, autre = i.comptes[k % 2], i.comptes[1-k % 2]
                recu = c.obtenir("/retours", titulaire, cle(k), d)
                exiger(r == recu and brut == c.octets, "relecture différente sur l'autre hôte")
                exiger(c.obtenir("/retours/"+d["code"], titulaire) == r, "accès à la ligne d'un tiers")
                m = progression(c, titulaire, refs[k])
                exiger(m["etat"] == "livré" and not m["bloque"], "livraison manquante")
                c.obtenir("/_suivi/"+refs[k], autre, statut=404)
                c.obtenir("/retours", titulaire, cle(k), {**d, "note": "autre contenu"}, statut=409)
                compteurs += 1
        return compteurs

    with ThreadPoolExecutor(clients) as eq:
        exiger(sum(eq.map(verifier, range(clients))) == n, "contrôles incomplets")
    exiger(len(dest.lignes()) == n and dest.erreurs == 0, "erreur du récepteur")
    exiger(i.etat()["archives"] == courant, "effet d'une relecture")
    return dict(depots=n, recusIdentiques=n, lignesPrivees=n, conflits=n, suivis=n, accesCroisesRefuses=n,
                groupes=len(groupes) and len(observes), effetsLocaux=n, effetsDistants=n,
                tentatives=sum(len(v) for v in dest.appels.values()), depotsParHote=par_hote,
                livraisonsParHote=par_livreur, file=courant)


def controles(i, a, b, dest, ref, schemas):
    t, autre = i.comptes
    for h in (a, b):
        refuser_tls(h, client_tls(i.d, None))
        refuser_tls(h, client_tls(i.d, "intendant"))
        refuser_tls(h, h.c, HOTES[1-HOTES.index(h.nom)])
    with closing(a.connexion()) as ca, closing(b.connexion()) as cb:
        if schemas:
            confirmer_schema(ca, t, ref)
        ca.obtenir("/_statut", hote="ailleurs:9443", statut=403)
        ca.obtenir("/_session", t, statut=404)
        ca.obtenir("/_suivi/"+ref, statut=403)
        cb.obtenir("/_suivi/"+ref, {"jeton": "faux"*10}, statut=403)
        ca.obtenir("/retours", t, None, demande(0), statut=400)
        ca.obtenir("/retours", t, "sans_effet", {**demande(90000), "canal": "inconnu"}, statut=409)
        ca.obtenir("/retours/R045000", t, statut=404)
        # Une erreur du transport avec déduplication permet une seule reprise
        # dans ce cas. Aucune redirection ne doit parvenir au récepteur.
        r = ca.obtenir("/retours", t, cle(90002), demande(90002, "reessai"))
        m = progression(cb, t, r["suivi"], "livré")
        exiger(m["essais"] == 2 and dest.nombre(r["suivi"]) == 1, "réponse perdue avec déduplication")
        r = ca.obtenir("/retours", t, cle(90004), demande(90004, "redirection", "bordereau"))
        m = progression(cb, t, r["suivi"], "incertain")
        exiger(dest.nombre(r["suivi"]) == 0, "redirection suivie")
        i.admin("reprendre", r["suivi"], 1, m["generation"], "absent")
        progression(ca, t, r["suivi"], "livré")
        # Réponse perdue après l'effet, sans garantie. La deuxième ligne
        # du titulaire attend. Celle de l'autre titulaire progresse.
        r = cb.obtenir("/retours", t, cle(90006), demande(90006, "doute", "bordereau"))
        ref = r["suivi"]
        m = progression(ca, t, ref, "incertain")
        suivant = ca.obtenir("/retours", t, cle(90008), demande(90008, "doute", "bordereau"))
        voisin = ca.obtenir("/retours", autre, cle(90006), demande(90007, "doute", "bordereau"))
        progression(cb, autre, voisin["suivi"], "livré")
        exiger(progression(cb, t, suivant["suivi"])["bloque"], "non-respect de l'ordre")
        cb.obtenir("/_suivi/"+ref, autre, statut=404)
        etat = i.etat()["bordereaux"]
        exiger(etat["bloques"] == 1 and etat["incertains"] == 1 and etat["utilises"] == 2, "file bloquée")
        exiger(dest.nombre(ref) == 1 and dest.nombre(suivant["suivi"]) == 0, "effets avant confirmation")
        i.admin("confirmer", ref, 1, 2, "recu", succes=False)
        i.admin("confirmer", ref, 1, 1, "recu", user="atlas", succes=False)
        i.admin("confirmer", ref, 1, 1, "recu")
        i.admin("confirmer", ref, 1, 1, "recu", succes=False)
        progression(cb, t, ref, "livré", "confirmer")
        progression(ca, t, suivant["suivi"], "livré")
        exiger(dest.nombre(ref) == 1 and len(dest.appels[ref]) == 1, "renvoi après confirmation")
        # Réponse perdue avant l'effet, cette fois l'absence a été établie.
        r = ca.obtenir("/retours", t, cle(90010), demande(90010, "absent", "bordereau"))
        ref = r["suivi"]
        progression(cb, t, ref, "incertain")
        exiger(dest.nombre(ref) == 0, "effet inattendu avant reprise")
        i.admin("reprendre", ref, 1, 1, "absent")
        i.admin("reprendre", ref, 1, 1, "absent", succes=False)
        m = progression(cb, t, ref, "livré", "reprendre")
        exiger(m["generation"] == 2 and dest.nombre(ref) == 1 and len(dest.appels[ref]) == 2, "rapprochement absent")
        # Un 202 et un corps coupé ne constituent pas un accusé complet.
        tronque = ca.obtenir("/retours", t, cle(90018), demande(90018, "incomplet", "bordereau"))["suivi"]
        differe = cb.obtenir("/retours", t, cle(90020), demande(90020, "differe"))["suivi"]
        progression(ca, t, tronque, "incertain")
        progression(cb, t, differe, "incertain")
        incidents = i.admin("incidents")
        exiger([e["suivi"] for e in incidents] == [tronque, differe], "liste des incidents")
        suite = i.admin("incidents", incidents[0]["numero"])
        exiger(len(suite) == 1 and suite[0]["ageMs"] >= incidents[1]["ageMs"] and
               {**suite[0], "ageMs": 0} == {**incidents[1], "ageMs": 0}, "pagination des incidents")
        exiger(dest.nombre(tronque) == 1 and dest.nombre(differe) == 0, "preuve du destinataire")
        exiger(all(e["cleDistante"] == dest.appels[e["suivi"]][0][1] for e in incidents), "référence distante")
        i.admin("confirmer", tronque, 1, 1, "recu")
        # L'absence a été contrôlée au récepteur et la demande différée retirée.
        i.admin("classer", differe, 1, 1, "absent")
        progression(cb, t, differe, "suspendu", "classer")
        exiger(len(dest.appels[differe]) == 1 and i.admin("incidents") == [], "renvoi après classement")
        controle_droits = retirer(i, ca, cb, dest)
    return dict(identitesTLSRefusees=6, contratEtReponseValides=schemas, destinationsNonDeclareesRefusees=True,
                annulationTransaction=True, etatBloque=etat, confirmationSansRenvoi=True,
                absencePuisReprise=True, reponseTronqueeIncertaine=True, reponse202Incertaine=True,
                classementSansEnvoi=True, droits=controle_droits)


def retirer(i, ca, cb, dest):
    t, autre = i.comptes
    ref = ca.obtenir("/retours", t, cle(90012), demande(90012, "retrait", "bordereau"))["suivi"]
    progression(cb, t, ref, "incertain")
    apres = cb.obtenir("/retours", t, cle(90014), demande(90014, "retrait", "bordereau"))["suivi"]
    exiger(progression(ca, t, apres)["bloque"], "le retrait doit précéder la seconde expédition")
    demande_accord = {"code": "Essai"}
    exiger(ca.obtenir("/accords", t, "Accord1", demande_accord), "accord initial")
    connexions = [ca.sock, cb.sock]
    debut = maintenant()
    i.admin("droits", comptes=[autre])
    for c in (ca, cb):
        c.obtenir("/retours", t, cle(90012), demande(90012, "retrait", "bordereau"), statut=403)
        c.obtenir("/_suivi/"+ref, t, statut=403)
        c.obtenir("/executions", t, "Executer", demande_accord, statut=403)
        c.obtenir("/total", autre)
    duree = ms(debut)
    exiger(connexions == [ca.sock, cb.sock], "le retrait a dû fermer une connexion")
    i.admin("droits", comptes=i.comptes)
    cb.obtenir("/executions", t, "Executer", demande_accord, statut=409)
    exiger(i.sql("SELECT c_utilise FROM sialors_relais.metier_accords WHERE c_code='Essai'") == "f",
           "ancien accord utilisé")
    i.admin("reprendre", ref, 1, 1, "absent", succes=False)
    exiger(dest.nombre(ref) == 1, "vérification du reçu avant confirmation")
    i.admin("confirmer", ref, 1, 1, "recu")
    progression(cb, t, apres, "suspendu")
    exiger(dest.nombre(apres) == 0, "envoi autorisé par une ancienne révision")
    nouveau = {"code": "Nouveau"}
    exiger(cb.obtenir("/accords", t, "Accord2", nouveau), "nouvel accord")
    # Deux clés distinctes ne bénéficient pas de la déduplication du dépôt.
    # La lecture verrouillée de l'accord doit néanmoins empêcher de l'utiliser deux fois.
    barriere = threading.Barrier(2, timeout=10)

    def utiliser(c, cle_action):
        barriere.wait()
        c.emettre("/executions", t, cle_action, nouveau)
        rep = c.getresponse()
        corps = rep.read()
        exiger(rep.getheader("X-SiAlors-Hote") == c.host, "identité de l'exécutant")
        if rep.status == 200:
            exiger(json.loads(corps) is True and rep.getheader("X-SiAlors-Suivi"), "exécution autorisée")
        return rep.status

    with ThreadPoolExecutor(2) as eq:
        resultats = list(eq.map(utiliser, (ca, cb), ("Executer2", "Executer3")))
    exiger(sorted(resultats) == [200, 409], "utilisation concurrente du même accord")
    ca.obtenir("/executions", t, "Executer4", nouveau, statut=409)
    exiger(ca.obtenir("/retours", t, cle(90012), demande(90012, "retrait", "bordereau"))["suivi"] == ref,
           "un reçu antérieur doit rester lisible après restitution des droits")
    return dict(hotes=2, refus=6, controleSurConnexionsOuvertesMs=duree,
                accordPerimeRefuse=True, envoiAncienSuspendu=True, clesConcurrentes=2, executionsNouvelAccord=1)

def disparition_sans_garantie(i, invites, dest):
    t = i.comptes[0]
    with closing(invites[0].connexion()) as c:
        r = c.obtenir("/retours", t, cle(90016), demande(90016, "sansgarantie", "bordereau"))
    ref = r["suivi"]
    recu, libere = dest.barrieres["sansgarantie"]
    exiger(recu.wait(8) and dest.nombre(ref) == 1, "effet manquant avant disparition")
    victime = HOTES.index(dest.appels[ref][0][0])
    invites[victime].arreter()
    libere.set()
    with closing(invites[1-victime].connexion()) as c:
        doute = progression(c, t, ref, "incertain")
        exiger(dest.nombre(ref) == 1 and len(dest.appels[ref]) == 1, "nouvel essai sans garantie")
        i.admin("confirmer", ref, 1, doute["generation"], "recu")
        progression(c, t, ref, "livré", "confirmer")
    invites[victime].demarrer()
    with closing(invites[victime].connexion()) as c:
        progression(c, t, ref, "livré", "confirmer")
    exiger(dest.nombre(ref) == 1 and len(dest.appels[ref]) == 1, "double effet après redémarrage")
    return dict(etapes=doute["etapes"], essais=1, effets=1, apresRapprochement="livré")


def interruption(i, invites, premier):
    # Arrêt réel de la base privée. Les deux systèmes doivent refuser de
    # confirmer un dépôt pendant l'interruption puis rétablir leurs sessions.
    t = i.comptes[0]
    with i.interruption():
        for hote in invites:
            with closing(hote.connexion()) as c:
                c.obtenir("/_statut", statut=503)
                c.obtenir("/retours", t, cle(90022), demande(90022), statut=503)
        debut = maintenant()
    for hote in invites:
        attendre(hote.pret, 30)
        with closing(hote.connexion()) as c:
            c.obtenir("/retours/R045011", t, statut=404)
            d, r, brut, _ = premier
            exiger(c.obtenir("/retours", t, cle(0), d) == r and c.octets == brut, "reçu après arrêt de la base")
    return dict(refus=2, recusApresRedemarrage=2, retablissementMs=ms(debut))


def sans_fuites(i, invites):
    # Rechercher les témoins connus sans réimprimer les valeurs. Contrôler
    # également les messages PostgreSQL et ceux du moniteur de test.
    textes = [(i.d/"postgres.log").read_text(errors="replace")]
    for h in invites:
        j = h.journal.read_text(errors="replace")
        exiger("Service privé prêt" in j and " · suivi " in j, "absence de journal exploitable")
        textes.append(j)
    interdits = [MARQUEUR, "CLE_PRIVEE_", "Authorization", "Bearer ", "PRIVATE KEY", "postgres://",
                 "R000000", "R045000", "/retours", "/_suivi", "BEGIN CERTIFICATE"]
    for c in i.comptes:
        interdits.extend([c["jeton"], c["nom"]])
    for journal in textes:
        exiger(not any(x in journal for x in interdits), "témoin privé dans les journaux")
    exiger(not any(c["jeton"] in i.sql("SELECT comptes FROM sialors_relais.sa_droits")
                   for c in i.comptes), "jeton en clair dans le registre")
    return {"journaux": len(textes), "temoins": len(interdits), "occurrences": 0}


def mesurer(args):
    os.umask(0o077)
    n, clients = args.demandes, args.clients
    exiger(16 <= n <= 10000 and n % 2 == 0 and 2 <= clients <= min(16, n-2), "taille du banc")
    systeme = charger(args.alpine)
    version = executer(args.cli, "version")
    exiger(("SIA2" in version) == args.sia2, "lecteur incompatible")
    with tempfile.TemporaryDirectory(dir="/tmp", prefix="sa-relais-") as tmp:
        d = Path(tmp)
        certificats(d)
        i = Installation(d, args.cli, PROJET)
        with i.base(), Destinataire(d, args.liaisons_courtes) as dest, ExitStack() as pile:
            invites = tuple(Invite(i, h, args.moteur, systeme, dest.port, BAIL,
                                   amorce=(RACINE/"compilateur/independant.sia" if args.sia2 else None),
                                   acceleration=args.acceleration) for h in HOTES)
            for h in invites:
                pile.callback(h.arreter)
            a, b = invites
            controler_installation(i)
            a.demarrer()
            premier, panne = premiere_coupure(i, a, b, dest)
            second, tardif = course(i, a, b, dest)
            print("Coupure et retour tardif contrôlés. Envoi des autres demandes.", flush=True)
            autres, charge = en_charge(i, invites, dest, n, clients, args.client_fixe)
            print("Dépôts et livraisons terminés. Relecture de toutes les réponses.", flush=True)
            comparaisons = verifier_integralite(i, invites, dest, [premier, second, *autres], clients)
            print("Chaque ligne concorde. Essais sans déduplication et retraits de droits.", flush=True)
            complement = controles(i, a, b, dest, premier[1]["suivi"], args.schemas)
            complement["panneSansDeduplication"] = disparition_sans_garantie(i, invites, dest)
            complement["interruptionBase"] = interruption(i, invites, premier)
            exiger(dest.erreurs == 0 and all(f["utilises"] == 0 for f in i.etat().values()),
                   "récepteur ou file dans un état inattendu")
            exiger(i.sql("SELECT count(DISTINCT usename) FROM pg_stat_activity a JOIN pg_stat_ssl s USING(pid) "
                         "WHERE a.usename IN ('atlas','orion') AND s.ssl AND s.version='TLSv1.3' "
                         "AND s.client_serial IS NOT NULL") == "2", "preuve des deux connexions TLS")
            for h in invites:
                h.arreter()
            journal = sans_fuites(i, invites)
            return {"version": version, "dateUTC": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                    "profil": {"hotes": 2, "architecture": "Linux arm64", "accelerateur": a.acceleration,
                               "processeursParHote": 2, "memoireMioParHote": 512,
                               "noyau": NOYAU, "initramfs": INIT, "postgresql": i.sql("SHOW server_version"),
                               "qemu": executer("qemu-system-aarch64", "--version").splitlines()[0],
                               "authentification": "TLS 1.3 mutuel", "bailMs": BAIL, "liaisonsCourtes": args.liaisons_courtes,
                               "programme": hashlib.sha256((PROJET/"principal.sialors").read_bytes()).hexdigest(),
                               "moteurLinux": hashlib.sha256(args.moteur.read_bytes()).hexdigest()},
                    "panne": panne, "reponseTardive": tardif, "charge": charge, "controles": comparaisons,
                    "horsSerie": complement, "confidentialite": journal}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--alpine", type=Path, required=True)
    p.add_argument("--moteur", type=Path, required=True)
    p.add_argument("--cli", type=Path, required=True)
    p.add_argument("--sia2", action="store_true")
    p.add_argument("--liaisons-courtes", action="store_true")
    p.add_argument("--client-fixe", action="store_true", help="Contrôle avec un hôte constant par client pendant les dépôts")
    p.add_argument("--schemas", action="store_true")
    p.add_argument("--acceleration", choices=("tcg", "kvm", "hvf"))
    p.add_argument("--demandes", type=int, default=10000)
    p.add_argument("--clients", type=int, default=8)
    p.add_argument("sortie", type=Path)
    args = p.parse_args()
    resultat = mesurer(args)
    args.sortie.write_text(json.dumps(resultat, ensure_ascii=False, indent=2)+"\n")
    print(resultat["charge"], resultat["controles"]["file"], flush=True)
