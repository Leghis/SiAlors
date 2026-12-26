"""Lancer la boutique Node et le service SiAlors sur des données fictives."""
import argparse
import json
import os
from pathlib import Path
import secrets
import sqlite3
import subprocess
import tempfile

from echeances import PROJET, ROOT, bases, commande
from services import SI, arreter, lancer, port


def exemple(outil, pg):
    with tempfile.TemporaryDirectory() as dossier, bases(pg) as (source, _):
        ici = Path(dossier)
        projet = ici / "suivi"
        projet.mkdir(mode=0o700)
        numero = port()
        adresse = "127.0.0.1:" + str(numero)
        for f in PROJET.glob("*.sialors"):
            texte = f.read_text().replace("127.0.0.1:9091", adresse)
            if pg:
                texte = texte.replace('sqlite "retours.db"', 'postgres "PG"')
            (projet / f.name).write_text(texte)
        cle = secrets.token_hex(32)
        env = dict(PATH="/sans-outils", PG=source, SIALORS_COMPTES=json.dumps(
            [dict(nom="magasin", role="gestion", jeton=cle)]
        ))
        base = "PG" if pg else "retours.db"
        cli = ROOT / "exemples/retours-web/essai.mjs"

        def tester(panne):
            subprocess.run(
                ["node", cli], check=True, cwd=ici, timeout=25, env={"PATH": os.environ["PATH"]},
                input=json.dumps(dict(port=numero, jeton=cle, panne=panne)), text=True,
            )

        print(outil.name, "PostgreSQL" if pg else "SQLite", flush=True)
        commande(outil, "verrouiller", projet, env=env, cwd=ici)
        proc = lancer([outil, "lancer", projet, "--ecouter", "http://" + adresse, "--base", base], env, ici)
        try:
            tester(False)
        finally:
            arreter(proc)
        tester(True)
        # Même après le double clic, le conflit et le rejeu à l'identique.
        for table, attendu in [("sa_requetes", 8), ("sa_avis", 4), ("sa_messages", 4)]:
            sql = "SELECT count(*) FROM " + table
            if pg:
                compte = int(commande("psql", "-XAt", source, "-c", sql))
            else:
                db = sqlite3.connect((projet / base).as_uri() + "?mode=ro", uri=True)
                try:
                    compte = db.execute(sql).fetchone()[0]
                finally:
                    db.close()
            assert compte == attendu, (table, compte)
        print("4 commandes, 4 décisions, 4 événements, 8 reçus. Double clic, conflit et compte vérifiés.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--postgres-temporaire", action="store_true")
    args = parser.parse_args()
    for pg in ([False, True] if args.postgres_temporaire else [False]):
        for executable in (SI, SI.with_name("siac")):
            exemple(executable, pg)
