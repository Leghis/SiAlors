"""Réseau privé jetable pour le banc. Toutes les données sont fictives."""
from contextlib import contextmanager
import http.client
import json
import os
from pathlib import Path
import secrets
import socket
import ssl
import subprocess
import time
from urllib.parse import urlencode

RACINE = Path(__file__).resolve().parents[2]
HOTES = ("atlas", "orion")
BASE = "relais_essai"
BOUCLE = "127.0.0.1"
IP_BASE = "10.0.2.55"
IP_DEST = "10.0.2.56"
IP_HOTES = {"atlas": "10.0.2.15", "orion": "10.0.2.16"}


def port_libre():
    with socket.socket() as s:
        s.bind((BOUCLE, 0))
        return s.getsockname()[1]


def exiger(condition, erreur):
    if not condition:
        raise AssertionError(erreur)


def attendre(test, limite=15, pause=.035, message="délai de vérification dépassé"):
    fin = time.monotonic() + limite
    while True:
        reponse = test()
        if reponse:
            return reponse
        if time.monotonic() >= fin:
            raise TimeoutError(message)
        time.sleep(pause)


def executer(*cmd, env=None, succes=True, entree=None):
    r = subprocess.run(cmd, capture_output=True, input=entree, env=env, timeout=45, text=True)
    if (r.returncode == 0) != succes:
        # Ne pas imprimer les variables d’environnement ni les corps HTTP.
        raise RuntimeError(f"{Path(cmd[0]).name} · code {r.returncode} inattendu · {r.stderr[:360]}")
    return r.stdout.strip()


def certificats(d):
    # Autorités éphémères séparées pour les serveurs et les appelants HTTP.
    def openssl(*args):
        executer("openssl", *args)

    options = ["-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:P-256", "-nodes"]
    for nom in ("serveurs", "clients"):
        openssl("req", "-x509", *options, "-days", "1", "-subj", f"/CN=Essai-{nom}",
                "-addext", "basicConstraints=critical,CA:TRUE", "-addext", "keyUsage=critical,keyCertSign,cRLSign",
                "-keyout", d/f"{nom}.key", "-out", d/f"{nom}.crt")

    def emettre(nom, usages, adresses, ca="serveurs"):
        openssl("req", "-new", *options, "-subj", f"/CN={nom}", "-keyout", d/f"{nom}.key", "-out", d/f"{nom}.csr")
        (d/"extensions").write_text("basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\n"
                                    f"extendedKeyUsage={usages}\nsubjectAltName=DNS:{nom}{adresses}\n")
        openssl("x509", "-req", "-days", "1", "-CA", d/f"{ca}.crt", "-CAkey", d/f"{ca}.key",
                "-CAcreateserial", "-in", d/f"{nom}.csr", "-extfile", d/"extensions", "-out", d/f"{nom}.crt")
        (d/f"{nom}.key").chmod(0o600)

    for hote in HOTES:
        emettre(hote, "serverAuth,clientAuth", f",IP:{IP_HOTES[hote]},IP:{BOUCLE}")
    emettre("postgres", "serverAuth", f",IP:{IP_BASE},IP:{BOUCLE}")
    emettre("destinataire", "serverAuth", f",IP:{IP_DEST},IP:{BOUCLE}")
    emettre("intendant", "clientAuth", "")
    emettre("lecteur", "clientAuth", "", "clients")


def dsn(d, nom, port, ip=BOUCLE):
    opts = {"sslmode": "verify-full", "sslrootcert": d/"serveurs.crt",
            "sslcert": d/f"{nom}.crt", "sslkey": d/f"{nom}.key"}
    return f"postgres://{nom}@{ip}:{port}/{BASE}?{urlencode(opts)}"


def environnement_service(d, nom, port, ip=BOUCLE):
    return {"BASE_PRIVEE": dsn(d, nom, port, ip), "SIALORS_CERTIFICAT": str(d/f"{nom}.crt"),
            "SIALORS_CLE_TLS": str(d/f"{nom}.key"), "SIALORS_AUTORITE": str(d/"serveurs.crt"),
            "SIALORS_AUTORITE_CLIENTS": str(d/"clients.crt")}


def propre():
    return {k: v for k, v in os.environ.items() if not k.startswith(("PG", "SIALORS_", "BASE_PRIVEE"))}


class Installation:
    def __init__(self, d, cli, projet):
        self.d, self.cli, self.projet = d, cli.resolve(), projet
        self.port = port_libre()
        self.env = propre()
        self.env.update(PGHOST=str(d), PGPORT=str(self.port), PGUSER="localtest", PGDATABASE=BASE)
        self.comptes = [dict(nom=nom, role="gestion", jeton=secrets.token_urlsafe(36))
                        for nom in ("titulaire_a", "titulaire_b")]

    def sql(self, requete, base=BASE):
        return executer("psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-d", base,
                        env=self.env, entree=requete)

    def admin(self, *args, comptes=None, succes=True, user="intendant", autre=None):
        env = {**propre(), "BASE_PRIVEE": dsn(self.d, user, self.port)}
        if comptes is not None:
            env["SIALORS_COMPTES"] = json.dumps(comptes)
        sortie = executer(self.cli, "administrer", autre or self.projet, *map(str, args), "--base", "BASE_PRIVEE",
                          env=env, succes=succes)
        return json.loads(sortie) if succes else None

    def etat(self):
        return {f["file"]: f for f in self.admin("etat")}

    @contextmanager
    def interruption(self):
        data = self.d/"pg"
        executer("pg_ctl", "-D", data, "-m", "fast", "-w", "stop", env=self.env)
        try:
            yield
        finally:
            executer("pg_ctl", "-D", data, "-l", self.d/"postgres.log", "-w", "start", env=self.env)

    @contextmanager
    def base(self):
        d, data = self.d, self.d/"pg"
        executer("initdb", "-U", "localtest", "-D", data, "-E", "UTF8", "--no-locale",
                 "--auth-local=trust", "--auth-host=reject", env=self.env)
        # Le socket local se trouve dans le répertoire privé 0700 du banc.
        (data/"pg_hba.conf").write_text(
            "local all localtest trust\n"
            f"hostssl {BASE} intendant,atlas,orion 127.0.0.1/32 cert\n"
            "host all all 0.0.0.0/0 reject\n")
        (data/"postgresql.auto.conf").write_text(
            f"unix_socket_directories = '{d}'\nlisten_addresses = '{BOUCLE}'\nport = {self.port}\n"
            f"ssl = on\nssl_min_protocol_version = 'TLSv1.3'\nssl_ca_file = '{d}/serveurs.crt'\n"
            f"ssl_cert_file = '{d}/postgres.crt'\nssl_key_file = '{d}/postgres.key'\n"
            "log_min_error_statement = panic\nlog_parameter_max_length_on_error = 0\n"
            "log_parameter_max_length = 0\nlog_statement = 'none'\nlog_error_verbosity = terse\n")
        executer("pg_ctl", "-D", data, "-l", d/"postgres.log", "-w", "start", env=self.env)
        try:
            self.sql(f"""
                CREATE ROLE intendant LOGIN;
                CREATE ROLE atlas LOGIN;
                CREATE ROLE orion LOGIN;
                CREATE DATABASE {BASE} OWNER intendant;
                REVOKE ALL ON DATABASE {BASE} FROM PUBLIC;
                GRANT CONNECT ON DATABASE {BASE} TO atlas,orion;
            """, "postgres")
            self.sql("REVOKE CREATE ON SCHEMA public FROM PUBLIC;")
            yield self
        finally:
            executer("pg_ctl", "-D", data, "-m", "fast", "-w", "stop", env=self.env)


def client_tls(d, identite="lecteur"):
    c = ssl.create_default_context(cafile=str(d/"serveurs.crt"))
    c.minimum_version = ssl.TLSVersion.TLSv1_3
    if identite:
        c.load_cert_chain(d/f"{identite}.crt", d/f"{identite}.key")
    return c


class Connexion(http.client.HTTPSConnection):
    """Contacter un port privé local en vérifiant le nom du véritable serveur."""
    def __init__(self, nom, ip, port, contexte, port_interne=9443):
        super().__init__(nom, port, context=contexte, timeout=12)
        self.adresse = f"{ip}:{port_interne}"

    def connect(self):
        brut = socket.create_connection((BOUCLE, self.port), self.timeout)
        try:
            self.sock = self._context.wrap_socket(brut, server_hostname=self.host)
        except BaseException:
            brut.close()
            raise

    def emettre(self, route, compte=None, cle=None, objet=None, hote=None):
        entetes = {"Host": hote or self.adresse}
        if compte:
            entetes["Authorization"] = "Bearer " + compte["jeton"]
        if cle:
            entetes["Idempotency-Key"] = cle
        corps = None
        if objet is not None:
            corps = objet if isinstance(objet, bytes) else json.dumps(objet, ensure_ascii=False).encode()
            entetes["Content-Type"] = "application/json"
        self.request("POST" if corps else "GET", route, corps, entetes)

    def obtenir(self, route, compte=None, cle=None, objet=None, statut=200, hote=None):
        self.emettre(route, compte, cle, objet, hote)
        rep = self.getresponse()
        octets = rep.read()
        self.octets, self.identifiant = octets, rep.getheader("X-Request-Id")
        exiger(rep.status == statut, f"{route.split('/')[1]} · HTTP {rep.status}, attendu {statut}")
        exiger(rep.getheader("X-SiAlors-Hote") == self.host, "hôte inattendu")
        if statut != 200:
            return None
        v = json.loads(octets)
        if cle:
            ref = rep.getheader("X-SiAlors-Suivi")
            exiger(bool(ref) and ref != cle, "référence opaque manquante")
            if isinstance(v, dict):
                exiger(ref == v["suivi"], "en-tête différent du reçu")
        return v
