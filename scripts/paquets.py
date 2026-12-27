"""Paquets privés reproductibles. Seuls les relevés et la clé publique sont diffusés."""

from argparse import ArgumentParser
import base64
import gzip
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import stat
import subprocess
import tarfile
from tempfile import TemporaryDirectory
import zipfile

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / "site/package.json").read_bytes())["version"]
RETOUR = "2.0.0-dev.8"
REFERENCE = "26731d71c3ed199dd2c6afdda0d8c994f597cf13"
POSTES = {
    "darwin-arm64": "poste-mac-arm64.zip",
    "linux-arm64": "linux-arm64.tar.gz",
    "linux-amd64": "linux-amd64.tar.gz",
}
PUB = ROOT / "cmd/installer/edition.pub"
TEMOIN = ROOT / "docs/mesures/paquets-v2.json"


def somme(f):
    with f.open("rb") as src:
        return hashlib.file_digest(src, "sha256").hexdigest()


def repertoire(cible, options):
    if cible == "darwin-arm64":
        return ROOT / "bin", options.mac
    return options.linux / cible[6:], options.linux_avant / cible[6:]


def fichiers(cible, options):
    outils, avant = repertoire(cible, options)
    yield "installer", outils / "installer"
    for nom in ("sialors", "siac", "machine2"):
        yield "bin/" + nom, outils / nom
    for nom in ("sialors", "siac"):
        yield "repli/" + nom, avant / nom
    for nom in ("principal.sialors", "garantie.sialors", "essai.sialors"):
        yield "retours/" + nom, ROOT / "projets/services/retours" / nom
    for nom in ("independant.sia", "independant.sialors"):
        yield "compilateur/" + nom, ROOT / "compilateur" / nom
    notices = ["Go", "go-sqlite3", "pq", "websocket"]
    if cible.startswith("linux-"):
        notices += ["Zig", "musl"]
    for nom in notices:
        yield "licences/" + nom + ".txt", ROOT / "docs/licences" / (nom + ".txt")
    for nom, source in [
        ("SiAlors.vsix", "bin/SiAlors.vsix"),
        ("Extension.md", "editeur/vscode/README.md"),
        ("LIRE-MOI.md", "distribution/LIRE-MOI.md"),
        ("conduite.sialors", "exemples/panorama/conduite.sialors"),
        ("Editeur.html", "bin/editeur.html"),
        ("Essai.html", "bin/essai.html"),
        ("adoption/guide.md", "distribution/guide-essai.md"),
        ("adoption/essais.py", "banc/distribution/essais.py"),
        ("edition.pub", "cmd/installer/edition.pub"),
    ]:
        yield nom, ROOT / source


def mode(nom):
    return 0o755 if nom == "installer" or nom.startswith(("bin/", "repli/")) else 0o644


def emballer(dest, liste):
    if dest.suffix == ".zip":
        with zipfile.ZipFile(dest, "x", compression=zipfile.ZIP_DEFLATED) as z:
            for nom, p in sorted(liste.items()):
                m = zipfile.ZipInfo(nom, date_time=(1980, 1, 1, 0, 0, 0))
                m.create_system = 3
                m.external_attr = (stat.S_IFREG | mode(nom)) << 16
                m.compress_type = zipfile.ZIP_DEFLATED
                with p.open("rb") as src, z.open(m, "w") as dst:
                    shutil.copyfileobj(src, dst)
    else:
        with (
            dest.open("xb") as f,
            gzip.GzipFile(filename="", fileobj=f, mode="wb", mtime=0, compresslevel=6) as gz,
            tarfile.open(mode="w|", fileobj=gz, format=tarfile.USTAR_FORMAT) as ar,
        ):
            for nom, p in sorted(liste.items()):
                i = tarfile.TarInfo(nom)
                i.size = p.stat().st_size
                i.mode = mode(nom)
                with p.open("rb") as src:
                    ar.addfile(i, src)


def signature(f, s, cle, connue):
    if cle:
        if (
            not cle.is_file()
            or cle.is_symlink()
            or cle.stat().st_mode & 0o077
            or cle.resolve().is_relative_to(ROOT)
        ):
            raise ValueError("La clé d’édition doit rester privée et hors du dépôt")
        subprocess.run(
            ["openssl", "pkeyutl", "-sign", "-rawin", "-in", f, "-inkey", cle, "-out", s], check=True
        )
    else:
        if somme(f) != connue["manifeste"]:
            raise ValueError("Le manifeste reconstruit diffère. Aucun paquet n’a été signé.")
        s.write_bytes(base64.b64decode(connue["signature"], validate=True))
    subprocess.run(
        ["openssl", "pkeyutl", "-verify", "-rawin", "-pubin", "-inkey", PUB, "-sigfile", s, "-in", f],
        check=True,
    )
    return base64.b64encode(s.read_bytes()).decode("ascii")


def preparer(o):
    if (platform.system(), platform.machine()) != ("Darwin", "arm64"):
        raise ValueError("L’assemblage des trois distributions se fait sur Mac Apple Silicon.")
    if o.sortie.resolve().is_relative_to(ROOT) and not o.sortie.resolve().is_relative_to(ROOT / "bin"):
        raise ValueError("Choisir un dossier privé hors des sources.")
    for f, v in [(ROOT / "bin/siac", VERSION), (o.mac / "siac", RETOUR)]:
        if subprocess.check_output([f, "version"], text=True).strip() != "SiAlors " + v + " · SIA2":
            raise ValueError("Version d’outil inattendue.")
    with zipfile.ZipFile(ROOT / "bin/SiAlors.vsix") as z:
        if json.loads(z.read("extension/package.json"))["version"] != VERSION:
            raise ValueError("Extension d’une autre version.")
    for f in ("essai.html", "editeur.html"):
        if ("Aperçu hors ligne · " + VERSION) not in (ROOT / "bin" / f).read_text():
            raise ValueError("Atelier d’une autre version.")
    o.sortie.mkdir(mode=0o700)
    avant = None if o.cle else json.loads(o.reproduire.read_bytes())
    publication = dict(
        version=VERSION,
        retour=RETOUR,
        revisionRetour=REFERENCE,
        algorithme="Ed25519",
        clePublique=somme(PUB),
        postes={},
    )
    for cible, suffixe in POSTES.items():
        pieces = dict(fichiers(cible, o))
        for n, p in pieces.items():
            if not p.is_file() or p.is_symlink() or p.stat().st_size > 128 << 20 or p.stat().st_size < 1:
                raise ValueError("Pièce incorrecte " + n)
        contenu = {n: somme(p) for n, p in pieces.items()}
        d = dict(version=VERSION, retour=RETOUR, plateforme=cible, fichiers=contenu)
        dest = o.sortie / ("SiAlors-" + VERSION + "-" + suffixe)
        with TemporaryDirectory(prefix="edition-") as t:
            f = Path(t) / "edition.json"
            s = Path(t) / "edition.sig"
            f.write_bytes((json.dumps(d, sort_keys=True, separators=(",", ":")) + "\n").encode("ascii"))
            sig = signature(f, s, o.cle, avant["postes"][cible] if avant else None)
            emballer(dest, {**pieces, "edition.json": f, "edition.sig": s})
            publication["postes"][cible] = dict(
                fichier=dest.name,
                archive=somme(dest),
                octets=dest.stat().st_size,
                manifeste=somme(f),
                signature=sig,
                pieces=contenu,
            )
            print(cible, dest.name, dest.stat().st_size, flush=True)
    if avant and avant != publication:
        raise ValueError("Empreinte d’archive différente du relevé.")
    (o.sortie / "paquets-v2.json").write_text(
        json.dumps(publication, ensure_ascii=False, sort_keys=True, indent=2) + "\n"
    )


if __name__ == "__main__":
    os.umask(0o077)
    p = ArgumentParser(description=__doc__)
    p.add_argument("sortie", type=Path, help="Nouveau dossier privé")
    p.add_argument("--mac", required=True, type=Path, help="Répertoire bin de la version précédente")
    p.add_argument("--linux", required=True, type=Path, help="Outils Linux de la version courante")
    p.add_argument("--linux-avant", required=True, type=Path, help="Outils Linux de la version précédente")
    g = p.add_mutually_exclusive_group()
    g.add_argument("--cle", type=Path, help="Clé éphémère de l’édition locale")
    g.add_argument(
        "--reproduire", type=Path, default=TEMOIN, help="Vérifier et réutiliser les signatures publiées"
    )
    preparer(p.parse_args())
