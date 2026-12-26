"""Reconstituer le bilan de la tâche 4 depuis les relevés, sans réseau."""

import argparse
import json
import sys
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "docs/mesures"
sys.path.insert(0, str(ROOT / "banc"))
from rapport_edition import Rapport, num

VERSION = "2.0.0-dev.7"
LANGUES = ("SiAlors", "Go", "JavaScript", "Python")
LIENS = (
    "[Galerie](https://sialors.ayinamaerik.workers.dev/#comprendre) · "
    "[L’île](https://sialors.ayinamaerik.workers.dev/?programme=relief#comprendre) · "
    "[Formation](https://sialors.ayinamaerik.workers.dev/formation) · "
    "[Atelier après la coupure](https://sialors.ayinamaerik.workers.dev/formation?projet=echeances) · "
    "[Résultats par scénario](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#donnees) · "
    "[Architecture](architecture-2.0-dev.7.md) · [Procédure sur copie](../projets/services/echeances/README.md) · "
    "[Reproduction](../banc/README.md) · [Publication](publication-site-2.0-dev.7.md) · "
    "[Inventaire](mesures/distribution-v2.json)"
)


def lire(nom, bis=False):
    return json.loads(
        (BASE / ("dev.7-confirmation" if bis else "") / (nom + "-v2.json")).read_bytes()
    )


def delta(v, ref):
    pct = 100 * (v / ref - 1)
    return (
        ("+" if pct > 0 else "")
        + num(pct, 2)
        + "\u00a0%"
    )


def us(t):
    return num(t / 1000, 2)


def ms(t):
    return num(t / 1e6, 3)


def entier(n):
    return num(n, 0)


def source(r, texte):
    r.texte("Relevés · " + texte, "source")



def campagnes(nom):
    for index, lettre in enumerate("AB"):
        yield lettre, lire(nom, bool(index))


def essai(r):
    r.page(
        "Tâche 04 / 06 · Données et migrations",
        "Après la coupure.",
        "Une application ajoute une échéance, une durée et des frais. La connexion tombe juste après la validation. Comment reprendre sans perdre les écritures arrivées depuis la sauvegarde ?",
    )
    r.reperes([
        ("56", "écritures tardives retrouvées sur chaque copie"),
        ("28", "dossiers dont les compléments restent à examiner"),
        ("12", "éditeurs en ligne avec autocomplétion locale"),
    ])
    r.texte(
        "SQLite et PostgreSQL restituent les décisions attendues. Deux machines virtuelles Linux relisent la copie SQLite. Le temps de travail d’une personne reste à mesurer.",
        "note",
    )

    r.page(
        "Un retour de marchandise",
        "Deux comptes, un même code.",
        "Deux boutiques ouvrent chacune un dossier R01. L’une ne doit jamais voir le carnet de l’autre. Le changement de schéma doit garder la décision prise pour chaque achat.",
    )
    r.inter("Pourquoi vérifier le montant jusqu’au dernier chiffre ?")
    r.code("\n".join((ROOT / "projets/services/echeances/garantie.sialors").read_text().splitlines()[:7]))
    r.tableau(["Montant", "Jours", "Ligne", "Conséquence"], [
        ["100,000000", "30", "6", "Le dossier suit la revue simplifiée."],
        ["100,000001", "1", "5", "Une personne doit vérifier le retour."],
        ["100,000001", "31", "4", "La première condition signale le retard."],
    ])
    r.texte(
        "L’ordre des conditions compte. Arrondir avant de décider déplacerait le deuxième dossier vers la ligne 6. Le service conserve le montant exact, le motif, la ligne et l’empreinte de la règle."
    )
    r.inter("Reconstituer les comptes")
    r.texte(
        "Au départ, les deux comptes ont chacun une commande et un retour. La nouvelle version ajoute 26 retours, fixe une date sur les 28 et corrige deux durées. Cela fait 56 écritures après la migration et 60 reçus en comptant les quatre premières demandes."
    )
    r.texte(
        "L’essai rejoue les mêmes clés. Les deux titulaires retrouvent chacun 14 dossiers et leur propre article. Un second appel identique reprend le reçu d’origine sans ajouter de retour.",
        "note",
    )
    source(r, "projets/services/echeances, garantie.sialors et scripts/echeances.py. Tous les dossiers sont fictifs.")

    r.page(
        "Les dates et les options",
        "Effacer ou laisser en place ?",
        "Une date indique un jour civil. Une durée compte les secondes. Une clé absente dans la demande de modification a un sens différent d’un effacement ou d’une valeur égale à zéro.",
    )
    r.inter("Calculer le jour civil trente jours après le 30 janvier 2028")
    r.code('''utiliser temps
programme limite
  soit achat = valeur(temps.lireDate("2028-01-30"))
  afficher temps.ajouterJours(achat, 30)
  afficher temps.secondes(valeur(temps.lireDuree("2 h")))
fin''')
    r.texte(
        "Le terminal et le navigateur affichent 2028-02-29 et 7200. Le 29 février 2100 est refusé. Pour une saisie libre, appeler valide avant valeur. Une durée accepte un entier positif ou nul en s, min, h ou j."
    )
    r.inter("Si les frais actuels valent 0,000001")
    r.tableau(["Champ de PATCH", "fourni", "valide", "Frais conservés en base"], [
        ["Clé omise", "faux", "faux", "0,000001"],
        ['"frais": null', "vrai", "faux", "NULL"],
        ['"frais": 0', "vrai", "vrai", "0"],
    ])
    r.texte(
        "Le projet demande au moins un changement par requête. Si la clé des frais est absente, la demande peut porter sur la seule échéance. Les frais négatifs ou supérieurs au montant sont refusés."
    )
    r.texte(
        "Le calendrier va de 0001 à 9999, sans fuseau. En base, un jour devient un entier AAAAMMJJ et un montant un entier de millionièmes. Après écriture, un NULL seul ne révèle plus l’intention de départ.",
        "note",
    )
    source(r, "projets/programmes/calendrier, contrat echeances-openapi.json et référence du langage.")

    r.page(
        "Les lectures autorisées",
        "Garder la bonne page.",
        "On recherche les dossiers du 29 février au 31 mars 2028, entre 10 et 100,000001 inclus. Le titulaire est imposé par le service. À date égale, le code départage les lignes.",
    )
    r.tableau(["Cas", "Jour", "Montant", "Sort du dossier"], [
        ["R01", "29 février", "10,000000", "Les deux bornes basses sont incluses."],
        ["R02", "29 février", "100,000002", "Le montant est trop élevé."],
        ["R03", "31 mars", "100,000001", "Les deux bornes hautes sont incluses."],
        ["R04", "1er avril", "50,000000", "La date dépasse la période."],
        ["R05", "Non fixé", "50,000000", "Sans échéance, le filtre l’écarte."],
    ])
    r.inter("Demander la suite")
    r.texte(
        "La première page ne donne aucun jour de reprise et laisse le code vide. Pour la suivante, envoyer le jour et le code du dernier résultat ensemble. Le curseur les exclut, dans les deux sens de tri. La limite va de 1 à 200."
    )
    r.texte(
        "Un ajout derrière le curseur pourra apparaître. Un ajout avant lui reste en amont. Si une échéance change entre les lectures, une ligne peut être sautée ou apparaître deux fois. Utiliser une copie figée pour un export exhaustif.",
        "note",
    )
    r.inter("Retrouver la commande du même titulaire")
    r.code("index commande vers commandes avec Rapprochement")
    r.texte(
        "La déclaration relie deux tables privées. Le moteur vérifie la clé et les deux structures, puis lie les valeurs. Une cible absente est exclue. La jointure n’accorde aucun droit d’écriture et ne supprime aucune ligne en cascade."
    )
    source(r, "services/requetes.go, programme/effets.go et les actions filtrer et rapprocher du projet.")

    r.page(
        "Le changement de schéma",
        "Essayer avant de valider.",
        "Arrêtez le service et les autres clients. Gardez une sauvegarde vérifiée dans un lieu privé. Préparez une copie et le projet cible verrouillé sous le nom suivi.",
    )
    r.code("""siac migration suivi plan --base retours.db
siac migration suivi essayer --base retours.db
siac migration suivi appliquer LOT --base retours.db
siac migration suivi etat --base retours.db""", "sh")
    r.tableau(["Étape", "Ce que l’opérateur vérifie"], [
        ["plan", "Relire les tables, les index, les quantités et les empreintes. Le service reste arrêté."],
        ["essayer", "Le pilote transforme une copie temporaire puis annule la transaction. Relever l’identifiant rendu."],
        ["appliquer", "Remplacer LOT par cet identifiant. Une divergence exige un nouvel essai et une nouvelle décision."],
        ["etat", "Après une déconnexion, vérifier si la transaction a été validée. Répéter le même lot appliqué ne le double pas."],
    ])
    r.inter("Ce qui reste exclu")
    r.texte(
        "L’exercice ajoute trois champs facultatifs en fin de table. Une suppression, un renommage, un déplacement, un changement de clé, de visibilité ou de type appellent une procédure spécifique. Un seul lot peut être actif."
    )
    r.texte(
        "Prévoir la place pour la copie, les journaux et la conservation. Sur PostgreSQL, substituer le nom de la variable de connexion au chemin, conserver les droits dans l’environnement et tester la restauration dans une base distincte.",
        "note",
    )
    source(r, "services/plan.go, services/migration.go et procédure détaillée dans projets/services/echeances/README.md.")

    r.page(
        "Les interruptions",
        "Ne pas deviner l’état de la base.",
        "Treize interruptions contrôlées et quatre arrêts brutaux de processus éprouvent le passage au nouveau schéma et le retour sur chaque pilote.",
    )
    r.tableau(["Dernière opération", "État attendu", "Suite possible"], [
        ["Ajout en cours", "Initial", "Refaire l’essai après contrôle de la copie."],
        ["Validation terminée", "Appliqué", "Relire le lot et les reçus. Éviter un second ajout."],
        ["Retrait en cours", "Appliqué", "Vérifier les écritures tardives avant de revenir."],
        ["Retour validé", "Revenu", "Relire les champs archivés. Rouvrir l’ancien projet."],
    ])
    r.code("""siac migration suivi rapprocher LOT --base retours.db
siac migration suivi relire LOT --base retours.db
siac migration suivi retour LOT --base retours.db""", "sh")
    r.texte(
        "Avant le retour, garder aussi la sauvegarde récente. Relire donne au plus 50 mutations. Passer la valeur de suite après LOT pour continuer. Une modification garde les deux états. Une suppression conserve la dernière ligne dans le journal."
    )
    r.texte(
        "Le compteur et le lien au reçu bloquent le retour si une mutation ou sa réponse manque. La base garde les compléments dans une table privée vérifiée. Le premier schéma retrouve les lignes actuelles, y compris l’effet des suppressions.",
        "note",
    )
    r.texte(
        "Les écritures manuelles hors service échappent à ce contrôle. Limiter l’accès aux copies et aux journaux, décider de leur durée de conservation et contrôler les livraisons externes avant toute répétition."
    )
    source(r, "services/migration_test.go et scripts/echeances.py. Arrêt de processus, sans simulation de panne physique.")

def autres_temps(pilote=None):
    series = lire("dev.7-controle/reprises").values()
    temps = [d["restaurationNS"] for serie in series
             for d in serie["restauration" if pilote else "reprise-linux"]
             if not pilote or d["pilote"] == pilote]
    assert len(temps) == 4 and min(temps) > 0
    return ms(min(temps)) + " à " + ms(max(temps)) + " ms"


def reprises(r):
    lignes = []
    controles = []
    for lettre, donnees in campagnes("restauration"):
        assert len(donnees) == 4
        for d in donnees:
            assert d["origine"] == "2.0.0-dev.6" and d["version"] == VERSION
            assert d["ecritures"] == 56 and d["aExaminer"] == 28
            assert d["lignes"]["sa_requetes"] == 60
            assert all(d["lignes"][n] == 28 for n in ("metier_dossiers", "sa_avis", "sa_messages"))
            controles.append(d)
            lignes.append([d["pilote"] + " · " + lettre, d["outil"], *[
                ms(d[k + "NS"]) for k in ("essai", "application", "sauvegarde", "restauration", "retour")
            ]])

    r.page(
        "Le retour en service",
        "Jusqu’à la première réponse HTTP.",
        "Les deux exécutables de la dev.6 ouvrent chacun leur base. La dev.7 migre, ajoute les écritures et sauvegarde. Sur une autre copie, la dev.7 reprend, revient au premier schéma et laisse la dev.6 relire les données.",
    )
    r.tableau(["Base", "Outil", "Essai", "Ajout", "Copie", "Reprise", "Retour"], lignes, True)
    r.texte(
        "Chaque valeur en millisecondes correspond à un passage. A et B désignent les deux campagnes. La copie mesure la fabrication de la sauvegarde. La reprise commence à sa restauration et se termine à la première lecture HTTP vérifiée, après le contrôle du lot et le démarrage."
    )
    r.inter("Les quatre observations de chaque pilote")
    bornes = []
    for pilote in ("SQLite", "PostgreSQL"):
        valeurs = [d["restaurationNS"] for d in controles if d["pilote"] == pilote]
        bornes.append(f"{pilote} de {ms(min(valeurs))} à {ms(max(valeurs))} ms")
    r.texte("Les temps observés vont sur " + " et sur ".join(bornes) + ". L’essai utilise une copie SQLite locale et une restauration PostgreSQL par pg_restore, dans une base vide du même serveur.", "note")
    r.texte(
        "La vérification des 28 dossiers, des 28 avis, des 28 événements et du journal complet suit la première réponse. Le temps pour détecter la panne, décider, transférer la sauvegarde ou obtenir les accès reste hors mesure."
    )
    r.texte("Pendant les tests du site, deux séries de contrôle ont donné " + autres_temps("SQLite") + " sur SQLite et " + autres_temps("PostgreSQL") + " sur PostgreSQL.")
    source(r, "restauration-v2.json, sa confirmation et dev.7-controle/reprises-v2.json. Un seul Mac, connexion locale.")

    r.page(
        "La copie sous Linux",
        "Changer de système et relire.",
        "Une copie SQLite de 225 280 octets produite sur Mac est transférée à deux machines virtuelles Linux sans réseau. Le programme de reprise reçoit aussi l’inventaire attendu et les deux versions du projet.",
    )
    lignes = []
    for lettre, donnees in campagnes("reprise-linux"):
        assert [d["architecture"] for d in donnees] == ["arm64", "amd64"]
        for d in donnees:
            assert d["octets"] == 225280
            assert [d[k] for k in ("dossiers", "avis", "evenements", "recus", "ecritures")] == [28, 28, 28, 60, 56]
            lignes.append([d["architecture"] + " · " + lettre, ms(d["restaurationNS"]), d["dossiers"], d["avis"], d["evenements"], d["recus"], d["ecritures"]])
    r.tableau(["Linux", "Reprise ms", "Retours", "Avis", "Événements", "Reçus", "Écritures"], lignes)
    r.inter("Ce que mesure l’invité")
    r.texte(
        "Le chronomètre part à la copie du fichier en mémoire dans l’invité, inclut le contrôle des empreintes et l’ouverture du service, puis s’arrête après la première action vérifiée en appel direct. Le démarrage de la machine et le transfert sont exclus."
    )
    r.texte(
        "Le programme vérifie ensuite tous les retours des deux titulaires, relit le journal sur deux pages de 50 et 6 mutations et revient au premier schéma. Il compare de nouveau le journal et relit les 28 retours avec le projet initial."
    )
    r.inter("Ce qui demande une décision")
    r.texte(
        "Les 28 dossiers ont une échéance que le premier schéma ne sait pas afficher. Le responsable examine les compléments conservés, puis décide lesquels réutiliser ou corriger. Aucune réinjection ne se fait automatiquement.",
        "note",
    )
    r.texte(
        "Il s’agit de machines virtuelles sur le même hôte. L’essai ne mesure ni l’intervention d’une personne ni une reprise sur un deuxième site physique. PostgreSQL a été restauré sur le Mac."
    )
    r.texte("Pendant les tests du site, les quatre autres redémarrages ont pris " + autres_temps() + ". Le contrôle du contenu reste identique.")
    source(r, "reprise-linux-v2.json, sa confirmation, dev.7-controle/reprises-v2.json et scripts/reprise_linux.go.")


def decouvrir(r):
    r.page(
        "La galerie",
        "Quand la mer monte.",
        "Dans la galerie, choisissez « Faire émerger une île ». À la ligne 2, changez le niveau de la mer de 5 à 10. Combien de parcelles restent au-dessus de l’eau ?",
    )
    # La réponse de référence est produite par les deux lecteurs. La ligne 8
    # soustrait la mer à la hauteur, sans modifier le terrain entre deux essais.
    module = (ROOT / "site/dist/panorama.mjs").read_text().strip()
    fiches = json.loads(module.removeprefix("export const fiches = ").removesuffix(";"))
    ile = next(f for f in fiches if f["nom"] == "relief")
    code = ile["source"].splitlines()
    assert len(fiches) == 24 and ile["avant"] == "mer = 5" and ile["apres"] == "mer = 10"
    assert code[7].endswith(" + roche - mer")
    r.code(code[1].strip() + "\n" + code[7].strip())
    valeurs = [int(h) for h in ile["sortie"].splitlines()]
    assert len(valeurs) == 361
    cartes, comptes = [], []
    for niveau in (5, 10):
        hauteurs = [h + 5 - niveau for h in valeurs]
        comptes.append(sum(h > 0 for h in hauteurs))
        cellules = []
        for i, h in enumerate(hauteurs):
            teinte = ("#155069" if h < -2 else "#268194" if h <= 0 else
                      "#ffd07c" if h <= 2 else "#92d5a0" if h <= 5 else
                      "#389c70" if h <= 9 else "#10583f")
            cellules.append(f'<rect x="{i % 19}" y="{i // 19}" width="1" height="1" fill="{teinte}"/>')
        legende = f"Niveau {niveau} · {comptes[-1]} parcelles émergées"
        cartes.append('<div style="flex:1 1 13em;text-align:center">'
                      f'<svg viewBox="0 0 19 19" role="img" aria-label="{legende}" shape-rendering="crispEdges" '
                      'style="display:block;margin:0 auto .6em;width:min(100%,13em);border-radius:.55em">'
                      + "".join(cellules) + f'</svg><strong>{legende}</strong></div>')
    assert comptes == [251, 99]
    r.corps.append('<div style="display:flex;gap:1.1em;flex-wrap:wrap;margin:1.55em auto 1.1em">' + "".join(cartes) + "</div>")
    r.texte(
        "La ligne 8 donne une hauteur relative pour chacune des 361 parcelles. La carte vue de dessus colore en bleu les valeurs négatives ou nulles. Le nombre de parcelles émergées passe de 251 à 99. La galerie utilise les mêmes nombres pour dessiner le relief en perspective."
    )
    r.inter("Trois autres expériences parmi les 24 programmes")
    r.tableau(["Exemple", "Changer", "Observer"], [
        ["Métro", "12 minutes deviennent 2", "Le meilleur trajet passe de 14 à 9 minutes."],
        ["Arbre", "8 étages deviennent 6", "Le nombre de branches passe de 255 à 63."],
        ["Sonar", "60 devient 20", "L’anomalie signalée disparaît."],
    ])
    r.texte(
        "Le parcours de formation réunit 42 exercices de programmation et 24 leçons sur les règles. Pour le réseau, le navigateur vérifie les permissions demandées. Seul le terminal peut ouvrir le port.",
        "note",
    )
    source(r, "exemples/panorama, site/verifier-panorama.mjs et site/tests/panorama.mjs.")


def editer(r):
    r.page(
        "L’autocomplétion",
        "Écrire avec les noms du projet.",
        "Dans l’éditeur du calendrier, tapez un point après temps. Le module importé propose ses opérations. Dans la fonction echeance, tapez r. pour retrouver les champs de Retour.",
    )
    r.code("""fonction echeance(r : Retour) : date
  retourner temps.ajouterJours(r.achat, 30)
fin""")
    r.texte(
        "Après la virgule, l’aide attend un entier. Elle privilégie les noms du fichier et les membres des modules ouverts. Les opérations réseau suggérées tiennent compte du protocole déclaré et ne donnent aucun droit."
    )
    r.tableau(["Geste", "Effet attendu"], [
        ["Une lettre ou un point", "Proposer des noms compatibles avec l’emplacement."],
        ["Compléter ou Ctrl + Espace", "Demander les suggestions, même si Auto est coupé."],
        ["Flèches, puis Entrée ou Tab", "Sélectionner et insérer. Un toucher permet aussi de choisir."],
        ["Tab et Maj + Tab", "Parcourir les champs et reporter les noms liés."],
        ["Échap", "Fermer l’aide sans modifier le texte."],
        ["Annuler, puis rétablir", "Retrouver le mot initial, puis le remplacement."],
    ])
    r.texte(
        "L’aide reste locale. Les 119 cas vérifient notamment les accents, les portées, les signatures, les commentaires et les chaînes. Les 12 éditeurs ont été essayés sur 15 parcours avec trois moteurs de navigateur.",
        "note",
    )
    r.texte(
        "L’analyse du texte saisi est partielle. Vérifiez ensuite le programme entier avec le moteur. Pour travailler sans réseau, ouvrez Editeur.html avec le fichier principal et ses modules. Ctrl ou ⌘ + S télécharge une copie du fichier actif."
    )
    source(r, "site/src/suggestions.mjs, site/src/completion.mjs, site/tests/suggestions.mjs et completion.mjs.")

    r.page(
        "L’atelier",
        "Trois essais à refaire soi-même.",
        "Ouvrez Formation, puis le projet sur les échéances. Le parcours commence par une coupure simulée. Les deux exercices suivants exécutent du vrai SiAlors dans le navigateur.",
    )
    r.inter("1. Choisir quand le service perd sa réponse")
    r.texte(
        "Essayez le changement sur copie. Interrompez avant la validation, consultez l’état et reprenez. Refaites le parcours avec une coupure juste après la validation. Le second passage retrouve le changement déjà appliqué."
    )
    r.inter("2. Modifier le dernier chiffre")
    r.tableau(["Retour", "Situation", "Décision initiale"], [
        ["P1", "29 février · 10", "Retenu au premier jour."],
        ["P2", "31 mars · 100,000002", "Écarté ligne 7, au-dessus du plafond."],
        ["P3", "1er mars · 12,50", "Écarté ligne 5, autre titulaire."],
        ["P4", "1er avril · 40", "Écarté ligne 6, après la période."],
        ["P5", "31 mars · 100,000001", "Retenu au plafond inclus."],
    ])
    r.texte(
        "Portez le maximum à 100,000002. Le nombre de retours retenus passe de deux à trois. Sélectionnez P2 pour retrouver la ligne exécutée et son effet."
    )
    r.inter("3. Changer le programme")
    r.texte(
        "Dans la fonction echeance, remplacez 30 par 31, puis exécutez. La date passe du 29 février au 1er mars. Effacez le nom du champ après r. et réinsérez achat depuis les propositions."
    )
    r.texte(
        "La simulation n’ouvre aucune base. L’archive permet de refaire l’exercice sans connexion. L’export reste sur l’appareil.",
        "note",
    )
    source(r, "formation?projet=echeances, projets/controles/periode.csv et projets/programmes/calendrier.")

def mesures(r):
    noms = {"echeancier": "Délai", "periode": "Période", "rapprochement": "Écriture"}
    jeux = list(campagnes("donnees"))
    lignes, retards = [], []
    for lettre, d in jeux:
        assert d["version"] == VERSION and len(d["ordres"]) == 8
        for nom, titre in noms.items():
            cas = d["cas"][nom]
            assert cas["dossiers"] == 10000 and sum(cas["distribution"].values()) == 10000
            temps = cas["stats"]
            lignes.append([titre + " · " + lettre, *[ms(temps[k]["p50"]) for k in LANGUES], ms(temps["SiAlors"]["p95"])])
            retards.append(temps["Go"]["p50"] < temps["JavaScript"]["p50"] < temps["SiAlors"]["p50"] < temps["Python"]["p50"])
    r.page(
        "Les quatre langages",
        "Le prix des trois règles.",
        "Pour chaque situation, les quatre programmes reçoivent les mêmes 10 000 lignes en mémoire. Nous contrôlons l’action, la proposition et le numéro de ligne de chaque réponse après la mesure.",
    )
    r.tableau(["Lot", "SiAlors", "Go", "JavaScript", "Python", "P95 SiAlors"], lignes)
    r.texte(
        "Médianes en millisecondes par lot et 95ᵉ centile de SiAlors. Chaque campagne fait varier huit fois l’ordre de passage. Trois tours de chauffe puis quinze mesures par ordre donnent 120 durées. Les lectures de fichiers, le réseau et SQL sont exclus."
    )
    assert all(retards)
    r.texte(
        "Dans chacun de ces six essais, Go direct est le plus rapide, suivi de JavaScript, de SiAlors puis de Python. Le coût du calcul du délai est le plus élevé des trois règles pour SiAlors.",
        "note",
    )
    r.inter("Quelles réponses conserver ?")
    r.tableau(["Cas", "Conserver", "Proposer", "Vérifier"], [
        [noms[n], *[entier(sum(jeux[0][1]["cas"][n]["distribution"].get(str(x), 0) for x in group)) for group in groupes]]
        for n, groupes in [("echeancier", [[9], [7, 8], [6]]), ("periode", [[5, 6, 7], [8], []]), ("rapprochement", [[10], [9], [7, 8]])]
    ], True)
    r.texte(
        "Le rapprochement lit un reçu, un événement, deux montants et la présence d’un complément. Il vérifie une règle isolée. La restauration et la relecture du journal sont mesurées séparément."
    )
    source(r, "donnees-v2.json et sa confirmation. Mac arm64, Go 1.27.5, Node 24.19.0 et Python 3.14.6.")

    requetes = list(campagnes("requetes"))
    r.page(
        "Le coût des requêtes",
        "Aller au-delà du 18 000ᵉ résultat.",
        "Sur 48 000 retours, deux titulaires ont chacun 24 000 lignes, dont 20 308 admissibles. Les deux bases rendent les mêmes pages de 50 lignes. Les valeurs sont des millisecondes par page.",
    )
    lignes, graphe = [], []
    for lettre, d in requetes:
        assert d["lignes"] == 48000 and d["profondeur"] == 18000 and d["page"] == 50
        for nom in ("SQLite", "PostgreSQL"):
            base = d["pilotes"][nom]
            assert base["admissibles"] == 20308
            q = base["mesures"]
            graphe.append((nom + " " + lettre, q["profonde-sans"]["p50"], q["profonde-avec"]["p50"]))
            for index in ("sans", "avec"):
                assert q["profonde-" + index]["empreinte"] == q["decalage-" + index]["empreinte"]
                lignes.append([nom + " " + lettre, index, *[
                    ms(q[k + "-" + index]["p50"]) for k in ("debut", "profonde", "inverse", "decalage")
                ], ms(q["profonde-" + index]["p95"])])
    r.tableau(["Base", "Index", "Début", "18 000", "Inverse", "OFFSET", "P95 à 18 000"], lignes, True)
    r.graphique(graphe, "Médianes de la page profonde en millisecondes", "Sans index de date", "Avec index de date")
    r.texte(
        "Chaque case résume 60 lectures. Les quatre premières mesures de temps donnent la médiane. Le P95 porte sur le curseur croissant en profondeur. La lecture inclut droits, transaction et JSON. Le témoin OFFSET mesure du SQL direct."
    )
    r.texte(
        "Le premier essai SQLite avec index prenait 1,071 puis 1,076 ms en profondeur. Resserrer la borne au jour du curseur avant de comparer le couple jour et code réduit les lignes parcourues. Les deux séries finales restent sous 0,220 ms sur ce poste."
    )
    source(r, "requetes-v2.json, sa confirmation et dev.7-pilote. Un lecteur à la fois, sans réseau distant.")

    r.page(
        "Les contrôles IA",
        "Combien faut-il relire ?",
        "Le classifieur embarqué conserve ses deux réglages. Les mêmes 100 réclamations fictives de confirmation servent aux deux campagnes. Le temps par message est en microsecondes, sans intervention humaine.",
    )
    lignes = []
    for lettre, donnees in campagnes("classement"):
        for cle, titre in [("second", "Prudent"), ("equilibre", "Élargi")]:
            x = donnees["confirmation"][cle]["comptes"]["tous"]["supervision"]
            lignes.append([titre + " " + lettre, x["justes"], x["graves"], x["autres"], x["relectures"], us(x["mediane"]), us(x["p95"])])
    r.tableau(["Réglage", "Justes", "Graves", "Autres erreurs", "À relire", "Médiane", "P95"], lignes, True)
    r.texte(
        "L’accord de deux avis ne garantit pas le bon sujet. Le réglage élargi laisse moins de dossiers à relire mais produit trois erreurs graves. Le réglage prudent garde 94 dossiers pour une personne. Aucun entraînement expérimental externe n’entre dans ces mesures.",
        "note",
    )
    r.inter("Quatre calculs indépendants")
    lignes = []
    for lettre, donnees in campagnes("vigilance-temps"):
        for nom, titre in [("volume", "Volume"), ("vigilance", "Alerte"), ("messages", "Avis"), ("concordance", "Accord")]:
            x = donnees["cas"][nom]
            lignes.append([titre + " · " + lettre, entier(x["dossiers"]), *[ms(x["stats"][k]["p50"]) for k in LANGUES]])
    r.tableau(["Cas", "Entrées", *LANGUES], lignes, True)
    r.texte(
        "Médianes en millisecondes par lot. Le volume est une prévision, l’alerte surveille les écarts. L’avis classique et l’accord sur cinq faits ne reproduisent pas à eux seuls le travail de supervision."
    )
    source(r, "classement-v2.json et vigilance-temps-v2.json, premières séries et confirmations.")


def historique(r):
    a = lire("duel")["cas"]
    b = lire("deux")["cas"]
    assert len(a) == len(b) == 16 and [x["id"] for x in a] == [x["id"] for x in b]

    def rapide(ens, n):
        return sum(
            x["stats"]["SiAlors" + str(n)]["p50"] < x["stats"]["Go" + str(n)]["p50"]
            for x in ens
        )

    noms = {
        "site": "Support",
        "varie": "Réponses",
        "reserve": "Stock",
        "diffusion": "Brouillon",
        "rendement": "Cadence",
        "echeance": "Échéance",
        "export": "Export",
        "qualite": "Qualité",
        "location": "Location",
        "entretien": "Entretien",
        "achats": "Achats",
        "tri": "Tri",
        "recours": "Recours",
        "colisage": "Cartons",
        "uniques": "Doublons",
        "relais": "Relais",
    }
    r.page(
        "Les règles historiques",
        "Les seize métiers restent mesurés.",
        "Chaque politique compare les décisions avant et après sur 10 000 dossiers. Les 20 000 avis de chaque scénario ont été contrôlés. Les temps médians en millisecondes proviennent de cent séries.",
    )
    r.tableau(
        ["Métier", "SA 1", "Go 1", "SA 2", "Go 2", "SA 4", "Go 4"],
        [
            [
                noms[x["id"]],
                *[
                    num(c["stats"][k + str(n)]["p50"], 3)
                    for n, c in [(1, x), (2, y), (4, x)]
                    for k in ("SiAlors", "Go")
                ],
            ]
            for x, y in zip(a, b, strict=True)
        ],
        True,
    )
    r.texte(
        f"SA désigne SiAlors. Le chiffre indique le nombre de processeurs logiques. La médiane de SiAlors est plus basse dans {rapide(a, 1)} cas sur 16 avec un processeur, {rapide(b, 2)} avec deux et {rapide(a, 4)} avec quatre."
    )
    r.texte(
        "Les deux programmes lisent le texte déjà en mémoire. Le disque, la compilation et la comparaison exhaustive des réponses restent hors du chronomètre. Les plafonds de processeurs sont les mêmes des deux côtés."
    )
    source(
        r,
        "duel-v2.json, deux-v2.json et comparatif-v2.json. Le comparatif à quatre langages conserve chaque résultat.",
    )

    flux = lire("flux")["cas"]
    longs = [lire("latences", q)["cas"] for q in (False, True)]
    assert len(flux) == len(longs[0]) == len(longs[1]) == 18
    assert all([x["id"] for x in s] == [x["id"] for x in flux] for s in longs)
    rangs = {
        k: sum(c["stats"]["Dev7"][k] < c["stats"]["GoCompact"][k] for c in longs[0])
        for k in ("p50", "p95", "p99")
    }
    r.page(
        "Les fichiers",
        "Dix mille valeurs par fichier.",
        "Chaque programme lit les valeurs et écrit sa réponse en mémoire. Le calcul spécialisé de Go combine lecture et traitement. Les temps ci-dessous sont les médianes de 40 fichiers, en microsecondes.",
    )
    r.tableau(
        ["Situation", "SiAlors", "Go optimisé", "JavaScript", "Python"],
        [
            [
                x["id"],
                *[
                    us(x["stats"][k]["p50"])
                    for k in ("SiAlors", "GoCompact", "JavaScript", "Python")
                ],
            ]
            for x in flux
        ],
        True,
    )
    r.texte(
        f"Sur une autre série de 1 200 fichiers par situation, SiAlors devance Go optimisé sur {rangs['p50']} médianes, {rangs['p95']} P95 et {rangs['p99']} P99 sur 18. Le fichier compte des lignes et des unités différentes selon le scénario."
    )
    source(
        r,
        "flux-v2.json et latences-v2.json. Les 18 identifiants correspondent aux programmes du dossier banc/flux.",
    )

    plus = [
        a["id"]
        for a, b in zip(*longs, strict=True)
        if all(c["stats"]["Dev7"]["p99"] > c["stats"]["Dev6"]["p99"] for c in (a, b))
    ]
    r.page(
        "Les régressions",
        "Où le P99 augmente-t-il ?",
        f"Le P99 augmente dans les deux séries sur {len(plus)} scénarios. Les fichiers concernés sont "
        + ", ".join("« " + identifiant + " »" for identifiant in plus)
        + ". Chaque colonne indique des microsecondes par fichier.",
    )
    r.tableau(
        ["Fichier", "Dev.6 · A", "Dev.7 · A", "Dev.6 · B", "Dev.7 · B"],
        [
            [
                x["id"],
                *[
                    num(c["stats"][k]["p99"] / 1e3, 1)
                    for c in (x, y)
                    for k in ("Dev6", "Dev7")
                ],
            ]
            for x, y in zip(*longs, strict=True)
        ],
        True,
    )
    r.texte(
        "Après tri des 1 200 durées, le P99 est la 1 188ᵉ valeur. Sur les retards, le P99 baisse au premier essai et monte au second. Les différences peuvent venir de la charge du poste. Les ralentissements reproductibles méritent un examen séparé."
    )
    source(
        r,
        "latences-v2.json et dev.7-confirmation/latences-v2.json. Deux campagnes, chacune sur 21 600 fichiers.",
    )


def suites(r):
    dest, verification = [lire("destinations", q)["cas"] for q in (False, True)]
    r.page(
        "Les colis",
        "Le tri dépend des destinations.",
        "Les quatre fichiers contiennent chacun 10 000 colis. Les deux campagnes comprennent soixante lots par situation. Les durées médianes sont en millisecondes.",
    )
    titres = {
        "equilibre": "Équilibre",
        "absentes": "Villes vides",
        "pointe": "Pointe",
        "tarifs": "Tarifs JSON",
    }
    r.tableau(
        ["Profil", "Dev.6", "Dev.7", "Go", "JavaScript", "Python"],
        [
            [titres[c["id"]], *[ms(c["stats"][k]["p50"]) for k in ("Dev6", *LANGUES)]]
            for c in dest
        ],
    )
    r.graphique(
        [
            (
                titres[x["id"]],
                x["stats"]["SiAlors"]["p50"],
                y["stats"]["SiAlors"]["p50"],
            )
            for x, y in zip(dest, verification, strict=True)
        ],
        "Médianes de SiAlors en millisecondes",
        "Première campagne",
        "Seconde campagne",
    )
    lent = [
        titres[x["id"]]
        for x, y in zip(dest, verification, strict=True)
        if all(c["stats"]["SiAlors"]["p50"] > c["stats"]["Dev6"]["p50"] for c in (x, y))
    ]
    r.texte(
        "Quand une ville concentre les colis, toutes les autres destinations doivent rester visibles. Pour les tarifs, chaque groupe et chaque réponse JSON sont rapprochés hors chronomètre."
    )
    r.texte(
        "La médiane augmente dans les deux campagnes pour "
        + ", ".join("« " + x + " »" for x in lent)
        + "."
        if lent
        else "Aucun des quatre profils ne ralentit dans les deux campagnes."
    )
    r.inter("Les mêmes numéros dans une collection")
    quais = lire("quais")
    var = lire("variations")
    r.tableau(
        ["Identifiants", "Dev.6", "Dev.7", "Go", "Go dense"],
        [
            [
                titre,
                *[
                    us(x["stats"][k]["p50"])
                    for k in ("Dev6", "SiAlors", "Go", "GoDense")
                ],
            ]
            for titre, x in [
                ("Courants", quais),
                ("Décalés", var["decalage"]),
                ("Dispersés", var["disperses"]),
                ("Concentrés", var["pointe"]),
            ]
        ],
        True,
    )
    source(
        r,
        "Dernier tableau en µs par lot. Voir destinations-v2.json, sa confirmation, quais-v2.json et variations-v2.json.",
    )

    editions = [lire("editeurs", q)["cas"] for q in (False, True)]
    compil = [lire(n) for n in ("mediane160", "seconde")]
    r.page(
        "Les outils",
        "De l’erreur à la correction.",
        "L’éditeur ouvre le même fichier, signale la même position et reçoit la même correction. Les lecteurs sialors et siac ont été testés. Voici les médianes de siac, en microsecondes.",
    )
    r.tableau(
        ["Fichier", "Erreur 6", "Erreur 7", "Corrigé 6", "Corrigé 7"],
        [
            [
                c["nom"] + " · " + nom,
                *[
                    us(c["stats"]["siac-dev" + version][op]["p50"])
                    for op in ("diagnostic", "correction")
                    for version in ("6", "7")
                ],
            ]
            for nom, cas in zip(("A", "B"), editions, strict=True)
            for c in cas
        ],
        True,
    )
    r.inter("Compiler neuf sources identiques")

    def fiches(j):
        return [x for x in j["autonomie"]["cas"] if x["Phase"] == "compilation"]

    rows = []
    for a, b, c, d in zip(
        *[fiches(t[k]) for t in compil for k in ("A", "B")], strict=True
    ):
        assert len({x["Empreinte"] for x in [a, b, c, d]}) == 1
        rows.append([a["Nom"], *[us(x["SiAlors"]["P50"]) for x in (a, b, c, d)]])
    r.tableau(["Source", "Dev.6 A", "Dev.7 A", "Dev.6 B", "Dev.7 B"], rows, True)
    r.texte(
        "Deux campagnes de 160 mesures par lecteur et par source. Pour retrouver une ancienne compilation, le cas achats conserve sa source historique. Les services actuels ont leurs propres contrôles."
    )
    source(
        r,
        "editeurs-v2.json et sa confirmation, mediane160-v2.json et seconde-v2.json. Les deux tableaux sont en µs.",
    )

    r.page(
        "Les services",
        "Les rafales varient selon l’essai.",
        "Cent connexions soumettent 10 000 messages avec SQLite. Les mêmes clés et contenus sont vérifiés. Chaque campagne compte 24 passages en continu et douze en rafales.",
    )
    rows = []
    for mode in ("continu", "rafales"):
        for nom, serie in [*campagnes(mode), ("C", lire("dev.7-controle/" + mode))]:
            jeu = serie["cas"]

            def milieu(chemin, cle, observations=jeu):
                return median(v[cle] for v in observations[chemin])

            av, ap = [milieu(k, "debit") for k in ("Dev6", "Dev7")]
            rows.append(
                [
                    mode.capitalize() + " " + nom,
                    entier(av),
                    entier(ap),
                    delta(ap, av),
                    *[ms(milieu(k, "p99Ns")) for k in ("Dev6", "Dev7")],
                ]
            )
    r.tableau(["Régime", "Dev.6 /s", "Dev.7 /s", "Débit", "P99 · 6", "P99 · 7"], rows)
    r.texte(
        "Le débit est exprimé en reçus par seconde. Un résultat élevé est préférable. Le P99 est la médiane des P99 par passage, en millisecondes. Le contrôle C, sans autre banc en parallèle, ne retrouve pas la baisse en rafales des séries A et B. La charge du poste a varié pendant les essais."
    )
    r.inter("Calculer puis écrire les décisions")
    r.tableau(
        ["Métier", "Changements", "Identiques", "Calcul ms", "JSON ms"],
        [
            [
                ("Retours" if c["id"].startswith("retours") else "Support")
                + " · "
                + nom,
                entier(c["categories"]["action"]),
                entier(c["categories"]["identique"]),
                ms(c["stats"]["SiAlors"]["calcul"]["p50"]),
                ms(c["stats"]["SiAlors"]["rapport"]["p50"]),
            ]
            for nom, q in (("A", False), ("B", True))
            for c in lire("avis", q)["cas"]
            if c["dossiers"] == 10000
        ],
    )
    r.texte(
        "Après redémarrage, les 10 000 reçus de retour ont été rapprochés des décisions initiales. La comparaison de 20 000 avis sur 100 pages conserve toutes les tables et tous les messages. Les dossiers inchangés figurent aussi dans le rapport."
    )
    source(
        r,
        "continu-v2.json, rafales-v2.json, avis-v2.json et confirmations. Contrôle supplémentaire dans dev.7-controle.",
    )



def livraison(r, apercu):
    r.page(
        "La diffusion",
        "Retrouver la même édition partout.",
        "Les quatre pieds de page conduisent au journal. La première fiche ouvre le projet des échéances. La version des ateliers, du moteur WebAssembly et de la documentation des assistants doit être identique.",
    )
    r.tableau(["Point de contrôle", "Contenu vérifié"], [
        ["Moteur", "Deux lecteurs, compilation reproductible, isolation, droits, refus, erreurs et décimaux."],
        ["Compatibilité", "Seize états antérieurs de la 0.9.0 à la dev.6, dont l’interruption et le retour."],
        ["Navigateur", "Chrome, WebKit et Firefox. Douze éditeurs, quinze parcours de saisie et 119 contextes."],
        ["Site", "24 exemples, 66 exercices, deux thèmes, clavier, zoom et mouvements réduits dès 320 px."],
        ["Archives", "Un éditeur et cinq ateliers autonomes. Version et intégrité des distributions privées."],
    ])
    if not apercu:
        x = lire("distribution")
        assert x["version"] == VERSION
        v = x["validations"]
        assert len(v["mesures"]) == 26 and len(v["confirmationProjets"]) == 12 and len(v["controleStockage"]) == 3
        aide = v["assistantsSaisie"]
        assert (aide["editeursEnLigne"], aide["parcours"], aide["contextes"], aide["lettresMin"]) == (12, 15, 119, 1)
        assert v["llms"]["documentsGETetHEAD"] == {"public": 177, "paquet": 177}
        assert v["llms"]["galerie"] == aide["programmesGalerie"] == 24
        assert v["migrationDonnees"]["ecrituresTardives"] == 56 and v["editeurLocal"]
        p = v["publication"]
        assert p["version"] == VERSION and p["pourcentage"] == 100 and p["fichiers"] == v["fichiersSite"]
        r.texte(
            f"Le Worker statique n° {p['numero']} dessert 100 % du trafic. Les {p['fichiers']} fichiers publics correspondent à la construction locale. Le contrôle inclut les {p['redirections']} redirections et la page d’erreur. Seul le manifeste du site et ses règles sont déployés.",
            "note",
        )
    else:
        r.texte("Épreuve de mise en page. Les informations de publication seront lues dans l’inventaire une fois la diffusion contrôlée.", "note")
    r.inter("Lire la référence sans interface graphique")
    r.texte(
        "Les contrôles vérifient les réponses GET et HEAD de 177 ressources, dont /langage.txt, /llms.txt et /formation.txt. Si un lecteur filtre le domaine, la branche main du dépôt Leghis/SiAlors propose les mêmes contenus."
    )
    r.texte(
        "Cette version reste expérimentale. Les exercices, les mesures sur un poste et les contrôles automatisés ne remplacent pas un essai de reprise supervisé sur l’infrastructure de destination."
    )
    source(r, "docs/publication-site-2.0-dev.7.md, docs/mesures/distribution-v2.json et banc/README.md.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    parser.add_argument("markdown", type=Path)
    parser.add_argument("--apercu", action="store_true", help="Contrôler la mise en page avant publication")
    args = parser.parse_args()
    assert args.html.suffix == ".html" and args.markdown.suffix == ".md"
    rapport = Rapport(VERSION, 4, LIENS)
    essai(rapport)
    reprises(rapport)
    decouvrir(rapport)
    editer(rapport)
    mesures(rapport)
    historique(rapport)
    suites(rapport)
    livraison(rapport, args.apercu)
    assert len(rapport.sections) == 21
    rapport.livrer(args.html, args.markdown)
