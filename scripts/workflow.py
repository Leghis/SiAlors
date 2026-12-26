"""Chaque appel utilise un nouveau processus. Les acteurs sont fictifs."""

import json
import os
from pathlib import Path
import secrets
import subprocess
import tempfile

racine = Path(__file__).resolve().parents[1]
cle = secrets.token_urlsafe(40)
env = {
    **os.environ,
    "SIALORS_CLE_FLUX": cle,
    "SIALORS_RELECTEUR": "lea",
    "SIALORS_CAPACITE": "escalade",
}
with tempfile.TemporaryDirectory() as repertoire:

    def operation(
        op,
        id="A1",
        revision="v1",
        attente="30",
        attendu=0,
        config=env,
        programme="exemples/recours/regle.sialors",
    ):
        commande = [
            "./bin/sialors",
            "--json",
            "workflow",
            op,
            programme,
            repertoire,
            id,
            revision,
            "auteur",
            "message=privé montant du paiement",
            "heures=" + attente,
        ]
        r = subprocess.run(
            commande, cwd=racine, env=config, timeout=5, text=True, capture_output=True
        )
        assert r.returncode == attendu, (op, r.returncode)
        assert cle not in r.stdout + r.stderr and "privé" not in r.stdout + r.stderr
        return json.loads(r.stdout)

    assert operation("lancer")["etat"] == "en attente"
    operation("valider", config=dict(env, SIALORS_RELECTEUR="auteur"), attendu=2)
    assert operation("valider")["etat"] == "validé"
    operation("reprendre", revision="v2", attendu=2)
    operation("reprendre", attente="31", attendu=2)
    operation("reprendre", config=dict(env, SIALORS_CAPACITE="retire"), attendu=2)
    operation(
        "reprendre",
        config=dict(env, SIALORS_CLE_FLUX=secrets.token_urlsafe(40)),
        attendu=2,
    )
    copie = Path(repertoire) / "autre.sialors"
    copie.write_text(
        (racine / "exemples/recours/regle.sialors").read_text() + "\n# autre révision\n"
    )
    operation("reprendre", programme=str(copie), attendu=2)
    assert operation("reprendre")["nouveau"]
    operation("reprendre", attendu=2)
    assert operation("etat")["avis"]["proposition"] == "Ouvrir un dossier"
    operation("lancer", "A2")
    assert operation("refuser", "A2")["etat"] == "refusé"
    operation("reprendre", "A2", attendu=2)
    operation("lancer", "A3")
    operation("valider", "A3")
    assert operation("revoquer", "A3")["etat"] == "révoqué"
    operation("reprendre", "A3", attendu=2)
    assert all(
        cle not in p.read_text() and "privé" not in p.read_text()
        for p in Path(repertoire).glob("*.json")
    )
    print(
        "Reprise après redémarrage, clé, révision, source, données, permission, refus, révocation et doublon vérifiés."
    )
