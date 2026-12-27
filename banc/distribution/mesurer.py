"""Construction et démarrage d’applications entières sur la même machine.

La mesure inclut la création du processus et la lecture de toute sa sortie
brute. Chaque comparaison est faite après arrêt du chronomètre.
"""

import argparse
import hashlib
import json
from pathlib import Path
import platform
from statistics import median
import subprocess
from tempfile import TemporaryDirectory
from time import perf_counter_ns

ROOT = Path(__file__).resolve().parents[2]
CLI = ROOT / "bin/siac"
DONNEES = ROOT / "docs/mesures"
VERSION = json.loads((ROOT / "site/package.json").read_text())["version"]
CAS = ("energie", "conduite", "ondes")
MODES = ("compiler", "natif")
CHAUFFE = 2
FABRICATION = 12
LANCEMENT = 60


def h(b):
    return hashlib.sha256(b).hexdigest()


def mesurer(dossier, *commande):
    t = perf_counter_ns()
    p = subprocess.run(
        commande, cwd=dossier, env={"PATH": "/sans-outils", "LC_ALL": "C"}, capture_output=True, timeout=70
    )
    dt = perf_counter_ns() - t
    if p.returncode != 0 or p.stderr:
        raise RuntimeError((commande[0], p.returncode, p.stderr[:350]))
    return dt, p.stdout


def statistiques(v):
    return dict(p50=median(v), p95=sorted(v)[(len(v) * 95 - 1) // 100], maximum=max(v))


def releve(dossier, nom, retour):
    src = ROOT / "exemples/panorama" / (nom + ".sialors")
    _, temoin = mesurer(dossier, CLI, "executer", src)
    assert mesurer(dossier, ROOT / "bin/sialors", "executer", src)[1] == temoin
    cas = dict(source=h(src.read_bytes()), sortie=h(temoin), octetsSortie=len(temoin))
    for mode in MODES:
        cas[mode] = dict(construction=[], lancement=[])
    for phase, n in (("construction", FABRICATION), ("lancement", LANCEMENT)):
        for k in range(CHAUFFE + n):
            for mode in MODES if (k + retour) % 2 == 0 else MODES[::-1]:
                p = dossier / mode
                if phase == "construction":
                    p.unlink(missing_ok=True)
                    temps, _ = mesurer(dossier, CLI, mode, src, p)
                    assert mesurer(dossier, p)[1] == temoin
                    valeur = h(p.read_bytes())
                    if "executable" in cas[mode]:
                        assert cas[mode]["executable"] == valeur
                    cas[mode].update(executable=valeur, octets=p.stat().st_size)
                else:
                    temps, sortie = mesurer(dossier, p)
                    assert sortie == temoin
                cas[mode][phase].append(temps)
        for mode in MODES:
            cas[mode][phase + "NS"] = statistiques(cas[mode][phase][CHAUFFE:])
    return cas


def campagne(sortie, retour):
    assert subprocess.check_output([CLI, "version"], text=True).strip() == "SiAlors " + VERSION + " · SIA2"
    cas = {}
    with TemporaryDirectory(prefix="sa-outils-") as t:
        for nom in CAS[::-1] if retour else CAS:
            cas[nom] = r = releve(Path(t), nom, retour)
            print(
                nom,
                [(m, r[m]["constructionNS"]["p50"], r[m]["lancementNS"]["p50"]) for m in MODES],
                flush=True,
            )
    mesure = dict(
        version=VERSION,
        inverse=retour,
        systeme=platform.system() + " " + platform.machine(),
        compilateur=subprocess.check_output(["/usr/bin/cc", "--version"], text=True).splitlines()[0],
        unite="ns",
        chauffe=CHAUFFE,
        constructions=FABRICATION,
        lancements=LANCEMENT,
        cas=cas,
    )
    sortie.parent.mkdir(parents=True, exist_ok=True)
    sortie.write_text(json.dumps(mesure, ensure_ascii=False, indent=2) + "\n")


def verifier(sortie, retour):
    d = json.loads(sortie.read_bytes())
    assert (d["version"], d["inverse"], d["chauffe"], d["constructions"], d["lancements"], d["unite"]) == (
        VERSION,
        retour,
        CHAUFFE,
        FABRICATION,
        LANCEMENT,
        "ns",
    )
    assert list(d["cas"]) == list(CAS[::-1] if retour else CAS)
    preuves = []
    for nom in CAS:
        src = ROOT / "exemples/panorama" / (nom + ".sialors")
        c = d["cas"][nom]
        _, texte = mesurer(ROOT, CLI, "executer", src)
        assert (c["source"], c["sortie"], c["octetsSortie"]) == (h(src.read_bytes()), h(texte), len(texte))
        for mode in MODES:
            m = c[mode]
            assert len(bytes.fromhex(m["executable"])) == 32 and m["octets"] > 0
            preuves.append((m["executable"], m["octets"]))
            for phase, n in (("construction", FABRICATION), ("lancement", LANCEMENT)):
                assert len(m[phase]) == n + CHAUFFE and min(m[phase]) > 0
                assert m[phase + "NS"] == statistiques(m[phase][CHAUFFE:])
    return preuves


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Conserver les assertions de validation.")
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--mesurer", action="store_true")
    p.add_argument("--dossier", type=Path, default=DONNEES)
    a = p.parse_args()
    tables = []
    for retour in (False, True):
        f = a.dossier / ("dev.9-confirmation" if retour else "") / "applications-v2.json"
        if a.mesurer:
            campagne(f, retour)
        tables.append(verifier(f, retour))
    assert tables[0] == tables[1]
    print("Deux campagnes, trois calculs, deux cibles, reconstructions et sorties identiques.")
