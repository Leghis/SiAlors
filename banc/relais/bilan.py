"""Reconstituer le bilan de la tâche 5 à partir des relevés publics, sans réseau."""
from argparse import ArgumentParser
from decimal import Decimal, ROUND_HALF_UP
import json
from pathlib import Path
from statistics import median
import sys

RACINE = Path(__file__).resolve().parents[2]
MESURES = RACINE / "docs/mesures"
sys.path.insert(0, str(RACINE/"banc"))
from rapport_edition import Rapport

VERSION = "2.0.0-dev.8"
LANGAGES = ["SiAlors", "Go", "JavaScript", "Python"]
SITE = "https://sialors.ayinamaerik.workers.dev"
LIENS = (
    f"[Atelier]({SITE}/formation?projet=relais) · [Cours]({SITE}/formation#etape-43) · "
    f"[Résultats]({SITE}/comparer?mesures=performances#relais) · [Service et client](../projets/services/relais/README.md) · "
    "[Architecture](architecture-2.0-dev.8.md) · [Banc à deux hôtes](../banc/relais/README.md) · "
    "[Campagnes](../banc/README.md) · [Relevés](mesures/) · [Essais intermédiaires](mesures/dev.8-pilote/README.md) · "
    "[Publication](publication-site-2.0-dev.8.md) · [Inventaire](mesures/distribution-v2.json)"
)


def num(v, n=1):
    # Même arrondi que le comparateur (Intl.NumberFormat en français).
    # La médiane entre deux débits entiers peut tomber sur un demi exact.
    valeur = Decimal(str(v)).quantize(Decimal(1).scaleb(-n), rounding=ROUND_HALF_UP)
    return f"{valeur:,.{n}f}".replace(",", " ").replace(".", ",")


def lire(nom, serie=""):
    return json.loads((MESURES/serie/(nom+"-v2.json")).read_bytes())


def deux(nom):
    return [lire(nom), lire(nom, "dev.8-confirmation")]


def service(fixe):
    racine = Path("dev.8-fixe" if fixe else ".")
    resultats = []
    for nom, sous in [("sialors", ""), ("siac", "dev.8-confirmation"), ("Courtes", "dev.8-controle")]:
        d = lire("relais", racine/sous)
        assert d["charge"]["clientFixe"] is fixe
        assert d["charge"]["changementsHote"] == (0 if fixe else 9990)
        assert d["version"] == "SiAlors "+VERSION+(" · SIA2" if nom == "siac" else "")
        assert d["profil"]["liaisonsCourtes"] == (nom == "Courtes")
        c = d["controles"]
        for cle in ("depots", "recusIdentiques", "lignesPrivees", "accesCroisesRefuses",
                    "suivis", "conflits", "effetsDistants", "effetsLocaux"):
            assert c[cle] == 10000
        assert c["file"]["livres"] == 10000 and c["tentatives"] == 10002
        assert d["confidentialite"]["occurrences"] == c["file"]["utilises"] == 0
        resultats.append((nom, d))
    return resultats


def ecart(x, y):
    valeur = (x/y-1)*100
    return ("+" if valeur > 0 else "")+num(valeur, 2)+" %"


def ms(ns):
    return num(ns/1e6, 3)


def source(r, s):
    r.texte("Sources · "+s, "source")


def service_et_reprise(r, rotation, fixes):
    d = rotation[0][1]
    panne, tardive = d["panne"], d["reponseTardive"]
    r.page("Bilan de la tâche 5", "Le reçu existe. La réponse se perd.",
           "Atlas a enregistré une demande. La connexion tombe avant la réponse. Orion retrouve le reçu. Le client peut alors vérifier séparément si le destinataire a reçu le message.")
    r.reperes([
        ("10 000", "reçus sur 10 000 retrouvés à l’identique à chaque passage"),
        (num(panne["recuApresArretMs"])+" ms", "pour relire le reçu avec sialors, Orion démarré à froid"),
        ("1 seul effet", "pour deux envois au récepteur qui reconnaît la clé"),
    ])
    r.texte("Le profil partagé de la dev.8 fonctionne sur deux hôtes privés et une base PostgreSQL. Le site propose de le découvrir avec une station météo. La charge du banc reprend un même lot de demandes de retour fictives.")
    r.texte("Six séries et deux répétitions permettent de contrôler la reprise. Les deux machines virtuelles dépendent du même ordinateur et de la même base. Une panne de la base empêche un nouveau dépôt. Un destinataire tiers conserve ses propres règles de confirmation.")

    r.page("Le service", "Une seule écriture pour le Col.",
           "Au relevé du jour, le pluviomètre indique 6,25 mm. La station attribue le code S17 et conserve sa clé de dépôt avec la mesure avant de contacter Atlas.")
    r.code('{"code":"S17","station":"Col","pluie":6.25}', "json")
    texte = (RACINE/"projets/services/relais/principal.sialors").read_text()
    bloc = texte[texte.index("action enregistrer"):texte.index("action consulter")].strip()
    r.code(bloc)
    r.corps.append("""<svg viewBox="0 0 664 164" style="display:block;margin-top:0.85em" width="100%" role="img" aria-label="La station contacte Atlas ou Orion. Chaque hôte accède à la base et au récepteur.">
      <rect width="664" height="164" rx="10" fill="#0e362d"/>
      <g fill="none" stroke="#97e5c6" stroke-width="2">
        <path d="M87 73H127Q140 73 140 60V48Q140 38 152 38H192 M140 65V111Q140 124 154 124H192"/>
        <path d="M303 38H351Q366 38 366 51V113Q366 124 351 124H303 M366 80H416"/>
        <path d="M303 26H587V53 M303 136H587V100" stroke-dasharray="5 6"/>
        <path d="M47 68H84L72 88V106H59V88Z M47 111H84 M66 107V110 M54 50l-5 9 M68 50l-5 9 M82 50l-5 9"/>
        <rect x="192" y="14" width="111" height="46" rx="7"/><rect x="192" y="102" width="111" height="46" rx="7"/>
        <ellipse cx="446" cy="57" rx="29" ry="9"/><path d="M417 57V92C417 106 475 106 475 92V57 M417 74C417 88 475 88 475 74"/>
        <path d="M561 87V78A26 26 0 0 1 613 78V87H561 M550 87H624M580 87V73H594V87M550 96H624"/>
      </g>
      <g fill="#f8f8ef" style="font:600 16px DM,sans-serif" text-anchor="middle">
        <text x="66" y="137">Station</text><text x="248" y="43">Atlas</text><text x="248" y="131">Orion</text>
        <text x="446" y="124">PostgreSQL</text><text x="587" y="119">Récepteur</text>
      </g>
      <circle cx="140" cy="72" r="5" fill="#ff9361"/><circle cx="365" cy="80" r="5" fill="#ff9361"/>
    </svg>""")
    r.inter("Si la file est pleine")
    r.texte("L’action demande d’écrire une mesure et d’ajouter un bulletin dans la même transaction. Si la seconde écriture échoue, la première est annulée. La station peut réessayer avec sa clé initiale.")
    r.inter("Si seule la réponse manque")
    r.texte("La clé, le titulaire et la route permettent de retrouver le dépôt. Les valeurs décodées doivent être identiques. Avec la même clé et une autre mesure, le service renvoie un conflit HTTP 409. La référence opaque du reçu ouvre le suivi du bulletin.")
    r.texte("Un jour sec vaut zéro. Un millionième s’écrit 0.000001. Le client Node.js 24 écrit le nombre sans exposant, puis lit les chiffres du reçu pour vérifier la mesure en millionièmes entiers.")
    source(r, "projets/services/relais · principal.sialors, client.mjs et README.md.")

    r.page("La coupure", "Ce qu’Orion récupère.",
           "Le banc intercepte la réponse chiffrée d’Atlas. La base a déjà enregistré le reçu. Le récepteur a inscrit l’effet. Atlas s’arrête et sa réponse ne parvient jamais au client.")
    r.tableau(["Après le dépôt", "Hôte", "Génération", "Événement"], [
        [num(p["apresMs"], 0)+" ms", p["hote"].capitalize(), p["generation"], p["evenement"]]
        for p in panne["etapes"]
    ])
    r.texte("La première horloge est celle de PostgreSQL. Le bail dure 15 secondes par défaut. Le banc le réduit à 1 500 ms. Après son expiration, Orion réserve le travail avec une nouvelle génération. L’identifiant du dépôt et la clé distante restent stables.")
    r.inter("Ce que le client a attendu")
    r.tableau(["Série", "Orion prêt", "Reçu retrouvé", "Livraison observée"], [
        [nom, *[num(v["panne"][cle])+" ms" for cle in ("autreHotePretMs", "recuApresArretMs", "livraisonObserveeApresArretMs")]]
        for nom, v in rotation
    ])
    r.texte("Ce second chronomètre démarre à la commande d’arrêt d’Atlas. Il inclut le démarrage à froid d’Orion. Chaque ligne correspond à une panne. « Courtes » emploie sialors avec fermeture des connexions par le destinataire.")
    source(r, "relais-v2.json · campagne, confirmation et contrôle avec alternance.")

    r.page("Les identités", "Retirer un accès en cours.",
           "Un compte possède un accord et un message reste en attente. L’exploitant retire le compte pendant que ses deux connexions HTTPS sont encore ouvertes.")
    r.tableau(["Essai", "Résultat observé"], [
        ["Relire le reçu sur Atlas ou Orion", "403 sur chaque hôte"],
        ["Demander le suivi sur les deux connexions", "403 sur chaque hôte"],
        ["Lancer l’action sur les deux hôtes", "403 sur chaque hôte"],
        ["Utiliser l’accord après restitution du rôle", "409, accord périmé"],
        ["Débloquer la file après le retrait", "Envoi ancien suspendu"],
        ["Utiliser un nouvel accord avec deux clés", "Un succès, un conflit"],
    ])
    r.inter("La révision des droits")
    r.texte("La nouvelle liste des comptes change la révision, même si son contenu revient à l’état initial. Le programme conserve version_droits() avec l’accord. À l’exécution, il contrôle la révision, le rôle avec habilite et le fait que l’accord n’a pas encore servi.")
    r.texte("Le lecteur autorisé peut retrouver un ancien reçu. Ce reçu décrit une opération déjà faite. La révision empêche un nouveau départ. Une livraison engagée avant le retrait peut encore aboutir.")
    r.inter("Ce que voit un autre titulaire")
    r.texte("Les deux titulaires réemploient les mêmes codes et clés. Un suivi emprunté et un suivi inexistant donnent la même réponse 404. Deux rôles PostgreSQL distincts identifient les machines. L’exploitant dispose d’un troisième rôle.")
    source(r, "banc/relais/service/principal.sialors · horsSerie.droits et contrôles croisés.")

    r.page("La concurrence", "Une réponse arrive trop tard.",
           "Deux requêtes simultanées présentent les mêmes données et la même clé à deux hôtes. Les références HTTP diffèrent. Les octets des reçus concordent.")
    r.tableau(["Après le dépôt", "Hôte", "Génération", "Événement"], [
        [num(p["apresMs"], 0)+" ms", p["hote"].capitalize(), p["generation"], p["evenement"]]
        for p in tardive["etapes"]
    ])
    r.texte("Le destinataire retient la première réponse. L’autre hôte termine la deuxième tentative. La réponse initiale arrive ensuite. Le service conserve la date de fin validée et libère une seule place.")
    r.inter("Comment le service tranche")
    r.texte("Une contrainte unique départage les dépôts concurrents. Les consommateurs réservent les messages disponibles sans attendre une ligne déjà verrouillée. Au départ et à la validation, l’heure de la base, le rôle de l’hôte et la génération courante déterminent si le travail reste valide.")
    r.texte("L’essai SQL vérifie aussi l’instant exact où le bail expire, le refus d’un deuxième départ, la file pleine et deux messages sur une seule demande. Un incident bloque le rang suivant du même groupe. L’autre titulaire avance.")
    source(r, "services/relais_file.go · services/relais_test.go · reponseTardive.")

    r.page("L’exploitation", "Quand la preuve manque.",
           "Le récepteur sans déduplication peut compter deux fois un envoi répété. Après une coupure, une réponse incomplète ou un simple 202, l’exploitant doit vérifier le registre distant.")
    r.code("siac administrer station etat --base BASE_PRIVEE\nsiac administrer station incidents --base BASE_PRIVEE", "sh")
    r.texte("Le premier relevé donne les volumes, l’âge du plus ancien message, les baux expirés et le P99. Le second indique le suivi, le rang, la génération et la clé distante. Le dernier numéro de la page permet de continuer après 100 éléments.")
    r.tableau(["Preuve", "Décision", "Conséquence"], [
        ["Réception établie", "confirmer", "Clôture sans renvoi"],
        ["Absence établie", "reprendre", "Nouvel essai avec droits valides"],
        ["Absence et abandon", "classer", "Clôture sans renvoi"],
        ["Doute persistant", "Attendre", "Groupe bloqué, place réservée"],
    ])
    r.inter("Avant de reprendre ou de classer")
    r.texte("Établir que le premier envoi ne peut plus aboutir. Remplacer SUIVI, RANG et GENERATION par les valeurs de l’incident. Dans la commande ci-dessous, le destinataire a prouvé la réception.")
    r.code("siac administrer station confirmer SUIVI RANG GENERATION recu \\\n  --base BASE_PRIVEE", "sh")
    r.texte("Une décision rejouée sur une génération périmée est refusée. Le service vérifie l’état de la file. La véracité de la preuve distante reste sous la responsabilité de l’exploitant.")
    source(r, "services/relais_suivi.go · horsSerie.panneSansDeduplication et etatBloque.")

    def table(lot):
        r.tableau(["Série", "Dépôts/s", "P50 en ms", "P99 en ms", "Livraisons/s", "P99 en s"], [
            [nom, *[num(v["charge"][k], 2) for k in ("depotsParSeconde", "p50Ms", "p99Ms", "livraisonsParSeconde")],
             num(v["controles"]["file"]["p99LivraisonMs"]/1000, 3)] for nom, v in lot
        ], dense=True)

    r.page("Les délais", "Le reçu précède la livraison.",
           "Huit clients alternent entre les deux hôtes après chaque réponse. Ils changent d’hôte 9 990 fois pendant les 9 998 dépôts chronométrés. Les deux demandes soumises aux pannes ont été traitées avant ce lot.")
    r.inter("Dépôts en millisecondes, livraison en secondes")
    table(rotation)
    r.texte("Le P99 de dépôt est le temps au bout duquel le client a obtenu au moins 99 % des réponses du lot. Le P99 de livraison inclut l’attente du message et les pannes sur les 10 000 dépôts. Les deux mesures ne portent pas sur les mêmes opérations.")
    r.graphique([(nom,v["charge"]["p50Ms"]*1e6,v["charge"]["p99Ms"]*1e6) for nom,v in rotation],
                 "Délais du dépôt en millisecondes", "Dépôt médian en ms", "P99 du dépôt en ms", format_nombre=num)
    r.inter("Répartition du travail")
    r.tableau(["Série", "Dépôts Atlas", "Dépôts Orion", "Livrés Atlas", "Livrés Orion"], [
        [nom, *[num(v["controles"][cle][h], 0) for cle in ("depotsParHote","livraisonsParHote") for h in ("atlas","orion")]]
        for nom, v in rotation
    ], dense=True)
    r.texte("Les 10 002 tentatives produisent 10 000 effets. Le contrôle vérifie l’ordre des 514 groupes, chaque ligne privée, chaque conflit et chaque suivi.")
    r.texte("La base est interrogée toutes les 150 ms jusqu’à ce que la file soit vide. Les trois séries utilisent TLS 1.3 mutuel.")
    source(r, "relais-v2.json · charge, controles et profil. Courtes désigne les connexions courtes.")

    r.page("Le contrôle", "Garder le même hôte.",
           "Quatre clients déposent sur Atlas et quatre sur Orion. Chacun conserve sa machine pendant la charge. Comme dans l’essai précédent, l’autre machine restitue les 10 000 reçus à l’octet près.")
    table(fixes)
    r.texte("Les deux premières colonnes de temps décrivent le dépôt. La dernière mesure la livraison. Les essais sont successifs. Le même ordinateur assure la virtualisation, PostgreSQL, les clients et le registre SQLite du destinataire.")
    r.inter("Ce que coûte une connexion")
    r.texte("La série Courtes utilise le même exécutable que sialors. Le récepteur ferme chaque connexion après sa réponse. Dans les deux profils, la réutilisation est associée à davantage de livraisons par seconde. Un destinataire incapable de dédupliquer conserve une connexion courte.")
    r.texte("Le banc a d’abord essayé des connexions courtes, puis persistantes. Le P99 du dépôt a alors augmenté sur un essai, malgré une baisse du P99 de livraison. Les réservations ont ensuite été regroupées pour réduire les échanges SQL. Les neuf relevés de mise au point restent consultables.")
    r.inter("Répéter siac en ordre inverse")
    for mode, lot, libelle in (("fixe", fixes, "Hôte fixe"),("alternance", rotation, "Alternance")):
        premier = lot[1][1]
        bis = lire("relais", "dev.8-repetition/"+mode)
        assert bis["profil"]["moteurLinux"] == premier["profil"]["moteurLinux"]
        r.texte(libelle+" · P99 de dépôt "+num(premier["charge"]["p99Ms"],2)+" puis "+num(bis["charge"]["p99Ms"],2)+
                " ms. Débit "+num(premier["charge"]["depotsParSeconde"],1)+" puis "+num(bis["charge"]["depotsParSeconde"],1)+" dépôts/s.")
    r.texte("Le pic initial ne s’est pas reproduit. Deux essais de siac ne suffisent pas à classer les lecteurs. La charge du Mac varie. Cette expérience ne couvre ni deux centres de données, ni une bascule du serveur PostgreSQL, ni la fiabilité d’un prestataire réel.")
    source(r, "dev.8-fixe, dev.8-repetition et dev.8-pilote/README.md.")

    r.page("L’atelier", "Faites tomber la liaison.",
           "Le parcours de formation fait d’abord calculer la décision au lecteur, puis montre ce que devient le bulletin. Les trois règles s’exécutent dans la page avec le moteur WebAssembly de cette édition.")
    r.tableau(["Exercice", "Changement à essayer", "Point à observer"], [
        ["43 · Dépôt", "Une clé connue, un autre contenu", "Le conflit protège la première mesure"],
        ["44 · Bail", "Passer de 1 499 à 1 500 ms", "La réservation expire à l’égalité"],
        ["45 · Envoi", "Corriger le chemin /bulletins", "La destination apparaît dans les droits"],
    ])
    r.inter("Deux issues pour le même message")
    r.texte("Dans la formation, choisir le projet du relevé à deux hôtes. Déposer sur Atlas, interrompre la réponse et lire sur Orion. Désactiver ensuite la reconnaissance des doublons. Examiner les deux issues selon le registre de l’observatoire.")
    r.texte("L’éditeur ouvre la ligne retenue, propose les noms dès la première lettre et garde les modifications pendant le passage d’un fichier à l’autre. Chaque règle peut être modifiée et téléchargée. Le quatrième fichier vérifie le service complet. « Relire les étapes » propose un suivi JSON du scénario, séparé des brouillons.")
    r.inter("Passer au terminal")
    r.code("siac creer station relais\nsiac tester station\nsiac permissions station", "sh")
    r.texte("Le dessin simule le réseau. L’exercice autonome Relais.html fonctionne sans connexion. Les essais privés utilisent le service réel et le client de la station avec cinq relevés fictifs.")
    source(r, "Formation · 45 étapes de programmation et 24 leçons de règles. Projet relais.")


def decisions(r):
    series = deux("decisions-relais")
    etiquettes = {"depot": "Dépôt", "reservation": "Réservation", "transmission": "Livraison"}
    r.page("Quatre langages", "Trois décisions, sans réseau.",
           "Les programmes examinent les mêmes 10 000 entrées par règle. Le contrôle compare le résultat et la ligne retenue sur chaque dossier hors du chronomètre, y compris les décisions de conserver l’état.")
    r.inter("Temps médian par lot en millisecondes")
    r.tableau(["Règle", *LANGAGES], [
        [libelle+" "+lettre, *[ms(d["cas"][nom]["stats"][langue]["p50"]) for langue in LANGAGES]]
        for nom, libelle in etiquettes.items() for lettre, d in zip("AB", series)
    ], dense=True)
    r.inter("Conserver est aussi une réponse")
    r.tableau(["Règle", "Conserver", "Autres décisions", "P99 SiAlors A", "P99 SiAlors B"], [
        [etiquettes[nom], num(n,0), num(10000-n,0), *[ms(d["cas"][nom]["stats"]["SiAlors"]["p99"])+" ms" for d in series]]
        for nom, ligne in zip(etiquettes, ["8", "10", "7"])
        for n in [series[0]["cas"][nom]["distribution"][ligne]]
    ], dense=True)
    r.texte("Chaque campagne varie l’ordre de passage huit fois. Trois passages d’échauffement précèdent quinze mesures par ordre, soit 120 temps par langage et par règle. Les entrées, les accès à la base et le réseau restent en dehors du calcul.")
    victoires = {langue: sum(min(c["stats"][l]["p50"] for l in LANGAGES) == c["stats"][langue]["p50"]
                              for d in series for c in d["cas"].values()) for langue in LANGAGES}
    r.texte("Nombre de médianes les plus courtes sur les six lots · "+
            ", ".join(f"{k} {n}" for k,n in victoires.items())+". Un autre type de programme peut donner un autre classement.")
    source(r, "decisions-relais-v2.json · deux campagnes. Protocole dans banc/relais/decisions.py.")


def stockage(r):
    jeux = [(nom, lettre, lire(f, chemin)) for nom, f in (("Continu", "continu"), ("Rafales", "rafales"))
            for lettre, chemin in [("A",""), ("B","dev.8-confirmation"), ("C","dev.8-controle")]]
    def mesure(d, pilote, indicateur):
        return median(x[indicateur] for x in d["cas"][pilote])

    r.page("Les écritures locales", "Où le délai se dégrade.",
           "Le profil SQLite conserve un processus unique. Nous rejouons la dev.7 et la dev.8 sur le même poste. Le tableau conserve les résultats défavorables et le contrôle C.")
    r.tableau(["Profil", "Dev.7/s", "Dev.8/s", "Écart", "P99 dev.7", "P99 dev.8"], [
        [n+" "+l, num(a,0), num(b,0), ecart(b,a),
         *[ms(mesure(d, k, "p99Ns"))+" ms" for k in ("Dev7","Dev8")]]
        for n,l,d in jeux for a,b in [(mesure(d,"Dev7","debit"),mesure(d,"Dev8","debit"))]
    ], dense=True)
    r.texte("Chaque débit est la médiane de 24 passages en continu ou de 12 passages en rafales. Le délai est la médiane des P99 des mêmes passages. La dispersion des rafales reste importante.")
    r.inter("Le constat en continu")
    r.texte("Le P99 de la dev.8 augmente par rapport à la dev.7 dans les trois séries. Le débit baisse deux fois et remonte dans la seconde campagne. En rafales, le délai augmente lors des deux premières séries et baisse lors du contrôle.")
    r.graphique([("Rafales "+l, mesure(d,"Dev7","p99Ns"),mesure(d,"Dev8","p99Ns")) for n,l,d in jeux if n=="Rafales"],
                 "P99 des rafales en millisecondes","Dev.7 en ms","Dev.8 en ms", format_nombre=num)
    r.inter("Comparaison au témoin Go")
    for n in ("Continu","Rafales"):
        r.texte(n+" · écart de débit de SiAlors par rapport à Go dans l’ordre A, B et C · "+
                ", ".join(ecart(mesure(d,"Dev8","debit"),mesure(d,"GoMultiple","debit")) for profil, _, d in jeux if profil==n)+".")
    r.texte("Le témoin Go conserve la clé et le message. SiAlors écrit aussi l’état et le reçu. Les essais ne permettent pas d’attribuer tout l’écart au langage.")
    source(r, "continu-v2.json et rafales-v2.json · campagne, confirmation et contrôle.")


def donnees(r):
    r.page("Les données", "Restaurer et vérifier.",
           "Sur une copie de la dev.7, deux titulaires possèdent chacun un dossier. Après migration, 56 écritures ajoutent ou modifient des données. Les deux lecteurs contrôlent les lignes du service avant et après retour de schéma.")
    copies = deux("restauration")
    invites = deux("reprise-linux")
    autres = lire("reprises", "dev.8-controle")
    for essai in autres.values():
        copies.append(essai["restauration"])
        invites.append(essai["reprise-linux"])
    for lot in copies:
        assert len(lot) == 4 and all(c["origine"]=="2.0.0-dev.7" and c["version"]==VERSION and
                                    c["lignes"]["sa_requetes"]==60 and c["ecritures"]==56 for c in lot)
    def plage(valeurs):
        return ms(min(valeurs))+" à "+ms(max(valeurs))
    r.inter("Seize reprises jusqu’à la première lecture HTTP")
    r.tableau(["Pilote", "Outil", "Essai en ms", "Restauration en ms", "Retour en ms"], [
        [pilote, outil, *[plage([v[k] for lot in copies for v in lot if v["pilote"]==pilote and v["outil"]==outil])
                          for k in ("essaiNS", "restaurationNS", "retourNS")]]
        for pilote in ("SQLite", "PostgreSQL") for outil in ("sialors", "siac")
    ], dense=True)
    r.texte("Les quatre passages par couple vont de la restauration à la première réponse contrôlée. Les copies retrouvent 28 dossiers, 28 avis, 28 événements et 60 reçus. Les colonnes retirées restent séparées au retour. Ces essais concernent les bases du projet Échéances. Le mode partagé exige sa propre base neuve.")
    r.inter("Huit relectures SQLite sous Linux")
    r.texte("La copie est également relue hors réseau en mémoire sur ARM64 et x86-64. Les délais vont de "+
            plage([v["restaurationNS"] for g in invites for v in g])+" ms. Ils excluent le démarrage de l’invité et le transport HTTP.")
    r.inter("Lire après le 18 000e résultat")
    r.tableau(["Page de 50", "Sans index A", "Avec index A", "Sans index B", "Avec index B"], [
        [nom,*[ms(serie["pilotes"][nom]["mesures"]["profonde-"+mode]["p50"])
               for serie in deux("requetes") for mode in ("sans","avec")]] for nom in ("SQLite","PostgreSQL")
    ], dense=True)
    r.texte("Médianes en ms sur 60 lectures de 48 000 lignes. Le contrôle compare l’ordre des clés, les dates, les valeurs absentes et le montant au millionième.")
    source(r, "requetes, restauration et reprise-linux · deux campagnes et deux contrôles.")


def historiques(r):
    cas = lire("comparatif")["cas"]
    duel = lire("duel")["cas"]
    assert len(cas)==len(duel)==16
    assert all(x["dossiers"]==10000 for x in cas)
    r.page("Le corpus historique", "Seize situations différentes.",
           "Une même entrée passe par deux versions d’une règle. Le résultat inclut aussi les dossiers dont la décision reste identique. Chaque cellule indique le temps médian en millisecondes pour un lot de 10 000 dossiers.")
    r.tableau(["Lot",*LANGAGES], [[x["nom"],*[num(x["medianes"][k],3) for k in LANGAGES]] for x in cas],dense=True)
    r.texte("Le témoin spécialisé à quatre processeurs logiques donne une autre comparaison. SiAlors précède Go sur "+
            str(sum(x["stats"]["SiAlors4"]["p50"]<x["stats"]["Go4"]["p50"] for x in duel))+
            " des 16 médianes de cet essai. Les nombres du tableau proviennent du protocole à quatre langages.")
    source(r,"comparatif-v2.json et duel-v2.json · scripts/mesurer-v2.sh.")

    lots = deux("latences")
    noms = ["Capteurs","Commandes","Froid","Expéditions","Retards","Énergie","Attente","Stock","Équipes",
            "Report","Cartons","Thermostat","Palettes","Garantie","Franchise","Alerte","Tarifs","Plafond"]
    assert [c["id"] for c in lots[0]["cas"]]==[c["id"] for c in lots[1]["cas"]]==[
        "capteurs","commandes","froid","expeditions","retards","energie","attente","stock","equipes",
        "report","cartons","thermostat","palettes","garantie","franchise","alerte","tarifs","plafond"]
    lignes, lentes = [], []
    for i, nom in enumerate(noms):
        a,b = (x["cas"][i]["stats"] for x in lots)
        if all(d["Dev8"]["p99"]>d["Dev7"]["p99"] for d in (a,b)):
            lentes.append(nom)
        lignes.append([nom,*[num(d[k]["p99"]/1000,1) for d in (a,b) for k in ("Dev7","Dev8")]])
    r.page("Les fichiers", "Quand le P99 augmente.",
           "Chaque série ordonne 1 200 durées par situation. Le tableau indique le P99 en microsecondes, soit le rang 1 188. Une valeur élevée signale davantage d’attente sur les fichiers les plus lents.")
    r.tableau(["Fichier","Dev.7 A","Dev.8 A","Dev.7 B","Dev.8 B"],lignes,dense=True)
    r.texte("Le P99 augmente dans les deux séries pour "+str(len(lentes))+" des 18 situations. Les cas concernés sont "+
            ", ".join(lentes)+". La dispersion des temps empêche de conclure à partir d’une médiane isolée.")
    source(r,"latences-v2.json · données identiques sur les deux éditions, deux campagnes.")


def outils(r):
    tri = deux("destinations")
    ed = deux("editeurs")
    r.page("Les outils", "Du tri au diagnostic.",
           "Quatre lots de 10 000 colis éprouvent les destinations absentes, un afflux sur une ville et les tarifs. Les deux campagnes conservent les mêmes entrées et le même résultat attendu.")
    r.inter("Tri des colis, médianes en millisecondes")
    r.tableau(["Lot","Dev.7 A","Dev.8 A","Go A","Dev.7 B","Dev.8 B","Go B"],[
        [nom,*[ms(s["cas"][i]["stats"][k]["p50"]) for s in tri for k in ("Dev7","SiAlors","Go")]]
        for i,nom in enumerate(["Équilibré","Cinq absences","Pointe","Tarifs"])
    ], dense=True)
    r.texte("Les valeurs incluent le traitement du lot en mémoire. Une destination inconnue est une réponse à contrôler. Le nombre de résultats seuls ne permettrait pas de déceler une inversion entre deux colis.")
    r.inter("Éditeur siac, médianes en microsecondes")
    r.tableau(["Projet", "Erreur dev.7", "Erreur dev.8", "Correction dev.7", "Correction dev.8"], [
        [c["nom"]+" "+lettre,*[num(c["stats"][k][phase]["p50"]/1000) for phase in ("diagnostic","correction")
                                for k in ("siac-dev7","siac-dev8")]]
        for lettre,s in zip("AB",ed) for c in s["cas"]
    ],dense=True)
    r.texte("Le premier diagnostic du relais entre agents est plus lent dans les deux séries. Le test mesure la réponse à une modification et sa correction. Le calcul du rang des suggestions dans l’éditeur web suit un autre chemin.")
    r.texte("Les essais du site vérifient notamment la complétion dès la première lettre, les noms visibles, l’insertion, l’annulation et le rétablissement. Les actions de service ne proposent l’envoi dans une file que dans le contexte d’écriture prévu.")
    source(r, "destinations-v2.json, editeurs-v2.json · deux campagnes et tests des éditeurs.")

    r.page("La relecture", "Combien de décisions restent à vérifier ?",
           "Le corpus historique des modèles intégrés est rejoué sans modifier leur entraînement. Les deux lots comportent chacun 100 messages fictifs. Le profil prudent et le profil équilibré n’ont pas le même taux de relecture.")
    cl = lire("classement")
    r.tableau(["Lot", "Profil", "Justes", "Graves", "Autres erreurs", "À relire"], [
        ["Contrôle" if nom=="controle" else "Confirmation",vue,*[v[crit] for crit in ("justes","graves","autres","relectures")]]
        for nom in ("controle","confirmation") for k,vue in (("second","prudent"),("equilibre","équilibré"))
        for v in [cl[nom][k]["comptes"]["tous"]["supervision"]]
    ], dense=True)
    r.texte("Sur le second lot, trois erreurs graves subsistent dans le profil équilibré. Le profil prudent ne fait aucune erreur sur ce lot, mais demande de relire 94 messages. Ces résultats ne préjugent pas du comportement sur d’autres textes.")
    r.inter("Six mille séries chronologiques")
    g = lire("vigilance")["controle"]
    r.tableau(["Famille", "À relire", "Conservées", "Erreur moyenne", "Dernier point"], [
        [n,v["aRelireDev6"],v["sansAlerteDev6"]["n"],num(v["sansAlerteDev6"]["erreur"],2),num(v["sansAlerteDev6"]["dernier"],2)]
        for n,v in g["calculs"].items()
    ],dense=True)
    r.texte("Le calcul de l’erreur porte uniquement sur les séries sans alerte. La dernière colonne utilise le dernier relevé sur les mêmes séries. Les données synthétiques et la sélection des cas limitent la portée du résultat.")
    r.texte("Sur le corpus distinct de l’historique des prévisions, le dernier point fait mieux en cas de rupture. Conserver l’abstention et la relecture lorsque la situation change.")
    source(r, "classement, vigilance et previsions · les clés Dev6 identifient le protocole conservé.")


def controles(r, apercu):
    preuves = {} if apercu else lire("distribution")["validations"]
    r.page("Les vérifications", "Repartir d’une copie.",
           "La dev.8 a d’abord refusé la migration d’un dossier encore en attente dans la dev.7. La liste des versions reconnues s’arrêtait à la dev.6. La correction a été testée sur les 17 éditions de départ.")
    r.tableau(["Contrôle", "Résultat"], [
        ["Versions antérieures", "17 installations, interruption, migration et retour"],
        ["Ancien corpus", "123 résultats JSON identiques, 161 lignes simulées"],
        ["Galerie", "24 programmes et 24 variantes sur la version actuelle"],
        ["Représentations compilées", "89 programmes et 68 règles comparés"],
        ["Deux lecteurs", "45 exercices, 45 variantes et 4 contre-exemples"],
        ["Contrats", "5 contrats OpenAPI, dont la station sur deux hôtes"],
        ["Linux ARM64 et x86-64", "Trois générations identiques par architecture"],
    ], dense=True)
    r.texte("Les versions antérieures à certaines fonctions n’exécutent pas toute la galerie. Chaque refus attendu a été vérifié, de 15 programmes communs avec la 0.9.0 à 24 avec la dev.7.")
    r.inter("Incidents et limites")
    r.texte("Un démarrage x86-64 a échoué dans le noyau virtuel, avant l’exécution de SiAlors. Deux reprises isolées puis la qualification étendue à la station ont abouti. L’essai ne remplace pas une validation sur du matériel x86-64 indépendant.")
    r.texte("L’audit des dépendances et les essais avec détection de concurrence complètent les tests de panne. L’absence de témoin privé dans les trois journaux contrôlés par série ne garantit pas la configuration d’autres outils de journalisation.")
    if preuves:
        r.texte(f"Les {len(preuves['fuzz'])} cibles de test aléatoire cumulent {num(sum(preuves['fuzz'].values()),0)} exécutions. Aucun jeu fini ne démontre une absence générale de défaut.")
    source(r, "scripts/migration.py, compatibilite.py, qualification_linux.py et inventaire-v2.py.")

    r.page("La publication", "Retrouver la même édition.",
           "Le numéro du pied de page mène au journal, puis à l’atelier de la station. La référence en texte, la formation, les exemples et les relevés sont consultables indépendamment de l’éditeur.")
    if apercu:
        r.texte("Aperçu préparé avant la vérification publique.")
    else:
        p = preuves["publication"]
        assert p["version"] == VERSION and p["pourcentage"] == 100
        r.reperes([(num(p["fichiers"],0),"fichiers publics vérifiés"),("191","documents en GET et HEAD"),
                   ("13","éditeurs testés dès la première lettre")])
        r.texte("Worker SiAlors · publication "+str(p["numero"])+" à 100 %. La preuve du dépôt contient l’identifiant de version et le détail des contrôles sur le domaine public.")
        r.texte("Un lecteur web externe a refusé cinq adresses du domaine. La copie de la référence sur GitHub et le manuel hors connexion offrent deux autres accès.")
    r.inter("Pour lire ou refaire l’expérience")
    r.tableau(["Accès", "Trajet"], [
        ["Site", "Formation → projets → un relevé, deux hôtes"],
        ["Intégration", "projets/services/relais/README.md"],
        ["Exécution privée", "banc/relais/qualifier.sh et son guide"],
        ["Mesures", "Comparer → performances → service sur deux hôtes"],
        ["Texte direct", "/langage.txt, /llms.txt et /llms.json"],
        ["Sans connexion", "Editeur.html et les six ateliers de l’archive"],
    ], dense=True)
    r.texte("Les exécutables de l’archive privée Mac portent une signature locale, sans notarisation. Il reste à valider la reprise sur deux machines physiques et à observer le parcours avec des personnes en formation.")
    r.inter("Décision")
    r.texte("Cette édition permet un essai privé avec un récepteur de test. Prévoir la panne de la base et une procédure de rapprochement avant de confier au service une opération extérieure irréversible.")
    source(r, "docs/publication-site-2.0-dev.8.md · docs/mesures/distribution-v2.json.")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    parser.add_argument("markdown", type=Path)
    parser.add_argument("--apercu", action="store_true", help="Relire le document avant publication")
    args = parser.parse_args()
    assert args.html.suffix==".html" and args.markdown.suffix==".md"
    rapport = Rapport(VERSION, 5, LIENS)
    service_et_reprise(rapport, service(False), service(True))
    decisions(rapport)
    stockage(rapport)
    donnees(rapport)
    historiques(rapport)
    outils(rapport)
    controles(rapport, args.apercu)
    assert len(rapport.sections)==18
    rapport.livrer(args.html, args.markdown)
