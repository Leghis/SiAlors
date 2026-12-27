"""Essai réel du modèle public. Le contrat ne contient ni adresse du banc ni données."""
import argparse
import json
import os
from contextlib import closing
from pathlib import Path
import tempfile

from destinataire import Destinataire
from invites import Invite, charger
from mesurer import confirmer_schema, progression
from prive import HOTES, RACINE, Installation, certificats, exiger, executer, propre, port_libre


def observer(args):
    os.umask(0o077)
    systeme = charger(args.alpine)
    with tempfile.TemporaryDirectory(dir="/tmp", prefix="sa-observation-") as tmp:
        d = Path(tmp)
        certificats(d)
        i = Installation(d, args.cli, RACINE/"projets/services/relais")
        t, voisin = i.comptes
        for c in i.comptes:
            c["role"] = "observation"
        with i.base(), Destinataire(d) as dest:
            i.admin("initialiser", *HOTES, comptes=i.comptes)
            a, b = (Invite(i, h, args.moteur, systeme, dest.port, canaux=("bulletins",),
                           amorce=RACINE/"compilateur/independant.sia" if args.sia2 else None)
                    for h in HOTES)
            with a, b, closing(a.connexion()) as ca, closing(b.connexion()) as cb:
                contrat = ca.obtenir("/_contrat")
                exiger(contrat == cb.obtenir("/_contrat"), "contrats différents")
                for k, pluie in enumerate((0, 1.25, 6.75, 5.125, 0.000001)):
                    code = f"S{k}"
                    x = {"station": "Col", "code": code, "pluie": pluie}
                    # À un millionième, json.dumps produirait 1e-06. La voie
                    # décimale de SiAlors exige une écriture sans exposant.
                    if k == 4:
                        ca.obtenir("/releves", t, code, x, statut=400)
                    corps = (json.dumps({"code": code, "station": "Col"})[:-1]
                             + f', "pluie": {pluie:.6f}}}').encode()
                    r = ca.obtenir("/releves", t, code, corps)
                    exiger(r == {**x, "suivi": r["suivi"]}, "valeur mesurée")
                    exiger(r == cb.obtenir("/releves", t, code, corps), "relecture")
                    exiger(r == cb.obtenir("/releves/"+code, t), "station")
                    cb.obtenir("/releves/"+code, voisin, statut=404)
                    cb.obtenir("/releves", t, code, {**x, "pluie": 3}, statut=409)
                    progression(cb, t, r["suivi"], "livré")
                    exiger(dest.nombre(r["suivi"]) == 1, "double envoi")
                ca.obtenir("/releves", t, "negatif", {**x, "code": "Z", "pluie": -1}, statut=409)
                confirmer_schema(cb, t, r["suivi"])
                # Un client indépendant relit la mesure au millionième depuis
                # l'autre hôte après une connexion refusée, puis vérifie le 409.
                executer("node", Path(__file__).with_name("client.mjs"), d,
                         str(port_libre()), str(b.port), str(a.port),
                         env={**propre(), "JETON_ESSAI": t["jeton"]})
                exiger(len(dest.lignes()) == 5 and dest.erreurs == 0, "lignes transmises")
                doc = RACINE/"docs/mesures/relais-openapi.json"
                if args.exporter:
                    doc.write_text(json.dumps(contrat, ensure_ascii=False, indent=2, sort_keys=True)+"\n")
                exiger(contrat == json.loads(doc.read_bytes()), "contrat obsolète")
    print("Observatoire · deux hôtes, cinq mesures, cinq dépôts et cinq effets, contrat et accès vérifiés.")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--alpine", type=Path, required=True)
    p.add_argument("--moteur", type=Path, required=True)
    p.add_argument("--cli", type=Path, required=True)
    p.add_argument("--sia2", action="store_true")
    p.add_argument("--exporter", action="store_true")
    observer(p.parse_args())
