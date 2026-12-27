"""Bilan de la tâche 6, construit à partir des mesures et des dessins de l’édition."""

from argparse import ArgumentParser
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from html import escape
import json
from pathlib import Path
from statistics import median
from subprocess import check_output
import sys

RACINE = Path(__file__).resolve().parents[2]
MESURES = RACINE / "docs/mesures"
sys.path.insert(0, str(RACINE / "banc"))
from rapport_edition import Rapport

VERSION = "2.0.0-dev.9"
LANGAGES = ["SiAlors", "Go", "JavaScript", "Python"]
SITE = "https://sialors.ayinamaerik.workers.dev"
LIENS = (
    f"[Conduite]({SITE}/?programme=conduite#comprendre) · [Cours]({SITE}/formation#etape-46) · "
    f"[Mesures]({SITE}/comparer?mesures=performances#autonomie) · [Journal]({SITE}/formation?aide=changelog) · "
    "[Périmètre](architecture-2.0-dev.9.md) · [Relecture](relecture-2.0-dev.9.md) · [Calcul natif](calcul-natif.md) · "
    "[Installation](installation.md) · [Refaire les essais](../banc/distribution/README.md) · [Revue](revue-independante.md) · "
    "[Publication](publication-site-2.0-dev.9.md) · [Inventaire](mesures/distribution-v2.json)"
)
POSTES = {"darwin-arm64": "Mac arm64", "linux-arm64": "Linux arm64", "linux-amd64": "Linux x86-64"}


def num(v, n=1):
    valeur = Decimal(str(v)).quantize(Decimal(1).scaleb(-n), rounding=ROUND_HALF_UP)
    return f"{valeur:,.{n}f}".replace(",", " ").replace(".", ",")


def lire(nom, serie=""):
    return json.loads((MESURES / serie / (nom + "-v2.json")).read_bytes())


def deux(nom):
    return [lire(nom), lire(nom, "dev.9-confirmation")]


def ecart(x, y):
    valeur = (x / y - 1) * 100
    return ("+" if valeur > 0 else "") + num(valeur, 2) + " %"


def ms(ns):
    return num(ns / 1e6, 3)


def source(r, s):
    r.texte("Sources · " + s, "source")


class Bilan(Rapport):
    def __init__(self, apercu):
        super().__init__(VERSION, 6, LIENS, edition=date(2026, 12, 27))
        self.apercu = apercu
        self.vues = json.loads(
            check_output(["node", Path(__file__).with_name("illustrations.mjs")], cwd=RACINE)
        )

    def montrer(self, *noms):
        self.corps.append('<div class="planche" style="--nb:' + str(len(noms)) + '">')
        for nom in noms:
            item = self.vues[nom]
            legende = item["titre"]
            if item["seconde"] is not None:
                legende = num(item["seconde"]) + " s · " + legende
            self.corps.append("<div>" + item["svg"] + "<b>" + escape(legende) + "</b></div>")
        self.corps.append("</div>")

    def livrer(self, html, md):
        super().livrer(html, md)
        doc = html.read_text()
        css = Path(__file__).with_name("bilan.css").read_text()
        html.write_text(doc.replace("</style>", css + "</style>", 1))


def ouvrir(r):
    r.page(
        "Bilan de la tâche 6",
        "Du premier essai au calcul autonome.",
        "SiAlors sait désormais livrer certains calculs sans sa machine d’exécution. Le circuit de conduite montre ce que cela change et où s’arrête cette autonomie.",
    )
    r.reperes(
        [
            ("25", "exemples modifiables, avec deux entrées chacun"),
            ("78", "activités réparties en 17 chapitres"),
            ("3", "cibles de poste sur un seul ordinateur physique"),
        ]
    )
    r.texte(
        "Le calcul, ses tests et ses limites se vérifient sur le poste. Les applications avec services, stockage ou intelligence locale gardent le moteur SIA2. La dev.9 reste une version d’essai."
    )
    r.page(
        "Les choix",
        "Pour quels projets ?",
        "Un projet peut être utile et complexe avec un langage encore expérimental. La question décisive est ce que l’on peut vérifier avant de lui confier un travail.",
    )
    r.inter("Un projet personnel que je lancerais")
    r.texte(
        "Une station d’observation rassemble des mesures fictives. Un programme valide les valeurs, les regroupe par jour et repère les écarts. Un service reçoit les relevés. Un reçu permet de vérifier ce qui a été enregistré après une coupure. Les calculs purs se testent séparément."
    )
    r.tableau(
        ["Besoin", "Outil", "Contrôle à conserver"],
        [
            ["Explorer une formule", "Site ou éditeur local", "Modifier une entrée et lire la sortie"],
            ["Livrer un calcul fixe", "siac natif", "Vérifier les limites et le résultat"],
            ["Lire et écrire des données", "siac compiler", "Lister les droits et tester la reprise"],
            ["Brancher une application", "JSON ou service", "Tester le contrat et les erreurs"],
            ["Étudier un modèle", "IA locale", "Séparer erreurs, incertitude et coût"],
        ],
    )
    r.inter("Ce que je garderais sous contrôle")
    r.texte(
        "Je choisirais SiAlors pour ce projet, avec des fichiers fictifs et des tests de bout en bout. Les interfaces JSON permettent aussi de garder une interface graphique ou un service existant dans un autre langage."
    )
    r.texte(
        "Un usage critique demande des garanties supplémentaires sur le déploiement, les données réelles et la reprise. Aucun essai de cette édition ne qualifie la commande d’une voiture, le traitement d’urgences ou un service sans supervision.",
        "note",
    )
    source(r, "docs/installation.md · docs/calcul-natif.md · docs/revue-independante.md.")


def galerie(r):
    trajets = lire("conduite")["scenarios"]
    a, b = trajets[46], trajets[0]
    assert (a["tours"], b["tours"], a["positionCm"], b["positionCm"]) == (170, 117, 21500, 21372)
    assert sum(x["tours"] for x in trajets) == 6999
    r.page(
        "La conduite",
        "Quand faut-il laisser passer ?",
        "Sur un circuit fictif, des travaux occupent la voie de droite. Pour contourner le chantier, la voiture blanche doit tenir compte d’un véhicule qui arrive sur sa gauche.",
    )
    r.montrer("feu", "voisin", "travaux")
    r.inter("Relire la décision dans le programme")
    r.texte(
        "La ligne 2 fixe la durée du rouge à 46 pas. Le programme fournit cinq positions par seconde. Il calcule d’abord l’écart à la voiture bleue, puis le déport et la vitesse. Les trois images proviennent de sa sortie."
    )
    r.code(
        'si ecart = 0 et non libre alors\n  cible devient chantier - 1800\n  choix devient "Laisser passer"'
    )
    r.texte(
        "Dans l’extrait, 1 800 centimètres représentent 18 m. En choisissant une cible en amont des travaux, la voiture ralentit. Quand l’intervalle se libère, le déplacement latéral prend 16 pas. Le calcul complet vérifie le feu, la zone de travaux et la proximité du voisin."
    )
    r.inter("Ce qui est simulé")
    r.texte(
        "La position du voisin et l’état du feu sont connus. La scène projette les positions et interpole les déplacements entre deux relevés. Aucun capteur, moteur de perception ou véhicule réel n’est connecté.",
        "note",
    )
    source(r, "exemples/panorama/conduite.sialors · site/src/conduite.mjs.")

    r.page(
        "Le deuxième départ",
        "Un seul nombre change le trajet.",
        "Remplacez 46 par 0 à la ligne 2. Les deux images montrent l’approche du même chantier. Observez qui se trouve à gauche et la consigne choisie.",
    )
    r.montrer("voisin", "debout")
    r.tableau(
        ["Départ", "Durée", "Arrêt au feu", "Distance", "Opérations"],
        [
            [
                t,
                num(x["tours"] / 5) + " s",
                num(x["decisions"].get("Attendre le vert", 0) / 5) + " s",
                num(x["positionCm"] / 100, 2) + " m",
                num(x["operations"], 0),
            ]
            for t, x in [("Au rouge", a), ("Au vert", b)]
        ],
    )
    r.texte(
        "Au premier départ, le centre du véhicule s’arrête à 47,72 m. Le voisin le rattrape avant les travaux. Au second, le véhicule arrive plus tôt et commence son déport sans attendre. Les deux arrivées respectent la marge finale du programme."
    )
    r.texte(
        "Les 51 durées du rouge, de 0 à 50 pas, donnent 6 999 positions contrôlées. Les valeurs −1 et 51 sont refusées. Les courbes de vitesse et de position latérale permettent de revenir sur chaque pas, puis de retrouver la ligne qui a produit la consigne."
    )
    source(r, "conduite-v2.json · banc/distribution/conduite.py · site/tests/conduite.mjs.")

    r.page(
        "La galerie",
        "Un dessin doit expliquer le calcul.",
        "Une île répond à une montée de la mer. Une carte change quand une ligne de métro rouvre. Les chiffres viennent du programme dans les deux cas.",
    )
    r.montrer("relief", "eau")
    r.texte(
        "Sur 361 parcelles, l’eau gagne 152 cases. Le curseur reconstruit le relief dans l’ordre où SiAlors émet les hauteurs. Les compteurs donnent les terres restantes."
    )
    r.montrer("ligne", "trajet")
    r.texte(
        "La durée entre Jardin et Phare passe de 12 à 2 minutes. Le trajet optimal gagne cinq minutes. Les sept durées affichées sont produites par le fichier que l’on peut modifier et télécharger."
    )
    source(r, "docs/relecture-2.0-dev.9.md · site/tests/panorama.mjs.")


def apprendre(r):
    r.page(
        "La formation",
        "De la première ligne au projet.",
        "Deux parcours se reprennent séparément. L’un explique comment écrire un programme. L’autre apprend à rédiger une règle, à la tester et à expliquer un refus.",
    )
    r.tableau(
        ["Niveau", "Programmes · 12 chapitres", "Règles · 5 chapitres"],
        [
            ["Découverte", "1 à 14 · valeurs, boucles, tests", "1 à 5 · conditions et calculs"],
            ["Pratique", "15 à 37 · données, types, IA", "6 à 14 · refus, droits et délais"],
            ["Avancé", "38 à 45 · accès, API, reprise", "15 à 24 · agents et relecture"],
            ["Projet", "46 à 54 · simuler, compiler", "Intégration après la leçon 24"],
        ],
        dense=True,
    )
    r.inter("Une progression que l’on peut reprendre")
    r.texte(
        "Les 17 chapitres donnent leur objectif et leur niveau. Les 15 chapitres qui ont un précédent permettent de retrouver les acquis utiles. Le plan garde les anciens liens et les exercices réussis. Chaque activité présente du code modifiable, une consigne et un moyen de vérifier le travail."
    )
    r.montrer("radio", "sonar", "onde")
    r.texte(
        "Les neuf dernières étapes reprennent les notions dont la simulation a besoin. On calcule d’abord une distance, puis une décision et un déport. Les dernières étapes isolent le calcul, fixent sa précision et son budget, exécutent les tests et permettent d’exporter les deux sources."
    )
    r.texte(
        "La référence reste nécessaire pour les options du terminal, les pilotes et la mise en service sur plusieurs postes. L’ordre des notions est contrôlé dans le cours. Son efficacité pédagogique reste à évaluer avec des personnes.",
        "note",
    )
    source(r, "site/src/bases.mjs · site/src/lecons.mjs · site/tests/progression.mjs.")


def compiler(r):
    r.page(
        "Le terminal",
        "Trois façons de livrer un calcul.",
        "Un même fichier peut s’exécuter dans SiAlors, devenir une application avec SIA2 ou passer par le compilateur C du poste.",
    )
    r.inter("Rejouer le premier exemple")
    r.code(
        'source=exemples/panorama/conduite.sialors\nbin/siac executer "$source" > mesures.txt\nbin/siac compiler "$source" circuit-sia2\nbin/siac emettre-c "$source" trajet.c\nbin/siac natif "$source" circuit\n./circuit > resultat.txt\ncmp mesures.txt resultat.txt',
        "sh",
    )
    r.texte(
        "Exécuter depuis le dépôt construit, dans un répertoire où les sorties sont libres. Les commandes de calcul refusent une destination déjà occupée. Un contrôle cmp silencieux avec un code de retour nul confirme l’identité des deux sorties."
    )
    r.tableau(
        ["Commande", "Produit", "Ce qu’il faut pour l’utiliser"],
        [
            ["compiler", "Programme avec SIA2", "Même système et architecture"],
            ["emettre-c", "Source C autonome", "Compilateur C pour le construire"],
            ["natif", "Exécutable du poste", "Bibliothèques système compatibles"],
        ],
    )
    r.inter("Ce qui change pour la personne qui installe")
    r.texte(
        "Le fichier natif du circuit écrit les positions et les décisions. Il fonctionne sans Go, sans les sources SiAlors et sans l’éditeur. L’image de la route vient du lecteur du site. L’exécutable en terminal ne contient aucune fenêtre."
    )
    r.texte(
        "Le navigateur permet de vérifier et de télécharger du code. La fabrication de l’application native se fait localement avec Clang ou GCC et des entiers de 128 bits."
    )
    source(r, "docs/calcul-natif.md · cmd/sialors/cible_c.go.")

    r.page(
        "Le générateur",
        "Quelles opérations passent en C ?",
        "Le projet est d’abord lu, typé et lié. Le générateur vérifie chaque fonction, y compris les tests. Les instructions admissibles deviennent des calculs et des branches directs.",
    )
    r.tableau(
        ["Famille", "Admis dans ce profil", "Garder SIA2 pour"],
        [
            ["Valeurs", "Entiers, booléens, décimaux, texte", "Flottants, types composés"],
            ["Parcours", "Listes simples en lecture, intervalles", "Écritures, autres collections"],
            ["Logique", "Conditions, boucles, appels directs", "Fonctions indirectes, génériques"],
            ["Interfaces", "Affichage et diagnostics", "Droits, fichiers, services, modèles"],
        ],
        dense=True,
    )
    r.inter("Un refus avant de créer le fichier")
    r.texte(
        "Une branche inutilisée suffit à rendre un programme incompatible si elle requiert une opération hors profil. Les tests du projet doivent réussir avant la livraison. Un échec ne doit ni écraser un fichier existant ni lancer le programme en cours de construction."
    )
    r.inter("Les seuils de l’édition")
    r.reperes(
        [
            ("128", "fonctions et tests, 8 192 instructions au total"),
            ("2 Mio", "de C, 2 048 registres et 32 paramètres par fonction"),
            ("45 s", "pour la commande du compilateur C système"),
        ]
    )
    r.texte(
        "Les valeurs texte sont émises sous forme de littéraux protégés. Les noms du projet ne deviennent pas des identifiants C. La compilation utilise un répertoire privé, un environnement réduit et le chemin fixe /usr/bin/cc."
    )
    r.texte(
        "La traduction dépend toujours des outils de départ. La machine SIA2 et ses pilotes utilisent encore Go. Le gain d’autonomie concerne les calculs éligibles.",
        "note",
    )
    source(r, "programme/cible_c.go · programme/cible/socle.h.")

    d = lire("calculs")
    assert d["calculs"] + d["refus"] == d["programmes"] == 46
    r.page(
        "Les limites",
        "Obtenir la même réponse ou le même refus.",
        "Pour chaque calcul du corpus, le contrôle compare le texte, les diagnostics et le code de retour. Il vérifie aussi la réponse JSON jusqu’au dernier octet.",
    )
    r.reperes(
        [
            (str(d["calculs"]), "calculs qui terminent normalement"),
            (str(d["refus"]), "refus prévus à l’exécution"),
            (str(d["comparaisons"]), "comparaisons JSON, budgets inclus"),
        ]
    )
    r.inter("Une limite vérifiable")
    n = lire("conduite")["scenarios"][46]["operations"]
    r.code(f"./circuit --json --budget {n}\n./circuit --json --budget {n - 1}", "sh")
    r.texte(
        f"Le premier appel accepte exactement les {num(n, 0)} opérations du circuit. Le second doit signaler l’épuisement du budget sans afficher la trace partielle."
    )
    r.tableau(
        ["Contrôle", "Critère"],
        [
            ["Précision", "Six décimales, aucun arrondi silencieux"],
            ["Travail et appels", "10 millions d’opérations et 64 niveaux d’appel"],
            ["Mémoire et données", "64 Mio logiques, 100 000 éléments par collection"],
            ["Sortie", "1 Mio au total, aucune ligne partielle sur refus"],
            ["Construction", f"{d['horsCible']} programmes hors cible refusés séparément"],
        ],
        dense=True,
    )
    r.texte(
        "Le corpus comprend aussi des expressions générées, des cas Unicode et les extrêmes des entiers signés. Sur Mac, l’instrumentation des bornes et des comportements indéfinis a donné les mêmes résultats. La vérification d’adresses n’a pas pu être qualifiée sur ce poste."
    )
    source(
        r,
        "calculs-v2.json · scripts/cible_c.py. La mémoire logique ne mesure pas la mémoire du processus.",
    )


def applications(r):
    series = deux("applications")
    r.page(
        "Les deux cibles",
        "Un coût de départ, puis des lancements plus courts.",
        "Le même Mac a construit les trois applications et lu l’intégralité de leur sortie. Les deux séries inversent l’ordre des programmes et alternent les chemins.",
    )
    libelles = {"energie": "Solaire", "conduite": "Circuit", "ondes": "Motifs"}
    r.inter("Construire puis lancer · médianes en millisecondes")
    r.tableau(
        ["Cas", "Mode", "Construire A", "B", "Lancer A", "B"],
        [
            [
                nom,
                "SIA2" if mode == "compiler" else "Natif",
                *[
                    ms(d["cas"][k][mode][phase + "NS"]["p50"])
                    for phase in ["construction", "lancement"]
                    for d in series
                ],
            ]
            for k, nom in libelles.items()
            for mode in ["compiler", "natif"]
        ],
        dense=True,
    )
    r.texte(
        "Chacune des deux séries inclut 12 constructions et 60 lancements par case après deux préchauffages. La comparaison des sorties est hors chronomètre. Les temps incluent le démarrage du processus. Ils ne mesurent pas l’affichage du trajet."
    )
    r.graphique(
        [
            (nom, *[series[0]["cas"][k][mode]["lancementNS"]["p50"] for mode in ("compiler", "natif")])
            for k, nom in libelles.items()
        ],
        "Lancements en millisecondes, série A",
        "SIA2 en ms",
        "Natif en ms",
        format_nombre=num,
    )
    c = series[0]["cas"]["conduite"]
    r.texte(
        "Pour la conduite, l’application passe de "
        + num(c["compiler"]["octets"], 0)
        + " à "
        + num(c["natif"]["octets"], 0)
        + " octets. Le résultat du calcul reste identique. Les observations concernent ce système, ces entrées et cette chaîne C.",
        "note",
    )
    source(
        r,
        "applications-v2.json et confirmation · Mac Apple Silicon, sans invité Linux pendant les deux séries.",
    )


def distribution(r):
    p = lire("paquets")
    r.page(
        "Les paquets",
        "Vérifier avant d’installer.",
        "Chaque paquet de poste contient les commandes de la dev.9, les outils de repli de la dev.8, un projet complet, un calcul natif à construire, l’extension et deux pages utilisables hors ligne.",
    )
    r.tableau(
        ["Plateforme", "Taille en Mio", "Pièces signées", "Début du SHA-256"],
        [
            [nom, num(f["octets"] / 1048576, 2), len(f["pieces"]), f["archive"][:16]]
            for id, nom in POSTES.items()
            for f in [p["postes"][id]]
        ],
        dense=True,
    )
    r.texte(
        "Les préfixes ci-dessus servent seulement à retrouver le bon fichier. Comparer les 64 caractères de l’empreinte complète obtenue par une voie de confiance avant d’ouvrir ou de lancer le contenu.",
        "note",
    )
    r.inter("Un contrôle reproductible")
    r.code(
        "./installer verifier\n./installer essayer\n./installer activer ../mes-outils\n../mes-outils/courant/siac version",
        "sh",
    )
    r.texte(
        "Le manifeste inclut la plateforme, la version, la version de retour et les empreintes des pièces. L’installateur vérifie la signature, les fichiers et leurs droits. Il refuse les fichiers inattendus, les liens et les changements de contenu. Il copie les commandes dans un emplacement privé et bascule le lien courant."
    )
    r.inter("Jusqu’où va la garantie ?")
    r.texte(
        "Les deux assemblages des trois paquets sont identiques. L’attestation Ed25519 est locale à cette édition. Elle suppose que l’on dispose de la bonne clé publique. Les binaires Mac n’ont pas de signature de distribution Apple ni de notarisation. Les paquets restent privés."
    )
    source(r, "paquets-v2.json · cmd/installer · distribution/LIRE-MOI.md.")

    r.page(
        "Les postes",
        "Corriger, construire, revenir.",
        "Chaque essai part d’un dossier vide. Le premier projet est atteint quand le service de démonstration a été construit. Le parcours se termine après la relecture d’un reçu avec l’édition précédente.",
    )
    if not r.apercu or (MESURES / "postes-v2.json").exists():
        postes = lire("postes")["postes"]
        for cible, lot in postes.items():
            assert len(lot) == 2 and all(
                x["droits"] == 2 and x["tests"] == 5 and x["recuRestaure"] for x in lot
            )
            assert lot[0]["calcul"] == lot[1]["calcul"]
        r.tableau(
            ["Cible", "Projet A", "Projet B", "Parcours A", "Parcours B"],
            [
                [
                    nom,
                    *[
                        num(x[k] / 1e9, 2) + " s"
                        for k in ["premierProjetNs", "totalNs"]
                        for x in postes[id]
                    ],
                ]
                for id, nom in POSTES.items()
            ],
            dense=True,
        )
    else:
        r.texte("Aperçu interne en attente des parcours Linux.")
    r.texte(
        "Ces durées automatiques démarrent au lancement de la commande essayer. Elles excluent le téléchargement, l’extraction et le démarrage du système. Le Mac utilise deux profils vierges. Les quatre installations Linux utilisent des invités Alpine sans carte réseau sur ce même Mac. L’émulation empêche de comparer la rapidité des processeurs."
    )
    r.inter("Les vérifications du projet")
    r.tableau(
        ["Étape", "Résultat attendu"],
        [
            ["Diagnostic", "Une faute volontaire de type localisée à la ligne 6"],
            ["Correction", "Deux droits explicites et cinq tests réussis"],
            ["Construction", "Service local et refus quand un droit manque"],
            ["Donnée", "Un reçu pour le montant exact de 100,000001"],
            ["Retour", "Même reçu relu sur une sauvegarde avec la dev.8"],
        ],
        dense=True,
    )
    r.texte(
        "Les invités commencent sans Go et sans compilateur C. Ils produisent le service et vérifient le refus de la construction native. GCC est ensuite installé hors ligne. Les trois générations du compilateur sont comparées, puis la sortie du circuit et le refus de budget. Le corpus de 46 programmes est ajouté à la première série sur chaque architecture Linux."
    )
    source(r, "postes-v2.json · scripts/poste-mac.py · scripts/poste-linux.py.")

    r.page(
        "L’édition du code",
        "Une lettre suffit pour commencer.",
        "Dans le navigateur, l’éditeur autonome et l’extension, la saisie commence par les mots du langage puis s’appuie sur les noms visibles et les modules.",
    )
    r.inter("Un essai dans Visual Studio Code")
    r.code("utiliser mesures\nprogramme essai\n  afficher mesures.doubler(7)\nfin")
    r.texte(
        "Avec le module mesures ouvert dans le même dossier, la commande de l’extension exécute ce programme et affiche 14. La ligne d’accès au module reste éditable. Un autre essai ouvre le C du calcul dans un nouvel onglet."
    )
    r.tableau(
        ["Action du test", "Observation dans le profil vierge"],
        [
            ["Écrire p", "Un squelette de programme est proposé"],
            ["Écrire temps.", "La fonction lireDate est proposée"],
            ["Additionner un texte et 1", "Le diagnostic vise la ligne 2"],
            ["Essayer une lecture de fichier", "Le droit est visible, l’exécution est limitée"],
            ["Ouvrir la traduction", "Le fichier C apparaît en mémoire"],
        ],
        dense=True,
    )
    r.texte(
        "Le paquet VSIX est local. Les textes ouverts sont transmis au moteur WebAssembly de l’extension. Le projet ne choisit aucun programme de terminal. Les services et les opérations nécessitant un droit système restent dans le terminal."
    )
    r.texte(
        "L’éditeur autonome ouvre aussi les 25 exemples sans connexion. Les brouillons doivent être téléchargés avant la fermeture. Il ne s’agit pas encore d’un environnement de développement de bureau complet."
    )
    source(r, "editeur/vscode/README.md · editeur/essai-vscode.cjs · scripts/essai-extension.sh.")

    r.page(
        "L’essai volontaire",
        "Ce qu’une personne peut essayer.",
        "Le kit permet de modifier un seuil de priorité, de le comparer à une cellule de tableur et de relire des décisions en équipe. Le propriétaire a choisi de le garder disponible sans inviter de tiers.",
    )
    r.inter("Un même changement, deux outils")
    r.texte(
        "Dans Essai.html, choisir un ordre et démarrer le premier exercice. Faire passer le seuil de quatre à deux heures sur 50 demandes fictives. La feuille simplifiée utilise la cellule B1. L’éditeur exécute la règle SiAlors. La deuxième manche reprend le même objectif dans l’autre outil."
    )
    r.texte(
        "La durée, les essais incorrects, l’aide et l’abandon sont séparés. Le choix d’exporter appartient à la personne. Le fichier ne contient ni le programme saisi, ni un nom, ni une adresse de contact. Le test d’interface ne rejoint jamais une série humaine."
    )
    r.inter("Les objectifs de départ")
    r.tableau(
        ["Indicateur", "Seuil envisagé", "État"],
        [
            ["Réussite sans aide", "4 personnes sur 5 en 10 minutes", "Non mesuré"],
            ["Erreurs", "Moins qu’au tableur", "Non mesuré"],
            ["Volonté de recommencer", "Au moins 2 personnes sur 5", "Non mesuré"],
            ["Équipe pilote", "Lecture seule de 6 décisions", "Non réalisée"],
        ],
        dense=True,
    )
    r.texte(
        "L’atelier en équipe présente six décisions dont deux changent. L’avis proposé peut être accepté, contesté ou laissé en doute. Aucun accès à un service réel n’est nécessaire."
    )
    r.texte(
        "Aucun volontaire, aucune prise de contact, aucun taux d’adoption calculé. La revue indépendante est préparée et reste à réaliser.",
        "note",
    )
    source(r, "distribution/guide-essai.md · banc/distribution/essais.py.")


def situations(r):
    series = deux("decisions-distribution")
    r.page(
        "Les trois règles",
        "Que coûte la décision seule ?",
        "Chaque situation comporte 10 000 lignes. Les quatre implémentations traitent les mêmes entrées. Les sorties, refus et numéros de ligne sont relus hors chronomètre, y compris pour les dossiers inchangés.",
    )
    noms = {"piste": "Piste", "cible": "Cible", "restaurer": "Restauration"}

    def mesure(c, k):
        return c["stats"][k]["p50"]

    r.tableau(
        ["Lot en ms", *LANGAGES],
        [
            [nom + " " + lettre, *[ms(mesure(d["cas"][id], k)) for k in LANGAGES]]
            for id, nom in noms.items()
            for lettre, d in zip("AB", series)
        ],
        dense=True,
    )
    r.texte(
        "A et B désignent les deux campagnes. Chaque valeur est la médiane de 120 mesures réparties entre huit ordres de passage. Le chronomètre exclut les fichiers, le réseau et la compilation."
    )
    r.graphique(
        [
            (nom, mesure(series[0]["cas"][id], "Go"), mesure(series[0]["cas"][id], "SiAlors"))
            for id, nom in noms.items()
        ],
        "Première série, millisecondes pour 10 000 lignes",
        "Go en ms",
        "SiAlors en ms",
        format_nombre=num,
    )
    r.texte(
        "Le témoin Go termine les six médianes devant SiAlors. JavaScript est également plus rapide sur ces règles et Python est plus lent. Cet ordre mesure trois calculs isolés, sans renseigner sur la construction ou la maintenance d’une application."
    )
    r.texte(
        "La piste choisit une manœuvre d’après trois faits fictifs. La cible choisit un mode de compilation. La restauration compare deux compteurs. Le service et le circuit complet sont mesurés à part."
    )
    source(r, "decisions-distribution-v2.json · banc/distribution/decisions.py.")

    r.page(
        "Deux hôtes",
        "Quand la réponse se perd.",
        "Chaque service reçoit 10 000 demandes fictives sur deux hôtes reliés à une base PostgreSQL. Une connexion est coupée après l’enregistrement. Le client doit retrouver son reçu sur l’autre hôte.",
    )
    trames = []
    for fixe in [False, True]:
        base = Path("dev.9-fixe" if fixe else ".")
        for mode, racine in [
            ("sialors", base),
            ("Courtes", base / "dev.9-controle"),
            ("siac", base / "dev.9-confirmation"),
            ("siac bis", Path("dev.9-repetition") / ("fixe" if fixe else "alternance")),
        ]:
            d = lire("relais", racine)
            c = d["controles"]
            assert c["recusIdentiques"] == c["effetsDistants"] == c["effetsLocaux"] == 10000
            assert c["file"]["livres"] == 10000 and c["tentatives"] == 10002
            h = d["charge"]
            trames.append(
                [
                    "Fixe" if fixe else "Alterné",
                    mode,
                    num(h["depotsParSeconde"]),
                    num(h["p50Ms"]),
                    num(h["p99Ms"]),
                    num(h["livraisonsParSeconde"]),
                ]
            )
    r.tableau(["Client", "Outil", "Dépôts/s", "P50 ms", "P99 ms", "Livraisons/s"], trames, dense=True)
    r.texte(
        "Les huit clients changent d’hôte à chaque dépôt dans le premier groupe. Dans le second, chacun conserve son hôte. Courtes signifie que le récepteur ferme la connexion après chaque réponse. La répétition siac inverse l’ordre des profils."
    )
    r.inter("Ce qui reste vérifiable malgré la dispersion")
    r.texte(
        "Les huit séries donnent 80 000 reçus identiques. Le récepteur fictif reconnaît les doublons. Un envoi répété peut produire un seul effet parce que la destination vérifie aussi la clé. Sans cette garantie, la livraison peut rester incertaine et nécessite une vérification."
    )
    r.texte(
        "Le retrait d’un rôle a bloqué les deux hôtes. Le rétablissement des accès n’a pas réactivé un accord périmé. La base partagée demeure un point d’arrêt. Les deux invités utilisent le même ordinateur physique."
    )
    source(r, "relais-v2.json et répétitions · banc/relais/README.md.")


def stockage(r):
    jeux = [
        (nom, lettre, lire(f, chemin))
        for nom, f in (("Continu", "continu"), ("Rafales", "rafales"))
        for lettre, chemin in [("A", ""), ("B", "dev.9-confirmation"), ("C", "dev.9-controle")]
    ]

    def mesure(d, pilote, indicateur):
        return median(x[indicateur] for x in d["cas"][pilote])

    r.page(
        "Les écritures locales",
        "Le débit et les attentes longues.",
        "SQLite tourne dans un seul processus. Les mesures archivées de la dev.8 et celles de la dev.9 proviennent du même Mac. La série C sert de contrôle.",
    )
    r.tableau(
        ["Profil", "Dev.8/s", "Dev.9/s", "Écart", "P99 dev.8", "P99 dev.9"],
        [
            [
                n + " " + l,
                num(a, 0),
                num(b, 0),
                ecart(b, a),
                *[ms(mesure(d, k, "p99Ns")) + " ms" for k in ("Dev8", "Dev9")],
            ]
            for n, l, d in jeux
            for a, b in [(mesure(d, "Dev8", "debit"), mesure(d, "Dev9", "debit"))]
        ],
        dense=True,
    )
    r.texte(
        "Chaque débit est la médiane de 24 passages en continu ou de 12 passages en rafales. Le délai est la médiane des P99 des mêmes passages. Les séries conservent également les écarts entre les passages."
    )
    r.inter("Le constat en continu")
    r.texte(
        "En continu, la dev.9 sert moins de demandes par seconde et son P99 augmente dans deux séries sur trois. La deuxième série évolue en sens inverse. En rafales, le débit est meilleur dans les trois séries, mais le P99 augmente lors de la confirmation et du contrôle."
    )
    r.graphique(
        [
            ("Rafales " + l, mesure(d, "Dev8", "p99Ns"), mesure(d, "Dev9", "p99Ns"))
            for n, l, d in jeux
            if n == "Rafales"
        ],
        "P99 des rafales en millisecondes",
        "Dev.8 en ms",
        "Dev.9 en ms",
        format_nombre=num,
    )
    r.inter("Comparaison au témoin Go")
    for n in ("Continu", "Rafales"):
        r.texte(
            n
            + " · écart de débit de SiAlors par rapport à Go dans l’ordre A, B et C · "
            + ", ".join(
                ecart(mesure(d, "Dev9", "debit"), mesure(d, "GoMultiple", "debit"))
                for profil, _, d in jeux
                if profil == n
            )
            + "."
        )
    r.texte(
        "Le témoin Go conserve la clé et le message. SiAlors écrit aussi l’état et le reçu. Les essais ne permettent pas d’attribuer tout l’écart au langage."
    )
    source(r, "continu-v2.json et rafales-v2.json · campagne, confirmation et contrôle.")


def donnees(r):
    r.page(
        "Les données",
        "Restaurer et vérifier.",
        "Sur une copie de la dev.8, deux titulaires possèdent chacun un dossier. Après migration, 56 écritures ajoutent ou modifient des données. Les deux lecteurs contrôlent les lignes du service avant et après retour de schéma.",
    )
    copies = deux("restauration")
    invites = deux("reprise-linux")
    autres = lire("reprises", "dev.9-controle")
    for essai in autres.values():
        copies.append(essai["restauration"])
        invites.append(essai["reprise-linux"])
    for lot in copies:
        assert len(lot) == 4 and all(
            c["origine"] == "2.0.0-dev.8"
            and c["version"] == VERSION
            and c["lignes"]["sa_requetes"] == 60
            and c["ecritures"] == 56
            for c in lot
        )

    def plage(valeurs):
        return ms(min(valeurs)) + " à " + ms(max(valeurs))

    r.inter("Seize reprises jusqu’à la première lecture HTTP")
    r.tableau(
        ["Pilote", "Outil", "Essai en ms", "Restauration en ms", "Retour en ms"],
        [
            [
                pilote,
                outil,
                *[
                    plage(
                        [
                            v[k]
                            for lot in copies
                            for v in lot
                            if v["pilote"] == pilote and v["outil"] == outil
                        ]
                    )
                    for k in ("essaiNS", "restaurationNS", "retourNS")
                ],
            ]
            for pilote in ("SQLite", "PostgreSQL")
            for outil in ("sialors", "siac")
        ],
        dense=True,
    )
    r.texte(
        "Les quatre passages par couple vont de la restauration à la première réponse contrôlée. Les copies retrouvent 28 dossiers, 28 avis, 28 événements et 60 reçus. Les colonnes retirées restent séparées au retour. Ces essais concernent les bases du projet Échéances. Le mode partagé exige sa propre base neuve."
    )
    r.inter("Huit relectures SQLite sous Linux")
    r.texte(
        "La copie est également relue hors réseau en mémoire sur ARM64 et x86-64. Les délais vont de "
        + plage([v["restaurationNS"] for g in invites for v in g])
        + " ms. Ils excluent le démarrage de l’invité et le transport HTTP."
    )
    r.inter("Lire après le 18 000e résultat")
    r.tableau(
        ["Page de 50", "Sans index A", "Avec index A", "Sans index B", "Avec index B"],
        [
            [
                nom,
                *[
                    ms(serie["pilotes"][nom]["mesures"]["profonde-" + mode]["p50"])
                    for serie in deux("requetes")
                    for mode in ("sans", "avec")
                ],
            ]
            for nom in ("SQLite", "PostgreSQL")
        ],
        dense=True,
    )
    r.texte(
        "Médianes en ms sur 60 lectures de 48 000 lignes. Le contrôle compare l’ordre des clés, les dates, les valeurs absentes et le montant au millionième."
    )
    source(r, "requetes, restauration et reprise-linux · deux campagnes et deux contrôles.")


def historiques(r):
    cas = lire("comparatif")["cas"]
    duel = lire("duel")["cas"]
    assert len(cas) == len(duel) == 16
    assert all(x["dossiers"] == 10000 for x in cas)
    r.page(
        "Le corpus historique",
        "Seize situations différentes.",
        "Une même entrée passe par deux versions d’une règle. Le résultat inclut aussi les dossiers dont la décision reste identique. Chaque cellule indique le temps médian en millisecondes pour un lot de 10 000 dossiers.",
    )
    r.tableau(
        ["Lot", *LANGAGES],
        [[x["nom"], *[num(x["medianes"][k], 3) for k in LANGAGES]] for x in cas],
        dense=True,
    )
    r.texte(
        "Le témoin spécialisé à quatre processeurs logiques donne une autre comparaison. SiAlors précède Go sur "
        + str(sum(x["stats"]["SiAlors4"]["p50"] < x["stats"]["Go4"]["p50"] for x in duel))
        + " des 16 médianes de cet essai. Les nombres du tableau proviennent du protocole à quatre langages."
    )
    source(r, "comparatif-v2.json et duel-v2.json · scripts/mesurer-v2.sh.")

    lots = deux("latences")
    noms = [
        "Capteurs",
        "Commandes",
        "Froid",
        "Expéditions",
        "Retards",
        "Énergie",
        "Attente",
        "Stock",
        "Équipes",
        "Report",
        "Cartons",
        "Thermostat",
        "Palettes",
        "Garantie",
        "Franchise",
        "Alerte",
        "Tarifs",
        "Plafond",
    ]
    assert (
        [c["id"] for c in lots[0]["cas"]]
        == [c["id"] for c in lots[1]["cas"]]
        == [
            "capteurs",
            "commandes",
            "froid",
            "expeditions",
            "retards",
            "energie",
            "attente",
            "stock",
            "equipes",
            "report",
            "cartons",
            "thermostat",
            "palettes",
            "garantie",
            "franchise",
            "alerte",
            "tarifs",
            "plafond",
        ]
    )
    lignes, lentes = [], []
    for i, nom in enumerate(noms):
        a, b = (x["cas"][i]["stats"] for x in lots)
        if all(d["Dev9"]["p99"] > d["Dev8"]["p99"] for d in (a, b)):
            lentes.append(nom)
        lignes.append([nom, *[num(d[k]["p99"] / 1000, 1) for d in (a, b) for k in ("Dev8", "Dev9")]])
    r.page(
        "Les fichiers",
        "Quand le P99 augmente.",
        "Chaque série ordonne 1 200 durées par situation. Le tableau indique le P99 en microsecondes, soit le rang 1 188. Une valeur élevée signale davantage d’attente sur les fichiers les plus lents.",
    )
    r.tableau(["Fichier", "Dev.8 A", "Dev.9 A", "Dev.8 B", "Dev.9 B"], lignes, dense=True)
    r.texte(
        "Le P99 augmente dans les deux séries pour "
        + str(len(lentes))
        + " des 18 situations. Les cas concernés sont "
        + ", ".join(lentes)
        + ". La dispersion des temps empêche de conclure à partir d’une médiane isolée."
    )
    source(r, "latences-v2.json · données identiques sur les deux éditions, deux campagnes.")


def outils(r):
    tri = deux("destinations")
    ed = deux("editeurs")
    r.page(
        "Les outils",
        "Du tri au diagnostic.",
        "Quatre lots de 10 000 colis éprouvent les destinations absentes, un afflux sur une ville et les tarifs. Les deux campagnes conservent les mêmes entrées et le même résultat attendu.",
    )
    r.inter("Tri des colis, médianes en millisecondes")
    r.tableau(
        ["Lot", "Dev.8 A", "Dev.9 A", "Go A", "Dev.8 B", "Dev.9 B", "Go B"],
        [
            [nom, *[ms(s["cas"][i]["stats"][k]["p50"]) for s in tri for k in ("Dev8", "SiAlors", "Go")]]
            for i, nom in enumerate(["Équilibré", "Cinq absences", "Pointe", "Tarifs"])
        ],
        dense=True,
    )
    r.texte(
        "Les valeurs incluent le traitement du lot en mémoire. Une destination inconnue est une réponse à contrôler. Le nombre de résultats seuls ne permettrait pas de déceler une inversion entre deux colis."
    )
    r.inter("Éditeur siac, médianes en microsecondes")
    r.tableau(
        ["Projet", "Erreur dev.8", "Erreur dev.9", "Correction dev.8", "Correction dev.9"],
        [
            [
                c["nom"] + " " + lettre,
                *[
                    num(c["stats"][k][phase]["p50"] / 1000)
                    for phase in ("diagnostic", "correction")
                    for k in ("siac-dev8", "siac-dev9")
                ],
            ]
            for lettre, s in zip("AB", ed)
            for c in s["cas"]
        ],
        dense=True,
    )
    r.texte(
        "Le premier diagnostic du relais entre agents est plus lent dans les deux séries. Le test mesure la réponse à une modification et sa correction. Le calcul du rang des suggestions dans l’éditeur web suit un autre chemin."
    )
    r.texte(
        "Les essais du site vérifient notamment la complétion dès la première lettre, les noms visibles, l’insertion, l’annulation et le rétablissement. Les actions de service ne proposent l’envoi dans une file que dans le contexte d’écriture prévu."
    )
    source(r, "destinations-v2.json, editeurs-v2.json · deux campagnes et tests des éditeurs.")

    r.page(
        "La relecture",
        "Combien de décisions restent à vérifier ?",
        "Ce contrôle porte sur les modèles déjà intégrés à SiAlors. Les deux lots comportent chacun 100 messages fictifs. Le profil prudent et le profil équilibré n’ont pas le même taux de relecture.",
    )
    cl = lire("classement")
    r.tableau(
        ["Lot", "Profil", "Justes", "Graves", "Autres", "À relire", "P50 µs"],
        [
            [
                "Contrôle" if nom == "controle" else "Confirmation",
                vue,
                *[v[crit] for crit in ("justes", "graves", "autres", "relectures")],
                num(v["mediane"] / 1000),
            ]
            for nom in ("controle", "confirmation")
            for k, vue in (("second", "prudent"), ("equilibre", "équilibré"))
            for v in [cl[nom][k]["comptes"]["tous"]["supervision"]]
        ],
        dense=True,
    )
    r.texte(
        "Sur le second lot, trois erreurs graves subsistent dans le profil équilibré. Le profil prudent ne fait aucune erreur sur ce lot, mais demande de relire 94 messages. Ces résultats ne préjugent pas du comportement sur d’autres textes."
    )
    r.inter("Six mille séries chronologiques")
    g = lire("vigilance")["controle"]
    r.tableau(
        ["Famille", "À relire", "Conservées", "Erreur moyenne", "Dernier point"],
        [
            [
                n,
                v["aRelireDev6"],
                v["sansAlerteDev6"]["n"],
                num(v["sansAlerteDev6"]["erreur"], 2),
                num(v["sansAlerteDev6"]["dernier"], 2),
            ]
            for n, v in g["calculs"].items()
        ],
        dense=True,
    )
    r.texte(
        "Le calcul de l’erreur porte uniquement sur les séries sans alerte. La dernière colonne utilise le dernier relevé sur les mêmes séries. Les données synthétiques et la sélection des cas limitent la portée du résultat."
    )
    r.texte(
        "Sur le corpus distinct de l’historique des prévisions, le dernier point fait mieux en cas de rupture. Conserver l’abstention et la relecture lorsque la situation change."
    )
    source(r, "classement, vigilance et previsions · les clés Dev6 identifient le protocole conservé.")


def conclure(r):
    r.page(
        "La qualification",
        "Relire avec les anciennes versions.",
        "Les essais portent sur le moteur, les données et les ateliers. Lancer un ancien programme sur la dev.9 ne suffit pas pour garantir qu’un projet récent fonctionne sur une ancienne édition.",
    )
    r.inter("Une compatibilité mesurée, par version")
    r.tableau(
        ["Édition de départ", "Programmes communs sur 25", "Vérification"],
        [
            ["0.9.0", "15", "Corpus commun"],
            ["1.0.0 et RC1 à RC7", "17", "Corpus commun"],
            ["RC8 à dev.6", "24", "Corpus commun"],
            ["dev.7 à dev.9", "25", "Galerie complète"],
        ],
        dense=True,
    )
    r.texte(
        "Pour chaque version du contrôle, 132 réponses JSON et 174 lignes de simulation sont comparées. Les 18 transitions vers la dev.9 exercent une interruption d’installation, une reprise, une restauration SQLite et le retour à l’édition de départ. Ces données sont fictives."
    )
    r.inter("Au-delà des exemples de démonstration")
    if r.apercu:
        r.texte("Aperçu interne. Les contrôles d’édition sont encore en cours.")
    else:
        d = lire("distribution")
        assert d["version"] == VERSION
        t = d["validations"]["qualificationFinale"]
        r.texte(
            f"Les {t['cibles']} cibles de tests aléatoires cumulent {num(t['executions'], 0)} exécutions. La vérification couvre aussi les accès concurrents dans Go, les projets à plusieurs fichiers, l’amorce et le contrôle de dépendances. Les trois navigateurs ont relu le site et les pages autonomes."
        )
        r.texte(
            f"Les contrôles de mise en page couvrent {num(t['dimensions'], 0)} vues. L’analyse automatisée d’accessibilité a vérifié {t['accessibilite']} vues. Ces contrôles accompagnent la relecture visuelle et les essais au clavier."
        )
    r.texte(
        "Le périmètre qualifié exclut Windows, les Mac Intel, une seconde machine physique, la notarisation et l’examen indépendant. Un résultat favorable du corpus n’est pas une certification de sécurité.",
        "note",
    )
    source(r, "scripts/migration.py · scripts/compatibilite.py · scripts/preuves-v2.py.")

    r.page(
        "La publication",
        "Retrouver le projet après livraison.",
        "Le site donne accès au langage, au cours et aux résultats. Le dépôt conserve les sources et les procédures. Les exécutables d’essai et les éventuels relevés individuels restent locaux.",
    )
    if r.apercu:
        r.texte("Aperçu interne avant mise en ligne et vérification du domaine.")
    else:
        p = d["validations"]["publication"]
        assert p["version"] == VERSION and p["pourcentage"] == 100
        r.reperes(
            [
                (str(p["fichiers"]), "ressources publiques contrôlées"),
                (str(t["documents"]), "documents directs, sommaire compris"),
                ("n° " + str(p["numero"]), "version du Worker servant tout le trafic"),
            ]
        )
    r.tableau(
        ["Pour retrouver…", "Point d’entrée"],
        [
            ["La conduite", "Accueil, premier exemple ou programme conduite"],
            ["Le cours", "Formation, puis étapes 46 à 54 pour le projet"],
            ["Les temps", "Comparer, performances, applications"],
            ["Le journal", "Pied de page, Version d’essai " + VERSION],
            ["La documentation texte", "/llms.txt, /llms-full.txt et /langage.txt"],
            ["Le code", "github.com/Leghis/SiAlors · branche main"],
        ],
        dense=True,
    )
    r.inter("Conclusion")
    r.texte(
        "Cette édition permet d’installer les outils, de livrer un calcul natif borné, de tester un service et de retrouver une sauvegarde avec la version précédente. Les projets privés peuvent être essayés sur les cibles décrites en gardant les contrôles de résultat."
    )
    r.texte(
        "Les ralentissements répétés sur certains fichiers, l’hétérogénéité des postes, la revue et l’adoption restent des limites. La tâche se termine sur une édition de développement.",
        "note",
    )
    source(r, "docs/publication-site-2.0-dev.9.md · docs/mesures/distribution-v2.json.")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    parser.add_argument("markdown", type=Path)
    parser.add_argument(
        "--apercu", action="store_true", help="Maquette privée avant la fin de la publication"
    )
    a = parser.parse_args()
    assert a.html.suffix == ".html" and a.markdown.suffix == ".md"
    rapport = Bilan(a.apercu)
    for bloc in [
        ouvrir,
        galerie,
        apprendre,
        compiler,
        applications,
        distribution,
        situations,
        stockage,
        donnees,
        historiques,
        outils,
        conclure,
    ]:
        bloc(rapport)
    assert len(rapport.sections) == 24
    rapport.livrer(a.html, a.markdown)
