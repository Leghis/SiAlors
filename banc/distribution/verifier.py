"""Réunir et contrôler les deux installations par cible, sans publier les paquets."""

from argparse import ArgumentParser, Namespace
from hashlib import sha256
import json
from pathlib import Path
import re
import runpy
from subprocess import check_output, run

ROOT = Path(__file__).resolve().parents[2]
DONNEES = ROOT / "docs/mesures"
SORTIE = DONNEES / "postes-v2.json"
PAQUETS = runpy.run_path(str(ROOT / "scripts/paquets.py"))
VERSION = PAQUETS["VERSION"]
NOMS = {"darwin-arm64": "mac.json", "linux-arm64": "lin-arm64.json", "linux-amd64": "lin-amd64.json"}
NOYAUX = runpy.run_path(str(ROOT / "scripts/qualification_linux.py"))["NOYAUX"]
CLES = {f"linux-{cible}": h for cible, h, _, _ in NOYAUX.values()}


def lire(f):
    return json.loads(f.read_bytes())


def reunir(dossiers):
    return dict(version=VERSION, postes={k: [lire(d / nom) for d in dossiers] for k, nom in NOMS.items()})


def verifier(d):
    assert d["version"] == VERSION and d["postes"].keys() == NOMS.keys()
    paquets = lire(DONNEES / "paquets-v2.json")
    assert paquets["revisionRetour"] == PAQUETS["REFERENCE"] and paquets["retour"] == PAQUETS["RETOUR"]
    run(
        ["go", "test", "-count=1", "-run", "^TestSignaturesPubliees$", "./cmd/installer"],
        cwd=ROOT,
        check=True,
    )
    application = lire(DONNEES / "applications-v2.json")["cas"]["conduite"]["natif"]
    calculs = lire(DONNEES / "calculs-v2.json")
    assert (calculs["programmes"], calculs["comparaisons"]) == (46, 226)
    assert calculs["calculs"] + calculs["refus"] == len(calculs["cas"]) == calculs["programmes"]
    assert calculs["horsCible"] == 19
    reponse = check_output(
        [ROOT / "bin/siac", "--json", "executer", ROOT / "exemples/panorama/conduite.sialors"]
    )
    sortie = sha256(reponse).hexdigest()
    opts = Namespace(mac=Path("."), linux=Path("."), linux_avant=Path("."))
    for cible, essais in d["postes"].items():
        p = paquets["postes"][cible]
        assert p["fichier"] == "SiAlors-" + VERSION + "-" + PAQUETS["POSTES"][cible]
        fichiers = dict(PAQUETS["fichiers"](cible, opts))
        assert fichiers.keys() == p["pieces"].keys()
        for nom, fichier in fichiers.items():
            assert re.fullmatch("[a-f0-9]{64}", p["pieces"][nom])
            # Les exécutables et pages hors ligne dépendent de la chaîne de construction.
            if fichier.is_relative_to(ROOT) and not fichier.is_relative_to(ROOT / "bin"):
                assert PAQUETS["somme"](fichier) == p["pieces"][nom], nom
        a, b = essais
        assert a["calcul"] == b["calcul"] and a["octets"] == b["octets"] > 0
        assert a["totalNs"] != b["totalNs"]
        for x in essais:
            assert (x["version"], x["plateforme"], x["precedente"]) == (VERSION, cible, paquets["retour"])
            assert (x["ligneCorrigee"], x["tests"], x["droits"]) == (6, 5, 2) and x["recuRestaure"] is True
            assert 0 < x["verificationNs"] <= x["premierProjetNs"] <= x["totalNs"]
            assert (
                0 < x["installationNs"] <= x["premierProjetNs"]
                and 0 < x["constructionNs"] <= x["premierProjetNs"]
            )
            assert x["sortie"] == sortie and x["amorce"] == p["pieces"]["bin/siac"]
            assert x["archive"] == p["archive"] and re.fullmatch("[a-f0-9]{64}", x["calcul"])
            if cible in CLES:
                assert x["noyau"] == CLES[cible]
            else:
                assert (x["calcul"], x["octets"]) == (application["executable"], application["octets"])
        if cible in CLES:
            assert a["programmes"] == calculs["programmes"] and a["comparaisons"] == calculs["comparaisons"]
    print("Trois manifestes signés, six parcours, six restaurations et les sorties du circuit concordent.")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Conserver les assertions de validation.")
    p = ArgumentParser(description=__doc__)
    p.add_argument("--reunir", type=Path, nargs=2, metavar=("PREMIERE", "SECONDE"))
    a = p.parse_args()
    essais = reunir(a.reunir) if a.reunir else lire(SORTIE)
    verifier(essais)
    if a.reunir:
        SORTIE.write_text(json.dumps(essais, ensure_ascii=False, indent=2) + "\n")
