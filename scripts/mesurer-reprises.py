"""Reprendre une base de la dev.8 avec les deux outils et les deux noyaux Linux."""
import argparse
import json
import os
from pathlib import Path
import shlex
import subprocess
import sys
from tempfile import TemporaryDirectory


RACINE = Path(__file__).resolve().parents[1]


def campagne(ancien, noyaux, zig):
    def lancer(script, *args, **env):
        subprocess.run([sys.executable, "-B", RACINE/"scripts"/script, *args], check=True,
                       cwd=RACINE, env={**os.environ, **env})

    with TemporaryDirectory(prefix="sa-reprises-") as temporaire:
        d = Path(temporaire)
        lancer("echeances.py", "--ancienne", ancien, "--postgres-temporaire",
               "--copie", d/"copie", "--sortie", d/"restauration.json")
        restaurations = json.loads((d/"restauration.json").read_bytes())
        linux = []
        for cible in ("aarch64", "x86_64"):
            fichier = d/(cible + ".json")
            lancer("qualification_linux.py", noyaux, cible, "--copie", d/"copie", "--sortie", fichier,
                   CC=shlex.join([zig, "cc", "-target", cible+"-linux-musl"]))
            donnees = json.loads(fichier.read_bytes())
            if len(donnees) != 1:
                raise ValueError("Un seul rapport Linux attendu")
            linux.extend(donnees)
        if len(restaurations) != 4 or any(x["ecritures"] != 56 for x in restaurations+linux):
            raise ValueError("Restauration incomplète")
        return {"restauration": restaurations, "reprise-linux": linux}


def ecrire(fichier, contenu):
    fichier.parent.mkdir(parents=True, exist_ok=True)
    with fichier.open("x", encoding="utf-8") as f:
        f.write(json.dumps(contenu, ensure_ascii=False, indent=2, sort_keys=True)+"\n")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("ancienne", type=Path, help="Copie de la dev.8 déjà construite")
    p.add_argument("noyaux", type=Path, help="Dossiers aarch64 et x86_64 contenant chacun kernel")
    p.add_argument("sortie", type=Path, help="Nouveau dossier de relevés, sans bases")
    p.add_argument("--zig", default="zig", help="Chemin de Zig ou nom dans PATH")
    args = p.parse_args()
    if not __debug__:
        raise RuntimeError("Conserver les assertions pendant la mesure")
    os.umask(0o077)
    args.sortie.mkdir(mode=0o700)
    zig = str(Path(args.zig).resolve()) if "/" in args.zig else args.zig
    params = args.ancienne.resolve(), args.noyaux.resolve(), zig
    ecrire(args.sortie/"dev.9-controle/reprises-v2.json", {k: campagne(*params) for k in ("A", "B")})
    for nom in ("", "dev.9-confirmation"):
        for fichier, releve in campagne(*params).items():
            ecrire(args.sortie/nom/(fichier+"-v2.json"), releve)
    print("Quatre séries terminées, 16 reprises HTTP et huit reprises Linux.")
