"""Contrôles de distribution et de droits. Les données sont fabriquées ici."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import os
import subprocess

RACINE = Path(__file__).resolve().parents[1]
SI = RACINE / "bin/sialors"


def lancement(*args, code=0, commande=SI, dossier=RACINE):
    r = subprocess.run([commande, *args], cwd=dossier, capture_output=True,
                       timeout=15, text=True, env={"PATH": "/sans-outils", "ESSAI": "bleu"})
    if r.returncode != code:
        raise ValueError((args, r.returncode, r.stderr, r.stdout))
    return (r.stdout + r.stderr).strip()


def essai(d):
    app, cible = d / "boutique", d / "destinataire"
    cible.mkdir()
    lancement("creer", app, "devis")
    assert "valide" in lancement("verifier", app)
    assert "2 test" in lancement("tester", app)
    assert "refusé" in lancement("executer", app, code=2)
    droit = ["--lire", "commandes.csv"]
    assert lancement("executer", app, *droit) == "24,00 EUR"
    assert "lignes" in lancement("deboguer", app, "--ligne", "6", *droit)
    assert "opérations" in lancement("profiler", app, *droit)
    assert "non déclaré" in lancement("executer", app, "--lire", "secret", code=2)
    exe = cible / "devis"
    lancement("construire", app, exe)
    lancement("construire", app, exe, code=2)
    assert "refusé" in lancement(commande=exe, dossier=cible, code=2)
    csv = cible / "commandes.csv"
    csv.symlink_to(app / "commandes.csv")
    lancement(*droit, commande=exe, dossier=cible, code=2)
    csv.unlink()
    entete = "reference,prix_centimes,quantite\n"
    csv.write_text(entete + "A,300,z\n")
    erreur = lancement(*droit, commande=exe, dossier=cible, code=2)
    assert "ligne 2" in erreur and "quantite" in erreur
    csv.write_text(entete + "A,300,2\n" * 500)
    assert lancement(*droit, commande=exe, dossier=cible) == "3000,00 EUR"
    csv.write_text(entete + "A,300,2\n" * 100000)
    assert lancement(*droit, commande=exe, dossier=cible) == "600000,00 EUR"
    donnees = lancement("--json", "executer", app, *droit)
    assert json.loads(donnees)["sortie"] == "24,00 EUR\n"
    # Le moteur vérifie le verrou même pour un changement de contenu valide.
    module = app / "tarif.sialors"
    module.write_text(module.read_text() + "\n# vérification\n")
    assert "modifiés" in lancement("executer", app, *droit, code=2)
    lancement("verrouiller", app)
    fichier = app / "principal.sialors"
    fichier.write_text(fichier.read_text().replace("programme devis", "programme devis\n  requiert horloge"))
    assert "horloge" in lancement("executer", app, *droit, code=2)
    module.write_text('module tarif\n fonction secret() : entier = horloge()\nfin')
    assert "interdit" in lancement("verifier", app, code=2)
    print("Distribution hors ligne, démarrage autonome, 100 000 lignes, droits et verrou OK")


def paquets(d):
    src, paquet = d/"tarif.sialors", d/"1.paquet"
    src.write_text("module tarif\n fonction total(n : entier) : entier = n * 3\nfin\n")
    lancement("publier", src, "1.0.0", paquet)
    for nom in ("magasin", "atelier"):
        projet = d/nom
        projet.mkdir()
        (projet/"principal.sialors").write_text("utiliser tarif\nprogramme calcul\nafficher tarif.total(5)\nfin\n")
        lancement("ajouter", projet, paquet)
        assert lancement("executer", projet) == "15"
    src.write_text("module tarif\n fonction total(n : texte) : texte = n\nfin")
    lancement("publier", src, "2.0.0", d/"2.paquet")
    assert "incompatible" in lancement("ajouter", projet, d/"2.paquet", code=2)
    assert lancement("executer", projet) == "15"
    paquet.write_text(paquet.read_text().replace("n * 3", "n * 4"))
    assert "altéré" in lancement("ajouter", projet, paquet, code=2)
    print("Deux consommateurs, refus d’une mise à jour incompatible et d’un paquet altéré OK")


def environnement(d):
    test = d/"essai.sialors"
    test.write_text('''utiliser fichiers
programme environnement_local
  requiert arguments
  requiert écriture "sortie.txt"
  requiert environnement "ESSAI"
  soit mots = arguments()
  vérifier fichiers.creer("sortie.txt", mots[0] + environnement("ESSAI"))
fin''')
    opts = ["executer", test, "--ecrire", "sortie.txt", "--env", "ESSAI", "--arguments", "--", "bonjour "]
    lancement(*opts)
    assert (d/"sortie.txt").read_text() == "bonjour bleu"
    lancement(*opts, code=2)
    print("Arguments, environnement autorisé et refus d’écrasement OK")


def editeur():
    doc = {"uri": "file:///travail/devis.sialors",
           "text": "programme testeur\nsoit coût = 3\nafficher coût + coût\nfin"}
    frames = []
    def envoyer(method, **params):
        q = {"jsonrpc":"2.0", "method":method, "params":params}
        if method != "textDocument/didOpen":
            q["id"] = len(frames)+1
        b = json.dumps(q, ensure_ascii=False).encode()
        frames.append(f"Content-Length: {len(b)}\r\n\r\n".encode()+b)
    envoyer("initialize")
    envoyer("textDocument/didOpen", textDocument=doc)
    for method in ("definition", "references", "rename", "hover", "formatting", "completion"):
        envoyer("textDocument/"+method, textDocument=doc, position={"line":2,"character":10},
                newName="montant", context={"includeDeclaration":True})
    b = subprocess.check_output([SI, "editeur"], input=b"".join(frames), timeout=10)
    reps = []
    while b:
        h,b = b.split(b"\r\n\r\n",1)
        n = int(h.split(b":")[1])
        reps.append(json.loads(b[:n]))
        b = b[n:]
    assert not reps[1]["params"]["diagnostics"]
    assert reps[2]["result"]["range"]["start"] == {"line":1,"character":5}
    assert len(reps[3]["result"]) == len(reps[4]["result"]["changes"][doc["uri"]]) == 3
    assert "entier" in reps[5]["result"]["contents"]
    assert "  afficher" in reps[6]["result"][0]["newText"]
    assert {"label":"coût"} in reps[7]["result"]
    print("Éditeur LSP, diagnostic, définition, trois références, renommage, type, format et complétion OK")



def station(lecteur, projet):
    droits = [
        "base:BASE_PRIVEE",
        "connexion:https://10.0.2.56:9444/bulletins",
        "écoute:https://127.0.0.1:9443",
    ]
    assert (projet / "principal.sialors").read_bytes() == (
        RACINE / "projets/services/relais/principal.sialors"
    ).read_bytes()
    assert json.loads((projet / "principal.verrou.json").read_text()) == {
        "modules": {}, "droits": droits,
    }
    assert json.loads(lancement("permissions", projet, commande=lecteur)) == {
        "programme": "observatoire", "droits": droits,
    }
    assert "1 test" in lancement("tester", projet, commande=lecteur)

    # Pas de base ni de certificat dans l’environnement minimal. Tout
    # lancement doit échouer avant une écoute ou un accès réseau.
    base = ("--base", "BASE_PRIVEE")
    hote = ("--hote", "atlas", "--interface", "10.0.2.15")
    ecoute = ("--ecouter", "https://127.0.0.1:9443")
    cible = ("--connecter", "https://10.0.2.56:9444/bulletins")
    for operation, options in [
        ("lancer", (*base, *hote, *ecoute, *cible)),
        ("administrer", ("etat", *base)),
    ]:
        assert "identité" in lancement(operation, projet, *options, commande=lecteur, code=2)
    refus = lancement("lancer", projet, *base, *hote, *ecoute, "--connecter",
                      "https://10.0.2.56:9444/autre", commande=lecteur, code=2)
    assert "autorisation non déclarée" in refus
    for options in [("--interface", "10.0.2.15"), ("--bail-ms", "1500"),
                    (*hote, "--bail-ms", "99"), (*hote, "--bail-ms", "300001"),
                    (*hote, "--hote", "orion")]:
        erreur = lancement("lancer", projet, *base, *ecoute, *cible, *options, commande=lecteur, code=2)
        assert "entrée invalide" in erreur


def modeles(d):
    noms = "demarrage trajet calendrier parallele devis echo client messagerie envois achats boutique retours echeances relais".split()
    for exe in [SI, SI.with_name("siac")]:
        projet = d / ("debut-" + exe.name)
        lancement("creer", projet, commande=exe)
        initial = (projet / "principal.sialors").read_bytes()
        assert initial == (RACINE / "projets/programmes/demarrage/principal.sialors").read_bytes()
        assert lancement("executer", projet, commande=exe) == "Bonjour SiAlors"
        assert "1 test" in lancement("tester", projet, commande=exe)
        lancement("creer", projet, commande=exe, code=2)
        assert (projet / "principal.sialors").read_bytes() == initial
        for refuse in ["../devis", "introuvable", ".", "devis/../demarrage"]:
            absente = d / "introuvable"
            lancement("creer", absente, refuse, code=2, commande=exe)
            assert not absente.exists()
        for nom in noms:
            cible = d / (nom + "-" + exe.name)
            reponse = json.loads(lancement("--json", "creer", cible, nom, commande=exe))
            assert "Projet créé" in reponse["message"]
            for lecteur in (SI, SI.with_name("siac")):
                assert "valide" in lancement("verifier", cible, commande=lecteur)
                if nom == "relais":
                    station(lecteur, cible)
            contenu = {p.name: p.read_bytes() for p in cible.iterdir()}
            if exe.name == "siac":
                origine = d / (nom + "-sialors")
                assert contenu == {p.name: p.read_bytes() for p in origine.iterdir()}, nom
    print(f"Démarrage, refus et {len(noms)} modèles identiques et vérifiés par les deux lecteurs.")


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        d = Path(tmp)
        modeles(d)
        essai(d)
        paquets(d)
        environnement(d)
        devis=RACINE/"projets/programmes/devis_trie"
        lancement("tester",devis)
        exe=d/"trier"
        lancement("construire",devis,exe)
        (d/"commandes.csv").write_bytes((devis/"commandes.csv").read_bytes())
        assert lancement("--lire","commandes.csv",commande=exe,dossier=d).splitlines()==["A 6,00 EUR","C 6,00 EUR","B 18,00 EUR","30,00 EUR"]
        print("Tri stable du devis autonome et sommes exactes vérifiés.")
    editeur()
