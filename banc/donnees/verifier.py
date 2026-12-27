"""Recalcul indépendant des pages, des quantiles et des invariants de reprise."""

from datetime import date, timedelta
from hashlib import sha256
import json
from pathlib import Path
import runpy
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
MESURES = ROOT / "docs/mesures"
VERSION = (json.loads((ROOT / "site/package.json").read_bytes()))["version"]
NOYAUX = runpy.run_path(str(ROOT / "scripts/qualification_linux.py"))["NOYAUX"]


def lire(nom):
    return json.loads((MESURES / nom).read_bytes())


def pages():
    # Les prix restent des entiers en millionièmes, y compris pour écrire le JSON.
    origine = date(2028, 1, 1)
    lignes = []
    for i in range(24000):
        montant = (i % 13 + 1) * 10000000 + i % 7
        if not 10000000 <= montant <= 110000006:
            continue
        jour = (origine + timedelta(days=i * 37 % 366)).isoformat()
        code = "R%05d" % i
        valeur = "%d.%06d" % divmod(montant, 1000000)
        ligne = (
            '{"action":"vérifier","attente":"%d s","code":"%s","commande":"C",'
            '"echeance":"%s","empreinte":"suite-lea","frais":null,"ligne":5,'
            '"montant":%s,"motif":""}' % (i * 60, code, jour, valeur)
        )
        lignes.append((jour, code, ligne))
    lignes.sort()
    assert len(lignes) == 20308
    for nom, debut in (("debut", 0), ("profonde", 18000), ("decalage", 18000), ("inverse", 18000)):
        ordre = lignes[::-1] if nom == "inverse" else lignes
        corps = "[" + ",".join(x[2] for x in ordre[debut:debut+50]) + "]"
        yield nom, sha256(corps.encode()).hexdigest()


def requetes(chemin, modele, confirmation):
    campagne = lire(chemin)
    assert [campagne[k] for k in ("lignes", "titulaires", "page", "profondeur", "chauffe", "repetitions")] == [48000, 2, 50, 18000, 3, 15]
    assert set(campagne["pilotes"]) == {"SQLite", "PostgreSQL"}
    ordre = ["avec", "sans", "sans", "avec", "sans", "avec", "avec", "sans"]
    if confirmation:
        ordre.reverse()
    for pilote in campagne["pilotes"].values():
        assert pilote["version"] and pilote["ordre"] == ordre and pilote["admissibles"] == 20308
        assert len(pilote["mesures"]) == 8
        for nom, empreinte in modele.items():
            for index in ["avec", "sans"]:
                m = pilote["mesures"][nom + "-" + index]
                ns = sorted(m["brutsNS"])
                assert m["empreinte"] == empreinte, nom
                assert len(ns) == 60 and ns[0] > 0
                assert (m["p50"], m["p95"], m["p99"]) == ((ns[29]+ns[30])//2, ns[56], ns[59])


def restauration(copies, machines):
    assert len(copies) == 4 and {(c["outil"], c["pilote"]) for c in copies} == {
        (o, p) for o in ("sialors", "siac") for p in ("SQLite", "PostgreSQL")
    }
    for c in copies:
        assert c["origine"] == "2.0.0-dev.8" and c["version"] == VERSION
        assert c["ecritures"] == 56 and c["aExaminer"] == 28
        assert c["lignes"] == dict(metier_commandes=2, metier_dossiers=28, sa_avis=28, sa_capacite=1,
                                   sa_messages=28, sa_politiques=1, sa_requetes=60)
        assert all(c[n] > 0 for n in ("applicationNS", "essaiNS", "restaurationNS", "sauvegardeNS", "retourNS", "octets"))
    assert [(m["architecture"], m["noyau"]) for m in machines] == [v[:2] for v in NOYAUX.values()]
    for m in machines:
        assert m["restaurationNS"] > 0 and m["octets"] == copies[0]["octets"]
        assert [m[n] for n in ("dossiers", "avis", "evenements", "recus", "ecritures")] == [28, 28, 28, 60, 56]


def verifier():
    attendus = dict(pages())
    for confirmation, prefixe in enumerate(("", "dev.9-confirmation/")):
        fichier = MESURES / prefixe / "donnees-v2.json"
        subprocess.run([sys.executable, "-B", Path(__file__).with_name("mesurer.py"),
                        "--sortie", fichier, "--verifier"], check=True, cwd=ROOT)
        assert set(lire(fichier)["cas"]) == {"echeancier", "periode", "rapprochement"}
        requetes(prefixe + "requetes-v2.json", attendus, confirmation)
        requetes("dev.7-pilote/" + ("confirmation" if confirmation else "initial") + ".json", attendus, confirmation)
        restauration(lire(prefixe + "restauration-v2.json"), lire(prefixe + "reprise-linux-v2.json"))
    controle = lire("dev.9-controle/reprises-v2.json")
    assert set(controle) == {"A", "B"}
    for serie in controle.values():
        restauration(serie["restauration"], serie["reprise-linux"])
    print("Deux campagnes, 30 000 décisions par langage, pages SQL recalculées, 16 reprises HTTP et huit reprises Linux vérifiées, contrôles compris.")


if __name__ == "__main__":
    verifier()
