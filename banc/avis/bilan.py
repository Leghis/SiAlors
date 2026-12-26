"""Générer le bilan de la tâche 2 depuis les sources et les campagnes contrôlées."""

import argparse
import json
import sys
from pathlib import Path
from statistics import median

RACINE = Path(__file__).resolve().parents[2]
DONNEES = RACINE / "docs/mesures"
sys.path.insert(0, str(RACINE / "banc"))
from rapport_edition import Rapport, num  # noqa: E402
from rapport_edition import variation as variation_standard  # noqa: E402

VERSION = "2.0.0-dev.5"
LANGAGES = ["SiAlors", "Go", "JavaScript", "Python"]
LIENS = (
    "[Architecture](architecture-2.0-dev.5.md) · [Clients et exemples](../exemples/avis/README.md) · "
    "[Règles et commandes](langage.md) · [Protocole du banc](../banc/README.md) · "
    "[Campagnes](mesures/) · [Vérification du site](publication-site-2.0-dev.5.md) · "
    "[Atelier](https://sialors.ayinamaerik.workers.dev/formation?projet=avis)"
)


def variation(a, b):
    # Éviter le zéro négatif et le signe de pourcentage isolé en début de ligne.
    if a != b and abs(a / b - 1) < 0.0005:
        return "≈ 0\u00a0%"
    return variation_standard(a, b).replace(" %", "\u00a0%")


def lire(nom):
    return json.loads((DONNEES / (nom + "-v2.json")).read_text())


def reconduire(nom):
    essais = [lire(prefixe + nom) for prefixe in ("", "dev.5-confirmation/")]

    def comparaison(cas):
        return {cle: valeur for cle, valeur in cas.items() if cle not in ("mesures", "stats")}

    for a, b in zip(*(x["cas"] for x in essais), strict=True):
        assert comparaison(a) == comparaison(b)
    return [x["cas"] for x in essais]


def millisecondes(n):
    return num(n / 1e6, 3)


def nom(c):
    return ("Retours" if c["id"].startswith("retours") else "Support") + " · " + num(c["dossiers"], 0)


def construire(r, apercu):
    avis, contre = reconduire("avis")
    assert lire("avis")["moteur"] == VERSION and len(avis) == 6
    assert all(c["erreurs"] == 0 and c["avis"] == c["dossiers"] * 2 for c in avis)
    a, b = grands = [c for c in avis if c["dossiers"] == 10000]
    autres = [c for c in contre if c["dossiers"] == 10000]
    assert [c["id"] for c in grands] == ["retours-10000", "support-10000"]
    assert a["categories"]["action"] == 3093 and b["categories"]["action"] == 1819
    r.page(
        "Historique des décisions",
        "À 100 €, que change un seul signe ?",
        "La boutique envisage de vérifier les retours dès 100 €. Sur le dossier du dernier jour, la ligne 5 remplacerait la revue simplifiée de la ligne 6. Le reçu d’origine reste intact.",
    )
    r.reperes(
        [
            ("10 000", "retours fictifs enregistrés puis relus après redémarrage"),
            (num(a["categories"]["action"], 0), "retours qui passeraient en vérification"),
            ("0", "désaccord avec l’attente indépendante sur les deux métiers"),
        ]
    )
    r.inter("Ce que l’on peut faire")
    r.texte(
        "Relire la décision d’origine, vérifier le calcul historique, puis essayer une autre règle sur les mêmes faits. Le rapport restitue les dossiers inchangés et les écarts d’action, de motif, de branche ou de ligne."
    )
    r.texte(
        "Dans l’atelier, passez des retours au support puis à une commande de 2 600 €. Aucune somme, aucun accord ni aucun message n’est engagé.",
        "note",
    )

    r.page(
        "Le seuil de retour",
        "Un seul dossier sur cinq.",
        "La première condition écarte les demandes après trente jours. La seconde oriente les montants supérieurs à 100 €. Que se passe-t-il exactement au seuil ?",
    )
    source = (RACINE / "exemples/avis/regle.sialors").read_text().split("\n\n", 1)[0]
    assert source.splitlines()[4].strip() == "si montant > 100.00 alors vérifier"
    r.code(source)
    r.inter("Remplacer > par >= à la ligne 5")
    r.tableau(
        ["Dossier", "Faits", "À l’origine", "Après simulation"],
        [
            ["R1", "100 € · J30", "Revue · l. 6", "Vérifier · l. 5"],
            ["R2", "100,01 € · J30", "Vérifier · l. 5", "Vérifier · l. 5"],
            ["R3", "100 € · J31", "Hors délai · l. 4", "Hors délai · l. 4"],
            ["R4", "99,999999 € · J30", "Revue · l. 6", "Revue · l. 6"],
            ["R5", "100,000001 € · J30", "Vérifier · l. 5", "Vérifier · l. 5"],
        ],
    )
    r.texte(
        "R1 passe en vérification. À J31, la règle a déjà conclu à la ligne 4. R4 et R5 encadrent le seuil à un millionième. Aucun arrondi ne transforme le premier en 100 €.",
        "note",
    )
    r.texte(
        "La simulation n’écrit rien dans la boutique. Pour changer le traitement réel, il faut modifier la règle, adapter son exemple à 100 €, rejouer les contrôles du service et déployer la nouvelle version."
    )
    r.texte(
        "Sources · projets/services/retours/garantie.sialors et exemples/avis, fichiers regle.sialors, inclusive.sialors et retours.csv.",
        "source",
    )

    r.page(
        "Le reçu et la preuve",
        "Conserver ce qui explique l’avis.",
        "Le service garde les faits nécessaires à la décision, la règle effectivement exécutée et ses modules. Le dossier et la preuve sont écrits dans la même transaction.",
    )
    r.code(
        "soit faits = Faits(montant: x.montant, jours: x.jours)\nsoit recu = dresser(x, garantie.consigner(faits, x.code))\nvérifier dossiers.creer(recu)"
    )
    r.texte(
        "L’appel decider reste un calcul pur. L’appel consigner exige une action d’écriture protégée. Un refus ou un conflit annule l’écriture. Répéter une demande valide sous la même clé restitue la première réponse."
    )
    r.tableau(
        ["Pièce", "Conservée dans la base", "Disponible en lecture"],
        [
            ["Décision", "Action, motif, branche, ligne", "Les quatre champs"],
            ["Dossier", "Référence et titulaire associé", "Référence du dossier"],
            ["Version", "Moteur, schéma et politique", "Version, types et empreintes"],
            ["Instructions", "Règle SIA2 et modules nommés", "Empreintes seulement"],
            ["Faits", "Champs utiles à la règle", "Aucune valeur brute"],
            ["Validité", "Début et fin de conservation", "Dates en UTC"],
        ],
        True,
    )
    r.inter("Qui peut relire le passé ?")
    r.texte(
        "Le rôle lecture_avis donne accès au reçu du titulaire désigné. Le rôle analyse_avis permet aussi le recalcul et la simulation. Le serveur reconfirme le droit à chaque appel. Réserver l’analyse aux personnes autorisées à connaître les faits, que plusieurs essais pourraient révéler par déduction."
    )
    r.texte(
        "Conservation de 90 jours par défaut, réglable entre 1 et 3 650 jours. À échéance, l’accès cesse. La purge intervient à la prochaine ouverture ou consignation. Dossiers métier, sauvegardes et réponses d’idempotence gardent leurs propres durées.",
        "note",
    )
    r.texte(
        "Les empreintes détectent une incohérence. Elles ne prouvent pas l’identité de l’auteur et ne remplacent pas la protection de la base. Sources · historique/avis.go et services/avis.go.",
        "source",
    )

    r.page(
        "Trois lectures",
        "Vérifier avant de simuler.",
        "Sur une demande déjà traitée, l’application ne doit pas remplacer une ancienne règle indisponible par celle du jour. Chaque opération indique ce qu’elle a réellement pu vérifier.",
    )
    r.tableau(
        ["Opération", "Question", "Résultat attendu"],
        [
            ["Relire", "Quel était l’avis du magasin ?", "Reçu enregistré, sans nouveau calcul."],
            [
                "Recalculer",
                "Retrouve-t-on la même ligne ?",
                "Même résultat avec les instructions archivées.",
            ],
            [
                "Simuler",
                "Qui changerait de circuit ?",
                "Autre règle sur les mêmes faits après recalcul conforme.",
            ],
        ],
    )
    r.inter("Quand arrêter la comparaison")
    r.texte(
        "Sans les faits, la politique ou la version nécessaire, le rapport liste les éléments manquants. Un recalcul divergent empêche aussi la simulation. Une décision sans preuve ne compte jamais parmi les décisions identiques."
    )
    r.code(
        "siac avis relire http://127.0.0.1:9086 garantie R1\nsiac avis recalculer http://127.0.0.1:9086 garantie R1\nsiac avis simuler http://127.0.0.1:9086 garantie R1 \\\n  exemples/avis/inclusive.sialors",
        "sh",
    )
    r.texte(
        "Ces appels supposent un service local, un dossier R1 et le jeton de lecture ou d’analyse fourni par l’hôte. Le terminal n’accepte que la boucle locale avec port. Il ne suit pas de redirection. Le jeton n’est pas un argument."
    )
    r.texte(
        "Code 0 pour un résultat confirmé, 1 pour un rapport incomplet ou divergent et 2 en cas d’erreur. Un accès interdit, un reçu absent ou expiré ne renvoie aucune décision reconstituée.",
        "note",
    )
    r.texte(
        "Sources · cmd/sialors/avis.go, services/avis_http.go et docs/mesures/retours-openapi.json.",
        "source",
    )

    r.page(
        "Support et achats",
        "Un délai, puis un accord.",
        "Le service client veut traiter plus tôt les demandes sans réponse humaine. Les deux règles lisent les mêmes six tickets. Il suffit de remplacer quatre heures par deux.",
    )
    r.tableau(
        ["Ticket", "Réponse", "Attente", "Avant", "Après"],
        [
            ["42", "Aucune", "1 h 10", "Conserver · 7", "Conserver · 7"],
            ["43", "Automatique", "2 h", "Conserver · 7", "Prioritaire · 6"],
            ["44", "Aucune", "3 h 10", "Conserver · 7", "Prioritaire · 6"],
            ["45", "Aucune", "4 h 30", "Prioritaire · 6", "Prioritaire · 6"],
            ["46", "Humaine", "5 h", "Conserver · 5", "Conserver · 5"],
            ["47", "Inconnue", "5 h 40", "Vérifier · 4", "Vérifier · 4"],
        ],
        True,
    )
    r.texte(
        "Les numéros donnent la ligne exécutée. Seuls les tickets 43 et 44 changeraient de file. Un message automatique n’arrête pas l’attente. Le ticket 46 a bien reçu une réponse humaine."
    )
    r.inter("Deux approbations pour une commande de 2 600 €")
    r.texte(
        "La règle des achats reçoit le montant en centimes. Dès 2 500 €, elle propose deux accords. Avec un seuil porté à 3 000 €, l’action resterait « proposer » et le motif deviendrait « Un accord ». La branche et la ligne changeraient aussi."
    )
    r.code('si montant >= 250000 alors proposer "Deux accords"\nsinon proposer "Un accord"')
    r.texte(
        "Dans le service, l’acheteur, le responsable et le contrôleur ont des identités distinctes. Après changement de règle ou révocation des droits, la tentative d’engager l’ancien dossier est refusée. Aucun message n’est envoyé. Il faut une nouvelle demande.",
        "note",
    )
    r.texte(
        "Sources · exemples/support, projets/services/achats, exemples/avis/controle.sialors et scripts/avis.py.",
        "source",
    )

    r.page(
        "Rapport et intégration",
        "Vérifier aussi les lignes identiques.",
        "L’ancienne commande comparer résume l’effet d’un changement. La nouvelle commande avis comparer retourne chaque paire dans l’ordre du fichier, même après le 200ᵉ changement.",
    )
    r.code(
        "./bin/siac --json avis comparer exemples/avis/regle.sialors \\\n  exemples/avis/inclusive.sialors exemples/avis/retours.csv",
        "sh",
    )
    r.inter("Lire le JSON de R1")
    r.tableau(
        ["Champ", "Avant", "Après", "Différent"],
        [
            ["Action", "proposer", "vérifier", "Oui"],
            ["Motif", "Revue simplifiée", "Aucun", "Oui"],
            ["Branche", "3", "2", "Oui"],
            ["Ligne", "6", "5", "Oui"],
        ],
    )
    r.texte(
        "Les quatre indicateurs peuvent se cumuler. Pour obtenir un total sans double compte, la rubrique principale retient le premier changement dans l’ordre du tableau. Ici, R1 compte une fois comme changement d’action."
    )
    r.texte(
        "Insérer une ligne vide déplace la position sans changer la réponse. Modifier uniquement le libellé change le motif. Une branche ajoutée avant le cas retenu peut en déplacer le rang. Ces trois situations ont des contrôles distincts."
    )
    r.inter("Lire toutes les réponses")
    r.texte(
        "Le JSON complet comprend les schémas et les effectifs. L’option --jsonl écrit une paire par ligne. Les clients Go, Python et JavaScript consomment les deux métiers et la simulation d’un reçu. Ils sont distincts des témoins de performance, qui implémentent eux-mêmes les deux règles."
    )
    r.texte(
        "Sources · moteur/avis.go, exemples/avis/README.md et contrats OpenAPI des retours, des achats et des envois dans docs/mesures.",
        "source",
    )

    r.page(
        "Contrôle des résultats",
        "De la première à la dernière paire.",
        "Une attente indépendante fixe l’action, le motif, la branche et la ligne de chaque décision. Les quatre langages produisent des rapports identiques sur le même CSV.",
    )
    r.tableau(
        ["Fichier", "Avis", "Action différente", "Identiques", "À vérifier avant", "Après"],
        [
            [
                nom(c),
                num(c["avis"], 0),
                num(c["categories"]["action"], 0),
                num(c["categories"]["identique"], 0),
                *[num(n, 0) for n in c["relectures"]],
            ]
            for c in avis
        ],
        True,
    )
    r.texte(
        "Les deux dernières colonnes dénombrent les demandes de vérification, y compris les dossiers qui en exigeaient déjà une. Sur le lot de support, l’action peut changer sans ajouter une seule relecture."
    )
    r.inter("Deux contrôles complémentaires")
    r.texte(
        "Le calcul indépendant utilise des décimaux exacts et un classement par intervalles. Chaque rapport entier est confronté à sa sortie attendue, octet par octet, hors du temps mesuré. La dernière paire de chaque grand fichier change volontairement. Toutes les lignes identiques sont contrôlées."
    )
    r.texte(
        "Ensuite, le service de retours enregistre les 10 000 demandes dans une base SQLite neuve. Après arrêt du service et retrait des fichiers sources de l’essai, la même application rouvre sa base. Les 100 pages de 100 reçus retrouvent les 20 000 avis attendus."
    )
    r.texte(
        "Le contenu de chaque table est comparé avant et après la simulation, y compris les données métier, les reprises et la file. La relecture de R1 rend le même reçu. Aucune différence n’a été constatée.",
        "note",
    )
    r.texte(
        "Les trois petits exemples de l’atelier sont fictifs. Les deux grands lots ne mesurent pas une fréquence observée en boutique. Sources · banc/avis/mesurer.py et scripts/avis_lot.py.",
        "source",
    )

    r.page(
        "Temps de calcul",
        "Écrire le rapport prend du temps.",
        "Le calcul produit toutes les paires. Une seconde mesure porte sur leur écriture en JSON UTF-8 en mémoire. Le contrôle complet des réponses et les lectures sur disque sont hors chronomètre.",
    )
    r.inter("SiAlors sur 10 000 dossiers, médianes en millisecondes")
    r.graphique(
        [
            (
                nom(c).split(" · ")[0],
                c["stats"]["SiAlors"]["calcul"]["p50"],
                c["stats"]["SiAlors"]["rapport"]["p50"],
            )
            for c in grands
        ],
        "Médianes en millisecondes par lot de dix mille dossiers",
        "Calcul",
        "Écriture du JSON",
    )
    r.inter("SiAlors, premier passage et médiane en microsecondes")
    r.tableau(
        ["Dossiers", "Calcul initial", "Calcul", "JSON initial", "JSON", "Octets JSON"],
        [
            [nom(c)]
            + [
                num(c["stats"]["SiAlors"][k]["p50"] / 1e3, 3)
                for k in ("premierCalcul", "calcul", "premierRapport", "rapport")
            ]
            + [num(c["octets"], 0)]
            for c in avis
        ],
        True,
    )
    r.texte(
        "Le premier passage est la médiane des huit premiers calculs après préparation des données, dans huit processus distincts. Pour chaque processus, deux passages de chauffe précèdent les quinze mesures retenues. Les médianes en régime courant portent sur 120 observations."
    )
    r.texte(
        "Le temps humain est distinct. L’exercice facultatif démarre à la demande et s’arrête à la première explication correcte après simulation. Son résultat reste sur l’appareil. Aucune durée humaine n’a été recueillie.",
        "note",
    )
    r.texte(
        "Le banc exclut la compilation, l’analyse du CSV, le démarrage du processus, le réseau et la base. Les très petits temps dépendent de la précision de l’horloge. Source · avis-v2.json.",
        "source",
    )

    r.page(
        "Les quatre langages",
        "Qui calcule et qui écrit le plus vite ?",
        "Le témoin Go est spécialisé pour ces entrées. Les témoins Python et JavaScript exécutent leurs propres conditions. Chaque rapport inclut les décisions inchangées.",
    )
    for phase, titre in [
        ("calcul", "Calcul des 20 000 avis"),
        ("rapport", "Écriture des 10 000 paires en JSON"),
    ]:
        r.inter(titre + " · ms")
        r.tableau(
            ["Métier et langage", "Premier", "P50", "P95", "P99", "Pic en Mio"],
            [
                [
                    nom(c).split(" · ")[0] + " · " + k,
                    millisecondes(c["stats"][k]["premier" + phase.capitalize()]["p50"]),
                ]
                + [millisecondes(c["stats"][k][phase][p]) for p in ("p50", "p95", "p99")]
                + [num(c["stats"][k]["memoireMax"]["maximum"] / 2**20)]
                for c in grands
                for k in LANGAGES
            ],
            True,
        )
    r.texte(
        "Le P95 et le P99 sont les 114ᵉ et 119ᵉ valeurs triées sur 120. Le pic est le maximum de mémoire résidente du processus entier, partagé entre les deux phases. Il ne mesure pas les allocations d’une opération.",
        "source",
    )

    r.page(
        "Deuxième campagne",
        "Le même travail, une autre série.",
        "Le second passage utilise les mêmes sources, fichiers, effectifs, ordres et règles de vérification. Les variations mesurent la sensibilité aux conditions d’exécution sur ce Mac.",
    )
    r.inter("Deux médianes par phase et par langage, en ms")
    r.tableau(
        ["Dossier et langage", "Calcul 1", "Calcul 2", "JSON 1", "JSON 2"],
        [
            [nom(c).split(" · ")[0] + " · " + k]
            + [
                millisecondes(j["stats"][k][phase]["p50"])
                for phase in ("calcul", "rapport")
                for j in (c, d)
            ]
            for c, d in zip(grands, autres, strict=True)
            for k in LANGAGES
        ],
        True,
    )
    r.inter("Par rapport au programme Go spécialisé")
    for phase, label in [("calcul", "Calcul"), ("rapport", "Écriture du rapport")]:
        ecarts = [
            variation(cas["stats"]["SiAlors"][phase]["p50"], cas["stats"]["Go"][phase]["p50"])
            for paire in zip(grands, autres, strict=True)
            for cas in paire
        ]
        r.texte(
            f"{label} · Sur les retours, l’écart de SiAlors est de {ecarts[0]} puis {ecarts[1]}. Sur le support, il est de {ecarts[2]} puis {ecarts[3]}. Un écart positif signifie un temps plus long."
        )
    poids = [
        c["stats"]["SiAlors"]["rapport"]["p50"] / c["stats"]["SiAlors"]["calcul"]["p50"]
        for c in grands + autres
    ]
    r.texte(
        f"Sur les grands lots, la médiane d’écriture du rapport représente de {num(min(poids))} à {num(max(poids))} fois la médiane de calcul en SiAlors. Pour réduire le temps total, il faudra donc aussi étudier la production du JSON.",
        "note",
    )
    r.texte(
        "Les deux phases sont mesurées à chaque passage. La somme de deux médianes ne donne pas la médiane de bout en bout. Relevés · avis-v2.json et dev.5-confirmation/avis-v2.json.",
        "source",
    )

    long, delais_bis = reconduire("latences")
    assert len(long) == 18 and lire("latences")["version"] == "SiAlors " + VERSION
    r.page(
        "Fichiers historiques",
        "Où le moteur ralentit-il ?",
        "Sur chaque situation, les deux versions et le programme Go optimisé traitent les mêmes 1 200 fichiers de 10 000 valeurs. Les temps sont exprimés en microsecondes par fichier.",
    )
    r.tableau(
        ["Fichier", "P50 dev.4", "P50 dev.5", "Écart", "P50 Go", "P99 dev.4", "P99 dev.5"],
        [
            [c["id"]]
            + [num(c["stats"][k]["p50"] / 1e3) for k in ("Dev4", "Dev5")]
            + [
                variation(c["stats"]["Dev5"]["p50"], c["stats"]["Dev4"]["p50"]),
                num(c["stats"]["GoCompact"]["p50"] / 1e3),
            ]
            + [num(c["stats"][k]["p99"] / 1e3) for k in ("Dev4", "Dev5")]
            for c in long
        ],
        True,
    )

    def compter(rang, reference, plus=False):
        return sum(
            (1 if plus else -1) * (c["stats"]["Dev5"][rang] - c["stats"][reference][rang]) > 0
            for c in long
        )

    pire = max(long, key=lambda c: c["stats"]["Dev5"]["p99"] / c["stats"]["Dev4"]["p99"])
    r.texte(
        f"Face à la dev.4, {compter('p50', 'Dev4', True)} médianes et {compter('p99', 'Dev4', True)} P99 augmentent. La plus forte hausse de P99 concerne « {pire['id']} » ({variation(pire['stats']['Dev5']['p99'], pire['stats']['Dev4']['p99'])})."
    )
    bis = next(c for c in delais_bis if c["id"] == pire["id"])

    def p99_superieur(c):
        return c["stats"]["Dev5"]["p99"] > c["stats"]["Dev4"]["p99"]

    plus_lents = sum(p99_superieur(c) for c in delais_bis)
    communs = sum(p99_superieur(a) and p99_superieur(b) for a, b in zip(long, delais_bis, strict=True))
    r.texte(
        f"Dans la seconde série, le P99 de « {pire['id']} » passe de {num(bis['stats']['Dev4']['p99'] / 1e3)} à {num(bis['stats']['Dev5']['p99'] / 1e3)} µs. Le P99 augmente sur {plus_lents} cas dans cette série. La hausse se répète dans {communs} cas sur 18."
    )
    r.texte(
        f"La dev.5 prend moins de temps que Go optimisé sur {compter('p50', 'GoCompact')} médianes, {compter('p95', 'GoCompact')} P95 et {compter('p99', 'GoCompact')} P99 sur 18. Le P99 reste sensible à la charge du poste. Sources · latences-v2.json et dev.5-confirmation/latences-v2.json.",
        "source",
    )

    r.page(
        "Nombres et fichiers",
        "Un fichier, six chemins de calcul.",
        "Cette série utilise 40 fichiers par situation. La voie générale de SiAlors et le témoin Go non spécialisé donnent deux repères supplémentaires. Les sorties sont vérifiées séparément.",
    )
    r.inter("Médianes par fichier en microsecondes")
    r.tableau(
        ["Fichier", "Dev.5", "Générale", "Go", "Go optimisé", "Python", "JavaScript"],
        [
            [c["id"]]
            + [
                num(c["stats"][k]["p50"] / 1e3)
                for k in ("SiAlors", "Reference", "Go", "GoCompact", "Python", "JavaScript")
            ]
            for c in lire("flux")["cas"]
        ],
        True,
    )
    r.texte(
        "Les 18 exercices sur des nombres, les quatre situations de colis et les quatre mesures d’avis composent les 26 entrées du graphique du site. L’unité et le périmètre dépendent du travail choisi."
    )
    v = lire("comparatif")["versions"]
    r.texte(
        f"Environnement · Mac Apple M3, {v['Go']}, Node.js {v['JavaScript']}, Python {v['Python']}. Ces résultats concernent les programmes testés et les fichiers indiqués. Source · flux-v2.json.",
        "source",
    )

    r.page(
        "Politiques métier",
        "Garder le même budget de calcul.",
        "Le banc historique applique deux règles sur chaque dossier. Il compare les décisions hors chronomètre, y compris celles qui restent inchangées. La rédaction du nouveau rapport est mesurée à part.",
    )
    duel = {n: lire("deux" if n == "2" else "duel")["cas"] for n in "124"}
    assert len(duel["1"]) == 16 and [c["id"] for c in duel["1"]] == [c["id"] for c in duel["2"]]
    r.inter("Médianes en ms par nombre de processeurs logiques")
    r.tableau(
        ["Situation", "SiAlors 1", "Go 1", "SiAlors 2", "Go 2", "SiAlors 4", "Go 4"],
        [
            [c["id"]]
            + [num(duel[n][i]["stats"][lang + n]["p50"], 3) for n in duel for lang in ("SiAlors", "Go")]
            for i, c in enumerate(duel["1"])
        ],
        True,
    )
    devant = [
        sum(c["stats"]["SiAlors" + k]["p50"] < c["stats"]["Go" + k]["p50"] for c in duel[k]) for k in duel
    ]
    r.texte(
        f"SiAlors obtient une médiane inférieure à celle du témoin Go spécialisé sur {devant[0]} situations avec un processeur logique, {devant[1]} avec deux et {devant[2]} avec quatre. Chaque série comporte 100 mesures."
    )
    change = sum(c["changements"] for c in duel["1"])
    r.texte(
        f"{num(change, 0)} décisions changent et {num(160000 - change, 0)} sont conservées. Les 9 600 mesures sont dans duel-v2.json et deux-v2.json. La série à quatre langages est dans comparatif-v2.json.",
        "source",
    )

    r.page(
        "Tri des colis",
        "Quand les destinations se concentrent.",
        "Une clé texte permet de regrouper les colis par ville. Chaque lot restitue aussi les groupes vides. Pour la tarification, chaque réponse JSON est relue et comparée.",
    )
    lots, confirmation = reconduire("destinations")
    assert all(c["lots"] == 60 for c in lots)
    noms = {
        "equilibre": "Répartition égale",
        "absentes": "Cinq villes vides",
        "pointe": "Pointe sur Lyon",
        "tarifs": "Tarifs JSON",
    }
    r.inter("Médianes en ms sur 60 lots de 10 000 dossiers")
    r.tableau(
        ["Situation", "Dev.4", "Dev.5", "Go", "Python", "JavaScript", "Dev.5 bis"],
        [
            [noms[c["id"]]]
            + [
                millisecondes(c["stats"][k]["p50"])
                for k in ("Dev4", "SiAlors", "Go", "Python", "JavaScript")
            ]
            + [millisecondes(d["stats"]["SiAlors"]["p50"])]
            for c, d in zip(lots, confirmation, strict=True)
        ],
        True,
    )
    nombre = sum(c["stats"]["SiAlors"]["p50"] > c["stats"]["Go"]["p50"] for c in lots + confirmation)
    r.texte(
        f"Sur les huit médianes comparées, {nombre} sont plus faibles avec le programme Go spécialisé. Chaque série couvre 2,4 millions d’envois par voie. Les résultats du second passage complètent la première série."
    )
    r.inter("Numéros de quai, médianes par lot en µs")
    profils = lire("variations")
    q = {
        "Répartition initiale": lire("quais"),
        "Décalés": profils["decalage"],
        "Dispersés": profils["disperses"],
        "Forte pointe": profils["pointe"],
    }
    r.tableau(
        ["Numéros", "Dev.4", "Dev.5", "Direct", "Go", "Go dense"],
        [
            [n]
            + [
                num(v["stats"][k]["p50"] / 1000)
                for k in ("Dev4", "SiAlors", "SiAlorsDirect", "Go", "GoDense")
            ]
            for n, v in q.items()
        ],
        True,
    )
    r.texte(
        "Ici, la voie directe conserve seulement les numéros. Le premier profil comprend 180 lots. Les trois autres en comptent 90 chacun. Un numéro en double doit toujours interrompre le calcul."
    )
    r.texte(
        "Les clés entières et les clés texte n’ont ni le même coût ni le même format d’entrée. Sources · destinations-v2.json, quais-v2.json, variations-v2.json et dev.5-confirmation/destinations-v2.json.",
        "source",
    )

    r.page(
        "Compilateur et éditeurs",
        "Du fichier à la correction.",
        "Les deux lecteurs préparent le même programme pour la même machine d’exécution. Deux campagnes de 160 mesures par source confrontent la dev.4 et la dev.5 au lecteur écrit en Go.",
    )
    series = []
    for fichier in ("mediane160", "seconde"):
        d = lire(fichier)
        assert d["B"]["version"] == VERSION
        series.append(
            [
                {c["Nom"]: c for c in d[k]["autonomie"]["cas"] if c["Phase"] == "compilation"}
                for k in ("A", "B")
            ]
        )
    noms = list(series[0][0])
    assert len(noms) == 9
    r.inter("Compilation complète, médianes en µs")
    r.tableau(
        ["Source", "Dev.4 A", "Dev.5 A", "Go A", "Dev.4 B", "Dev.5 B", "Go B"],
        [
            [n.capitalize()]
            + [
                num(f[n][m]["P50"] / 1000, 2)
                for x, y in series
                for f, m in ((x, "SiAlors"), (y, "SiAlors"), (y, "Go"))
            ]
            for n in noms
        ],
        True,
    )
    n, m = [sum(c["SiAlors"]["P50"] < c["Go"]["P50"] for c in ap.values()) for _, ap in series]
    r.texte(
        f"Le compilateur SiAlors est devant le lecteur Go sur {n} sources puis {m} sur neuf. Le fichier des achats est la copie exacte de l’ancien exercice pour les deux lecteurs. Le nouveau service est contrôlé séparément."
    )
    r.inter("Éditeur siac, médianes en µs sur 40 sessions")
    editions, confirmation = reconduire("editeurs")
    r.tableau(
        ["Projet", "Erreur dev.4", "Dev.5", "Correction dev.4", "Dev.5", "Erreur dev.5 bis"],
        [
            [x["nom"].capitalize()]
            + [
                num(x["stats"]["siac-dev" + v][p]["p50"] / 1e3)
                for p in ("diagnostic", "correction")
                for v in ("4", "5")
            ]
            + [num(y["stats"]["siac-dev5"]["diagnostic"]["p50"] / 1e3)]
            for x, y in zip(editions, confirmation, strict=True)
        ],
        True,
    )
    mem = lire("memoire-projets")["stats"]
    a, b = mem["2.0.0-dev.4"]["Compilation/tri"], mem[VERSION]["Compilation/tri"]
    r.texte(
        f"Sur la petite règle de tri, le volume médian alloué par compilation passe de {num(a['octets'], 0)} à {num(b['octets'], 0)} octets. Les campagnes conservent aussi les positions et les délais des deux éditeurs.",
        "source",
    )

    r.page(
        "Services et prévisions",
        "Quels délais surveiller ?",
        "Le contrôle SQLite à cent connexions et les essais de prévision locale reprennent les cas historiques. Ils n’estiment pas la durée d’un déploiement en entreprise.",
    )
    r.inter("SQLite · débit et médiane des centiles par passage")
    lignes = []
    ecarts = []
    nouveaux = []
    for cle, etiquette in (("continu", "Continu"), ("rafales", "Rafales")):
        donnees = lire(cle)["cas"]
        for k, etiquette_voie in (("Dev4", "Dev.4"), ("Dev5", "Dev.5"), ("GoMultiple", "Go")):
            passages = donnees[k]
            lignes.append(
                [etiquette + " · " + etiquette_voie, num(median(v["debit"] for v in passages), 0)]
                + [millisecondes(median(v[p + "Ns"] for v in passages)) for p in ("p50", "p95", "p99")]
            )
        ecarts.append(
            [
                variation(median(v[n] for v in donnees["Dev5"]), median(v[n] for v in donnees["Dev4"]))
                for n in ("debit", "p99Ns")
            ]
        )
        deuxieme = lire("dev.5-confirmation/" + cle)["cas"]
        nouveaux.append(
            [
                variation(median(v[n] for v in deuxieme["Dev5"]), median(v[n] for v in deuxieme["Dev4"]))
                for n in ("debit", "p99Ns")
            ]
        )
    r.tableau(["Charge", "Reçus/s", "P50 en ms", "P95 en ms", "P99 en ms"], lignes, True)
    r.texte(
        f"Par rapport à la dev.4, le débit varie de {ecarts[0][0]} en continu et de {ecarts[1][0]} en rafales. Le P99 varie de {ecarts[0][1]} et {ecarts[1][1]}. Un débit supérieur est favorable, un P99 supérieur signale davantage d’attente."
    )
    r.texte(
        f"À la seconde série, le débit varie de {nouveaux[0][0]} en continu et {nouveaux[1][0]} en rafales. Le P99 varie de {nouveaux[0][1]} et {nouveaux[1][1]}. Les deux campagnes restent séparées."
    )
    r.texte(
        "Par série, 24 passages continus et 12 en rafales par voie, soit 1 080 000 reçus vérifiés. Go garde la clé et le message. SiAlors garde aussi l’état et le résultat. Ces essais ne mesurent pas la nouvelle consignation des retours.",
        "source",
    )
    r.inter("Prévision locale, erreur absolue moyenne en unités")
    r.tableau(
        ["Séries", "Dernier relevé", "Tendance", "À relire sur 500"],
        [
            [c["nom"], num(c["naif"], 3), num(c["tendance"], 3), str(c["incertains"])]
            for c in lire("previsions")["cas"]
        ],
        True,
    )
    r.texte(
        "Les deux lecteurs ont rejoué les 3 000 prévisions en local. Ces erreurs portent sur des séries fictives, avec 500 essais par situation.",
        "source",
    )

    r.page(
        "Site et documentation",
        "Une version à retrouver partout.",
        "Le pied de page, le journal des versions et le moteur WebAssembly doivent annoncer la même édition, y compris au retour d’une ancienne fiche.",
    )
    r.inter("Trois chemins vers les reçus")
    r.tableau(
        ["Parcours", "À vérifier"],
        [
            [
                "Formation",
                "Choisir le projet des avis. Relire R1, recalculer, simuler puis exporter le rapport.",
            ],
            [
                "Recherche",
                "Saisir « reçu de décision » ou « comparaison de seuil ». Ouvrir le résultat proposé.",
            ],
            [
                "Journal",
                "Ouvrir l’édition affichée au pied de page. Sélectionner une ancienne version, recharger puis revenir à la plus récente.",
            ],
        ],
    )
    if not apercu:
        config = lire("distribution")
        assert config["version"] == VERSION
        tests = config["validations"]
        acces = tests["llms"]
        publication = tests["publication"]
        assert publication["version"] == acces["atelierPublic"] == acces["atelierDuPaquet"] == VERSION
        assert publication["pourcentage"] == 100 and publication["fichiers"] == tests["fichiersSite"]
        assert tests["avis"]["dossiers"] == 10000 and tests["avis"]["dureeHumaine"] is None
        r.inter("Du site construit aux fichiers servis")
        r.texte(
            f"La version {publication['deploiement']} du site distribue la dev.5 à 100 % du trafic. Les {tests['fichiersSite']} fichiers publics correspondent au manifeste, avec {publication['entetes']} règles d’en-têtes et {publication['reglesAdresse']} règles d’adresse. Les quatre pieds de page et l’ouverture du journal ont été contrôlés sur le domaine public."
        )
        r.texte(
            f"Sans compte ni JavaScript, les requêtes GET et HEAD ont couvert {acces['documentsGETetHEAD']['public']} documents. Le guide des assistants contient {acces['exemples']} exemples autonomes. La référence est aussi disponible en {acces['chapitres']} chapitres. La concaténation redonne les mêmes octets.",
            "note",
        )
    else:
        r.texte(
            "Maquette de contrôle typographique. Ajouter les vérifications après publication.", "note"
        )
    r.texte(
        "Un lecteur externe peut encore filtrer un domaine. Les profils d’agents simulés testent les réponses HTTP. Le dépôt fournit la référence, les exemples et une copie du guide complet. La distribution contient aussi Documentation-LLM.txt."
    )
    r.texte(
        "Adresses · sialors.ayinamaerik.workers.dev/llms.txt, /langage.txt et /llms.json. Source et repères de lecture · github.com/Leghis/SiAlors.",
        "source",
    )

    r.page(
        "Qualification",
        "Ce que couvrent les essais.",
        "Le contrôle porte sur des dossiers fictifs et des applications locales. Les mesures du Mac et les essais de navigation ne remplacent ni une revue indépendante ni une validation en situation réelle.",
    )
    if not apercu:
        nav = tests["navigateurs"]
        web = tests["projetsWeb"]
        r.tableau(
            ["Volet", "Vérification effectuée"],
            [
                [
                    "Moteur",
                    f"{tests['pariteProgrammes']} programmes et {tests['pariteDecisions']} décisions en parité. Analyse statique et détection de courses.",
                ],
                [
                    "Entrées générées",
                    f"{len(tests['fuzz'])} cibles et {num(sum(tests['fuzz'].values()), 0)} exécutions sans échec dans la campagne.",
                ],
                [
                    "Projets",
                    f"{web['projetsVerifies']} projets, {web['sorties']} sorties, {web['diagnostics']} diagnostics et {web['isolement']} contrôles d’isolement dans le navigateur.",
                ],
                [
                    "Droits",
                    "SQLite et PostgreSQL. Deux titulaires, lecture séparée, révocation, conflits, expiration et reprise.",
                ],
                [
                    "Compatibilité",
                    "14 éditions de la 0.9 à la dev.4. Pour chacune, 108 résultats JSON et 128 lignes de simulation comparés.",
                ],
                [
                    "Reconstruction",
                    "Trois générations identiques du compilateur par plateforme sur Mac ARM64 et sous Linux ARM64 et x86-64.",
                ],
                [
                    "Site",
                    f"Trois navigateurs, deux thèmes, {num(nav['tailles'], 0)} contrôles de dimensions et {nav['vuesAxe']} vues analysées avec axe-core. Clavier, mouvement réduit, exports et archives.",
                ],
            ],
            True,
        )
    else:
        r.texte("Maquette de contrôle typographique. Vérifications de distribution à compléter.", "note")
    r.inter("Reproduire le trajet")
    r.code(
        "./bin/siac avis comparer exemples/avis/regle.sialors \\\n  exemples/avis/inclusive.sialors exemples/avis/retours.csv\npython3 -B scripts/avis_lot.py",
        "sh",
    )
    r.texte(
        "Hors ligne, ouvrir Avis.html. Sur Mac, la signature de la distribution privée est locale, sans notarisation Apple. L’hôte gère les sauvegardes, les comptes autorisés et la conservation des données.",
        "note",
    )
    r.texte(
        "Sources · docs/mesures/distribution-v2.json, docs/architecture-2.0-dev.5.md et banc/README.md. L’édition précédente reste dans docs/mesures/dev.4.",
        "source",
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("html", type=Path)
    p.add_argument("markdown", type=Path)
    p.add_argument(
        "--apercu", action="store_true", help="Maquette locale avant validation et déploiement"
    )
    args = p.parse_args()
    assert args.html.suffix == ".html" and args.markdown.suffix == ".md"
    rapport = Rapport(VERSION, 2, LIENS)
    construire(rapport, args.apercu)
    assert len(rapport.sections) == 18
    rapport.livrer(args.html, args.markdown)
