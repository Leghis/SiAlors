"""Construire les trois commandes Linux et l'amorce depuis un Mac ou Linux."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import shlex
import struct
import subprocess


def fabriquer_si_ac(machine, amorce, sortie):
    """Même capsule que cmd/sialors/autonome.go. Le contrôle Linux réexécute
    machine2 amorcer et compare tous les octets avec cette préparation."""
    brut = machine.read_bytes()
    modele = b"SiAlors/Programme/10:" + b"." * (1 << 20)
    corps = amorce.read_bytes()
    if not corps.startswith(b"SIA2\n") or b"\r" in corps or brut.count(modele) != 1:
        raise ValueError("Amorce ou réserve de la machine incompatible")
    donnees = json.dumps({"corps": corps.decode("utf-8")}, ensure_ascii=False, separators=(",", ":"))
    for c in "<>&\u2028\u2029":
        donnees = donnees.replace(c, "\\u%04x" % ord(c))
    image = donnees.encode()
    entete = struct.pack("<BI", 3, len(image)) + hashlib.sha256(image).digest()
    capsule = entete + image + bytes(len(modele) - len(entete) - len(image))
    with sortie.open("xb") as f:
        f.write(brut.replace(modele, capsule, 1))
    sortie.chmod(0o755)


def construire(racine, cible, chemin, zig, precedente=False):
    chemin.mkdir(parents=True)
    arch = {"arm64": "aarch64", "amd64": "x86_64"}[cible] + "-linux-musl"
    env = dict(
        os.environ, GOOS="linux", GOARCH=cible, CGO_ENABLED="1", CC=shlex.join([zig, "cc", "-target", arch])
    )
    for nom, tags, paquet in [
        ("machine2", "sia2,sqlite_omit_load_extension", "sialors"),
        ("sialors", "sqlite_omit_load_extension", "sialors"),
    ]:
        print(racine.name, cible, nom, flush=True)
        subprocess.run(
            [
                "go",
                "build",
                "-buildvcs=false",
                "-trimpath",
                "-tags",
                tags,
                "-ldflags=-s -w -linkmode=external -extldflags=-static",
                "-o",
                chemin / nom,
                "./cmd/" + paquet,
            ],
            cwd=racine,
            env=env,
            check=True,
        )
    fabriquer_si_ac(chemin / "machine2", racine / "compilateur/independant.sia", chemin / "siac")
    if not precedente:
        subprocess.run(
            [
                "go",
                "build",
                "-buildvcs=false",
                "-trimpath",
                "-ldflags=-s -w",
                "-o",
                chemin / "installer",
                "./cmd/installer",
            ],
            cwd=racine,
            check=True,
            env=dict(env, CGO_ENABLED="0"),
        )
    for fichier in sorted(chemin.iterdir()):
        print(hashlib.sha256(fichier.read_bytes()).hexdigest(), fichier.name, flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("sortie", type=Path)
    p.add_argument("--sources", type=Path, default=Path(__file__).resolve().parents[1])
    p.add_argument("--cible", choices=["arm64", "amd64"], action="append")
    p.add_argument("--precedente", action="store_true")
    p.add_argument("--zig", default="zig")
    a = p.parse_args()
    for cible in a.cible or ["arm64", "amd64"]:
        construire(a.sources.resolve(), cible, a.sortie.resolve() / cible, a.zig, a.precedente)
