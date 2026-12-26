"""10 000 dossiers réels du service local, tous fictifs, sans accès extérieur."""

import http.client
import json
import runpy
import secrets
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from avis import CAS, LECTEURS, ROOT, photographie, pilote

from services import lancer, port


def verifier():
    if not __debug__:
        raise RuntimeError("Les assertions sont requises")
    fonctions = runpy.run_path(str(ROOT / "banc/avis/mesurer.py"))
    brut = fonctions["lot"]("retours", 10000)
    oracle = fonctions["attendu"]("retours", brut)
    ordre = sorted(oracle["details"], key=lambda d: d["id"])
    with TemporaryDirectory(prefix="recepisses-") as dossier:
        d = Path(dossier)
        projet = d / "retours"
        lire = LECTEURS[1]
        pilote(LECTEURS[0], "creer", projet, "retours")
        n = port()
        base = "http://127.0.0.1:" + str(n)
        src = projet / "principal.sialors"
        src.write_text(src.read_text().replace(":9086", ":" + str(n)))
        comptes = [
            dict(nom=nom, role=role, jeton=secrets.token_hex(32))
            for nom, role in [
                ("boutique", "gestion"),
                ("lecture", "lecture_avis:boutique"),
                ("controle", "analyse_avis:boutique"),
            ]
        ]
        h = [
            {"Authorization": "Bearer " + c["jeton"], "Content-Type": "application/json"} for c in comptes
        ]
        db = d / "retours.db"
        app = d / "boutique"
        pilote(lire, "verrouiller", projet)
        pilote(lire, "compiler", projet, app)

        def demarrer():
            proc = lancer(
                [app, "--ecouter", base, "--base", db.name],
                {"PATH": "/sans-outils", "SIALORS_COMPTES": json.dumps(comptes)},
                d,
            )

            # Le service émet un identifiant par requête. Vider le tube au fil
            # de l’eau, sans conserver de journal ni bloquer le serveur.
            def vider():
                for _ in proc.stdout:
                    pass

            t = Thread(target=vider, daemon=True)
            t.start()
            return proc, t

        def arreter(service):
            proc, t = service
            try:
                proc.terminate()
                assert proc.wait(timeout=15) == 0
            finally:
                if proc.poll() is None:
                    proc.kill()
                    proc.wait()
                t.join(timeout=5)
                proc.stdout.close()
                proc.stderr.close()

        def appel(methode, route, entetes, corps=None):
            c.request(methode, route, body=corps, headers=entetes)
            r = c.getresponse()
            t = r.read()
            assert r.status == 200, (r.status, route, t[:120])
            if route.startswith("/_avis/"):
                assert r.getheader("Cache-Control") == "no-store"
                assert b'"faits":' not in t and b'"titulaire":' not in t and b'"image":' not in t
            return json.loads(t)

        srv = demarrer()
        c = http.client.HTTPConnection("127.0.0.1", n, timeout=15)
        try:
            for i, ligne in enumerate(brut.decode().splitlines()[1:]):
                ref, montant, jours = ligne.split(",")
                # Le décimal est transporté tel quel, y compris au millionième.
                corps = '{"code":"' + ref + '","montant":' + montant + ',"jours":' + jours + "}"
                recu = appel("POST", "/retours", {**h[0], "Idempotency-Key": ref}, corps)
                if (i + 1) % 2500 == 0:
                    print(i + 1, "dossiers enregistrés", flush=True)
                a = oracle["details"][i]["avant"]
                assert recu["code"] == ref and all(recu[k] == a[k] for k in ("action", "motif", "ligne"))
            print("10 000 dossiers et décisions d’origine vérifiés, arrêt du service.", flush=True)
        finally:
            c.close()
            arreter(srv)
        with sqlite3.connect(db.as_uri() + "?mode=ro", uri=True) as conn:
            assert conn.execute("PRAGMA integrity_check").fetchone() == ("ok",)
            for table, nombre in [
                ("sa_avis", 10000),
                ("sa_politiques", 1),
                ("sa_messages", 0),
                ("sa_requetes", 10000),
            ]:
                assert conn.execute("SELECT count(*) FROM " + table).fetchone() == (nombre,), table
        # Une fois le processus arrêté, même les sources du projet disparaissent.
        for chemin in projet.glob("*.sialors"):
            chemin.unlink()
        srv = demarrer()
        c = http.client.HTTPConnection("127.0.0.1", n, timeout=15)
        try:
            initial = photographie(db)
            url = "/_avis/garantie"
            preuve = appel("GET", url + "/R1", h[1])
            cible = json.dumps(
                {"regle": (CAS / "inclusive.sialors").read_text()}, ensure_ascii=False
            ).encode()
            i = pages = 0
            curseur = ""
            while True:
                r = appel("POST", url + "/simuler?limite=100&apres=" + curseur, h[2], cible)
                assert 0 < len(r["avis"]) <= 100
                pages += 1
                for x in r["avis"]:
                    y = ordre[i]
                    assert x["recu"]["reference"] == y["id"] and x["etat"] == "simulé"
                    assert x["recu"]["decision"] == x["recalcul"] == y["avant"]
                    assert x["simulation"] == y, (pages, i, y["id"])
                    i += 1
                if "suite" not in r:
                    break
                curseur = r["suite"]
                assert curseur == ordre[i - 1]["id"] and i < len(ordre)
            assert i == 10000 and pages == 100
            assert preuve == appel("GET", url + "/R1", h[1])
            assert initial == photographie(db)
            print(
                "100 pages, 20 000 avis après réouverture, toutes les tables et tous les messages inchangés.",
                oracle["categories"],
                flush=True,
            )
        finally:
            c.close()
            arreter(srv)


if __name__ == "__main__":
    verifier()
