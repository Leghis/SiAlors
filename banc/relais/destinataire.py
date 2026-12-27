"""Récepteur de test, avec et sans déduplication. Aucun journal de requêtes."""
import http.server
import json
import socket
import sqlite3
import ssl
import threading
from contextlib import contextmanager

from prive import BOUCLE, HOTES, exiger


class Requete(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def setup(self):
        self.request.settimeout(12)
        self.request = self.server.tls.wrap_socket(self.request, server_side=True)
        super().setup()

    def log_message(self, *args):
        pass

    def do_POST(self):
        c = self.request.getpeercert()
        nom = dict(c["subjectAltName"])["DNS"]
        exiger(nom in HOTES and self.request.version() == "TLSv1.3", "identité sortante")
        exiger(self.headers.get("Authorization") is None, "jeton transmis au destinataire")
        n = int(self.headers["Content-Length"])
        exiger(0 < n <= 65536, "corps hors limites")
        avis = json.loads(self.rfile.read(n))
        resultat = self.server.recevoir(self.path, self.headers.get("Idempotency-Key"), nom, avis)
        if resultat == "coupure":
            self.close_connection = True
            return
        if resultat == "tronquer":
            self.send_response(200)
            self.send_header("Content-Length", "64")
            self.end_headers()
            self.wfile.write(b"partiel")
            self.close_connection = True
            return
        self.send_response({"rediriger": 307, "differe": 202}.get(resultat, 204))
        if resultat == "differe":
            self.send_header("Content-Length", "0")
        if resultat == "rediriger":
            self.send_header("Location", "/interdit")
            self.send_header("Content-Length", "0")
        if self.server.courtes:
            self.send_header("Connection", "close")
        self.end_headers()


class Destinataire(http.server.ThreadingHTTPServer):
    request_queue_size = 128

    def __init__(self, d, courtes=False):
        self.courtes = courtes
        self.tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        self.tls.minimum_version = ssl.TLSVersion.TLSv1_3
        self.tls.load_cert_chain(d/"destinataire.crt", d/"destinataire.key")
        self.tls.load_verify_locations(d/"serveurs.crt")
        self.tls.verify_mode = ssl.CERT_REQUIRED
        self.verrou = threading.Lock()
        self.erreurs = 0
        self.appels = {}
        self.lots_vus = set()
        self.barrieres = {lot: (threading.Event(), threading.Event()) for lot in ("perte", "retard", "sansgarantie")}
        self.db = sqlite3.connect(d/"effets.db", check_same_thread=False, timeout=8)
        # Le récepteur conserve sa propre preuve, indépendante de PostgreSQL.
        self.db.executescript("""
            PRAGMA journal_mode=WAL;
            PRAGMA synchronous=FULL;
            CREATE TABLE effets(cle TEXT, suivi TEXT, lot TEXT, suite TEXT, voie TEXT);
            CREATE UNIQUE INDEX dedup ON effets(cle) WHERE voie IN ('/archives','/bulletins');
            CREATE INDEX recu ON effets(suivi);
        """)
        super().__init__((BOUCLE, 0), Requete)
        self.port = self.server_port
        self.thread = threading.Thread(target=self.serve_forever, daemon=True)

    def __enter__(self):
        self.thread.start()
        return self

    def __exit__(self, *_):
        for _, libere in self.barrieres.values():
            libere.set()
        self.shutdown()
        self.server_close()
        self.db.close()

    def handle_error(self, request, client_address):
        self.erreurs += 1

    def recevoir(self, voie, cle, nom, avis):
        exiger(voie in ("/archives", "/bordereaux", "/bulletins"), "adresse non déclarée")
        suivi = avis["suivi"]
        exiger(cle == f"{voie[1:]}-{suivi}-1", "clé externe inattendue")
        if voie == "/bulletins":
            lot, suite = avis["station"], avis["code"]
            exiger(set(avis) == {"code", "suivi", "station", "pluie"}, "bulletin trop détaillé")
        else:
            lot, suite = avis["lot"], avis["suite"]
            exiger(set(avis) == {"suivi", "lot", "suite"}, "données privées transmises")
        with self.verrou:
            appels = self.appels.setdefault(suivi, [])
            appels.append((nom, cle))
            premier = lot not in self.lots_vus
            self.lots_vus.add(lot)
            if premier and lot == "differe":
                return "differe"
            if premier and lot == "absent":
                return "coupure"
            if premier and lot == "redirection":
                return "rediriger"
            with self.db:
                # Sans garantie, chaque appel produit vraiment un effet.
                if voie == "/bordereaux":
                    self.db.execute("INSERT INTO effets VALUES(?,?,?,?,?)", (cle, suivi, lot, suite, voie))
                else:
                    self.db.execute("INSERT OR IGNORE INTO effets VALUES(?,?,?,?,?)", (cle, suivi, lot, suite, voie))
                    ancien = self.db.execute("SELECT suivi,lot,suite,voie FROM effets WHERE cle=?", (cle,)).fetchone()
                    exiger(ancien == (suivi, lot, suite, voie), "clé réutilisée avec un autre contenu")
        if premier and lot == "incomplet":
            return "tronquer"
        if premier and lot in self.barrieres:
            recu, libere = self.barrieres[lot]
            recu.set()
            exiger(libere.wait(30), "le client n'a pas terminé sa simulation de coupure")
        if premier and lot in ("doute", "retrait", "reessai"):
            return "coupure"
        return "ok"

    def nombre(self, suivi):
        with self.verrou:
            return self.db.execute("SELECT count(*) FROM effets WHERE suivi=?", (suivi,)).fetchone()[0]

    def lignes(self):
        with self.verrou:
            return self.db.execute("SELECT suivi,lot,suite,voie FROM effets ORDER BY rowid").fetchall()


@contextmanager
def coupure(invite):
    """Interrompre la réponse chiffrée après la requête, avant sa lecture."""
    entree = socket.socket()
    entree.bind((BOUCLE, 0))
    entree.listen(1)
    filtre, perdu, fin = threading.Event(), threading.Event(), threading.Event()
    c = invite.connexion(port=entree.getsockname()[1])
    sorties = []

    def passer(src, dst, retour):
        try:
            while not fin.is_set() and (bloc := src.recv(65536)):
                if retour and filtre.is_set():
                    perdu.set()
                else:
                    dst.sendall(bloc)
        except OSError:
            pass

    def lien():
        aval, _ = entree.accept()
        amont = socket.create_connection((BOUCLE, invite.port), 12)
        sorties.extend([aval, amont])
        retour = threading.Thread(target=passer, args=(amont, aval, True), daemon=True)
        retour.start()
        passer(aval, amont, False)
        retour.join(5)

    tunnel = threading.Thread(target=lien, daemon=True)
    tunnel.start()
    try:
        exiger(c.obtenir("/_statut")["pret"], "transport indisponible")
        filtre.set()
        yield c, perdu
    finally:
        fin.set()
        for canal in sorties:
            try:
                canal.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            canal.close()
        entree.close()
        tunnel.join(6)
        exiger(not tunnel.is_alive(), "transport non arrêté")
