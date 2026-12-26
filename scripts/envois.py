"""Contrôler les fichiers exportés, puis trois serveurs locaux sur des bases neuves."""
import json
from pathlib import Path
import secrets
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory
import urllib.error
import urllib.request
from services import arreter, lancer, port

ROOT = Path(__file__).resolve().parents[1]
PROJET = ROOT/"projets/services/envois/principal.sialors"
OFFRES = ROOT/"projets/programmes/offres"
CONTRAT = ROOT/"docs/mesures/envois-openapi.json"
REPONSE = ROOT/"docs/mesures/offres.json"
REQUETES = [
    ({"colis": [{"masse": {"Grammes": 400}}, {"masse": {"Grammes": 100}, "note": None}]},
     500, {"Tarif": {"Centimes": 290}}),
    ({"colis": []}, 0, {"AVerifier": None}),
    ({"colis": [{"masse": {"Grammes": 501}, "note": "Test"}]}, 501, {"Tarif": {"Centimes": 490}}),
    ({"colis": [{"masse": {"Grammes": 2001}}]}, 2001, {"Refus": "Plus de 2 kg"}),
    ({"plafond": {"Centimes": 200}, "colis": [{"masse": {"Grammes": 500}}]}, 500, {"Refus": "Plafond dépassé"}),
]
INVALIDES = [
    '{"code":"A17","colis":[]}', '{"colis":[{"masse":{"Centimes":0}}]}',
    '{"colis":[{"masse":{"Grammes":0},"inconnu":"x"}]}',
    '{"colis":[{"masse":{}}]}', '{"colis":null}', '{"colis":[],"plafond":2}',
    '{"colis":[],"colis":[]}', '{"colis":[],"plafond":{"Centimes":2.1}}',
    '{"colis":[{"masse":{"Grammes":9223372036854775808}}]}',
    '{"colis":[{"masse":{"Grammes":25e1}}]}', '{"colis":[]}{}',
]


def essai(mode):
    with TemporaryDirectory(prefix="envois-") as td:
        dossier = Path(td)
        numero = port()
        url = f"http://127.0.0.1:{numero}"
        source = dossier/"principal.sialors"
        source.write_text(PROJET.read_text().replace(":9087", ":"+str(numero)))
        outil = ROOT/"bin"/mode
        if mode == "autonome":
            outil = dossier/"exemple"
            subprocess.run([ROOT/"bin/siac", "compiler", source, outil], cwd=dossier, check=True,
                           stdout=subprocess.DEVNULL)
            source.unlink()
            cmd = [outil]
        else:
            cmd = [outil, "lancer", source]
        cmd += ["--ecouter", url, "--base", "envois.db"]
        jeton = secrets.token_hex(32)
        env = {"PATH": "/sans-outils", "SIALORS_COMPTES": json.dumps([
            {"nom": "demo", "role": "gestion", "jeton": jeton}])}

        def appel(stat, corps=None, cle="essai", autorise=True):
            entetes = {"Authorization": "Bearer "+jeton} if autorise else {}
            if corps is not None:
                entetes.update({"Idempotency-Key": cle, "Content-Type": "application/json"})
                if not isinstance(corps, str):
                    corps = json.dumps(corps)
            req = urllib.request.Request(url + ("/_contrat" if corps is None else "/envois/A17"),
                                         data=None if corps is None else corps.encode(), headers=entetes)
            try:
                with urllib.request.urlopen(req, timeout=6) as r:
                    assert r.status == stat, (mode, stat, r.status)
                    return json.load(r)
            except urllib.error.HTTPError as e:
                assert e.code == stat, (mode, stat, e.code)

        srv = lancer(cmd, env, dossier)
        try:
            schema = appel(200)
            assert schema["openapi"] == "3.1.0"
            assert schema["info"]["version"] == json.loads((ROOT/"site/package.json").read_text())["version"]
            op = schema["paths"]["/envois/{code}"]["post"]
            assert op["security"] == [{"jeton": []}] and op["x-role"] == "gestion"
            assert op["requestBody"]["content"]["application/json"]["schema"]["required"] == ["colis"]
            assert len(schema["components"]["schemas"]["Nomme-Offre"]["oneOf"]) == 3
            appel(403, REQUETES[0][0], autorise=False)
            for v in INVALIDES:
                appel(400, v)
            with sqlite3.connect(dossier/"envois.db") as con:
                assert con.execute("SELECT count(*) FROM sa_requetes").fetchone()[0] == 0
            con.close()
            for j, (demande, poids, reponse) in enumerate(REQUETES):
                cle = "d"+str(j)
                attendu = {"code": "A17", "masse": {"Grammes": poids}, "offre": reponse}
                assert appel(200, demande, cle) == attendu
                assert appel(200, demande, cle) == attendu
            appel(409, REQUETES[1][0], "d0")
            with sqlite3.connect(dossier/"envois.db") as con:
                assert con.execute("SELECT count(*) FROM sa_requetes").fetchone()[0] == len(REQUETES)
            con.close()
        finally:
            arreter(srv)
        print(mode, "contrat, 5 réponses et reprises, 11 entrées invalides, rôle et conflit vérifiés.")
        return schema


def verifier(exporter=False):
    offres = [subprocess.check_output([ROOT/"bin"/n, "executer", OFFRES]) for n in ("sialors", "siac")]
    assert offres[0] == offres[1] and json.loads(offres[0]) == [
        {"Tarif": {"port.Centimes": 290}}, {"AVerifier": None}]
    schemas = [essai(n) for n in ("sialors", "siac", "autonome")]
    assert schemas[0] == schemas[1] == schemas[2]
    if exporter:
        CONTRAT.write_text(json.dumps(schemas[0], indent=2, ensure_ascii=False, sort_keys=True)+"\n")
        REPONSE.write_bytes(offres[0])
    assert json.loads(CONTRAT.read_text()) == schemas[0]
    assert REPONSE.read_bytes() == offres[0]


if __name__ == "__main__":
    verifier(sys.argv[1:] == ["--exporter"])
