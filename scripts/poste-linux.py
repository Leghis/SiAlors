"""Extraire un vrai paquet et vérifier une installation Linux dans un invité vide."""

import argparse
import json
from pathlib import Path
import re
import shutil
import stat
import subprocess
import tarfile
from tempfile import TemporaryDirectory
from qualification_linux import NOYAUX

IMAGES = json.loads(Path(__file__).with_name("alpine-calculs.json").read_bytes())
BASE = "https://dl-cdn.alpinelinux.org/alpine/v3.22/"
# L'installation initiale se fait sans compilateur. Le C est ajouté ensuite
# à partir d'APK signés, sans carte réseau dans l'invité.
INIT = """#!/bin/sh
export PATH=/usr/bin:/bin:/sbin:/usr/sbin
trap 'echo ESSAI_INTERROMPU; /bin/busybox poweroff -f' EXIT
set -eu
mount -t devtmpfs devtmpfs /dev
mount -t proc proc /proc
mount -t sysfs sys /sys
ip link set lo up
mkdir -p /tmp
chmod 1777 /tmp
adduser -D visiteur
echo "SiAlors - poste vierge - $(uname -m)"
su -s /bin/sh visiteur -c 'cd /home/visiteur && sh /premier'
rm /paquet.tar.gz
echo "SiAlors - installation des outils C dans le poste jetable"
mkdir -p /paquets/$(uname -m)
mv /paquets/*.apk /paquets/APKINDEX.tar.gz /paquets/$(uname -m)/
echo /paquets > /etc/apk/repositories
apk --no-network --no-progress add gcc musl-dev
rm /paquets/$(uname -m)/*.apk
su -s /bin/sh visiteur -c 'cd /home/visiteur && sh /second'
trap - EXIT
echo "POSTE_OK"
poweroff -f
"""
PREMIER = """set -eu
umask 022
test "$(id -u)" != 0
if command -v go; then exit 7; fi
if command -v cc; then exit 8; fi
sha256sum -c /controle
mkdir reception
tar xzf /paquet.tar.gz -C reception
cd reception
./installer verifier
./installer essayer
./installer activer ../commandes
p=$PWD
cd ..
cli=$PWD/commandes/courant/siac
test ! -e calcul
"$cli" version
"$cli" permissions "$p/retours"
"$cli" tester "$p/retours"
"$cli" compiler "$p/retours" service
"$cli" compiler "$p/conduite.sialors" conduite
./conduite > trajet
"$cli" --json executer "$p/conduite.sialors" > cible
cmp cible /temoin
"$cli" emettre-c "$p/conduite.sialors" controle.c
if "$cli" natif "$p/conduite.sialors" calcul 2>sans-cc; then exit 2; fi
test ! -e calcul
grep -q '/usr/bin/cc' sans-cc
"$p/bin/machine2" amorcer "$p/compilateur/independant.sia" C0
./C0 reconstruire "$p/compilateur/independant.sialors" C1
./C1 reconstruire "$p/compilateur/independant.sialors" C2
cmp C0 C1 && cmp C0 C2 && cmp C0 "$cli" || exit 3
echo "AMORCE $(sha256sum C0 | cut -d' ' -f1)"
"$p/installer" retour commandes
"$cli" version
"$p/installer" activer commandes
"$cli" version
cp "$p/compilateur/independant.sia" original
printf X >> "$p/compilateur/independant.sia"
if "$p/installer" activer commandes 2>refus; then exit 4; fi
grep -q 'empreinte' refus
cmp C0 "$cli"
mv original "$p/compilateur/independant.sia"
"$p/installer" verifier
# Le disque de cet invité est en mémoire. Libérer les reconstructions
# après la comparaison, avant d’installer la chaîne C.
rm -f service conduite C0 C1 C2
echo SANS_GO_OK
"""
SECOND = """set -eu
if command -v go; then exit 7; fi
cc --version | head -1
d=$PWD/reception
cli=$PWD/commandes/courant/siac
"$cli" natif "$d/conduite.sialors" calcul
"$d/bin/sialors" natif "$d/conduite.sialors" calcul2
cmp calcul calcul2
echo "NATIF $(sha256sum calcul | cut -d' ' -f1) $(wc -c < calcul)"
./calcul > sortie
cmp sortie trajet
./calcul --json > mesure
cmp cible mesure
if ./calcul --json --budget 1 > refus; then exit 5; fi
if "$cli" --json executer "$d/conduite.sialors" --budget 1 > autre; then exit 6; fi
cmp refus autre
mv calcul /home/visiteur/app
cd /tmp
env -i PATH=/sans-outils /home/visiteur/app --json > /home/visiteur/isole
cmp /home/visiteur/isole /temoin
if [ -d /calculs ]; then
  n=0
  m=0
  for dossier in /calculs/*; do
    echo "COMPARAISON $(basename "$dossier")"
    rm -f source.c binaire
    "$cli" emettre-c "$dossier/calcul.sialors" source.c
    test "$(sha256sum source.c | cut -d' ' -f1)" = "$(cat "$dossier/source.sha256")"
    "$cli" natif "$dossier/calcul.sialors" binaire
    m=$((m+1))
    for oracle in "$dossier"/*.json; do
      nom=$(basename "$oracle" .json)
      budget=${nom%-*}
      code=${nom#*-}
      rc=0
      if [ "$budget" = defaut ]; then
        ./binaire --json > reponse || rc=$?
      else
        ./binaire --json --budget "$budget" > reponse || rc=$?
      fi
      test "$rc" = "$code"
      cmp "$oracle" reponse
      n=$((n+1))
    done
  done
  echo "CONTROLES $m $n"
fi
echo CALCUL_OK
"""


def empreinte(f):
    with f.open("rb") as src:
        from hashlib import file_digest

        return file_digest(src, "sha256").hexdigest()


def sources(arch, rep, telecharger):
    for route, h in IMAGES[arch].items():
        f = rep / arch / Path(route).name
        if not f.exists() and telecharger:
            f.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(
                ["curl", "--proto", "=https", "--retry", "3", "-fsSL", "-o", f, BASE + route], check=True
            )
        if empreinte(f) != h:
            raise ValueError("Image Linux inattendue " + f.name)
        yield f


def image(initrd, fichiers, paquet, temoin, calculs):
    """CPIO newc. Les exécutables et les APK restent locaux au banc."""
    with initrd.open("xb") as dst:
        inode = 0

        def ajouter(nom, mode, b=b"", maj=0, mineur=0):
            nonlocal inode
            inode += 1
            nom = nom.encode() + b"\0"
            n = b.stat().st_size if isinstance(b, Path) else len(b)
            champs = (inode, mode, 0, 0, 1, 0, n, 0, 0, maj, mineur, len(nom), 0)
            dst.write(("070701" + "".join("%08x" % v for v in champs)).encode() + nom)
            dst.write(bytes(-dst.tell() % 4))
            if isinstance(b, Path):
                with b.open("rb") as f:
                    shutil.copyfileobj(f, dst)
            else:
                dst.write(b)
            dst.write(bytes(-dst.tell() % 4))

        systeme = next(f for f in fichiers if f.name.startswith("alpine-minirootfs"))
        with tarfile.open(systeme) as ar:
            for m in ar:
                nom = m.name.removeprefix("./")
                if not nom or nom == ".":
                    continue
                if m.isdir():
                    ajouter(nom, stat.S_IFDIR | m.mode)
                elif m.issym():
                    ajouter(nom, stat.S_IFLNK | 0o777, m.linkname.encode())
                elif m.isfile():
                    ajouter(nom, stat.S_IFREG | m.mode, ar.extractfile(m).read())
                else:
                    raise ValueError(nom)
        ajouter("dev/console", stat.S_IFCHR | 0o600, b"", 5, 1)
        ajouter("dev/null", stat.S_IFCHR | 0o666, b"", 1, 3)
        ajouter("init", stat.S_IFREG | 0o755, INIT.encode())
        for nom, s in (
            ("premier", PREMIER),
            ("second", SECOND),
            ("controle", empreinte(paquet) + "  /paquet.tar.gz\n"),
        ):
            ajouter(nom, stat.S_IFREG | 0o644, s.encode())
        ajouter("temoin", stat.S_IFREG | 0o644, temoin)
        ajouter("paquet.tar.gz", stat.S_IFREG | 0o644, paquet)
        ajouter("paquets", stat.S_IFDIR | 0o755)
        for f in fichiers:
            if f.suffix == ".apk" or f.name == "APKINDEX.tar.gz":
                ajouter("paquets/" + f.name, stat.S_IFREG | 0o644, f)
        if calculs:
            ajouter("calculs", stat.S_IFDIR | 0o755)
            for f in sorted(calculs.rglob("*")):
                nom = str(f.relative_to(calculs))
                if f.is_symlink() or not re.fullmatch(
                    r"[a-z0-9_]+(/(calcul\.sialors|source\.sha256|(defaut|[0-9]+)-[02]\.json))?", nom
                ):
                    raise ValueError("Pièce de contrôle non prévue.")
                if f.is_dir():
                    ajouter("calculs/" + nom, stat.S_IFDIR | 0o755)
                else:
                    ajouter("calculs/" + nom, stat.S_IFREG | 0o644, f)
        ajouter("TRAILER!!!", 0)


def essayer(args):
    arch = args.arch
    cible, h, carte, console = NOYAUX[arch]
    kernel = args.noyaux / arch / "kernel"
    if empreinte(kernel) != h:
        raise ValueError("Noyau inattendu")
    fichiers = list(sources(arch, args.systemes, args.telecharger))
    with TemporaryDirectory(prefix="poste-") as td:
        rd = Path(td) / "ram"
        image(rd, fichiers, args.paquet, args.temoin, args.calculs)
        q = [
            "qemu-system-" + arch,
            *carte,
            "-m",
            "1664",
            "-smp",
            "2",
            "-kernel",
            kernel,
            "-initrd",
            rd,
            "-display",
            "none",
            "-serial",
            "stdio",
            "-monitor",
            "none",
            "-nic",
            "none",
            "-no-reboot",
            "-append",
            "console=" + console + " quiet panic=-1 random.trust_cpu=on",
        ]
        p = subprocess.run(
            q, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=2100 if args.calculs else 540
        )
        s = p.stdout.decode(errors="replace").replace("\r", "")
        print(s[-3500:], flush=True)
        if p.returncode or not all(x in s for x in ("SANS_GO_OK", "CALCUL_OK", "POSTE_OK")):
            raise ValueError("Essai incomplet sur " + cible)
        bilan = json.loads(re.search(r'^\{"version":.+\}$', s, re.M)[0])
        if bilan["plateforme"] != "linux-" + cible or not bilan["recuRestaure"]:
            raise ValueError("Reçu manquant")
        natif = re.search(r"NATIF ([a-f0-9]{64})\s+(\d+)", s)
        if args.calculs:
            total = re.search(r"CONTROLES (\d+) (\d+)", s)
            if (
                not total
                or int(total[1]) != len(list(args.calculs.glob("*/calcul.sialors")))
                or int(total[2]) != len(list(args.calculs.glob("*/*.json")))
            ):
                raise ValueError("Campagne de calcul incomplète")
            bilan.update(programmes=int(total[1]), comparaisons=int(total[2]))
        bilan.update(
            noyau=h,
            amorce=re.search(r"AMORCE ([a-f0-9]{64})", s)[1],
            calcul=natif[1],
            octets=int(natif[2]),
            archive=empreinte(args.paquet),
            sortie=empreinte(args.temoin),
        )
        args.sortie.write_text(json.dumps(bilan, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("arch", choices=list(NOYAUX))
    for nom in ("noyaux", "systemes", "paquet", "temoin", "sortie"):
        p.add_argument(nom, type=Path)
    p.add_argument("--telecharger", action="store_true")
    p.add_argument("--calculs", type=Path, help="Contrôles produits par cible_c.py --exporter")
    essayer(p.parse_args())
