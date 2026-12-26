"""Chronométrer les mêmes entrées UTF-8 et contrôler chaque réponse après la mesure."""
from hashlib import sha256
import json
from pathlib import Path
import random
from statistics import median
import subprocess
import sys

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[1]
FICHIER = RACINE / "docs/mesures/destinations-v2.json"
VILLES = ("Lyon", "Québec", "Liège", "Dakar", "Brest", "Sion", "Évry", "")
PROFILS = ("equilibre", "absentes", "pointe", "tarifs")
GRAINE = 203952
TAILLE = 10000


def creer(profil, numero):
    rng = random.Random(GRAINE + numero)
    lignes = []
    for j in rng.sample(range(TAILLE), TAILLE):
        if profil == "pointe":
            destination = 0 if j >= 31 else j % 7
        elif profil == "absentes":
            destination = (1, 3, 7)[j % 3]
        else:
            destination = j % 8
        g = (-1, 0, 1, 500, 501, 2000, 2001)[j] if j < 7 else rng.randrange(0, 2400)
        lignes.append((f"EN-{numero:03}-{j:05}", VILLES[destination], g))
    return lignes


def entree(lignes):
    return "code,ville,grammes\n" + "".join(f"{code},{v},{g}\n" for code, v, g in lignes)


def oracle(profil, lignes):
    # Filtrages successifs stables, sans réutiliser les index des témoins.
    if profil == "tarifs":
        def attendu(g):
            if g < 1:
                return '{"AVerifier":null}'
            if g >= 2001:
                return '{"Refus":"Plus de 2 kg"}'
            return '{"Tarif":{"port.Centimes":' + ("490" if g >= 501 else "290") + '}}'
        return "[" + ",".join(attendu(g) for _, _, g in lignes) + "]\n"
    sorties = []
    for ville in VILLES:
        lot = [(code, g) for code, v, g in lignes if v == ville]
        sorties.append(f"{ville}|{len(lot)}|{sum(x[1] for x in lot)}")
        for code, poids in lot:
            statut = "conserver" if ville and 1 <= poids <= 2000 else "vérifier"
            sorties.append(code + "|" + statut)
    return "\n".join(sorties) + "\n"


def lancer(moteur, profil, fichiers, sorties):
    nom = "tarifs" if profil == "tarifs" else "tri"
    cmd = {
        "Python": [sys.executable, "-B", "temoin.py", nom],
        "JavaScript": ["node", "temoin.mjs", nom],
        "Dev3": [RACINE / "bin/destinations-avant", nom, "SiAlors"],
    }.get(moteur, [RACINE / "bin/destinations", nom, moteur])
    recu = subprocess.check_output(cmd, input=json.dumps(fichiers, ensure_ascii=False).encode(),
                                   cwd=ICI, timeout=90).splitlines()
    mesures = []
    for j, (b, attendu) in enumerate(zip(recu, sorties, strict=True)):
        ns, texte = json.loads(b)
        if texte != attendu or not isinstance(ns, int) or ns <= 0:
            raise ValueError((profil, moteur, j, "écart de sortie ou mesure invalide"))
        mesures.append(ns)
    return mesures


def stats(t):
    return dict(p50=median(t), p95=sorted(t)[(len(t)*95-1)//100], maximum=max(t))


def campagne(valider=False, court=False, fichier=FICHIER):
    if (ICI/"port.sialors").read_bytes() != (RACINE/"projets/programmes/offres/port.sialors").read_bytes():
        raise ValueError("Le tarif diffère de l'exemple livré.")
    brut = json.loads(fichier.read_text()) if valider else None
    rapport = dict(version=subprocess.check_output([RACINE/"bin/siac", "version"], text=True).strip(),
                   reference="2.0.0-dev.3", graine=GRAINE, dossiers=TAILLE, unite="ns",
                   chauffe=2, lotsParTour=5, cas=[])
    for profil in PROFILS:
        modes = ["SiAlors", "Reference", "Go", "Python", "JavaScript"]
        if profil != "tarifs":
            modes.append("Dev3")
        # Deux passages, en sens inverse, avec chaque moteur à chaque position.
        ordre = [l[i:]+l[:i] for l in [modes, modes[::-1]] for i in range(len(modes))]
        mesures = {m: [] for m in modes}
        if court:
            ordre = ordre[:1]
        if valider:
            mesures = brut["cas"][len(rapport["cas"])]["mesures"]
            assert set(mesures) == set(modes)
        else:
            mini = creer(profil, 777)[:24]
            exemples = [[], mini]
            attendus = [oracle(profil, x) for x in exemples]
            if profil != "tarifs":
                exemples.append(mini+[mini[0]])
                attendus.append("doublon")
            for moteur in modes:
                lancer(moteur, profil, [entree(x) for x in exemples], attendus)
        h, g = sha256(), sha256()
        conserver = verifier = 0
        for tour, liste in enumerate(ordre):
            fichiers, sorties = [], []
            for k in range(7):
                if valider and k < 2:
                    continue
                lignes = creer(profil, tour*7+k)
                x, y = entree(lignes), oracle(profil, lignes)
                fichiers.append(x)
                sorties.append(y)
                if k < 2:
                    continue
                h.update(x.encode())
                g.update(y.encode())
                if profil == "tarifs":
                    assert len(json.loads(y)) == TAILLE
                else:
                    assert y.count("\n") == TAILLE + len(VILLES)
                    conserver += y.count("|conserver\n")
                    verifier += y.count("|vérifier\n")
            if not valider:
                for moteur in liste:
                    mesures[moteur].extend(lancer(moteur, profil, fichiers, sorties)[2:])
        n = len(ordre) * 5
        assert all(len(m) == n and min(m) > 0 for m in mesures.values())
        assert profil == "tarifs" or conserver + verifier == TAILLE*n
        bilan = dict(id=profil, ordre=ordre, lots=n, entrees=h.hexdigest(), sorties=g.hexdigest(),
                     conserver=conserver, verifier=verifier, mesures=mesures,
                     stats={k: stats(v) for k, v in mesures.items()})
        rapport["cas"].append(bilan)
        print(profil, n, {k: v["p50"] for k, v in bilan["stats"].items()}, flush=True)
    if valider:
        assert brut == rapport
    elif not court:
        fichier.write_text(json.dumps(rapport, ensure_ascii=False, indent=2)+"\n")
    return rapport


if __name__ == "__main__":
    campagne("--verifier" in sys.argv, "--court" in sys.argv)
