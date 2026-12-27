"""Délai réel de l'éditeur entre envoi et réception complète, après initialize."""
from hashlib import sha256
import json
from pathlib import Path
import runpy
from statistics import median
import subprocess
import sys
from time import perf_counter_ns

ROOT = Path(__file__).resolve().parents[2]
protocole = runpy.run_path(str(ROOT / "scripts/parite_editeurs.py"))
message, modifier = protocole["message"], protocole["modifier"]
CAS = {"tri": ("si urgent", "si urgent_inconnu"),
       "relais": ("si marge", "si marge_inconnue"),
       "colisage": ("exiger pieces", "exiger pieces_inconnues")}
VERSIONS = ("2.0.0-dev.8", "2.0.0-dev.9")
FICHIER = ROOT/"docs/mesures/editeurs-v2.json"
CHEMINS = ["sialors-dev8", "siac-dev8", "sialors-dev9", "siac-dev9"]
ORDRE = [o[j:]+o[:j] for o in (CHEMINS, CHEMINS[::-1]) for j in range(len(o))]*5


def recevoir(p, m):
    debut = perf_counter_ns()
    p.stdin.write(m)
    p.stdin.flush()
    entete = p.stdout.readline()
    assert entete.startswith(b"Content-Length: ") and p.stdout.readline() == b"\r\n"
    brut = p.stdout.read(int(entete.split(b":")[1]))
    fin = perf_counter_ns()
    return fin-debut, json.loads(brut)


def essai(cli, actions, uri, ligne):
    with subprocess.Popen([cli, "editeur"], stdin=subprocess.PIPE, stdout=subprocess.PIPE) as p:
        try:
            assert recevoir(p, message("initialize", numero=1))[1]["id"] == 1
            valeurs = [recevoir(p, m) for m in actions]
            p.stdin.write(message("exit"))
            p.stdin.flush()
            assert p.wait(timeout=10) == 0
        finally:
            if p.poll() is None:
                p.kill()
    for i, (_, reponse) in enumerate(valeurs):
        assert reponse["method"] == "textDocument/publishDiagnostics"
        params = reponse["params"]
        assert params["uri"] == uri
        erreurs = params["diagnostics"]
        if i == 0:
            assert len(erreurs) == 1 and erreurs[0]["severity"] == 1, erreurs
            assert f"ligne {ligne+1}," in erreurs[0]["message"], (cli, ligne, erreurs)
            position = erreurs[0]["range"]["start"]
        else:
            assert not erreurs
    return [t for t, _ in valeurs], position


def campagne(ref=None, fichier=FICHIER):
    ancien = json.loads(fichier.read_text()) if ref is None else None
    if ref:
        for dossier, version in zip([ref, ROOT], VERSIONS, strict=True):
            for cli in ("siac", "sialors"):
                assert subprocess.check_output([dossier/"bin"/cli, "version"], text=True).strip() == (
                    "SiAlors " + version + (" · SIA2" if cli == "siac" else ""))
    resultat = dict(versions=list(VERSIONS), unite="ns", ordre=ORDRE, cas=[])
    for i, (nom, (bon, faute)) in enumerate(CAS.items()):
        source = (ROOT/"projets/controles"/(nom+".sialors")).read_text()
        assert source.count(bon) == 1
        faux = source.replace(bon, faute)
        ligne = source[:source.index(bon)].count("\n")
        col = faux.splitlines()[ligne].index(faute.split()[1])
        uri = "file:///atelier/"+nom+".sialors"
        actions = [modifier(uri, faux), modifier(uri, source, "didChange")]
        mesures = {k: {"diagnostic": [], "correction": []} for k in CHEMINS}
        reperes = {k: [] for k in CHEMINS}
        if ref:
            for liste in ORDRE:
                for chemin in liste:
                    cli, version = chemin.split("-")
                    (t, u), pos = essai((ref if version == "dev8" else ROOT)/"bin"/cli, actions, uri, ligne)
                    reperes[chemin].append(pos)
                    mesures[chemin]["diagnostic"].append(t)
                    mesures[chemin]["correction"].append(u)
        else:
            mesures = ancien["cas"][i]["mesures"]
            reperes = ancien["cas"][i]["reperes"]
        assert set(mesures) == set(reperes) == set(CHEMINS)
        for chemin, positions in reperes.items():
            assert len(positions) == 40 and all(pos == positions[0] for pos in positions)
            if chemin.endswith(("dev8","dev9")):
                assert positions[0] == {"line": ligne, "character": col}, (nom, chemin, positions[0], ligne, col)
        stats = {}
        for k, v in mesures.items():
            assert set(v) == {"diagnostic", "correction"}
            assert all(len(t) == 40 and min(t) > 0 for t in v.values())
            stats[k] = {label: dict(p50=median(t), p95=sorted(t)[37]) for label, t in v.items()}
        resultat["cas"].append(dict(nom=nom, ligne=ligne+1, colonne=col+1, reperes=reperes, mesures=mesures, stats=stats,
                                    requetes=sha256(b"".join(actions)).hexdigest()))
        print(nom, {c: [round(t["p50"]/1000, 1) for t in x.values()] for c, x in stats.items()}, flush=True)
    if ref:
        fichier.write_text(json.dumps(resultat, indent=2)+"\n")
    else:
        assert resultat == ancien


if __name__ == "__main__":
    campagne(Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None)
