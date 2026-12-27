"""Recalculer les décisions, les débits et les invariants des campagnes conservées."""
import hashlib
import json
from pathlib import Path

from decisions import lancer
from invites import NOYAU, INIT
from prive import RACINE, HOTES

MESURES = RACINE/"docs/mesures"
VERSION = json.loads((RACINE/"site/package.json").read_bytes())["version"]


def verifier(cible, sia2=False, courtes=False, fixe=False):
    doc = json.loads((cible/"relais-v2.json").read_bytes())
    assert doc["version"] == "SiAlors "+VERSION+(" · SIA2" if sia2 else "")
    p = doc["profil"]
    assert p["programme"] == hashlib.sha256((Path(__file__).parent/"service/principal.sialors").read_bytes()).hexdigest()
    assert p["noyau"] == NOYAU and p["initramfs"] == INIT and p["hotes"] == 2
    assert p["liaisonsCourtes"] == courtes and p["bailMs"] == 1500 and p["authentification"] == "TLS 1.3 mutuel"
    for scenario, dernier in [("panne", "livré"), ("reponseTardive", "périmé")]:
        cas = doc[scenario]
        assert cas["tentatives"] == 2 and cas["effets"] == 1
        seq = cas["etapes"]
        assert seq[-1]["evenement"] == dernier
        assert [e["evenement"] for e in seq[:5]] == ["réservation", "envoi", "reprise", "envoi", "livré"]
        assert [e["generation"] for e in seq[:5]] == [1, 1, 2, 2, 2]
        assert {seq[1]["hote"], seq[3]["hote"]} == set(HOTES)
        assert seq[2]["apresMs"] >= p["bailMs"]
    assert doc["panne"]["reponseBloquee"] and doc["panne"]["recuApresArretMs"] > 0
    assert doc["reponseTardive"]["etapes"][-1]["generation"] == 1
    charge, controles = doc["charge"], doc["controles"]
    n = charge["demandes"]
    assert n == 9998 and charge["clients"] == 8
    assert charge["clientFixe"] is fixe
    assert charge["changementsHote"] == (0 if fixe else n - charge["clients"])
    assert charge["depotsParSeconde"] == round(n * 1000/charge["dureeMs"], 2)
    assert charge["livraisonsParSeconde"] == round(n * 1000/charge["derniereLivraisonObserveeMs"], 2)
    assert 0 < charge["p50Ms"] <= charge["p95Ms"] <= charge["p99Ms"]
    for cle in ("depots", "recusIdentiques", "lignesPrivees", "conflits", "suivis",
                "accesCroisesRefuses", "effetsLocaux", "effetsDistants"):
        assert controles[cle] == n+2
    assert controles["groupes"] == 514 and controles["tentatives"] >= n+4
    for cle in ("depotsParHote", "livraisonsParHote"):
        valeurs = controles[cle]
        assert set(valeurs) == set(HOTES) and min(valeurs.values()) > 0 and sum(valeurs.values()) == n+2
    file = controles["file"]
    assert file["livres"] == n+2 and file["reprises"] >= 2 and file["p99LivraisonMs"] > 0
    assert not any(file[k] for k in ("attente", "actifs", "incidents", "incertains", "expires", "suspendus", "bloques", "utilises"))
    h = doc["horsSerie"]
    assert h["identitesTLSRefusees"] == 6 and h["etatBloque"]["bloques"] == h["etatBloque"]["incertains"] == 1
    assert all(h[k] is True for k in ("contratEtReponseValides", "destinationsNonDeclareesRefusees", "classementSansEnvoi",
                                      "annulationTransaction", "confirmationSansRenvoi", "absencePuisReprise",
                                      "reponseTronqueeIncertaine", "reponse202Incertaine"))
    d = h["droits"]
    assert d["hotes"] == 2 and d["refus"] == 6 and d["accordPerimeRefuse"] and d["envoiAncienSuspendu"] and d["clesConcurrentes"] == 2 and d["executionsNouvelAccord"] == 1
    r = h["panneSansDeduplication"]
    assert r["effets"] == r["essais"] == 1 and r["apresRapprochement"] == "livré" and r["etapes"][-1]["evenement"] == "incertain"
    assert h["interruptionBase"]["refus"] == h["interruptionBase"]["recusApresRedemarrage"] == 2
    assert doc["confidentialite"] == {"journaux": 3, "temoins": 15, "occurrences": 0}
    return p["moteurLinux"]


if __name__ == "__main__":
    import argparse
    if not __debug__:
        raise RuntimeError("Ne pas désactiver les assertions du vérificateur")
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--reseau", type=Path, help="Relire uniquement les trois campagnes sur les deux hôtes")
    p.add_argument("--client-fixe", action="store_true", help="Vérifier une série de contrôle à hôte constant")
    args = p.parse_args()
    essais = args.reseau
    dossier = essais or MESURES
    moteur = verifier(dossier, fixe=args.client_fixe)
    assert verifier(dossier/"dev.8-controle", courtes=True, fixe=args.client_fixe) == moteur
    assert verifier(dossier/"dev.8-confirmation", sia2=True, fixe=args.client_fixe) != moteur
    print("Relais · trois séries de 10 000 reçus, deux lecteurs et contrôle des liaisons vérifiés.")
    if essais is None:
        assert not args.client_fixe
        profils = MESURES/"dev.8-fixe"
        assert verifier(profils, fixe=True) == moteur
        assert verifier(profils/"dev.8-controle", courtes=True, fixe=True) == moteur
        assert verifier(profils/"dev.8-confirmation", sia2=True, fixe=True) == verifier(MESURES/"dev.8-confirmation", sia2=True)
        print("Même programme et mêmes moteurs sur les trois contrôles à hôte fixe.")
        repete = MESURES/"dev.8-repetition"
        assert verifier(repete/"fixe", sia2=True, fixe=True) == verifier(repete/"alternance", sia2=True) == verifier(MESURES/"dev.8-confirmation", sia2=True)
        print("Deux répétitions siac à ordre inversé vérifiées.")
        for dossier in (MESURES, MESURES/"dev.8-confirmation"):
            lancer(dossier/"decisions-relais-v2.json", True)
        print("Deux campagnes de 30 000 décisions par langage vérifiées.")
