"""Reprise d'une sauvegarde hors ligne, sur bases jetables et sans compte réel."""

import argparse
import contextlib
from decimal import Decimal
import json
import os
from pathlib import Path
import secrets
import shutil
import sqlite3
import subprocess
import tempfile
from time import perf_counter_ns
from urllib.parse import urlencode
import urllib.error
import urllib.request

from services import SI, arreter, attendre, lancer, port

ROOT = SI.parents[1]
PROJET = ROOT / "projets/services/echeances"
MESURES = ROOT / "docs/mesures"
PERSONNES = ["lea", "sam"]
JOUR = "2028-02-29"


def ecrire(f, x):
    f.write_text(json.dumps(x, indent=2, ensure_ascii=False, sort_keys=True) + "\n")


def lire(data):
    return json.loads(data, parse_float=Decimal)


def commande(*args, **kw):
    return subprocess.run(args, check=True, capture_output=True, timeout=55, **kw).stdout


@contextlib.contextmanager
def bases(pg):
    if not pg:
        yield ("", "")
        return
    # Exclusivement deux bases neuves sur une instance de test locale.
    host = Path(os.environ["PGHOST"])
    assert host.is_absolute() and host.is_dir() and not host.is_symlink()
    assert not host.stat().st_mode & 0o077 and host.stat().st_uid == os.getuid()
    opts = urlencode(dict(host=str(host), port=int(os.environ["PGPORT"]),
                          user=os.environ["PGUSER"], sslmode="disable"))
    noms = []
    env = dict(PATH=os.environ["PATH"], PGHOST=str(host), PGPORT=os.environ["PGPORT"],
               PGUSER=os.environ["PGUSER"], PGDATABASE="postgres")
    try:
        for _ in range(2):
            nom = "reprise_" + secrets.token_hex(10)
            commande("createdb", "--template=template0", nom, env=env)
            noms.append(nom)
        yield tuple(f"postgres:///{nom}?{opts}" for nom in noms)
    finally:
        for nom in noms:
            commande("dropdb", nom, env=env)


def essai(args, dossier, outil, pg, source, destination, fournir):
    debut = (args.ancienne / "bin" / outil.name).resolve() if args.ancienne else outil
    ancienne = commande(debut, "version").decode().strip().split()[1]
    if args.ancienne:
        assert ancienne == "2.0.0-dev.6"
    version = commande(outil, "version").decode().strip().split()[1]
    etat = dict(origine=ancienne, version=version, outil=outil.name,
                pilote="PostgreSQL" if pg else "SQLite")
    racine, reprise = dossier / "suivi", dossier / "reprise"
    racine.mkdir(mode=0o700)
    reprise.mkdir(mode=0o700)
    cle = {k: secrets.token_hex(32) for k in PERSONNES}
    comptes = [dict(nom=k, role="gestion", jeton=v) for k, v in cle.items()]
    base = "PG" if pg else "retours.db"
    adresse = f"127.0.0.1:{port()}"
    url = f"http://{adresse}"
    env = dict(PATH="/sans-outils", SIALORS_COMPTES=json.dumps(comptes), PG=source)
    route = "/echeances?debut=2028-02-29&finPeriode=2028-02-29&minimum=100.000001&maximum=100.000001&apresCode=&limite=200&inverse=false"

    def preparer(exe, avant=False, cible=racine):
        for f in (PROJET / "avant" if avant else PROJET).glob("*.sialors"):
            s = f.read_text().replace("127.0.0.1:9091", adresse)
            if pg:
                s = s.replace('sqlite "retours.db"', 'postgres "PG"')
            (cible / f.name).write_text(s)
        commande(exe, "verrouiller", cible, cwd=cible, env=env)

    @contextlib.contextmanager
    def demarrer(exe, chemin=racine):
        proc = lancer([exe, "lancer", chemin, "--ecouter", url, "--base", base], env, chemin)
        try:
            yield
        finally:
            arreter(proc)

    def api(nom, chemin, corps=None, ref="", methode="POST", statut=200):
        h = {"Authorization": "Bearer " + cle[nom]}
        if corps is not None:
            h.update({"Content-Type": "application/json", "Idempotency-Key": ref})
        req = urllib.request.Request(url + chemin, headers=h, method=methode if corps else "GET",
                                     data=corps.encode() if corps else None)
        try:
            with urllib.request.urlopen(req, timeout=9) as rep:
                code, data = rep.status, rep.read()
        except urllib.error.HTTPError as e:
            code, data = e.code, e.read()
        assert code == statut, (chemin, code, statut, data[:125])
        # Garder les bornes décimales exactes du contrat HTTP.
        return data if chemin == "/_contrat" else lire(data)

    def nb_livres():
        requete = "SELECT count(*) FROM sa_messages WHERE etat='livré'"
        if pg:
            return int(commande("psql", "-XAt", env["PG"], "-c", requete))
        with contextlib.closing(sqlite3.connect((racine / base).as_uri() + "?mode=ro", uri=True)) as db:
            return db.execute(requete).fetchone()[0]

    def migration(*op, chemin=racine, refus=False):
        r = subprocess.run([outil, "migration", chemin, *op, "--base", base], env=env,
                           cwd=chemin, capture_output=True, timeout=45)
        if refus:
            assert r.returncode and not r.stdout, op
            return
        assert r.returncode == 0, (op[0], r.stderr[:240])
        return lire(r.stdout)

    def ajouter(nom, code, jours):
        return api(nom, "/retours", '{"commande":"C","montant":100.000001,"code":"' + code +
                   '","jours":' + str(jours) + '}', code)

    def lire_tout(chemin=racine):
        premiere = migration("relire", lot, chemin=chemin)
        seconde = migration("relire", lot, str(premiere["suite"]), chemin=chemin)
        assert len(premiere["details"]) == 50 and "suite" not in seconde
        tous = premiere["details"] + seconde["details"]
        assert len(tous) == len({v["sequence"] for v in tous}) == 56
        assert len({v["requete"] for v in tous}) == len(tous)
        assert all(x["table"] == "dossiers" and x["ligne"]["montant"] == Decimal("100.000001") for x in tous)
        assert [(x["titulaire"], x["cle"], x["operation"], x["recu"]) for x in tous] == historique
        for x in tous:
            if x["operation"] == "creer":
                assert "avant" not in x
            else:
                assert x["avant"]["code"] == x["cle"]
                assert x["avant"]["motif"] == x["ligne"]["motif"]
                assert x["avant"]["empreinte"] == x["ligne"]["empreinte"]
                assert x["avant"]["frais"] == (None if x["ligne"]["frais"] else Decimal("0.000001"))
        return tous

    preparer(debut, True)
    recu, lignes, historique = {}, {}, []
    with demarrer(debut):
        for nom in PERSONNES:
            api(nom, "/commandes", '{"code":"C","article":"carnet-' + nom + '"}', "commande")
            recu[nom] = ajouter(nom, "R01", 1)
            lignes[nom, "R01"] = api(nom, "/retours/R01")
        attendre(lambda: nb_livres() == 2)

    preparer(outil)
    assert migration("etat")["etat"] == "initial"
    plan = migration("plan")
    assert "lot" not in plan and plan["plan"]["origine"]["sa_avis"]["nombre"] == 2
    debut_ns = perf_counter_ns()
    essai = migration("essayer")
    etat["essaiNS"] = perf_counter_ns() - debut_ns
    assert migration("plan") == plan and essai["plan"] == plan["plan"]
    lot = essai["lot"]
    migration("appliquer", "x" * 64, refus=True)
    assert migration("etat")["etat"] == "initial"
    debut_ns = perf_counter_ns()
    assert migration("appliquer", lot)["nouveau"]
    etat["applicationNS"] = perf_counter_ns() - debut_ns
    assert not migration("appliquer", lot)["nouveau"]
    with demarrer(outil):
        contrat = api("lea", "/_contrat")
        for nom in PERSONNES:
            assert ajouter(nom, "R01", 1) == recu[nom]
            for i in range(1, 15):
                code = "R%02d" % i
                uri = "/retours/" + code
                if i > 1:
                    rep = ajouter(nom, code, 31 if i % 2 else 15)
                    assert rep == ajouter(nom, code, 31 if i % 2 else 15)
                    historique.append((nom, code, "creer", rep))
                v = api(nom, uri, '{"echeance":"2028-02-29","attente":"2 h","frais":0.000001}', "date", "PATCH")
                historique.append((nom, code, "modifier", v))
                assert v["attente"] == "7200 s" and v["frais"] == Decimal("0.000001")
                if i == 1:
                    api(nom, uri, '{"echeance":"2100-02-29"}', "refus", "PATCH", 400)
                    api(nom, uri, '{"frais":100.000002}', "hors", "PATCH", 409)
                    v = api(nom, uri, '{"frais":0,"attente":null}', "rectifier", "PATCH")
                    historique.append((nom, code, "modifier", v))
                    assert v["attente"] is None and v["frais"] == 0
                    assert lignes[nom, code].items() <= v.items()
                assert v["echeance"] == JOUR
                lignes[nom, code] = v
            assert api(nom, route) == [v for (n, _), v in lignes.items() if n == nom]
            liens = api(nom, "/rapprochements?apres=&limite=200")
            assert len(liens) == 14 and all(x["cible"]["article"] == "carnet-" + nom for x in liens)
        attendre(lambda: nb_livres() == 28)
    inventaire = migration("rapprocher", lot)
    assert inventaire["ecritures"] == inventaire["requetes"] == 56
    assert inventaire["aExaminer"] == 28
    journal = lire_tout()
    etat["ecritures"] = len(journal)
    etat["aExaminer"] = inventaire["aExaminer"]
    etat["lignes"] = {k: v["nombre"] for k, v in inventaire["actuel"].items()}
    assert etat["lignes"]["sa_messages"] == etat["lignes"]["sa_avis"] == 28
    assert etat["lignes"]["sa_requetes"] == 60
    fichier = dossier / "copie.db"
    debut_ns = perf_counter_ns()
    if pg:
        commande("pg_dump", "-Fc", "-Z0", "--no-owner", "-f", fichier, source)
    else:
        commande(outil, "sauvegarder", racine, fichier, "--base", base, env=env, cwd=racine)
    etat["sauvegardeNS"] = perf_counter_ns() - debut_ns
    etat["octets"] = fichier.stat().st_size
    if fournir and not pg:
        args.copie.mkdir(mode=0o700)
        shutil.copy(fichier, args.copie / "copie.db")
        ecrire(args.copie / "attendu.json", inventaire)
    preparer(outil, cible=reprise)
    env["PG"] = destination
    debut_ns = perf_counter_ns()
    if pg:
        commande("pg_restore", "--single-transaction", "--no-owner", "--no-acl", "-d", destination, fichier)
    else:
        shutil.copy(fichier, reprise / base)
    assert migration("etat", chemin=reprise) == inventaire
    with demarrer(outil, reprise):
        assert api("lea", "/retours/R01") == lignes["lea", "R01"]
        etat["restaurationNS"] = perf_counter_ns() - debut_ns
        for (nom, code), v in lignes.items():
            assert api(nom, "/retours/" + code) == v
    assert lire_tout(reprise) == journal
    debut_ns = perf_counter_ns()
    retour = migration("retour", lot, chemin=reprise)
    etat["retourNS"] = perf_counter_ns() - debut_ns
    assert retour["nouveau"] and retour["actuel"] == inventaire["actuel"]
    assert not migration("retour", lot, chemin=reprise)["nouveau"]
    assert lire_tout(reprise) == journal
    preparer(debut, True, reprise)
    with demarrer(debut, reprise):
        for (nom, code), v in lignes.items():
            assert api(nom, "/retours/" + code) == {k: x for k, x in v.items() if k not in ("echeance", "attente", "frais")}
        for nom in PERSONNES:
            assert ajouter(nom, "R01", 1) == recu[nom]
    preparer(outil, cible=reprise)
    assert lire_tout(reprise) == journal
    apres = migration("essayer", chemin=reprise)["plan"]["origine"]
    assert all(apres[k] == v for k, v in inventaire["actuel"].items() if k != "metier_dossiers")
    print(outil.name, etat["pilote"], ancienne, "→", version, "→", ancienne,
          "· 28 retours, 56 changements, 60 reçus · reprise en", round(etat["restaurationNS"] / 1e6, 2), "ms")
    return etat, contrat


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ancienne", type=Path, help="arbre préparé de la dev.6")
    p.add_argument("--postgres-temporaire", action="store_true", help="instance locale de test via PGHOST, PGPORT, PGUSER")
    p.add_argument("--copie", type=Path, help="nouveau dossier privé pour le test Linux")
    p.add_argument("--exporter", action="store_true")
    p.add_argument("--sortie", type=Path)
    args = p.parse_args()
    bilan, contrat = [], None
    for pg in ([False, True] if args.postgres_temporaire else [False]):
        for outil in [SI, SI.with_name("siac")]:
            with tempfile.TemporaryDirectory() as d, bases(pg) as (source, destination):
                ligne, doc = essai(args, Path(d), outil, pg, source, destination, args.copie and not bilan)
                bilan.append(ligne)
                assert contrat is None or doc == contrat
                contrat = doc
    chemin = MESURES / "echeances-openapi.json"
    if args.exporter:
        chemin.write_bytes(contrat.rstrip() + b"\n")
    assert lire(chemin.read_bytes()) == lire(contrat)
    if args.sortie:
        ecrire(args.sortie, bilan)


if __name__ == "__main__":
    main()
