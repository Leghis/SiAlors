"""Reconstituer le bilan de la tâche 3 depuis les relevés, sans réseau."""

import argparse
import json
import sys
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "docs/mesures"
sys.path.insert(0, str(ROOT / "banc"))
from rapport_edition import Rapport, num

VERSION = "2.0.0-dev.6"
LANGUES = ("SiAlors", "Go", "JavaScript", "Python")
LIENS = (
    "[Prévision et visa](https://sialors.ayinamaerik.workers.dev/formation?projet=vigilance) · "
    "[Résultats par scénario](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#vigilance) · "
    "[Architecture](architecture-2.0-dev.6.md) · [Réclamation](../projets/intelligence/reclamation/README.md) · "
    "[Reproduction](../banc/README.md) · [Publication](publication-site-2.0-dev.6.md) · "
    "[Inventaire](mesures/distribution-v2.json)"
)


def lire(nom, bis=False):
    return json.loads(
        (BASE / ("dev.6-confirmation" if bis else "") / (nom + "-v2.json")).read_bytes()
    )


def delta(v, ref):
    pct = 100 * (v / ref - 1)
    return (
        ("+" if pct >= 0.05 else "")
        + num(pct if abs(pct) >= 0.05 else 0, 1)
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


def courbe(r):
    # La série et les cibles sont celles du programme de la boutique.
    p = (ROOT / "projets/intelligence/retours/principal.sialors").read_text()
    xs = json.loads(p.split("soit volumes = ")[1].splitlines()[0])
    assert len(xs) == 23 and xs[-1] == 200
    coords = [(45 + i * 22, 180 - x * 0.75) for i, x in enumerate(xs)]
    pts = " ".join(f"{x},{y}" for x, y in coords)
    svg = f"""<figure style="margin:1.1em 0">
    <svg role="img" aria-label="Vingt-deux journées autour de 100 demandes, puis 200. La prévision en pointillé revient à 100." viewBox="0 0 652 217" style="display:block;width:100%;font:14px DM;fill:currentColor">
    <rect x="550" width="100" height="212" rx="14" fill="var(--pale)"/>
    <g stroke="var(--line)" stroke-width="1"><path d="M40 30H640 M40 105H640 M40 180H640"/></g>
    <text x="0" y="35">200</text><text x="0" y="110">100</text><text x="17" y="185">0</text>
    <text x="43" y="202">Il y a 22 jours</text><text x="532" y="202" text-anchor="end">Aujourd’hui</text><text x="600" y="202" text-anchor="middle">Demain</text>
    <polyline points="{pts}" stroke="currentColor" stroke-width="3" fill="none"/>
    <path d="M529 30L600 105" stroke="var(--accent)" stroke-width="2.8" stroke-dasharray="5 5" />
    <circle cx="529" cy="30" r="7" fill="var(--point)"/><circle cx="600" cy="105" r="6" fill="var(--pale)" stroke="var(--accent)" stroke-width="3"/>
    <text x="533" y="18" fill="var(--accent)" text-anchor="end">200</text><text x="600" y="130" text-anchor="middle">100</text>
    </svg></figure>"""
    r.corps.append(svg)


def previsions(r, d):
    controle = d["controle"]
    profils = controle["calculs"]
    a = profils["Rupture"]
    b = a["sansAlerteDev3"]
    c = a["sansAlerteDev6"]
    g = controle["global"]
    assert d["version"] == VERSION and g["tous"]["n"] == 6000
    assert a["aRelireDev6"] == 443 and b["n"] == 139 and c["n"] == 557
    assert (
        d["objectif"]["erreurDiviseeParDeux"]
        and d["objectif"]["relecturesGlobales"]
        and d["objectif"]["relecturesRuptures"]
    )
    r.page(
        "IA locale · Bilan de la tâche 3",
        "Quand demander un avis humain ?",
        "SiAlors repère plus tôt le changement de volume. Sur les ruptures sans alerte, l’erreur baisse de 97,73 %. Ce chiffre dépend des dossiers retenus. Sur les mêmes 139 ruptures, la baisse est de 41,2 %.",
    )
    r.reperes(
        [
            (
                str(a["aRelireDev6"]),
                "ruptures à relire sur 1 000, contre 861 auparavant",
            ),
            ("94", "messages sur 100 restent à relire avec le tri prudent"),
            ("3", "erreurs graves du réglage élargi sur le second lot"),
        ]
    )
    r.texte(
        "Après un premier pic, vérifier le relevé. Avant tout outil sensible, vérifier les avis, le visa et le droit en vigueur. Aucun temps humain n’a été mesuré.",
        "note",
    )

    r.page(
        "Le planning",
        "La boutique compte 200 retours.",
        "Elle en reçoit d’habitude une centaine par jour. Faut-il déplacer une deuxième équipe ? Le trait plein montre les relevés. Le pointillé montre ce que propose le calcul.",
    )
    courbe(r)
    r.tableau(
        ["Situation", "Dernier", "Médiane", "Demain", "Ligne", "Suite proposée"],
        [
            ["Jour 1", 200, 100, 100, 8, "Vérifier le comptage"],
            ["Jour 2", 202, 100, 201, 9, "Confirmer le niveau"],
            ["Jour 4", 198, 100, 200, 11, "Garder l’estimation"],
            ["Pic passé", 100, 100, 100, 10, "Vérifier le pic"],
        ],
    )
    r.texte(
        "La ligne 8 signale un écart qui peut être passager. La ligne 9 maintient le contrôle malgré une prévision plus haute. La ligne 11 ne réserve aucune équipe."
    )
    r.inter("Rejouer la décision")
    r.code(
        "./bin/siac executer projets/intelligence/retours\n./bin/sialors tester projets/intelligence/retours",
        "sh",
    )
    r.texte(
        "Dans Vigilance.html, choisissez une journée puis changez le dernier relevé. Une saisie invalide suspend le calcul et l’export. Le JSON réunit les 23 valeurs, le diagnostic et la ligne retenue."
    )
    source(
        r,
        "projets/intelligence/retours et projets/controles/vigilance.sialors. Données fictives.",
    )

    r.page(
        "Le protocole",
        "Prévoir sans connaître la suite.",
        "Le programme reçoit les 23 observations les plus récentes. Le contrôleur conserve la 24ᵉ. Il rapproche la prévision de cette cible après le calcul.",
    )
    r.tableau(
        ["Groupe", "Séries", "Rôle"],
        [
            ["Historique", "3 000", "Retrouver les écarts déjà publiés"],
            ["Contrôle réservé", "6 000", "Mesurer six profils après gel des réglages"],
            ["Passés identiques", "2 000", "Changer la suite sans modifier le passé"],
        ],
    )
    r.texte(
        f"Le réglage vigilance-1 et le générateur ont été figés avant le tirage de la graine {d['graine']}. Les lecteurs siac et sialors restituent les mêmes décisions. Les dev.3 et dev.5 donnent les mêmes références sur ces séries."
    )
    r.inter("Trois calculs à distinguer")
    r.texte(
        "La médiane porte sur les douze derniers blocs au plus. Le dernier point suit immédiatement une hausse. Le moteur compare aussi une pente robuste et des cycles. Les six dernières périodes de contrôle restent hors du choix initial."
    )
    r.texte(
        "Le diagnostic garde la valeur, la fourchette et le motif de relecture. La fourchette reprend la plus grande erreur de contrôle. Elle ne donne aucune garantie statistique sur la prochaine journée."
    )
    r.texte(
        "Objectif fixé avant le tirage · réduire de moitié l’erreur absolue moyenne des ruptures sans alerte, sans augmenter le nombre de dossiers signalés sur les ruptures ni sur le lot complet.",
        "note",
    )
    source(
        r,
        "banc/vigilance/gel.json, protocole.py et qualifier.py. Le témoin historique vient des anciennes éditions.",
    )

    r.page(
        "La comparaison",
        "Qui passe sans alerte ?",
        "Le critère de départ est atteint. Une partie du résultat vient du choix des dossiers à faire relire. Pour comprendre ce qui a changé, il faut aussi figer la population.",
    )
    r.tableau(
        ["Ruptures", "Effectif", "Dev.3", "Dev.6", "Dernier"],
        [
            [
                nom,
                entier(x["n"]),
                num(x["reference"], 3),
                num(x["erreur"], 3),
                num(x["dernier"], 3),
            ]
            for nom, x in [
                ("Toutes les ruptures", a["tous"]),
                ("Sans alerte en dev.3", b),
                ("Sans alerte en dev.6", c),
                ("Sans alerte dans les deux", a["sansAlerteCommuns"]),
            ]
        ],
    )
    r.texte(
        "Chaque valeur mesure une erreur absolue moyenne, en demandes par jour. Plus elle est basse, plus le calcul est proche de la cible. Le dernier relevé est recalculé sur le même groupe."
    )
    r.inter("Les sous-ensembles changent")
    r.texte(
        f"Le critère compare {num(b['reference'], 3)} sur les {b['n']} cas laissés par la dev.3 à {num(c['erreur'], 3)} sur les {c['n']} de la dev.6. La dev.6 ajoute {a['nouvellesAlertes']} alertes et en lève {a['alertesLevees']}. Un seul dossier passe dans les deux versions."
    )
    r.texte(
        f"Sur les seuls {b['n']} cas de départ, l’erreur passe de {num(b['reference'])} à {num(b['erreur'])}, soit {delta(b['erreur'], b['reference'])}. Sur les 1 000 ruptures, elle baisse de {num((1 - a['tous']['erreur'] / a['tous']['reference']) * 100)} %."
    )
    r.texte(
        "Si la rupture est déjà confirmée par un événement extérieur, privilégier le dernier point sur ce type de série. En cas de doute, garder la décision humaine avant toute conséquence.",
        "note",
    )
    source(
        r,
        "docs/mesures/vigilance-v2.json · controle, profil Rupture et décomptes des deux ensembles.",
    )

    r.page(
        "Le premier jour",
        "Une même hausse, deux futurs.",
        "La première observation d’une rupture est le cas le plus difficile. Le tableau regroupe les séries selon la durée réelle du changement, révélée après l’essai.",
    )
    r.tableau(
        ["Relevés", "Cas", "Dev.3", "Dev.6", "Dernier", "À relire"],
        [
            [
                i,
                x["tous"]["n"],
                *[num(x["tous"][k], 3) for k in ("reference", "erreur", "dernier")],
                x["aRelireDev6"],
            ]
            for i, x in enumerate(a["parDuree"], 1)
        ],
    )
    r.texte(
        "L’erreur augmente le premier jour. Les 142 dossiers sont signalés. Au deuxième relevé, elle descend de 114,32 à 2,11. Les 147 dossiers restent à relire. La durée n’est jamais fournie au moteur."
    )
    r.inter("Pourquoi garder les fausses alertes visibles ?")
    r.texte(
        "Sur 1 000 paires de passés identiques, le dernier volume double. Puis il revient à la normale dans un cas et reste élevé dans l’autre. Toutes les séries sont signalées. Le contrôle signale 1 000 ruptures et fait aussi relire 1 000 pointes passagères."
    )
    r.texte(
        "Le coût de cette prudence dépend du service. Pour chaque série signalée, une personne doit vérifier le comptage, les doublons et les circonstances de la hausse."
    )
    source(
        r,
        "vigilance-v2.json · parDuree et jumeaux. Les paires sont à part du lot de 6 000.",
    )

    r.page(
        "Les six profils",
        "Le cycle garde son avantage.",
        "Sur l’ensemble du lot réservé, l’erreur baisse de 12,88 à 10,14 unités. Le meilleur repère dépend du profil observé.",
    )
    r.tableau(
        ["Profil", "Dev.3", "Dev.6", "Dernier", "Médiane", "Relus 3 / 6"],
        [
            [
                n,
                *[
                    num(x["tous"][k], 3)
                    for k in ("reference", "erreur", "dernier", "mediane")
                ],
                f"{x['aRelireDev3']} / {x['aRelireDev6']}",
            ]
            for n, x in profils.items()
        ],
    )
    r.texte(
        "Chaque ligne regroupe 1 000 séries. La dernière colonne donne les demandes de relecture en dev.3 puis en dev.6. Sur les pointes, la médiane reste meilleure et la dev.6 demande un contrôle de plus."
    )
    r.inter("Ce qui passe sans alerte")
    r.tableau(
        ["Profil", "Cas dev.3", "Erreur dev.3", "Cas dev.6", "Erreur dev.6"],
        [
            [
                n,
                x["sansAlerteDev3"]["n"],
                num(x["sansAlerteDev3"]["reference"], 3),
                x["sansAlerteDev6"]["n"],
                num(x["sansAlerteDev6"]["erreur"], 3),
            ]
            for n, x in profils.items()
        ],
        True,
    )
    h = d["historique"]["global"]
    r.texte(
        f"Sur les 3 000 séries historiques, les relectures passent de {h['aRelireDev3']} à {h['aRelireDev6']}. L’erreur globale passe de {num(h['tous']['reference'])} à {num(h['tous']['erreur'])}. Sur les 6 000 nouvelles séries, {g['aRelireDev6']} sont signalées contre {entier(g['aRelireDev3'])}."
    )
    source(
        r, "previsions-v2.json et vigilance-v2.json. Les deux lots sont synthétiques."
    )


def classement(r):
    t, bis = [lire("classement", v) for v in (False, True)]
    assert t["version"] == bis["version"] == VERSION
    p = t["confirmation"]["second"]
    e = t["confirmation"]["equilibre"]
    categories = {
        "livraison": "Livraison",
        "facture": "Facture",
        "securite": "Sécurité",
        "hors-sujet": "Hors sujet",
        "ambigu": "Ambigu",
        "contradiction": "Contradiction",
        "exclusion": "Exclusion",
        "tous": "Ensemble",
    }

    def ligne(nom, z, k):
        c = z["comptes"]["tous"][k]
        return [
            nom,
            c["justes"],
            c["graves"],
            c["autres"],
            c["relectures"],
            us(c["mediane"]),
        ]

    r.page(
        "Le classement",
        "Six accords sur cent messages.",
        "Le réglage prudent ne produit aucune erreur grave sur le lot réservé. Il ne résout pas pour autant la charge du service. Il faut relire 94 messages, puis vérifier les six demandes de visa.",
    )
    for nom, lib in [
        ("controle", "Premier lot, utilisé pour les réglages"),
        ("confirmation", "Nouveau lot, après le choix du second modèle"),
    ]:
        a = t[nom]["second"]
        q = t[nom]["equilibre"]
        r.inter(lib)
        r.tableau(
            ["Calcul", "Justes", "Graves", "Autres", "À relire", "µs méd."],
            [
                ligne("Enrichi seul", a, "enrichi"),
                ligne("Classique seul", a, "classique"),
                ligne("Deux avis prudents", a, "supervision"),
                ligne("Deux avis élargis", q, "supervision"),
            ],
        )
    r.texte(
        "Les avis prudents s’appuient sur neuf exemples communs avec deux modes de classement. Le modèle classique seul obtient ici les mêmes comptes. Le second contrôle n’améliore pas ces chiffres. Il permet de refuser un désaccord et d’identifier les deux versions utilisées."
    )
    r.texte(
        "Le réglage élargi ajoute des exemples pour la classe rare et rééquilibre les sujets. Le premier lot ne révèle pas ses trois erreurs sur le second. Un nouveau réglage aurait besoin d’un autre lot réservé.",
        "note",
    )
    source(
        r,
        "classement-v2.json, les 200 messages de projets/intelligence/reclamation et les réglages de banc/vigilance/tri.sha256.",
    )

    r.page(
        "Les erreurs graves",
        "Quand deux avis se trompent.",
        "« Une livraison de romans est le thème du spectacle. » Le mot livraison suffit aux deux modèles de la variante élargie. Ce client ne demande pourtant aucun suivi de colis.",
    )
    fautes = [
        z
        for z in e["details"]
        if z["supervision"]["classe"] not in ("inconnu", z["attendu"])
    ]
    assert [z["id"] for z in fautes] == ["C062", "C067", "C074"]
    r.tableau(
        ["Cas", "Message", "Classe proposée"],
        [[z["id"], z["message"], z["supervision"]["classe"]] for z in fautes],
    )
    r.inter("La variante élargie sur les 100 nouveaux messages")
    r.tableau(
        ["Catégorie", "Cas", "Justes", "Graves", "À relire", "µs méd.", "µs P95"],
        [
            [
                categories[k],
                s["n"],
                s["justes"],
                s["graves"],
                s["relectures"],
                us(s["mediane"]),
                us(s["p95"]),
            ]
            for k, c in e["comptes"].items()
            for s in [c["supervision"]]
        ],
        True,
    )
    r.texte(
        "Une orientation est grave si aucune destination n’était attendue ou si l’erreur implique la sécurité. Les autres erreurs confondent livraison et facture. Les deux dernières demandes expriment un doute qui doit être clarifié."
    )
    source(
        r,
        "classement-v2.json · confirmation, equilibre. La relecture des textes est possible dans le fichier brut.",
    )

    r.page(
        "La charge humaine",
        "Un accord mérite encore un visa.",
        "La supervision prudente conserve le seuil de 60. Le score sur 100 est une marge entre les premiers choix. Il ne donne pas la probabilité que le client ait été compris.",
    )
    r.tableau(
        ["Catégorie", "Cas", "Justes", "Graves", "À relire", "µs méd.", "µs P95"],
        [
            [
                categories[k],
                s["n"],
                s["justes"],
                s["graves"],
                s["relectures"],
                us(s["mediane"]),
                us(s["p95"]),
            ]
            for k, c in p["comptes"].items()
            for s in [c["supervision"]]
        ],
        True,
    )
    r.texte(
        "Le lot ne contient que huit messages de sécurité. Les exclusions et les sujets contradictoires restent tous suspendus dans les deux lots. Le moteur traite une exclusion avant le score. Un accord admissible attend encore la validation du service."
    )
    x, y = [
        v["confirmation"]["second"]["comptes"]["tous"]["supervision"] for v in (t, bis)
    ]
    r.inter("Ce que mesure le chronomètre")
    r.texte(
        f"Après quatre tours de chauffe par message, les 4 000 mesures de la première série totalisent {ms(x['totalNS'])} ms et les suivantes {ms(y['totalNS'])} ms. Le P99 par message vaut {us(x['p99'])} puis {us(y['p99'])} µs. Les deux avis et le dossier en mémoire sont inclus."
    )
    r.texte(
        "Ni l’attente du client ni le temps du relecteur ne sont chronométrés. Avec une règle de visa systématique, les 94 dossiers à interpréter et les six propositions à valider mobilisent tous une personne.",
        "note",
    )
    source(
        r,
        "classement-v2.json et dev.6-confirmation/classement-v2.json. Les deux campagnes réutilisent les mêmes textes.",
    )

    r.page(
        "Le registre",
        "La ligne 35 suspend l’agent.",
        "Les deux modèles lisent « suivi du colis ». L’agent s’arrête avant les arguments de la fonction. Il attend le visa d’une autre personne habilitée.",
    )
    lignes = (
        (ROOT / "projets/intelligence/reclamation/local.sialors")
        .read_text()
        .splitlines()
    )
    r.code("\n".join(lignes[34:38]))
    r.tableau(
        ["Essai", "Conséquence avant une action extérieure"],
        [
            ["Livraison et facture", "Exiger une clarification avant tout outil."],
            [
                "Exclusion explicite",
                "Garder le dossier à relire, même au seuil le plus bas.",
            ],
            [
                "Deux classes différentes",
                "Suspendre l’agent et conserver les deux versions.",
            ],
            ["Visa refusé ou révoqué", "Bloquer la reprise du dossier."],
            ["Échéance à 300 s", "Refuser dès la première seconde hors délai."],
            ["Droit retiré", "Contrôler le droit au calcul et avant la proposition."],
            ["Accord encore valable", "Proposer d’ouvrir le suivi à la ligne 36."],
        ],
        True,
    )
    r.texte(
        "L’identité de l’auteur, la révision, les faits, les sources et la politique lient le reçu. Changer le dossier ou le programme impose un nouvel examen. Aucun reçu ne contient le texte de la réclamation."
    )
    r.texte(
        "Sur vingt reprises concurrentes, une seule reçoit le nouveau résultat. Le calcul local doit rester pur. L’hôte authentifie les personnes et empêche les doubles effets à la livraison.",
        "note",
    )
    source(
        r,
        "scripts/supervision.py, conduite/supervision_test.go et projets/intelligence/reclamation. L’essai de désaccord inverse volontairement les étiquettes du second modèle.",
    )


def temps_ia(r):
    jeux = [lire("vigilance-temps", confirmation) for confirmation in (False, True)]
    ops = {
        "volume": "Prévision",
        "vigilance": "Relecture",
        "messages": "Classement",
        "concordance": "Accord",
    }
    for v in jeux:
        assert v["version"] == VERSION and v["unite"] == "ns" and v["chauffe"] == 3
        assert sum(x["dossiers"] for x in v["cas"].values()) == 22200
    r.page(
        "Quatre calculs",
        "Où SiAlors se rapproche de Go.",
        "Pour 6 000 prévisions de retour, le moteur typé prend environ 8 % de plus que l’appel direct en Go. Pour deux règles courtes sur des indicateurs déjà calculés, Go reste nettement plus rapide.",
    )
    for j, v in enumerate(jeux, 1):
        r.inter(f"Campagne {j} · médianes par lot en millisecondes")
        r.tableau(
            ["Opération", "Entrées", *LANGUES],
            [
                [
                    titre,
                    entier(c["dossiers"]),
                    *[ms(c["stats"][k]["p50"]) for k in LANGUES],
                ]
                for op, titre in ops.items()
                for c in [v["cas"][op]]
            ],
        )
    r.texte(
        "Chaque passage couvre 22 200 résultats répartis sur quatre opérations. Les réponses de chaque langage sont vérifiées après l’arrêt du chronomètre, y compris les dossiers inchangés. Les deux séries utilisent les mêmes fichiers."
    )
    r.texte(
        "Go appelle la même primitive de prévision que SiAlors. Python et JavaScript réimplémentent le calcul. Le classement chronométré ici produit un seul avis classique, avec une trace dans SiAlors. Le registre, le visa et les délais humains sont exclus.",
        "note",
    )
    source(
        r,
        "vigilance-temps-v2.json et dev.6-confirmation/vigilance-temps-v2.json. Mac Apple M3, mémoire locale.",
    )

    r.page(
        "Le coût des calculs",
        "Le premier appel et la suite.",
        "Huit ordres de passage alternent les langages. Le premier calcul est isolé. Chaque processus effectue trois tours de chauffe au total et quinze mesures retenues, soit 120 mesures par opération et par langage.",
    )
    r.tableau(
        ["Calcul", "Langage", "Premier", "Médiane", "P95", "P99", "Pic Mio"],
        [
            [
                titre,
                k,
                *[ms(x[q]) for q in ("premier", "p50", "p95", "p99")],
                num(x["picOctets"] / 2**20, 1),
            ]
            for op, titre in ops.items()
            for k in LANGUES
            for x in [jeux[0]["cas"][op]["stats"][k]]
        ],
        True,
    )
    r.texte(
        "Les durées sont en millisecondes par lot. Le premier calcul est la médiane des huit premières opérations. Le pic en mébioctets concerne le processus entier. Les répartitions de mémoire des langages sont différentes."
    )
    r.texte(
        "Le P99 correspond au 119ᵉ temps sur 120, du plus rapide au plus lent. Un seul retard peut peser lourd. Il faut le lire avec la seconde campagne et ses mesures brutes."
    )
    source(
        r,
        "banc/vigilance/mesurer.py et séquences brutes de la première campagne. Aucune promesse de délai.",
    )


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
        k: sum(c["stats"]["Dev6"][k] < c["stats"]["GoCompact"][k] for c in longs[0])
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
        if all(c["stats"]["Dev6"]["p99"] > c["stats"]["Dev5"]["p99"] for c in (a, b))
    ]
    r.page(
        "Les régressions",
        "Où le P99 augmente-t-il ?",
        f"Le P99 augmente dans les deux séries sur {len(plus)} scénarios. Par ordre du corpus, il s’agit de "
        + ", ".join(plus)
        + ". Chaque colonne indique des microsecondes par fichier.",
    )
    r.tableau(
        ["Fichier", "Dev.5 · A", "Dev.6 · A", "Dev.5 · B", "Dev.6 · B"],
        [
            [
                x["id"],
                *[
                    num(c["stats"][k]["p99"] / 1e3, 1)
                    for c in (x, y)
                    for k in ("Dev5", "Dev6")
                ],
            ]
            for x, y in zip(*longs, strict=True)
        ],
        True,
    )
    r.texte(
        "Le P99 est la 1 188ᵉ mesure sur 1 200. Sur les retards, la première hausse ne se répète pas. Les différences peuvent venir de la charge du poste. Les ralentissements reproductibles méritent un examen séparé."
    )
    source(
        r,
        "latences-v2.json et dev.6-confirmation/latences-v2.json. Deux campagnes, chacune sur 21 600 fichiers.",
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
        ["Profil", "Dev.5", "Dev.6", "Go", "JavaScript", "Python"],
        [
            [titres[c["id"]], *[ms(c["stats"][k]["p50"]) for k in ("Dev5", *LANGUES)]]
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
        if all(c["stats"]["SiAlors"]["p50"] > c["stats"]["Dev5"]["p50"] for c in (x, y))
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
        ["Identifiants", "Dev.5", "Dev.6", "Go", "Go dense"],
        [
            [
                titre,
                *[
                    us(x["stats"][k]["p50"])
                    for k in ("Dev5", "SiAlors", "Go", "GoDense")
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
        "Bas du tableau en µs par lot. Voir destinations-v2.json, sa confirmation, quais-v2.json et variations-v2.json.",
    )

    editions = [lire("editeurs", q)["cas"] for q in (False, True)]
    compil = [lire(n) for n in ("mediane160", "seconde")]
    r.page(
        "Les outils",
        "De l’erreur à la correction.",
        "L’éditeur ouvre le même fichier, signale la même position et reçoit la même correction. Les lecteurs sialors et siac ont été testés. Voici les médianes de siac, en microsecondes.",
    )
    r.tableau(
        ["Fichier", "Erreur 5", "Erreur 6", "Corrigé 5", "Corrigé 6"],
        [
            [
                c["nom"] + " · " + nom,
                *[
                    us(c["stats"]["siac-dev" + version][op]["p50"])
                    for op in ("diagnostic", "correction")
                    for version in ("5", "6")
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
    r.tableau(["Source", "Dev.5 A", "Dev.6 A", "Dev.5 B", "Dev.6 B"], rows, True)
    r.texte(
        "Deux campagnes de 160 mesures par lecteur et par source. Pour retrouver une ancienne compilation, le cas achats conserve sa source historique. Les services actuels ont leurs propres contrôles."
    )
    source(
        r,
        "editeurs-v2.json et sa confirmation, mediane160-v2.json et seconde-v2.json. Les deux tableaux sont en µs.",
    )

    r.page(
        "Les services",
        "Le débit en rafales recule.",
        "Cent connexions soumettent 10 000 messages avec SQLite. Les mêmes clés et contenus sont vérifiés. Chaque campagne compte 24 passages en continu et douze en rafales.",
    )
    rows = []
    for mode in ("continu", "rafales"):
        for q in (False, True):
            jeu = lire(mode, q)["cas"]

            def milieu(chemin, cle, observations=jeu):
                return median(v[cle] for v in observations[chemin])

            av, ap = [milieu(k, "debit") for k in ("Dev5", "Dev6")]
            rows.append(
                [
                    mode.capitalize() + (" B" if q else " A"),
                    entier(av),
                    entier(ap),
                    delta(ap, av),
                    *[ms(milieu(k, "p99Ns")) for k in ("Dev5", "Dev6")],
                ]
            )
    r.tableau(["Régime", "Dev.5 /s", "Dev.6 /s", "Débit", "P99 · 5", "P99 · 6"], rows)
    r.texte(
        "Le débit est exprimé en reçus par seconde. Un résultat élevé est préférable. Le P99 est la médiane des P99 par passage, en millisecondes. En rafales, la baisse du débit se répète. Le délai de queue varie entre les deux essais."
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
        "continu-v2.json, rafales-v2.json, avis-v2.json et secondes campagnes. Scripts de contrôle des reçus dans scripts/avis_lot.py.",
    )


def livraison(r, apercu):
    validations = None
    if not apercu:
        d = lire("distribution")
        assert d["version"] == VERSION
        validations = d["validations"]
        assert (
            len(validations["mesures"]) == 22
            and len(validations["confirmationProjets"]) == 8
        )
        assert validations["publication"]["pourcentage"] == 100
    r.page(
        "Le site",
        "Retrouver la même version partout.",
        "Le pied de page mène au journal. La fiche de la dev.6 ouvre l’atelier. La boutique, le graphique et le contrôle des deux avis s’exécutent dans le navigateur, sans service d’inférence.",
    )
    r.tableau(
        ["Ouvrir", "À vérifier"],
        [
            [
                "Jour 1, puis jour 2",
                "Une alerte accompagne 100, puis 201. La décision change de ligne.",
            ],
            [
                "Jour 4, puis pointe passée",
                "Le niveau peut être conservé ou nécessiter une vérification du pic.",
            ],
            ["Deux sujets", "Le bouton de validation est absent."],
            [
                "Suivi, puis visa",
                "Retirer le droit ou avancer de cinq minutes avant la reprise.",
            ],
            ["Hors sujet, puis élargi", "Les deux avis se trompent. Refuser le visa."],
            [
                "Guide et performances",
                "Les deux programmes et les deux campagnes sont accessibles.",
            ],
        ],
    )
    if validations:
        p = validations["publication"]
        r.texte(
            f"Le Worker statique n° {p['numero']} sert {p['pourcentage']} % du trafic. Les {p['fichiers']} fichiers sont identiques à la construction locale. Le contrôle inclut les {p['redirections']} redirections et la page d’erreur. Les distributions privées restent locales.",
            "note",
        )
    else:
        r.texte(
            "Maquette de vérification avant validation des fichiers publics.", "note"
        )
    r.inter("Lire sans l’interface")
    r.texte(
        "Sur le site, /langage.txt donne la référence en UTF-8. /llms.txt mène au guide et aux douze chapitres. Les 125 documents ont été relus par GET et HEAD. Un lecteur tiers peut filtrer ce domaine. Le dépôt Leghis/SiAlors fournit aussi un index llms.txt et des fichiers bruts sur la branche main."
    )
    source(
        r,
        "sialors.ayinamaerik.workers.dev/formation?projet=vigilance et docs/publication-site-2.0-dev.6.md.",
    )

    r.page(
        "Les vérifications",
        "Ce qui est établi et ce qui reste à mesurer.",
        "Les tests portent sur une version de développement, des données fictives et des machines de qualification. La décision d’utiliser un modèle doit tenir compte des risques du service et du coût des relectures.",
    )
    if validations:
        v = validations
        r.tableau(
            ["Domaine", "Résultat du contrôle"],
            [
                [
                    "Lecteurs",
                    f"{v['parite']['programmes']} programmes, {v['parite']['decisions']} décisions et {v['parite']['projets']} projets vérifiés.",
                ],
                [
                    "Robustesse",
                    f"{len(v['fuzz'])} cibles, {entier(sum(v['fuzz'].values()))} exécutions sans échec.",
                ],
                [
                    "Services",
                    "Contrats OpenAPI, droits, reprises et lecture seule. SQLite et PostgreSQL sur données jetables.",
                ],
                [
                    "Compatibilité",
                    f"{len(v['migrations'])} éditions, 114 résultats JSON et 146 lignes de simulation par édition. Retour arrière testé.",
                ],
                [
                    "Machines",
                    "Mac Apple Silicon, deux invités Linux isolés, ARM64 et x86-64, et WebAssembly.",
                ],
                [
                    "Écrans",
                    f"{entier(v['navigateurs']['tailles'])} configurations de taille et {v['navigateurs']['vuesAxe']} vues analysées avec axe-core. Trois navigateurs et deux thèmes.",
                ],
                [
                    "Hors connexion",
                    "Quatre ateliers et leurs exports vérifiés après extraction de l’archive.",
                ],
            ],
            True,
        )
    else:
        r.texte(
            "Les vérifications finales figureront dans l’inventaire de la distribution."
        )
    r.inter("Limites à garder visibles")
    r.texte(
        "Le classement prudent conserve une forte charge humaine. Les résultats ne donnent ni délai humain ni taux d’erreur garanti. Les exemples d’agents simulent le visa et les droits. L’hôte doit sécuriser les identités, le registre et les effets externes."
    )
    r.texte(
        "La distribution privée Mac porte une signature locale. Elle n’est pas notariée par Apple. Les vérifications automatisées ne constituent pas un audit indépendant.",
        "note",
    )
    source(
        r,
        "docs/mesures/distribution-v2.json, docs/architecture-2.0-dev.6.md et banc/README.md.",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    parser.add_argument("markdown", type=Path)
    parser.add_argument(
        "--apercu",
        action="store_true",
        help="Contrôle de mise en page avant validation des preuves",
    )
    args = parser.parse_args()
    assert args.html.suffix == ".html" and args.markdown.suffix == ".md"
    rapport = Rapport(VERSION, 3, LIENS)
    previsions(rapport, lire("vigilance"))
    classement(rapport)
    temps_ia(rapport)
    historique(rapport)
    suites(rapport)
    livraison(rapport, args.apercu)
    assert len(rapport.sections) == 20
    rapport.livrer(args.html, args.markdown)
