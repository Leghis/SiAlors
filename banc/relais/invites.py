"""Deux invités ARM64 en mémoire. Aucun disque ni répertoire de l'hôte n'est partagé."""
import gzip
import hashlib
import http.client
import os
from pathlib import Path
import platform
import shlex
import shutil
import stat
import subprocess
import time

from prive import (BOUCLE, IP_BASE, IP_DEST, IP_HOTES, Connexion, attendre, client_tls,
                   environnement_service, exiger, port_libre)

# Alpine virt 3.22, distribution netboot aarch64, 6.12.115-0-virt.
NOYAU = "ebf299aa6829b15166008db24b076ac0a8b3e778c72ed66be488742aaf05d741"
INIT = "0f7da92ca19e6b87b8f0a250e3ce84cc8335c16b2369b18d96f68cc486d638b8"
MODULES = ["virtio_mmio.ko", "failover.ko", "net_failover.ko", "virtio_net.ko"]


def charger(alpine):
    noyau, init = alpine/"vmlinuz-virt", alpine/"initramfs-virt"
    exiger(hashlib.sha256(noyau.read_bytes()).hexdigest() == NOYAU, "noyau à vérifier")
    b = init.read_bytes()
    exiger(hashlib.sha256(b).hexdigest() == INIT, "image d'amorçage à vérifier")
    b = gzip.decompress(b)
    # Ne copier que les fichiers nécessaires, sans extraire une arborescence.
    fichiers, i = {}, 0
    noms = {"busybox", "ld-musl-aarch64.so.1", *MODULES}
    while i + 110 <= len(b):
        exiger(b[i:i+6] == b"070701", "archive newc attendue")
        taille = int(b[i+54:i+62], 16)
        longueur = int(b[i+94:i+102], 16)
        nom = b[i+110:i+109+longueur].decode().split("/")[-1]
        i = (i + 110 + longueur + 3) & ~3
        if nom == "TRAILER!!!":
            break
        if nom in noms and taille:
            fichiers[nom] = b[i:i+taille]
        i = (i + taille + 3) & ~3
    exiger(fichiers.keys() == noms, "pilote réseau manquant")
    return noyau, fichiers


def image(outil, installation, cible, fichiers, bail, canaux, port, amorce=None):
    ram = bytearray()

    def ajouter(nom, mode, b=b"", maj=0, mineur=0):
        champs = [len(ram)+1, mode, 0, 0, 1, 0, len(b), 0, 0, maj, mineur, len(nom)+1, 0]
        ram.extend(("070701"+"".join("%08x" % v for v in champs)+nom+"\0").encode())
        ram.extend(bytes(-len(ram) % 4))
        ram.extend(b)
        ram.extend(bytes(-len(ram) % 4))

    for n in ["dev", "tmp", "proc", "sys", "bin", "lib", "cles", "projet"]:
        ajouter(n, stat.S_IFDIR | 0o700)
    ajouter("dev/console", stat.S_IFCHR | 0o600, b"", 5, 1)
    ajouter("dev/null", stat.S_IFCHR | 0o666, b"", 1, 3)
    ajouter("bin/busybox", stat.S_IFREG | 0o755, fichiers["busybox"])
    ajouter("lib/ld-musl-aarch64.so.1", stat.S_IFREG | 0o755, fichiers["ld-musl-aarch64.so.1"])
    for n in MODULES:
        ajouter(n, stat.S_IFREG | 0o600, fichiers[n])
    for n in ("serveurs.crt", "clients.crt", f"{cible}.crt", f"{cible}.key"):
        ajouter(f"cles/{n}", stat.S_IFREG | 0o600, (installation.d/n).read_bytes())
    ajouter("projet/principal.sialors", stat.S_IFREG | 0o600,
            (installation.projet/"principal.sialors").read_bytes())
    ajouter("moteur", stat.S_IFREG | 0o700, outil.read_bytes())
    script = ["#!/bin/busybox sh", "set -eu", "umask 077", "b=/bin/busybox",
              "$b mount -t proc proc /proc", "$b mount -t sysfs sysfs /sys",
              *[f"$b insmod /{n}" for n in MODULES],
              "$b ip link set lo up", f"$b ip addr add {IP_HOTES[cible]}/24 dev eth0",
              "$b ip link set eth0 up"]
    if amorce:
        ajouter("compilateur.sia", stat.S_IFREG | 0o600, amorce.read_bytes())
        script.append("/moteur amorcer /compilateur.sia /siac")
    for k, v in environnement_service(Path("/cles"), cible, port, IP_BASE).items():
        script.append(f"export {k}={shlex.quote(v)}")
    args = ["/siac" if amorce else "/moteur", "lancer", "/projet", "--base", "BASE_PRIVEE",
            "--hote", cible, "--interface", IP_HOTES[cible], "--bail-ms", str(bail),
            "--ecouter", "https://127.0.0.1:9443"]
    for chemin in canaux:
        args += ["--connecter", f"https://{IP_DEST}:9444/{chemin}"]
    script.append("exec " + shlex.join(args))
    ajouter("init", stat.S_IFREG | 0o700, ("\n".join(script)+"\n").encode())
    ajouter("TRAILER!!!", 0)
    return ram


class Invite:
    def __init__(self, installation, nom, outil, systeme, port_dest, bail=1500,
                 canaux=("archives", "bordereaux"), amorce=None, acceleration=None):
        self.nom, self.ip = nom, IP_HOTES[nom]
        self.port = port_libre()
        self.c = client_tls(installation.d)
        noyau, fichiers = systeme
        self.processus = None
        self.journal = installation.d/f"{nom}.log"
        self.ram = installation.d/f"{nom}.cpio"
        self.ram.write_bytes(image(outil, installation, nom, fichiers, bail, canaux, 5432, amorce))
        self.acceleration = acceleration or ("hvf" if platform.system() == "Darwin"
                                              and platform.machine() == "arm64" else "tcg")
        nc = shutil.which("nc")
        exiger(nc and Path(nc).is_absolute() and not any(ch in nc for ch in ", \t"), "nc requis")
        # Pas de route par défaut dans Linux. Le réseau utilisateur restreint
        # ne joint que les deux relais TCP locaux. Tous les flux sont chiffrés.
        reseau = (f"user,id=prive,restrict=on,hostfwd=tcp:{BOUCLE}:{self.port}-{self.ip}:9443,"
                  f"guestfwd=tcp:{IP_BASE}:5432-cmd:{nc} {BOUCLE} {installation.port},"
                  f"guestfwd=tcp:{IP_DEST}:9444-cmd:{nc} {BOUCLE} {port_dest}")
        cpu = "host" if self.acceleration in ("hvf", "kvm") else "cortex-a57"
        self.cmd = ["qemu-system-aarch64", "-machine", "virt,highmem=off", "-cpu", cpu,
                    "-accel", self.acceleration, "-m", "512", "-smp", "2", "-kernel", noyau,
                    "-initrd", self.ram, "-nodefaults", "-display", "none", "-serial", "stdio",
                    "-monitor", "none", "-netdev", reseau, "-device", "virtio-net-device,netdev=prive",
                    "-no-reboot", "-append", "console=ttyAMA0 quiet panic=-1 random.trust_cpu=on"]

    def connexion(self, contexte=None, nom=None, port=None):
        return Connexion(nom or self.nom, self.ip, port or self.port, contexte or self.c)

    def pret(self):
        if self.processus.poll() is not None:
            raise RuntimeError(f"démarrage interrompu sur {self.nom}")
        c = self.connexion()
        try:
            return c.obtenir("/_statut").get("pret")
        except (OSError, http.client.HTTPException):
            return False
        finally:
            c.close()

    def demarrer(self):
        exiger(self.processus is None, "invité déjà actif")
        debut = time.monotonic_ns()
        with self.journal.open("ab") as log:
            self.processus = subprocess.Popen(self.cmd, stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                                              start_new_session=True)
        try:
            attendre(self.pret, 55, .08, "démarrage Linux")
        except BaseException:
            self.arreter()
            raise
        return round((time.monotonic_ns()-debut)/1e6, 2)

    def arreter(self):
        if self.processus is not None:
            if self.processus.poll() is None:
                self.processus.kill()
            self.processus.wait(timeout=10)
            self.processus = None

    def __enter__(self):
        self.demarrer()
        return self

    def __exit__(self, *_):
        self.arreter()
