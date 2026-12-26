"""Valide les fichiers réellement destinés aux assistants. Aucun service lancé."""
from hashlib import sha256
from pathlib import Path
import json
import re
import subprocess
import sys
import tempfile

racine = Path(__file__).resolve().parents[1]
site = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else racine / "site/dist"
ancienne = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
index = json.loads((site / "llms.json").read_text())
guide = (site / "llms-full.txt").read_text()
lignes = guide.splitlines()
assert index["version"] in lignes[0]
if index["moteurAteliers"] == index["version"]:
    assert (racine/"docs/guide-llm.md").read_text()==guide, "Copie GitHub différente, exécuter npm run guide"
    assert index["version"] in (racine/"llms.txt").read_text().splitlines()[0]
assert index["moteurAteliers"] in (site / "langage.txt").read_text()[:180]
assert len(index["sections"]) == 16 and len(index["exemples"]) == 13
assert len(set(e["fichier"] for e in index["exemples"])) == 13
for s in index["sections"]:
    assert lignes[s["ligne"] - 1] == "## " + s["titre"]
for chemin, res in index["ressources"].items():
    contenu = (site / chemin.lstrip("/")).read_bytes()
    assert sha256(contenu).hexdigest() == res["sha256"]
    assert len(contenu) == res["octets"]
    assert b"{{" not in contenu and b"/Users/" not in contenu
ref = (site / "llms/langage.txt").read_text()
blocs = r"```sialors\n(.*?)\n```"
assert re.findall(blocs, ref, re.S) == re.findall(blocs, (racine / "docs/langage.md").read_text(), re.S)
attendu = {
    "bonjour": "Bonjour",
    "transmettre": '[{"Tarif":{"Centimes":290}},{"AVerifier":null}]',
    "affranchissement": "290 centimes\n490 centimes\nPlus de 2 kg\nPesée à vérifier",
    "plafond": "24\nLyon\n3.250000",
    "expedition": "A17 pour Lyon\nC12\n1000",
    "suivi": "Dossiers prévus : 76\nclassement local",
    "quais": "\n".join(f"{i+1}\n{100001*i+1}" for i in range(8)),
}
def verifier(paquet, version, commun):
    with tempfile.TemporaryDirectory() as d:
        def run(*args, refus=False):
            proc = subprocess.run(args, cwd=d, capture_output=True, text=True, timeout=20)
            assert (proc.returncode > 0 if refus else proc.returncode == 0), (
                args, proc.returncode, proc.stderr, proc.stdout[:100])
            return proc.stdout.strip()
        (Path(d) / "mesures.txt").write_text("".join(f"{1+100001*i}\n" for i in range(8)))
        for outil in ["siac", "sialors"]:
            exe = paquet / "bin" / outil
            assert version in run(exe, "version" if outil == "siac" else "--version")
            for exemple in index["exemples"]:
                if commun and not exemple["communRC8"]:
                    continue
                nom = exemple["fichier"]
                id = Path(nom).stem
                i = exemple["ligne"] - 1
                assert lignes[i-1] == "```sialors"
                src = "\n".join(lignes[i:lignes.index("```", i)]) + "\n"
                assert sha256(src.encode()).hexdigest() == exemple["sha256"]
                (Path(d) / nom).write_text(src)
                run(exe, "verifier", nom)
                if "\ntest " in src or "\nexemple " in src:
                    run(exe, "tester", nom)
                if id in attendu:
                    droits = []
                    if id == "quais":
                        run(exe, "executer", nom, refus=True)
                        droits = ["--lire", "mesures.txt"]
                    sortie = run(exe, "executer", nom, *droits)
                    assert sortie == attendu[id], (id, sortie)
                if id == "tri" and outil == "sialors":
                    trace = run(exe, "--json", "--trace", "evaluer", nom, "message=colis facture", "urgent=vrai")
                    assert json.loads(trace)["decision"]["action"] == "vérifier"
                if id == "affranchissement":
                    for mauvais in [src.replace("Grammes(500)", "Centimes(500)"),
                                    re.sub("    cas AVerifier\\(\\) alors\n      retourner .*\n", "", src)]:
                        assert mauvais != src
                        (Path(d) / "refus.sialors").write_text(mauvais)
                        run(exe, "verifier", "refus.sialors", refus=True)
            if not commun:
                r = json.loads(run(exe, "--json", "avis", "comparer", "garantie.sialors",
                                   "inclusive.sialors", site/"exemples/retours.csv"))
                assert r["total"] == 5 and r["categories"]["action"] == 1
                assert r["details"][0]["avant"]["ligne"] == 6 and r["details"][0]["apres"]["ligne"] == 5
            print(version, outil, "OK")

verifier(racine, index["version"], False)
if ancienne:
    verifier(ancienne, "1.0.1-rc.8", True)
