"""Avis conservés, recalcul et simulation. Tests de boîte noire sur des copies."""

import json
import os
import runpy
import secrets
import sqlite3
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path
from tempfile import TemporaryDirectory

from services import SI, arreter, lancer, port

ROOT = Path(__file__).resolve().parents[1]
CAS = ROOT / "exemples/avis"
LECTEURS = (SI, SI.with_name("siac"))


def pilote(outil, *args, jeton="", code=0):
    env = {"PATH": "/sans-outils", "SIALORS_JETON_AVIS": jeton}
    r = subprocess.run([outil, *args], env=env, capture_output=True, timeout=60)
    assert r.returncode == code, (args, r.returncode, r.stderr[:140], r.stdout[:140])
    return r.stdout


def api(base, secret, route, donnees=None, statut=200, ident=None):
    h = {"Authorization": "Bearer " + secret}
    if donnees is not None:
        h.update({"Content-Type": "application/json", "Idempotency-Key": ident or secrets.token_hex(16)})
    req = urllib.request.Request(
        base + route,
        method="GET" if donnees is None else "POST",
        data=None if donnees is None else json.dumps(donnees).encode(),
        headers=h,
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as rep:
            code, data = rep.status, rep.read()
    except urllib.error.HTTPError as e:
        code, data = e.code, e.read()
    assert code == statut, (route, code, statut)
    return json.loads(data)


def photographie(base):
    """Toutes les lignes, y compris demandes, retraits et messages."""
    with sqlite3.connect(base.as_uri() + "?mode=ro", uri=True) as c:
        tables = c.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").fetchall()
        return {
            n: c.execute('SELECT * FROM "' + n.replace('"', '""') + '" ORDER BY rowid').fetchall()
            for (n,) in tables
        }


def clients():
    # Ces clients consomment le rapport du terminal, distinct des trois
    # implémentations indépendantes de comparaison utilisées par le banc.
    return (
        [str(ROOT / "bin/client-avis")],
        [sys.executable, "-B", "exemples/avis/client.py"],
        ["node", "exemples/avis/client.mjs"],
    )


def verifier_clients(args, attendu, jeton="", refus=False):
    env = {k: os.environ[k] for k in ["PATH", "HOME", "TMPDIR"] if k in os.environ}
    if jeton:
        env["SIALORS_JETON_AVIS"] = jeton
    for client in clients():
        sortie = subprocess.run([*client, *args], cwd=ROOT, env=env, timeout=60, capture_output=True)
        assert not jeton or jeton.encode() not in sortie.stdout + sortie.stderr
        if refus:
            assert sortie.returncode != 0 and not sortie.stdout, client[0]
        else:
            assert sortie.returncode == 0 and not sortie.stderr, client[0]
            assert [json.loads(x) for x in sortie.stdout.splitlines()] == attendu, client[0]


def fichiers():
    oracle = runpy.run_path(str(ROOT / "banc/avis/mesurer.py"))
    with TemporaryDirectory() as d:
        for nom, n in oracle["SITUATIONS"]:
            brut = oracle["lot"](nom, n)
            attendu = oracle["attendu"](nom, brut)["details"]
            f = Path(d) / "lot.csv"
            f.write_bytes(brut)
            chemin = (
                ("exemples/avis/regle.sialors", "exemples/avis/inclusive.sialors")
                if nom == "retours"
                else ("exemples/support/avant.sialors", "exemples/support/apres.sialors")
            )
            verifier_clients(["comparer", *chemin, str(f)], attendu)
            if n == 5:
                verifier_clients([], attendu)
                f.write_bytes(brut + brut.splitlines(keepends=True)[1])
                verifier_clients(["comparer", *chemin, str(f)], [], refus=True)
                for outil in LECTEURS:
                    assert not pilote(outil, "--jsonl", "avis", "comparer", *chemin, str(f), code=2)
            print(nom, n, "· rapports complets lus en Go, Python et JavaScript.")


def experience(modele, outil, exporter=False, verifier_schema=None):
    with TemporaryDirectory(prefix="avis-") as dossier:
        root = Path(dossier)
        src = root / "projet"
        pilote(SI, "creer", src, modele)
        n = port()
        base = "http://127.0.0.1:" + str(n)
        achats = modele == "achats"
        ancien_port = 9085 if achats else 9086
        f = src / "principal.sialors"
        f.write_text(f.read_text().replace(":" + str(ancien_port), ":" + str(n)))
        politique = "approbation" if achats else "garantie"
        origine = src / (politique + ".sialors")
        fichier = root / (modele + ".db")
        roles = [
            "acheteur" if achats else "gestion",
            "responsable",
            "controle",
            "lecture_avis:a0",
            "analyse_avis:a0",
        ]
        comptes = [dict(nom=f"a{i}", role=r, jeton=secrets.token_hex(32)) for i, r in enumerate(roles)]
        token = [c["jeton"] for c in comptes]

        def compiler(nom):
            pilote(outil, "verrouiller", src)
            # La commande de construction change de nom selon le pilote.
            exe = root / nom
            pilote(outil, "compiler" if outil.name == "siac" else "construire", src, exe)
            return exe

        def demarrer(exe):
            return lancer(
                [exe, "--ecouter", base, "--base", fichier.name],
                dict(PATH="/sans-outils", SIALORS_COMPTES=json.dumps(comptes), SIALORS_AVIS_JOURS="7"),
                root,
            )

        def consulter(operation, qui, *args, code=0):
            lecture = [
                pilote(
                    x, "--json", "avis", operation, base, politique, *args, jeton=token[qui], code=code
                )
                for x in LECTEURS
            ]
            assert lecture[0] == lecture[1], operation
            return json.loads(lecture[0])

        exe = compiler("version1")
        srv = demarrer(exe)
        try:
            contrat = api(base, token[0], "/_contrat")
            chemins = {
                "/_avis/{regle}/{reference}": "get",
                "/_avis/{regle}/{reference}/recalculer": "get",
                "/_avis/{regle}/{reference}/simuler": "post",
                "/_avis/{regle}/simuler": "post",
            }
            for chemin, methode in chemins.items():
                op = contrat["paths"][chemin][methode]
                assert op["x-lecture-seule"] and op["security"] == [{"jeton": []}]
                assert not any(p["in"] == "header" for p in op["parameters"])
                assert ("requestBody" in op) == (methode == "post")
            fichier_contrat = ROOT / "docs/mesures" / (modele + "-openapi.json")
            if exporter and outil == SI:
                fichier_contrat.write_text(
                    json.dumps(contrat, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
                )
            assert contrat == json.loads(fichier_contrat.read_text())
            if achats:
                dossier = api(base, token[0], "/projets", {"code": "A1", "reserve": 5})
                assert dossier["montant"] == 260000
                cle = {"code": "A1", "empreinte": dossier["empreinte"]}
                api(base, token[1], "/accords", cle)
                api(base, token[2], "/controles", cle)
                ref, proposition = "A1", CAS / "controle.sialors"
            else:
                ref, proposition = "R1", CAS / "inclusive.sialors"
                for i, (montant, jours) in enumerate(
                    [(100, 30), (100.01, 30), (100, 31), (99.999999, 30), (100.000001, 30)], 1
                ):
                    objet = {"code": f"R{i}", "montant": montant, "jours": jours}
                    rep = api(base, token[0], "/retours", objet, ident=f"r{i}")
                    assert rep == api(base, token[0], "/retours", objet, ident=f"r{i}")
                dossier = api(base, token[0], "/retours/R1")
            avant = photographie(fichier)
            original = consulter("relire", 3, ref)
            assert (
                original["etat"] == "lu" and "recalcul" not in original and "simulation" not in original
            )
            assert (
                original["recu"]["reference"] == ref and original["recu"]["politique"]["nom"] == politique
            )
            assert not any(x in json.dumps(original) for x in token)
            refus = consulter("recalculer", 3, ref, code=2)
            assert "403" in json.dumps(refus)
            assert "403" in json.dumps(consulter("relire", 0, ref, code=2))
            assert "404" in json.dumps(consulter("relire", 3, "ABSENT", code=2))
            recalcul = consulter("recalculer", 4, ref)
            assert recalcul["etat"] == "conforme"
            rep = consulter("simuler", 4, ref, proposition)
            assert rep["etat"] == "simulé" and rep["recu"] == original["recu"]
            ligne = rep["simulation"]
            appel = ["simuler", base, politique, ref, proposition]
            verifier_clients(appel, [ligne], token[4])
            verifier_clients(appel, [], token[3], refus=True)
            if achats:
                assert (
                    ligne["avant"]["motif"] == "Deux accords" and ligne["apres"]["motif"] == "Un accord"
                )
                assert ligne["nature"] == "motif" and "responsable" not in json.dumps(rep)
            else:
                assert rep["recu"]["politique"]["empreinte"] == dossier["empreinte"]
                assert (ligne["avant"]["ligne"], ligne["apres"]["ligne"]) == (6, 5)
                assert ligne["nature"] == "action"
                externe = consulter("simuler", 4, ref, CAS / "modules/garantie.sialors")
                assert list(externe["candidate"]["modules"]) == ["bareme"]
                assert externe["simulation"]["apres"]["action"] == "vérifier"
                lot = consulter("lot", 4, proposition)["avis"]
                assert [x["simulation"]["nature"] for x in lot] == ["action"] + ["identique"] * 4
                assert [x["recu"]["reference"] for x in lot] == ["R1", "R2", "R3", "R4", "R5"]
            if verifier_schema:
                page = consulter("lot", 4, proposition)
                assert page["avis"][0] == rep
                verifier_schema(contrat, original, recalcul, rep, page, proposition.read_text())
            assert original == consulter("relire", 3, ref)
            assert photographie(fichier) == avant
            assert not avant["sa_messages"]
        finally:
            arreter(srv)
        # Une autre règle est installée sans modifier les lignes métier.
        origine.write_bytes(proposition.read_bytes())
        if not achats:
            pilote(outil, "verrouiller", src)
            refuse = root / "contradiction"
            pilote(outil, "compiler" if outil.name == "siac" else "construire", src, refuse, code=2)
            assert not refuse.exists()
            ancien = 'recu.motif = "Revue simplifiée" et recu.ligne = 6'
            assert ancien in f.read_text()
            f.write_text(f.read_text().replace(ancien, 'recu.action = "vérifier" et recu.ligne = 5'))
        version2 = compiler("version2")
        srv = demarrer(version2)
        try:
            assert consulter("relire", 3, ref) == original
            historique = consulter("recalculer", 4, ref)
            assert (
                historique["etat"] == "conforme"
                and historique["recalcul"] == original["recu"]["decision"]
            )
            if achats:
                api(base, token[0], "/engagements", cle, 409)
                assert not photographie(fichier)["sa_messages"]
                assert api(base, token[0], "/dossiers")[0]["execute"] is False
            else:
                assert api(base, token[0], "/retours/R1") == dossier
                suivant = api(base, token[0], "/retours", {"code": "R6", "montant": 100, "jours": 30})
                assert suivant["ligne"] == 5 and suivant["empreinte"] != dossier["empreinte"]
        finally:
            arreter(srv)
        comptes[3]["role"] = "visite"
        comptes[4]["role"] = "visite"
        comptes[2]["role"] = "visite"
        srv = demarrer(exe)
        try:
            for qui in [3, 4]:
                assert "403" in json.dumps(consulter("relire", qui, ref, code=2))
            if achats:
                api(base, token[0], "/engagements", cle, 409)
                assert not photographie(fichier)["sa_messages"]
        finally:
            arreter(srv)
        print(
            outil.name,
            modele,
            "· deux versions, lecture, recalcul, simulation, droits, révocation et tables inchangées vérifiés.",
        )


def construire_client():
    subprocess.run(
        ["go", "build", "-buildvcs=false", "-trimpath", "-o", "bin/client-avis", "./exemples/avis/go"],
        cwd=ROOT,
        check=True,
    )


if __name__ == "__main__":
    construire_client()
    fichiers()
    for cli in LECTEURS:
        for nom in ("retours", "achats"):
            experience(nom, cli, exporter=sys.argv[1:] == ["--exporter"])
