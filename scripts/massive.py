"""Utilise une archive MASSIVE 1.0 locale, sans téléchargement ni extraction de code."""
import argparse
from pathlib import Path
import hashlib
import json
import subprocess
import tarfile
import unicodedata

racine = Path(__file__).resolve().parents[1]
empreinte = "7df623fd2d300a4d235d6ee5bd396c9a28258d3a0ccb29abdb054506eba153f8"
langues = ["fr-FR", "en-US", "es-ES", "sw-KE", "ar-SA", "hi-IN"]


def nettoyer(s):
    # Les programmes de contrôle ne reçoivent aucun littéral exécutable.
    return " ".join("".join(
        " " if unicodedata.category(c).startswith("C") or c in '"\\' else c
        for c in s
    ).split())


def evaluer(archive, langue, partition):
    with archive.extractfile(f"1.0/data/{langue}.jsonl") as f:
        entrees = [json.loads(l) for l in f]
    lignes = []
    ignores = {"train": 0, partition: 0}
    for x in sorted(entrees, key=lambda x: int(x["id"])):
        if x["partition"] not in ignores:
            continue
        s = nettoyer(x["utt"])
        if not any(c.isalnum() for c in s):
            ignores[x["partition"]] += 1
            continue
        lignes.append(json.dumps(dict(utt=s, partition=x["partition"], intent=x["intent"]),ensure_ascii=False))
    r = subprocess.run([racine/"bin/evaluer-massive"],input="\n".join(lignes),text=True,encoding="utf-8",capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr[:500])
    data = json.loads(r.stdout)
    data["SansMot"] = ignores
    return data


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("archive",type=Path)
    p.add_argument("sortie",type=Path)
    p.add_argument("--test",action="store_true")
    args = p.parse_args()
    with args.archive.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != empreinte:
            raise SystemExit("Archive MASSIVE 1.0 inattendue")
    subprocess.run(["go","build","-trimpath","-o","bin/evaluer-massive","./banc/massive"],cwd=racine,check=True)
    usage = "test" if args.test else "dev"
    rapport = {"corpus":"MASSIVE 1.0 · Amazon Science","archive":empreinte,"partition":usage,"langues":{}}
    with tarfile.open(args.archive) as archive:
        for langue in (langues if args.test else langues[:1]):
            r = evaluer(archive,langue,usage)
            rapport["langues"][langue]=r
            print(langue,r["Apprentissage"],r["SansMot"],r["TempsApprentissageMS"],r["TempsTestMS"])
            for k in ["bayes60","enrichi60","seuil60","classique6","enrichi6"]:
                z=r["Mesures"][k]
                print(k,z["Justes"],z["Dossiers"],z["Relectures"],z["MacroF1"])
            args.sortie.write_text(json.dumps(rapport,indent=2,ensure_ascii=False)+"\n",encoding="utf8")
