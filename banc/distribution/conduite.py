"""Contrôler les 51 réglages du circuit fictif, sans connexion à un véhicule."""

import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
SOURCE = (ROOT / "exemples/panorama/conduite.sialors").read_text()
SORTIE = ROOT / "docs/mesures/conduite-v2.json"


def controler(attente, r):
    trace = r["sortie"].splitlines()
    assert trace[:3] == ["5200", "13200", "21800"] and (len(trace) - 3) % 6 == 0
    n = (len(trace) - 3) // 6
    assert 0 < n <= 190
    precedente, vitesse, cote = 0, 140, 175
    compteur = Counter()
    for i in range(n):
        debut = 3 + 6 * i
        z, x, v, bleu = map(int, trace[debut : debut + 4])
        feu, choix = trace[debut + 4 : debut + 6]
        assert feu == ("vrai" if i < attente else "faux")
        assert z - precedente == v and 0 <= v <= 200 and -12 <= v - vitesse <= 8
        assert abs(x) <= 175 and abs(x - cote) <= 34
        assert bleu == 180 * i - 5000
        if i < attente:
            assert z + 220 < 5200 and x == 175
        if 12960 <= z <= 14180:
            assert x < -80
        if x < 20:
            assert abs(z - bleu) > 470
        if x < cote:
            assert 9000 <= precedente < 14400 and choix == "Changer de voie"
        if x > cote:
            assert precedente >= 14400 and choix == "Revenir à droite"
        if choix == "Attendre le vert":
            assert not v and i < attente
        if choix == "Laisser passer":
            assert x == 175 and -2600 <= bleu - precedente <= 1400
        compteur[choix] += 1
        precedente, vitesse, cote = z, v, x
    assert 21800 - 500 <= z < 21800 - 220 and x == 175 and not v and choix == "Au terminus"
    assert compteur["Revenir à droite"] == compteur["Changer de voie"] == 16
    if attente == 46:
        assert n == 170 and compteur["Attendre le vert"] == 13 and compteur["Laisser passer"] > 0
    if not attente:
        assert n == 117 and not compteur["Attendre le vert"] and not compteur["Laisser passer"]
    return dict(
        attente=attente,
        tours=n,
        positionCm=z,
        operations=r["operations"],
        memoireLogique=r["memoireLogique"],
        decisions=compteur,
        trace=sha256(r["sortie"].encode()).hexdigest(),
    )


def produire(construire):
    with TemporaryDirectory(prefix="circuit-") as dossier:
        p = Path(dossier) / "programme.sialors"
        app = p.with_name("trajet")

        def lancer(*args):
            return subprocess.check_output(args, cwd=dossier, env={"PATH": "/sans-outils"}, timeout=60)

        resultats = []
        for k in range(51):
            p.write_text(SOURCE.replace("attente = 46", "attente = " + str(k)))
            a, b = [lancer(ROOT / "bin" / cli, "--json", "executer", p) for cli in ("siac", "sialors")]
            assert a == b
            if construire:
                lancer(ROOT / "bin/siac", "natif", p, app)
                assert lancer(app, "--json") == a, k
                app.unlink()
            resultats.append(controler(k, json.loads(a)))
        for k in (-1, 51):
            p.write_text(SOURCE.replace("attente = 46", "attente = " + str(k)))
            x = subprocess.run([ROOT / "bin/siac", "--json", "executer", p], cwd=dossier, capture_output=True)
            assert x.returncode == 2 and json.loads(x.stdout)["ligne"] == 9
        return dict(
            version=json.loads((ROOT / "site/package.json").read_text())["version"],
            source=sha256(SOURCE.encode()).hexdigest(),
            scenarios=resultats,
        )


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Conserver les assertions de validation.")
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--mesurer", action="store_true", help="Recompiler les 51 exécutables et écrire le relevé")
    a = p.parse_args()
    data = produire(a.mesurer)
    if a.mesurer:
        SORTIE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    else:
        assert data == json.loads(SORTIE.read_bytes())
    print(
        "51 départs et",
        sum(x["tours"] for x in data["scenarios"]),
        "positions contrôlées. Deux réglages refusés.",
    )
