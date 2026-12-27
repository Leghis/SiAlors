"""Calculer les empreintes de la dev.9 et les vérifier sur une copie extraite.

Par défaut, lecture seule. Les conclusions d’essais externes restent distinctes
des empreintes vérifiables sans relancer ces essais sur la machine de mesure.
"""
from argparse import ArgumentParser
import gzip
from hashlib import sha256
import json
from pathlib import Path
import subprocess

RACINE = Path(__file__).resolve().parents[1]
DONNEES = RACINE / "docs/mesures"
SORTIE = DONNEES / "distribution-v2.json"
SITE = RACINE / "site/dist"
VERSION = "2.0.0-dev.9"
OUTILS = ("sialors", "siac", "siac1", "machine2", "installer")
CONFIRMATIONS = ("destinations", "editeurs", "avis", "continu", "rafales", "latences", "classement", "vigilance-temps", "donnees", "requetes", "restauration", "reprise-linux", "relais", "decisions-relais", "decisions-distribution", "applications")


def somme(f):
    return sha256(f.read_bytes()).hexdigest()


def empreinte(f):
    return {"octets": f.stat().st_size, "sha256": somme(f)}


def commande(*args):
    return subprocess.check_output(args, cwd=RACINE, text=True).strip()


def executable(nom):
    chemin = RACINE / "bin" / nom
    info = commande("go", "version", "-m", chemin).splitlines()
    deps = []
    for ligne in info[1:]:
        if ligne.startswith("\tdep\t"):
            _, module, version, h = ligne.strip().split("\t")
            deps.append({"module": module, "version": version, "somme": h})
    return {"nom": nom, **empreinte(chemin), "versionGo": info[0].rsplit(" ", 1)[1], "modules": deps}


def inventaire():
    paquet = json.loads((RACINE / "site/package-lock.json").read_text())
    if paquet["version"] != VERSION or json.loads((RACINE / "site/package.json").read_text())["version"] != VERSION:
        raise ValueError("Édition npm différente")
    outils = [{"nom": k.removeprefix("node_modules/"), "version": v["version"], "somme": v.get("integrity")}
              for k,v in sorted(paquet["packages"].items()) if k]
    distribution = {str(p.relative_to(SITE)): somme(p) for p in sorted(SITE.rglob("*")) if p.is_file()}
    wasm = gzip.decompress((SITE / "moteur/langage.bin").read_bytes())
    copie = RACINE / "site/compilation/sialors.wasm"
    if copie.exists() and copie.read_bytes() != wasm:
        raise ValueError("Le moteur du site et la machine construite diffèrent")
    def atelier(racine, build):
        candidat = RACINE / racine
        return somme(candidat if candidat.is_file() else RACINE / "bin" / build)
    releves = {p.name: somme(p) for p in sorted(DONNEES.glob("*-v2.json")) if p != SORTIE}
    confirmation = {f"{nom}-v2.json": somme(DONNEES / "dev.9-confirmation" / f"{nom}-v2.json")
                    for nom in CONFIRMATIONS}
    if len(releves) != 34:
        raise ValueError("34 relevés sont attendus")
    return dict(version=VERSION, amorceSIA2=somme(RACINE / "compilateur/independant.sia"),
                sourceCompilateur=somme(RACINE / "compilateur/independant.sialors"),
                wasm=sha256(wasm).hexdigest(), inventaireOutilsDuSite=outils,
                validations=dict(extension=atelier("SiAlors.vsix","SiAlors.vsix"),
                    kit=atelier("Essai.html","essai.html"),
                    editeurLocal=atelier("Editeur.html","editeur.html"),
                    atelierHorsLigne=atelier("Atelier.html","types.html"),
                    atelierRetours=atelier("Retours.html","atelier.html"),
                    atelierAvis=atelier("Avis.html","avis.html"),
                    atelierVigilance=atelier("Vigilance.html","vigilance.html"),
                    atelierEcheances=atelier("Echeances.html","echeances.html"),
                    atelierRelais=atelier("Relais.html","relais.html"), mesures=releves,
                    confirmationProjets=confirmation,
                    repetitionsRelais={"relais-siac-"+mode+"-v2.json":somme(DONNEES/"dev.9-repetition"/mode/"relais-v2.json")
                                        for mode in ("fixe","alternance")},
                    profilsFixes={"relais-fixe"+suffixe+"-v2.json":somme(DONNEES/"dev.9-fixe"/dossier/"relais-v2.json")
                        for suffixe,dossier in (("",""),("-confirmation","dev.9-confirmation"),("-controle","dev.9-controle"))},
                    controleStockage={f"{n}-v2.json": somme(DONNEES / "dev.9-controle" / f"{n}-v2.json")
                                      for n in ("continu", "rafales", "reprises", "relais")},
                    contrats={k:somme(DONNEES/k) for k in ("relais-openapi.json","echeances-openapi.json","envois-openapi.json","offres.json","retours-openapi.json","achats-openapi.json")},
                    fichiersSite=len(distribution)-2, site=distribution))


def verifier(d):
    calcule = inventaire()
    for k,v in calcule.items():
        if k == "validations":
            for nom, resultat in v.items():
                if d[k][nom] != resultat:
                    raise ValueError("Écart sur " + nom)
        elif d[k] != v:
            raise ValueError("Écart sur " + k)
    preuves = d["validations"]
    if "publication" in preuves:
        publication, llms = preuves["publication"], preuves["llms"]
        if (publication["fichiers"] != preuves["fichiersSite"] or
            publication["version"] != VERSION or llms["atelierPublic"] != VERSION or
            llms["atelierDuPaquet"] != VERSION or publication["pourcentage"] != 100):
            raise ValueError("La publication et la distribution ne désignent pas la même édition")
        for nom, mesures in llms["ressources"].items():
            if (nom not in preuves["site"] or mesures["public"] != mesures["paquet"]
                    or mesures["public"] != empreinte(SITE / nom)):
                raise ValueError("Document public différent · " + nom)
        for nom, valeur in {**preuves["profilsFixes"], **preuves["repetitionsRelais"]}.items():
            if preuves["site"][nom] != valeur:
                raise ValueError("Contrôle des hôtes différent · " + nom)
        for nom in CONFIRMATIONS:
            if preuves["site"][nom+"-confirmation-v2.json"] != preuves["confirmationProjets"][nom+"-v2.json"]:
                raise ValueError("Deuxième campagne différente · " + nom)
        for nom in ("continu", "rafales", "reprises", "relais"):
            if preuves["site"][nom+"-controle-v2.json"] != preuves["controleStockage"][nom+"-v2.json"]:
                raise ValueError("Contrôle du stockage différent · " + nom)
    if [f["nom"] for f in d["executables"]] != list(OUTILS):
        raise ValueError("Liste d’exécutables différente")
    for f in d["executables"]:
        p = RACINE / "bin" / f["nom"]
        if p.is_symlink() or any(f[cle] != val for cle,val in empreinte(p).items()):
            raise ValueError("Exécutable différent · " + f["nom"])
    if d["validations"]["C0_C1_C2"] != d["executables"][1]["sha256"]:
        raise ValueError("La reconstruction ne porte pas sur ce binaire")
    print(VERSION, "· cinq exécutables, amorce, compilateur, WebAssembly, outils, 34 relevés, seize confirmations, quatre contrôles de stockage, trois profils à hôte fixe, deux répétitions siac, cinq contrats et un exemple JSON,",
          d["validations"]["fichiersSite"], "fichiers du site, en-têtes, redirections, éditeur, extension, kit et six ateliers conformes.")


if __name__ == "__main__":
    args = ArgumentParser(description=__doc__)
    args.add_argument("--ecrire", type=Path, metavar="PREUVES", help="JSON local des contrôles terminés")
    preuves = args.parse_args().ecrire
    if preuves is None:
        verifier(json.loads(SORTIE.read_text()))
    else:
        d = json.loads(preuves.read_text())
        auto = inventaire()
        auto["validations"].update(d.pop("validations"))
        auto.update(d)
        auto["executables"] = [executable(n) for n in OUTILS]
        verifier(auto)
        SORTIE.write_text(json.dumps(auto,ensure_ascii=False,indent=2)+"\n")
