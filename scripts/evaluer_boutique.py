"""Contrôle de développement, non aveugle. Messages fictifs distincts des phrases du modèle."""

import csv
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

racine = Path(__file__).resolve().parents[1]
source = racine / "projets/tri/boutique.sialors"
lire = lambda s: " ".join(re.findall(r"[^\W_]+", s.lower()))
apprentissage = {
    lire(s)
    for s in re.findall(r'classe \w+ "(.+?)"', source.read_text(encoding="utf8"))
}
assert len(apprentissage) == 24
rapport = {}
with tempfile.TemporaryDirectory() as tmp:
    for nom, seuil in [("brut",60), ("",60), ("",80)]:
        modele = Path(tmp) / "metier.sialors"
        programme = source.read_text(encoding="utf8")
        if nom=="brut":
            programme = re.sub(r"^  (?:écarter|séparer) .*\n", "", programme, flags=re.M)
            programme = programme.split('\nexemple "Deux sujets')[0]
        modele.write_text(
            programme.replace("message, 60)", "message, " + str(seuil) + ")"),
            encoding="utf8",
        )
        for jeu in ("evaluation", "contraste", "variantes"):
            with (racine / "projets/tri" / (jeu + ".csv")).open(
                encoding="utf8"
            ) as fichier:
                cas = list(csv.DictReader(fichier))
            resume = {"correct": 0, "erreur": 0, "relecture": 0}
            for c in cas:
                assert lire(c["message"]) not in apprentissage
                d = json.loads(
                    subprocess.check_output(
                        [
                            racine / "bin/sialors",
                            "--json",
                            "evaluer",
                            modele,
                            "message=" + c["message"],
                        ]
                    )
                )
                classe = {
                    "Logistique": "livraison",
                    "Facturation": "facture",
                    None: "inconnu",
                }[d.get("proposition")]
                c["categorie"] = classe
                resume[
                    "relecture"
                    if classe == "inconnu"
                    else "correct"
                    if classe == c["attendu"]
                    else "erreur"
                ] += 1
            print(nom, jeu, seuil, resume)
            rapport[nom + jeu + str(seuil)] = {**resume, "details": cas}
texte = json.dumps(rapport, ensure_ascii=False, indent=2) + "\n"
p = racine / "docs/mesures/boutique.json"
if sys.argv[1:] == ["--ecrire"]:
    p.write_text(texte, encoding="utf8")
else:
    assert p.read_text(encoding="utf8") == texte
