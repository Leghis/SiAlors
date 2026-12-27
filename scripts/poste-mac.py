"""Essai sans profil préexistant, depuis un paquet privé Mac déjà authentifié."""

import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
from paquets import VERSION, RETOUR, TEMOIN, somme
import json
import os
import platform
import shutil
import subprocess


def essayer(rep, paquet, temoin):
    # Cette commande ne lance ni script d'installation système, ni éditeur.
    reception = rep / "reception"
    reception.mkdir(mode=0o700)
    outils = rep / "mes-outils"
    profil = rep / "compte"
    profil.mkdir(mode=0o700)
    travail = rep / "mon-projet"
    travail.mkdir(mode=0o700)
    env = dict(PATH="/sans-outils", HOME=str(profil), TMPDIR=str(profil))

    def lancer(*args, cwd=travail, code=0):
        p = subprocess.run(args, env=env, cwd=cwd, capture_output=True, timeout=90)
        if p.returncode != code:
            raise RuntimeError((Path(args[0]).name, p.returncode, p.stderr[:300]))
        return p.stdout

    lancer("/usr/bin/unzip", "-q", paquet, "-d", reception)
    installer = reception / "installer"
    exe = outils / "courant/siac"
    for nom in ("installer", "bin/siac", "bin/sialors", "bin/machine2", "repli/siac", "repli/sialors"):
        lancer("/usr/bin/codesign", "--verify", "--strict", reception / nom)
    lancer(installer, "verifier")
    rapport = json.loads(lancer(installer, "essayer"))
    assert rapport["version"] == VERSION and rapport["precedente"] == RETOUR and rapport["recuRestaure"]
    assert rapport["plateforme"] == "darwin-arm64"
    lancer(installer, "activer", outils)
    assert lancer(exe, "version").decode().strip() == "SiAlors " + VERSION + " · SIA2"
    for f in (reception / "retours").glob("*.sialors"):
        shutil.copyfile(f, travail / f.name)
    assert json.loads(lancer(exe, "executer", "essai.sialors"))["proposition"] == "Revue simplifiée"
    principal = travail / "principal.sialors"
    demo = principal.read_text()
    principal.write_text(demo.replace("champ montant : décimal", "champ montant : Inconnu", 1))
    assert json.loads(lancer(exe, "--json", "verifier", "principal.sialors", code=2))["ligne"] == 6
    principal.write_text(demo)
    lancer(exe, "verifier", principal)
    droits = json.loads(lancer(exe, "--json", "permissions", principal))
    assert droits["droits"] == ["base:retours.db", "écoute:http://127.0.0.1:9086"]
    assert json.loads(lancer(exe, "--json", "tester", principal))["tests"] == 5
    lancer(exe, "verrouiller", principal)
    lancer(exe, "compiler", principal, "mon-service")
    lancer("/usr/bin/codesign", "--verify", "--strict", "mon-service")
    fichier = reception / "conduite.sialors"
    lancer(exe, "compiler", fichier, "circuit-sia2")
    sortie = lancer("./circuit-sia2")
    cible = lancer(exe, "--json", "executer", fichier)
    assert cible == temoin.read_bytes()
    lancer(exe, "emettre-c", fichier, "circuit.c")
    for outil, nom in [(exe, "circuit"), (reception / "bin/sialors", "copie")]:
        lancer(outil, "natif", fichier, nom)
        assert lancer("./" + nom) == sortie and lancer("./" + nom, "--json") == cible
        assert lancer("./" + nom, "--json", "--budget", "1", code=2) == lancer(
            exe, "--json", "executer", fichier, "--budget", "1", code=2
        )
        lancer("/usr/bin/codesign", "--verify", "--strict", nom)
    assert somme(travail / "circuit") == somme(travail / "copie")
    assert b"libSystem" in lancer("/usr/bin/otool", "-L", travail / "circuit")
    lancer(installer, "retour", outils)
    assert lancer(exe, "version").decode().strip() == "SiAlors " + RETOUR + " · SIA2"
    lancer(installer, "activer", outils)
    lancer(reception / "bin/machine2", "amorcer", reception / "compilateur/independant.sia", "C0")
    for i in (0, 1):
        lancer(
            "./C" + str(i), "reconstruire", reception / "compilateur/independant.sialors", "C" + str(i + 1)
        )
    assert somme(exe) == somme(travail / "C0") == somme(travail / "C1") == somme(travail / "C2")
    with fichier.open("a") as f:
        f.write("\n")
    lien = os.readlink(outils / "courant")
    lancer(installer, "retour", outils, code=2)
    assert os.readlink(outils / "courant") == lien and somme(exe) == somme(travail / "C0")
    return {
        **rapport,
        "amorce": somme(exe),
        "calcul": somme(travail / "circuit"),
        "octets": (travail / "circuit").stat().st_size,
        "archive": somme(paquet),
        "sortie": somme(temoin),
    }


if __name__ == "__main__":
    if not __debug__ or (platform.system(), platform.machine()) != ("Darwin", "arm64"):
        raise SystemExit("Utiliser un Mac Apple Silicon et conserver les assertions.")
    p = argparse.ArgumentParser(description=__doc__)
    for nom in ("paquet", "temoin", "sortie"):
        p.add_argument(nom, type=Path)
    p.add_argument("--inventaire", type=Path, default=TEMOIN)
    a = p.parse_args()
    if somme(a.paquet) != json.loads(a.inventaire.read_bytes())["postes"]["darwin-arm64"]["archive"]:
        raise ValueError("L’empreinte du paquet diffère du témoin.")
    with TemporaryDirectory(prefix="si utilisateur ") as t:
        d = essayer(Path(t), a.paquet.resolve(), a.temoin.resolve())
    a.sortie.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
    print(
        d["plateforme"],
        "parcours, correction, refus, application, retour, reçu et trois reconstructions vérifiés.",
    )
