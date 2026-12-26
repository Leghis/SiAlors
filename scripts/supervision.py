"""Un processus par transition. Le registre et la clé disparaissent à la fin du test."""

import json
import os
import secrets
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJETS = ROOT / "projets/intelligence"
for exe in ["siac", "sialors"]:
    for projet in ["validation", "retours"]:
        subprocess.run(
            [ROOT / "bin" / exe, "tester", PROJETS / projet], cwd=ROOT, check=True
        )
        subprocess.run(
            [ROOT / "bin" / exe, "executer", PROJETS / projet], cwd=ROOT, check=True
        )
    for source in ["local", "second", "equilibre"]:
        cmd = [
            ROOT / "bin" / exe,
            "--json",
            "tester",
            PROJETS / "reclamation" / (source + ".sialors"),
        ]
        attentes = json.loads(subprocess.check_output(cmd, cwd=ROOT, timeout=20))
        assert len(attentes) == 3 and all(x["ok"] for x in attentes)


def essai(premier, autre):
    with tempfile.TemporaryDirectory() as d:
        rep = Path(d)
        reg = rep / "registre"
        reg.mkdir(mode=0o700)
        for nom in ("local.sialors", "second.sialors"):
            shutil.copy(PROJETS / "reclamation" / nom, rep)
        cle = secrets.token_hex(32)

        def appel(
            op,
            lecteur=premier,
            identifiant="R42",
            message="suivi du colis",
            acteur="visa",
            droit="escalade",
            attendu=0,
            politique="reclamations-1",
            rev="v1",
            numero="14",
            cle_locale=cle,
            validite=300,
            second="second.sialors",
            seuil=60,
        ):
            cmd = [
                ROOT / "bin" / lecteur,
                "--json",
                "supervision",
                op,
                "local.sialors",
                second,
                "registre",
                identifiant,
                rev,
                "service",
                politique,
                str(seuil),
                str(validite),
                f"message={message}",
                f"numero={numero}",
            ]
            env = {
                **os.environ,
                "SIALORS_CLE_FLUX": cle_locale,
                "SIALORS_RELECTEUR": acteur,
                "SIALORS_CAPACITE": droit,
            }
            sortie = subprocess.run(
                cmd,
                cwd=rep,
                env=env,
                timeout=10,
                capture_output=True,
                text=True,
                check=False,
            )
            assert sortie.returncode == attendu and not sortie.stderr, (
                op,
                sortie.returncode,
                sortie.stdout[:120],
            )
            assert cle not in sortie.stdout and message not in sortie.stdout
            obj = json.loads(sortie.stdout)
            if attendu == 0:
                assert obj["supervision"]["politique"] == politique
                assert (
                    obj["supervision"]["local"]["version"]
                    != obj["supervision"]["second"]["version"]
                )
                outils = [e for e in obj["trace"]["etapes"] if e["type"] == "outil"]
                if op == "reprendre":
                    assert obj["nouveau"] and len(outils) == 1
                else:
                    assert not obj["nouveau"] and not outils, op
            else:
                assert not obj.get("nouveau")
            return obj

        ref = appel("lancer")
        assert ref["etat"] == "en attente"
        assert ref["supervision"]["local"]["classe"] == "livraison"
        appel("lancer", attendu=2)
        appel("reprendre", attendu=2)
        appel("valider", droit="", attendu=2)
        appel("valider", acteur="service", attendu=2)
        assert appel("valider", autre)["etat"] == "validé"
        for mod in [
            {"politique": "nouvelle"},
            {"rev": "v2"},
            {"numero": "15"},
            {"seuil": 61},
            {"seuil": 101},
            {"validite": 301},
            {"validite": 901},
            {"droit": ""},
            {"cle_locale": secrets.token_hex(32)},
            {"second": "local.sialors"},
        ]:
            appel("reprendre", attendu=2, **mod)
        f = rep / "second.sialors"
        original = f.read_bytes()
        f.write_bytes(original + b"\n# modification\n")
        appel("reprendre", attendu=2)
        f.write_bytes(original)
        final = appel("reprendre")
        assert (
            final["etat"] == "terminé"
            and final["avis"]["proposition"] == "Ouvrir le suivi"
        )
        appel("reprendre", autre, attendu=2)
        lu = appel("etat", autre)
        assert lu["avis"] == final["avis"] and lu["supervision"] == ref["supervision"]
        for code, contenu in [
            ("R43", "colis facture"),
            ("R44", "NE CONCERNE PAS le paiement"),
        ]:
            refus = appel("lancer", identifiant=code, message=contenu)
            assert refus["etat"] == "à relire" and not refus.get("capacite")
            for action in ["valider", "reprendre"]:
                appel(action, autre, identifiant=code, message=contenu, attendu=2)
        for code, action in [("R45", "revoquer"), ("R46", "refuser")]:
            appel("lancer", identifiant=code)
            if action == "revoquer":
                appel("valider", autre, identifiant=code)
            appel(action, identifiant=code)
            appel("reprendre", autre, identifiant=code, attendu=2)
        appel("lancer", identifiant="R47", validite=1)
        time.sleep(1.05)
        appel("valider", autre, identifiant="R47", validite=1, attendu=2)
        for f in reg.iterdir():
            assert f.stat().st_mode & 0o077 == 0
            b = f.read_bytes()
            assert (
                b"suivi du colis" not in b
                and b"colis facture" not in b
                and cle.encode() not in b
            )
        recu = next(reg.glob("flux-523432-debut.json"))
        recu.write_bytes(
            recu.read_bytes().replace(b"reclamations-1", b"reclamations-2")
        )
        appel("etat", autre, attendu=2)
        print(
            premier,
            "puis",
            autre,
            "· reprise, refus, droit retiré, expiration, révocation, sources et reçus vérifiés.",
        )


essai("siac", "sialors")
essai("sialors", "siac")
