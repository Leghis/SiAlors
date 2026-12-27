"""Valide les fichiers réellement destinés aux assistants. Aucun service lancé."""

import json
import re
import subprocess
import sys
import tempfile
from hashlib import sha256
from pathlib import Path

racine = Path(__file__).resolve().parents[1]
site = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else racine / "site/dist"
ancienne = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
index = json.loads((site / "llms.json").read_text())
guide = (site / "llms-full.txt").read_text()
lignes = guide.splitlines()
assert index["version"] in lignes[0]
if index["moteurAteliers"] == index["version"]:
    assert (racine / "docs/guide-llm.md").read_text() == guide, (
        "Copie GitHub différente, exécuter npm run guide"
    )
    assert index["version"] in (racine / "llms.txt").read_text().splitlines()[0]
assert index["moteurAteliers"] in (site / "langage.txt").read_text()[:180]
assert len(index["sections"]) == 27 and len(index["exemples"]) == 23
assert len({e["fichier"] for e in index["exemples"]}) == 23
for s in index["sections"]:
    assert lignes[s["ligne"] - 1] == "## " + s["titre"]
for chemin, res in index["ressources"].items():
    contenu = (site / chemin.lstrip("/")).read_bytes()
    assert sha256(contenu).hexdigest() == res["sha256"]
    assert len(contenu) == res["octets"]
    assert b"{{" not in contenu and b"/Users/" not in contenu
ref = (site / "llms/langage.txt").read_text()
blocs = r"```sialors\n(.*?)\n```"
assert re.findall(blocs, ref, re.DOTALL) == re.findall(
    blocs, (racine / "docs/langage.md").read_text(), re.DOTALL
)
attendu = {
    "bonjour": "Bonjour",
    "calendrier": '2028-02-29\n7200\n{"code":"R12","achat":"2028-01-30","attente":"7200 s","montant":100.000001}',
    "transmettre": '[{"Tarif":{"Centimes":290}},{"AVerifier":null}]',
    "affranchissement": "290 centimes\n490 centimes\nPlus de 2 kg\nPesée à vérifier",
    "plafond": "24\nLyon\n3.250000",
    "expedition": "A17 pour Lyon\nC12\n1000",
    "retours": "Dernier relevé · 200\nMédiane · 100\nPrévision · 100\npointe ou rupture à vérifier\nVérifier le comptage avant de modifier le planning.",
    "validation": "désaccord entre les avis\navis périmé ou daté dans le futur\nrefus de la règle\nDemander une validation distincte",
    "suivi": "Dossiers prévus : 76\nclassement local",
    "quais": "\n".join(f"{i + 1}\n{100001 * i + 1}" for i in range(8)),
}


def verifier(paquet, version, commun):
    with tempfile.TemporaryDirectory() as d:

        def run(*args, refus=False):
            proc = subprocess.run(
                args, cwd=d, capture_output=True, text=True, timeout=20, check=False
            )
            assert proc.returncode > 0 if refus else proc.returncode == 0, (
                args,
                proc.returncode,
                proc.stderr,
                proc.stdout[:100],
            )
            return proc.stdout.strip()

        (Path(d) / "mesures.txt").write_text(
            "".join(f"{1 + 100001 * i}\n" for i in range(8))
        )
        for outil in ["siac", "sialors"]:
            exe = paquet / "bin" / outil
            assert version in run(exe, "version" if outil == "siac" else "--version")
            for exemple in index["exemples"]:
                if commun and not exemple["communRC8"]:
                    continue
                nom = exemple["fichier"]
                id = Path(nom).stem
                i = exemple["ligne"] - 1
                assert lignes[i - 1] == "```sialors"
                src = "\n".join(lignes[i : lignes.index("```", i)]) + "\n"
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
                    trace = run(
                        exe,
                        "--json",
                        "--trace",
                        "evaluer",
                        nom,
                        "message=colis facture",
                        "urgent=vrai",
                    )
                    assert json.loads(trace)["decision"]["action"] == "vérifier"
                if id == "affranchissement":
                    for mauvais in [
                        src.replace("Grammes(500)", "Centimes(500)"),
                        re.sub(
                            "    cas AVerifier\\(\\) alors\n      retourner .*\n",
                            "",
                            src,
                        ),
                    ]:
                        assert mauvais != src
                        (Path(d) / "refus.sialors").write_text(mauvais)
                        run(exe, "verifier", "refus.sialors", refus=True)
            if not commun:
                r = json.loads(
                    run(
                        exe,
                        "--json",
                        "avis",
                        "comparer",
                        "garantie.sialors",
                        "inclusive.sialors",
                        site / "exemples/retours.csv",
                    )
                )
                assert r["total"] == 5 and r["categories"]["action"] == 1
                assert (
                    r["details"][0]["avant"]["ligne"] == 6
                    and r["details"][0]["apres"]["ligne"] == 5
                )
            print(version, outil, "OK")


def verifier_depot():
    """Contrôle la copie directement lisible depuis GitHub, sans utiliser de réseau."""
    depot = json.loads((racine / "llms.json").read_bytes())
    url = "https://raw.githubusercontent.com/Leghis/SiAlors/main/"
    assert depot["version"] == index["version"] and depot["source"] == "GitHub"
    edition = "?v=" + depot["version"]

    def lire_brut(adresse):
        assert adresse.startswith(url) and adresse.endswith(edition), adresse
        nom = adresse.removeprefix(url).removesuffix(edition)
        assert re.fullmatch(r"[a-zA-Z0-9_./-]+", nom), nom
        chemin = (racine / nom).resolve()
        assert chemin.is_relative_to(racine)
        return chemin.read_bytes()

    for groupe in ("ressources", "parcours"):
        for chemin, res in depot[groupe].items():
            contenu = lire_brut(res["url"])
            assert len(contenu) == res["octets"], chemin
            assert sha256(contenu).hexdigest() == res["sha256"], chemin
            if chemin.endswith((".sialors", ".csv", ".json")):
                assert contenu == (site / chemin.lstrip("/")).read_bytes(), chemin

    # Les liens propres au dépôt peuvent changer sans modifier les programmes.
    texte = lire_brut(depot["guide"]).decode()
    assert re.findall(blocs, texte, re.DOTALL) == re.findall(blocs, guide, re.DOTALL)
    reference = (racine / "langage.txt").read_text()
    assert re.findall(blocs, reference, re.DOTALL) == re.findall(blocs, ref, re.DOTALL)
    assert (
        b"".join(lire_brut(c["url"]) for c in depot["chapitres"]) == reference.encode()
    )
    for c in depot["chapitres"]:
        assert reference.splitlines()[c["ligne"] - 1].startswith("#")
    assert len(depot["formation"]) == len(index["formation"]) == 17
    assert sum(chapitre["exercices"] for chapitre in depot["formation"]) == 78
    assert sum(chapitre["exercices"] for chapitre in depot["formation"][:12]) == 54
    assert sum(chapitre["exercices"] for chapitre in depot["formation"][12:]) == 24
    assert len(depot["galerie"]) == 25 and depot["galerie"][0]["nom"] == "conduite"
    for a, b in zip(index["formation"], depot["formation"], strict=True):
        assert a["titre"] == b["titre"] and a["exercices"] == b["exercices"]
        assert lire_brut(b["url"]) == (site / a["url"].split("://")[1].split("/", 1)[1]).read_bytes()
    for exemple in depot["exemples"]:
        assert sha256(lire_brut(exemple["url"])).hexdigest() == exemple["sha256"]

    fiches = [
        res
        for chemin, res in depot["parcours"].items()
        if chemin.startswith("/formation?exemple=")
    ]
    assert len(fiches) == 40

    def executer(outil, *args):
        exe = racine / "bin" / outil
        return json.loads(
            subprocess.check_output([exe, "--json", *args], cwd=racine, timeout=20)
        )

    total = 0
    for res in fiches:
        fiche = lire_brut(res["url"]).decode()
        regle, csv = re.findall(
            r"^\./bin/siac simuler (\S+) (\S+)$", fiche, re.MULTILINE
        )[0]
        assert re.fullmatch(r"exemples/[a-z]+/[a-z]+\.sialors", regle)
        assert re.fullmatch(r"exemples/[a-z]+/[a-z]+\.csv", csv)
        numeros = [
            int(n) for n in re.findall(r"^### .* · ligne (\d+)$", fiche, re.MULTILINE)
        ]
        assert len(numeros) == 3, regle
        resultats = []
        for outil in ["siac", "sialors"]:
            essais = executer(outil, "tester", regle)
            assert all(e["ok"] for e in essais), regle
            assert [e["obtenu"]["ligne"] for e in essais] == numeros, regle
            resultats.append((essais, executer(outil, "simuler", regle, csv)))
        assert resultats[0] == resultats[1], regle
        total += resultats[0][1]["total"]
    print(
        "GitHub ·",
        len(fiches),
        "fiches,",
        3 * len(fiches),
        "décisions expliquées et",
        total,
        "dossiers sur les deux lecteurs.",
    )


if site == racine / "site/dist":
    verifier_depot()
verifier(racine, index["version"], False)
if ancienne:
    verifier(ancienne, "1.0.1-rc.8", True)
