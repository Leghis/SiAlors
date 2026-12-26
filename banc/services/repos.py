"""Mesure complémentaire macOS sur un même processus maintenu en vie."""
from mesurer import banc, racine, rss, si
from pathlib import Path
import json
import os
import secrets
import socket
import sqlite3
import subprocess
import tempfile
import time


def sonder(dossier, mode):
    with socket.socket() as sonde:
        sonde.bind(("127.0.0.1", 0))
        adresse = "127.0.0.1:" + str(sonde.getsockname()[1])
    env = dict(os.environ, SIALORS_CLE_RESEAU=secrets.token_hex(16), GOMAXPROCS="1")
    nom = "messagerie" if mode == "file" else "echo"
    source = (racine / "projets/services" / nom / "principal.sialors").read_text()
    lignes = [x for x in source.splitlines() if "écouter" not in x or "écouter tcp" in x]
    (dossier / "principal.sialors").write_text(
        "\n".join(lignes).replace("127.0.0.1:9081", adresse).replace("127.0.0.1:9082", adresse))
    cmd = [si, "lancer", ".", "--ecouter", "tcp://" + adresse]
    if mode == "file":
        cmd.extend(["--base", "messages.db"])
    proc = subprocess.Popen(cmd, env=env, cwd=dossier, stdout=subprocess.PIPE, text=True)
    try:
        assert "prêt" in proc.stdout.readline()
        releve = {"departKio": rss(proc), "reposKio": [], "connexionsRestantes": []}
        for _ in range(10):
            valeurs = subprocess.check_output([banc, "client", adresse, mode], env=env, timeout=60)
            assert len(json.loads(valeurs)[1]) == 10000
            time.sleep(.25)
            lignes = subprocess.check_output(
                ["lsof", "-nP", "-a", "-p", str(proc.pid), "-iTCP"], text=True).splitlines()[1:]
            assert len(lignes) == 1 and "(LISTEN)" in lignes[0], lignes
            releve["connexionsRestantes"].append(len(lignes)-1)
            releve["reposKio"].append(rss(proc))
        if mode == "file":
            with sqlite3.connect("file:" + str(dossier/"messages.db") + "?mode=ro", uri=True) as conn:
                assert conn.execute("SELECT count(*),count(distinct cle),sum(etat='livré') FROM sa_messages").fetchone() == (10000,10000,10000)
        time.sleep(4)
        releve["apres4sKio"] = rss(proc)
        return releve
    finally:
        proc.terminate()
        proc.wait(timeout=10)


if __name__ == "__main__":
    mesures = {"version": subprocess.check_output([si, "version"], text=True).strip()}
    for mode in ["echo", "file"]:
        with tempfile.TemporaryDirectory() as d:
            mesures[mode] = sonder(Path(d), mode)
    print(json.dumps(mesures, indent=2))
