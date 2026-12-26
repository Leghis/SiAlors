"""Évalue des phrases fictives réservées au test, hors des exemples d’apprentissage."""
import csv
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

racine = Path(__file__).resolve().parents[1]
rapport = racine / "docs/mesures/ia.json"
source = (racine / "exemples/tri/regle.sialors").read_text(encoding="utf8")
with (racine / "projets/tri/evaluation.csv").open(encoding="utf8") as f:
    corpus = list(csv.DictReader(f))
normaliser = lambda s: " ".join(re.findall(r"[^\W_]+", s.lower()))
phrases = {normaliser(c["message"]) for c in corpus}
apprentissage = {normaliser(s) for s in re.findall(r'classe \w+ "(.+?)"', source)}
if len(phrases) != len(corpus) or phrases & apprentissage or len(apprentissage) != 4:
    raise ValueError("Les jeux de messages doivent être disjoints et sans doublons.")

def evaluer(fichier, seuil):
    fichier.write_text(source.replace("message, 80)", f"message, {seuil})"), encoding="utf8")
    lignes = []
    for c in corpus:
        t = json.loads(subprocess.check_output([
            racine / "bin/sialors", "--json", "--trace", "evaluer", fichier,
            "message=" + c["message"], "urgent=faux"]))
        etape, = [e for e in t["trace"]["etapes"] if e["type"] == "classification"]
        motif, score = etape["etat"].split(" · ")
        avis = t["decision"]
        if avis.get("proposition", avis["action"]) != {
                "inconnu": "vérifier", "livraison": "Logistique", "facture": "Facturation"}[motif]:
            raise ValueError("La règle et le modèle divergent.")
        etat = ("relecture" if motif == "inconnu" else
                "correct" if motif == c["attendu"] else "erreur")
        lignes.append(dict(c, motif=motif, score=int(score.split("/")[0]), etat=etat))
    return dict(seuil=seuil, total=len(lignes),
                **{k: sum(l["etat"] == k for l in lignes) for k in ("correct","erreur","relecture")},
                details=lignes)

with tempfile.TemporaryDirectory() as dossier:
    resultats = [evaluer(Path(dossier) / "tri.sialors", n) for n in (60,80)]
for r in resultats:
    print({k:v for k,v in r.items() if k != "details"})
texte = json.dumps(resultats, ensure_ascii=False, indent=2) + "\n"
if sys.argv[1:] == ["--ecrire"]:
    rapport.write_text(texte, encoding="utf8")
elif texte != rapport.read_text(encoding="utf8"):
    raise SystemExit("Le comportement du classifieur a changé. Examiner les écarts.")
