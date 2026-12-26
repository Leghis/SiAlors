"""De la commande à l'exécutable sur macOS. Les deux versions utilisent SIA2."""
import argparse
import hashlib
import json
from pathlib import Path
from statistics import median
import subprocess
import sys
from tempfile import TemporaryDirectory
from time import perf_counter_ns

RACINE = Path(__file__).resolve().parents[2]
MESURES = RACINE / "docs/mesures"
SOURCES = {
    "colisage": "projets/controles/colisage.sialors",
    "achats": "projets/services/achats/principal.sialors",
    "compilateur": "compilateur/independant.sialors",
}


def empreinte(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def verifier(binaire, suffixe):
    fiche = json.loads((MESURES / ("distribution-sia2" + suffixe + ".json")).read_text())
    attendu = next(b["sha256"] for b in fiche["executables"] if b["nom"] == "siac")
    if empreinte(binaire) != attendu:
        raise ValueError("L'exécutable ne correspond pas à la distribution " + fiche["version"])
    subprocess.run(["/usr/bin/codesign", "--verify", "--strict", binaire], check=True)
    return {"version": fiche["version"], "sha256": attendu}


def serie(ancien):
    if sys.platform != "darwin" or not __debug__:
        raise RuntimeError("macOS et Python avec assertions sont nécessaires")
    chemins = {"RC7": ancien.resolve(), "RC8": RACINE / "bin/siac"}
    outils = {k: verifier(p, "-1.0.1-rc.7" if k == "RC7" else "") for k, p in chemins.items()}
    ordre = [["RC7", "RC8"], ["RC8", "RC7"]] * 11
    resultats = {}
    for nom, source in SOURCES.items():
        op = "reconstruire" if nom == "compilateur" else "compiler"
        mesures = {k: {"ns": []} for k in chemins}
        message = None
        for paire in ordre:
            for k in paire:
                with TemporaryDirectory(prefix="siac-") as repertoire:
                    fichier = Path(repertoire) / "application"
                    commande = [chemins[k], op, source, fichier]
                    debut = perf_counter_ns()
                    sortie = subprocess.check_output(commande, cwd=RACINE)
                    duree = perf_counter_ns() - debut
                    # Aucune relecture ni vérification externe dans la durée.
                    subprocess.run(["/usr/bin/codesign", "--verify", "--strict", fichier], check=True)
                    if message is None:
                        message = sortie
                    assert message == sortie and sortie.strip()
                    h = empreinte(fichier)
                    assert mesures[k].setdefault("sha256", h) == h
                    if op == "reconstruire":
                        assert h == outils[k]["sha256"]
                    mesures[k]["ns"].append(duree)
        for k, m in mesures.items():
            v = sorted(m["ns"][2:])
            m.update(p50=median(v), p95=v[18])
            print(nom, k, m["p50"]/1e6, m["p95"]/1e6, file=sys.stderr)
        resultats[nom] = {"source": source, "sha256": empreinte(RACINE / source), "mesures": mesures}
    return {"outils": outils, "ordre": ordre, "echauffements": 2, "cas": resultats}


def rassembler(series):
    # Préserver les deux échauffements de chaque bloc dans le journal brut.
    assert len(series) == 3
    r = series[0]
    for s in series:
        assert s["outils"] == r["outils"] and s["ordre"] == r["ordre"]
        assert s["echauffements"] == 2 and list(s["cas"]) == list(SOURCES)
    for nom, cas in r["cas"].items():
        for k, m in cas["mesures"].items():
            ns = []
            for serie_brute in series:
                source = serie_brute["cas"][nom]
                assert source["sha256"] == cas["sha256"] and source["source"] == SOURCES[nom]
                mesure = source["mesures"][k]
                assert mesure["sha256"] == m["sha256"] and len(mesure["ns"]) == 22
                ns.extend(mesure["ns"])
            valides = sorted(x for i, x in enumerate(ns) if i % 22 >= 2)
            m.update(ns=ns, p50=median(valides), p95=valides[56])
    r.update(series=len(series), ordre=r["ordre"]*len(series))
    return r


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("siac_rc7", type=Path)
    chemin = parser.parse_args().siac_rc7
    print(json.dumps(rassembler([serie(chemin) for _ in range(3)]), ensure_ascii=False, indent=2))
