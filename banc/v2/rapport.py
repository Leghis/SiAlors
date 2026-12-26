"""Produire les deux versions du bilan à partir des mesures conservées."""
import base64
import json
import sys
from html import escape
from pathlib import Path
from statistics import median

RACINE = Path(__file__).resolve().parents[2]
MESURES = RACINE / "docs/mesures"
PUBLIC = RACINE / "site/public"
VERSION = "2.0.0-dev.3"


def lire(nom, suffixe="-v2"):
    dossier = MESURES / "dev.3" if suffixe and "/" not in nom else MESURES
    return json.loads((dossier / (nom + suffixe + ".json")).read_text(encoding="utf-8"))


def nombre(v, dec=3):
    return f"{v:,.{dec}f}".replace(",", "\u202f").replace(".", ",")


def ecart(x, y):
    return ("+" if x > y else "") + nombre(100 * (x / y - 1), 2) + " %"


def gagner(cas, a, b, indice):
    return f"{sum(x[a][indice] < x[b][indice] for x in cas)}/{len(cas)}"


def groupes(cas, n):
    def gagne(t, i):
        partie = slice(i, i + 25)
        return median(t["SiAlors" + n][partie]) < median(t["Go" + n][partie])
    return f"{sum(gagne(cas['mesures'], i) for i in range(0, 100, 25))}/4"


# Un même contenu pour le fichier texte, l'écran et l'impression.
titre = "SiAlors " + VERSION + " · Bilan du 23 décembre 2026"
def emballage(campagne, version):
    return next(x["Mesures"] for x in campagne[version]["phases"]["cas"] if x["Nom"] == "colis")


q = lire("quais")["stats"]
nb = sum(x["stats"]["Dev3"]["p50"] < x["stats"]["GoCompact"]["p50"] for x in lire("latences")["cas"])
chapeau = ("Dix mille colis répartis sur huit quais en " + nombre(q["SiAlors"]["p50"]/1e6) +
           " ms contre " + nombre(q["GoDense"]["p50"]/1e6) + " ms pour Go à clés denses. "
           "Sur les fichiers, SiAlors devance Go optimisé en médiane dans " + str(nb) +
           " cas sur 18. La compilation et le stockage donnent des résultats partagés.")
md = ["# " + titre, chapeau]
html, navigation = [], []


def section(lien, court, nom):
    i = len(navigation) + 1
    if i > 1:
        html.append('</section>')
    md.append(f"## {i}. {nom}")
    navigation.append(f'<a href="#{lien}">{i:02} {escape(court)}</a>')
    html.append(f'<section id="{lien}"><h2><span>{i:02}</span>{escape(nom)}</h2>')


def texte(s):
    md.append(s)
    html.append("<p>" + escape(s) + "</p>")


def tableau(nom, entetes, lignes, qualitatif=False):
    def ligne(c):
        return "| " + " | ".join(c) + " |"
    md.append("### " + nom)
    bloc = [ligne(entetes), ligne(["---"] + ["---" if qualitatif else "---:"] * (len(entetes) - 1))]
    style = ' class="texte"' if qualitatif else ""
    html.append(f'<table{style}><caption>{escape(nom)}</caption><thead><tr>' +
                ''.join(f'<th scope="col">{escape(k)}</th>' for k in entetes) + '</tr></thead><tbody>')
    for cle, *vals in lignes:
        bloc.append(ligne([cle, *vals]))
        html.append(f'<tr><th scope="row">{escape(cle)}</th>' +
                    ''.join(f'<td data-col="{escape(k)}">{escape(v)}</td>'
                            for k, v in zip(entetes[1:], vals, strict=True)) + '</tr>')
    html.append('</tbody></table>')
    md.append("\n".join(bloc))


distribution = lire("distribution")
assert distribution["version"] == VERSION
verif = distribution["validations"]
versions = lire("comparatif")["versions"]
assert versions["SiAlors"] == "SiAlors " + VERSION
compil = lire("mediane160")
avant, actuel = [[x for x in compil[v]["autonomie"]["cas"] if x["Phase"] == "compilation"]
                 for v in ("A", "B")]
charges = {n: lire("deux" if n == "2" else "duel")["cas"] for n in "124"}
fichiers = lire("latences")["cas"]
noms = dict(zip([x["id"] for x in fichiers], [
    "Capteurs", "Commandes", "Chaîne du froid", "Expéditions", "Retards", "Énergie",
    "File d’attente", "Stock", "Postes", "Colis en attente", "Cartons", "Thermostat",
    "Palettes de 24", "Jours restants", "Masse facturable", "Retard de 45 min",
    "Tarif des colis", "Plafond de 24 places"
], strict=True))
series = lire("previsions")["cas"]
assert len(actuel) == len(avant) == 9 and len(series) == 6
assert all(len(t) == 16 for t in charges.values())
stats = [x["stats"] for x in fichiers]

section("essai", "Chantiers", "Ce que vous pouvez essayer")
texte("SiAlors est un langage en français pour les traitements locaux, les règles métier et les services. "
      "La dev.3 est un aperçu pour développeurs. Un premier projet raisonnable consiste à rejouer des dossiers "
      "fictifs ou anonymisés, comparer les décisions et faire relire les écarts avant toute action réelle.")
texte("Ouvrez Atelier.html. Les cinq étapes vont de la masse d’un colis au calcul du prix. "
      "Un colis de 400 grammes coûte 290 centimes. Inverser les unités provoque une erreur à la compilation. "
      "Si le poids est nul, le programme demande une nouvelle pesée. Un oubli de ce cas peut aussi être détecté. "
      "Le projet complet et ses trois tests figurent dans projets/programmes/affranchissement.")
tableau("Opérations disponibles dans cette édition", ["Besoin", "Comment l’écrire", "Contrôle"], [
    ["Distinguer les unités", "type Grammes = entier", "Grammes(400) et Centimes(400) restent distincts. Le signe est contrôlé par le programme."],
    ["Prévoir un refus", "variante Offre = Tarif(Centimes) ou Refus(texte) ou AVerifier", "Avec selon, traiter chaque cas une seule fois ou ajouter sinon."],
    ["Comparer deux valeurs", "moindre[T: ordonné]", "Le même type pour les deux paramètres. La contrainte nombre autorise aussi la somme et la différence."],
    ["Repérer un colis", "Etiquette[A, B] associe un code et un contenu de types distincts.", "Le compilateur déduit les deux types et contrôle chaque champ."],
    ["Extraire les numéros", "series.appliquer(colis, numero)", "Le résultat est une liste de textes, dans l’ordre des colis."],
    ["Additionner des masses", "series.reduire(colis, 0, peser)", "Le total reste un entier et la liste vide rend le départ."],
    ["Trouver un envoi", "series.indexer(colis, numero)", "Un deuxième numéro identique arrête le traitement."],
    ["Regrouper par ville", "series.regrouper(colis, ville)", "Les clés sont entières ou textuelles. Chaque groupe conserve l’ordre des valeurs."],
    ["Compléter un groupe", 'ajouter 400 à groupes["Lyon"]', "Le premier ajout crée la liste. Les copies existantes restent intactes."],
], True)
tableau("Les six chantiers de la 2.0", ["Chantier", "Disponible dans cet aperçu", "À terminer"], [
    ["Langage", "Génériques, types nominaux, variantes, contraintes et regroupements ordonnés.",
     "Étendre les conversions JSON vérifiées et la composition des fonctions génériques."],
    ["Métier", "Règle importée, décision explicable et reçu conservé dans la transaction.",
     "Rejouer les décisions après une évolution de politique et valider les accords en équipe."],
    ["Données", "Décimaux au millionième, champs facultatifs, comptage, recherche, intervalles et pages par clé.",
     "Compléter les types temporels, les requêtes combinées et les migrations réversibles."],
    ["Infrastructure", "Paramètre de route, cinq méthodes HTTP, contrat OpenAPI, droits et reprise par compte.",
     "Qualifier les files distribuées, les pannes réseau et les échanges entre hôtes."],
    ["Intelligence", "Prévision locale à une période et orientation vers une personne en cas de doute ou de refus.",
     "Mesurer les ruptures et les décisions complexes sur des historiques réels autorisés."],
    ["Autonomie", "Grammaire en SiAlors, reconstruction du compilateur, application autonome et atelier hors ligne.",
     "Rendre la machine indépendante de Go, approfondir les outils d’édition et éprouver la distribution."],
], True)
texte("Le compilateur vérifie l’exhaustivité des variantes et les contraintes clé, nombre ou ordonné. "
      "Les variantes ne sont pas des schémas JSON publics. Aux frontières HTTP, construire et vérifier les données "
      "avec un schéma pris en charge. Les fonctions passées en paramètres exigent encore une signature concrète.")
texte("L’application de démonstration est entièrement en SiAlors. Le compilateur siac peut se reconstruire sans installer Go. "
      "La machine et ses pilotes comportent encore du Go. La RC8 reste la version publique de référence.")

section("lecture", "Résultats", "Où SiAlors devance Go")
texte("Une victoire compte une durée strictement plus courte. Le P50 est la médiane. Le P95 est le délai que "
      "95 % des mesures ne dépassent pas. Le P99 fait de même pour 99 %. Un écart négatif sur une durée indique "
      "un gain de temps. Les calculs précèdent les arrondis.")
res = [["Compilation", *(gagner(actuel, "SiAlors", "Go", k) for k in ("P50", "P95")), "Lecteur Go du même texte"]]
for n, cas in charges.items():
    res.append([n + (" processeur" if n == "1" else " processeurs"),
                *(gagner([x["stats"] for x in cas], "SiAlors" + n, "Go" + n, k) for k in ("p50", "p95")),
                "Go spécialisé"])
res.append(["Fichiers", *(gagner(stats, "Dev3", "GoCompact", k) for k in ("p50", "p95")), "Go optimisé"])
quais = lire("quais")
assert quais["lots"] == 180 and quais["lignes"] == 10008
res.append(["Quais avec numéros", *(gagner([quais["stats"]], "SiAlorsDirect", "GoDense", k) for k in ("p50", "p95")), "Go à clés denses"])
res.append(["Quais avec fiches", *(gagner([quais["stats"]], "SiAlors", "GoDense", k) for k in ("p50", "p95")), "Go à clés denses"])
tableau("Cas gagnés sur les cas mesurés", ["Opération", "P50", "P95", "Témoin"], res)
texte("Sur les 18 calculs de fichiers, SiAlors gagne aussi au P99 dans " +
      gagner(stats, "Dev3", "GoCompact", "p99") + " cas. Par rapport à la dev.2 réévaluée, " +
      str(sum(x["Dev3"]["p50"] > x["Dev2"]["p50"] for x in stats)) +
      " médianes sont plus lentes. Les écarts avec la version précédente sont détaillés pour chaque calcul.")
texte("Mesures locales sur " + distribution["plateforme"] + ", " + versions["Go"] + ", Node.js " +
      versions["JavaScript"] + " et Python " + versions["Python"] + ". Les données sont synthétiques. Le Mac est partagé avec d’autres tâches. "
      "Les essais sur une seule machine ne permettent pas de classer les langages dans leur ensemble.")

section("compilation", "Compilation", "Du fichier au programme vérifié")
texte("Les deux lecteurs reçoivent la même source SiAlors dans chaque version. La mesure inclut la traduction, "
      "les contrôles et la liaison. La fabrication d’un binaire signé et la compilation d’un programme Go "
      "sont des opérations distinctes. Quatre séries de 40 mesures par chemin, dans l’ordre ABBA puis BAAB "
      "pour les versions A (dev.2) et B (dev.3). Le code source du compilateur évolue entre A et B.")
tableau("Compilation complète en µs",
        ["Fichier", "P50 dev.2", "P50 siac", "P50 Go", "Écart / Go", "P95 siac", "P95 Go"],
        [[x["Nom"].capitalize(), nombre(a["SiAlors"]["P50"] / 1000, 4),
          nombre(x["SiAlors"]["P50"] / 1000, 4), nombre(x["Go"]["P50"] / 1000, 4),
          ecart(x["SiAlors"]["P50"], x["Go"]["P50"]),
          nombre(x["SiAlors"]["P95"] / 1000), nombre(x["Go"]["P95"] / 1000)]
         for a, x in zip(avant, actuel, strict=True)])
tableau("Mémoire allouée pendant la compilation, médiane en octets",
        ["Fichier", "siac", "Lecteur Go", "Écart / Go"],
        [[x["Nom"].capitalize(), nombre(x["SiAlors"]["Alloues"], 0), nombre(x["Go"]["Alloues"], 0),
          ecart(x["SiAlors"]["Alloues"], x["Go"]["Alloues"])] for x in actuel])
texte("Pour les trois petites règles, siac alloue encore plus de mémoire. Le témoin Go reste utile pour les "
      "diagnostics et les comparaisons. Ces deux chemins utilisent la même machine une fois la traduction achevée.")
phases = compil["B"]["phases"]["cas"]
tableau("Exécution en mémoire en µs, préparation comprise sur le premier lot",
        ["Calcul", "siac premier", "Go premier", "siac suivants", "Go suivants", "Go direct"],
        [[{"colis": "Emballage", "previsions": "Médianes"}[x["Nom"]],
          *(nombre(x["Mesures"][m]["P50"] / 1000, 4) for m in
            ("SIA2Premier", "GoCompactPremier", "SIA2Suivant", "GoCompact", "GoDirect"))]
         for x in phases if x["Nom"] in ("colis", "previsions")])
texte("Go optimisé et SiAlors peuvent préparer une table de calcul. Go direct recalcule chaque donnée. "
      "La dev.3 peut réutiliser une période complète de sortie vérifiée dans le lot en cours. Seuls des "
      "calculs entiers purs et bornés sont admissibles. Aucun fichier ni lot reçu d’un utilisateur n’est conservé.")
second = lire("seconde")
confirm = []
froids = []
for nom,d in (("Série 1",compil),("Série 2",second)):
    for version,cle in (("dev.2","A"),("dev.3","B")):
        cs = [c for c in d[cle]["autonomie"]["cas"] if c["Phase"]=="compilation"]
        confirm.append([nom+" · "+version, gagner(cs,"SiAlors","Go","P50"), gagner(cs,"SiAlors","Go","P95"),
                        ", ".join(x["Nom"] for x in cs if x["SiAlors"]["P95"]>=x["Go"]["P95"]) or "aucun"])
        mes = next(x["Mesures"] for x in d[cle]["phases"]["cas"] if x["Nom"]=="colis")
        froids.append([nom+" · "+version, *(nombre(mes[k][m]/1000,4) for m,k in (
            ("P50","SIA2Premier"),("P50","GoCompactPremier"),("P95","SIA2Premier"),("P95","GoCompactPremier"),
            ("P50","SIA2Suivant"),("P50","GoCompact")))])
tableau("Compilation répétée, 160 paires par version et par série",
        ["Campagne","P50","P95","Fichiers où le P95 de SiAlors reste derrière ou à égalité"],confirm)
tableau("Emballage en µs, médianes et P95 du premier lot de 10 000 valeurs",
        ["Campagne","P50 siac","P50 Go","P95 siac","P95 Go","Suite siac","Suite Go"],froids)
texte("La dispersion des essais préliminaires a motivé une seconde campagne complète. "
      "Le lancement du processus et la compilation du fichier sont exclus du premier lot. "
      "Les deux campagnes sont conservées. Les tableaux détaillés précédents donnent la première.")
for nom, serie in (("première", compil), ("seconde", second)):
    m = emballage(serie, "B")
    texte("Dans la " + nom + " campagne, l’écart de SiAlors face à Go optimisé atteint " +
          ecart(m["SIA2Premier"]["P50"], m["GoCompactPremier"]["P50"]) +
          " en médiane au démarrage et " + ecart(m["SIA2Premier"]["P95"], m["GoCompactPremier"]["P95"]) +
          " au P95. Sur les lots suivants, l’écart médian est de " + ecart(m["SIA2Suivant"]["P50"], m["GoCompact"]["P50"]) + ".")

section("coeurs", "Règles", "Deux politiques sur 10 000 dossiers")
texte("Chaque solution prend les mêmes décisions sur les mêmes entrées. Les sorties sont contrôlées séparément. "
      "Quatre passages alternés de 25 mesures par cas, par moteur et par budget de processeurs logiques "
      "donnent 9 600 durées. Le réglage GOMAXPROCS est commun. Il ne réserve pas de cœurs physiques.")
recap = []
for n, cas in charges.items():
    nom = "deux" if n == "2" else "duel"
    ligne = [n]
    for lot in (lire(nom, "")["cas"], lire("dev.2/" + nom)["cas"], cas):
        assert [x["id"] for x in lot] == [x["id"] for x in cas]
        ligne.extend(gagner([x["stats"] for x in lot], "SiAlors" + n, "Go" + n, k) for k in ("p50", "p95"))
    recap.append(ligne)
tableau("Victoires face à Go spécialisé sur trois campagnes distinctes",
        ["Processeurs", "RC8 P50", "RC8 P95", "Dev.2 P50", "Dev.2 P95", "Dev.3 P50", "Dev.3 P95"], recap)
texte("Chaque édition a été mesurée avec Go au moment de sa propre campagne. Le nombre de victoires est "
      "un repère historique. Les essais alternés de compilation et de fichiers permettent une comparaison "
      "plus directe des deux versions de développement.")
variations = []
for chemin, moment in (("dev.2/", "Dev.2"), ("", "Dev.3")):
    for n in "124":
        cas = lire(chemin + ("deux" if n == "2" else "duel"))["cas"]
        assert [x["id"] for x in cas] == [x["id"] for x in charges[n]]
        variations.append([moment, n, *(gagner([x["stats"] for x in cas], "SiAlors"+n, "Go"+n, k)
                                           for k in ("p50","p95")),
                           str(sum(groupes(x,n) == "4/4" for x in cas)) + "/16"])
tableau("Deux campagnes sur le même Mac, avec une charge variable",
        ["Campagne", "CPU", "P50", "P95", "P50 gagnés sur les 4 passages"], variations)
texte("Les décisions sur CSV servent ici à observer la variabilité des mesures. "
      "Le nombre de passages favorables permet de repérer les écarts qui se répètent malgré le partage du Mac.")
texte("La dernière colonne de chaque tableau ci-dessous indique combien des quatre passages ont donné une "
      "meilleure médiane à SiAlors. Pour repérer un résultat sensible aux conditions d’exécution, "
      "regarder à la fois le P95 et le nombre de passages favorables.")
for n, cas in charges.items():
    ecarts = [[x["nom"] for x in cas if x["stats"]["SiAlors" + n][k] >= x["stats"]["Go" + n][k]] for k in ("p50", "p95")]
    def comparaison(noms, mesure):
        if not noms:
            return "SiAlors devance Go " + mesure + " sur les 16 situations."
        return "Go fait au moins aussi bien " + mesure + " sur " + ", ".join("« " + x + " »" for x in noms) + "."
    texte(n + (" processeur" if n == "1" else " processeurs") + " · " +
          comparaison(ecarts[0], "en médiane") + " " + comparaison(ecarts[1], "au P95"))

for n in "421":
    html.append(f'<div id="cpu{n}" class="cpu">')
    tableau(n + (" processeur logique" if n == "1" else " processeurs logiques") + " · ms par lot",
            ["Situation", "P50 SiAlors", "P50 Go", "Écart / Go", "P95 SiAlors", "P95 Go", "Passages"],
            [[x["nom"], nombre(s["p50"], 5), nombre(g["p50"], 5), ecart(s["p50"], g["p50"]),
              nombre(s["p95"], 5), nombre(g["p95"], 5), groupes(x, n)]
             for x in charges[n] for s, g in [(x["stats"]["SiAlors" + n], x["stats"]["Go" + n])]])
    html.append('</div>')

section("fichiers", "Fichiers", "Du texte aux résultats numériques")
texte("Chaque fichier contient 10 000 entiers. La lecture, le calcul et la production des réponses ont lieu en mémoire "
      "après préparation du programme. Le chronomètre exclut le disque et la comparaison des sorties. "
      "Sur la longue série, chaque chemin traite 1 200 fichiers par exercice, soit 216 millions de valeurs. "
      "Les trois chemins passent dans les six ordres possibles.")
tableau("Durée par fichier en µs, 1 200 fichiers par ligne",
        ["Calcul", "P50 dev.2", "P50 SiAlors", "P50 Go", "Écart / dev.2", "P99 SiAlors", "P99 Go"],
        [[noms[x["id"]], *(nombre(s[m]["p50"] / 1000, 4) for m in ("Dev2", "Dev3", "GoCompact")),
          ecart(s["Dev3"]["p50"], s["Dev2"]["p50"]),
          *(nombre(s[m]["p99"] / 1000) for m in ("Dev3", "GoCompact"))]
         for x in fichiers for s in [x["stats"]]])
texte("Tarif des colis utilise un type Grammes et une variante. Le résultat est de 290 centimes jusqu’à 500 g, "
      "490 jusqu’à 2 000 g, puis un signal de dépassement. Le plafond conserve au plus 24 places. La dev.2 "
      "exécute des fonctions équivalentes sur entiers. Les fichiers de mesure utilisent des données synthétiques.")
hist = [100*(s["Dev3"]["p50"]/s["Dev2"]["p50"]-1) for s in stats[:-2]]
texte("Sur les 16 fichiers historiques, l’écart médian des temps P50 par rapport à la dev.2 est de " +
      nombre(median(hist), 2) + " %. Le plus grand ralentissement est de " + nombre(max(hist), 2) +
      " %. Les gains constatés pour le tri des colis ne se transfèrent donc pas à tous les calculs.")
pilote = lire("dev.3-pilote/latences")["cas"]
assert [x["id"] for x in pilote] == [x["id"] for x in fichiers]
comparaisons = []
for nom, serie in (("Pilote", pilote), ("Édition du paquet", fichiers)):
    relev = [c["stats"] for c in serie]
    for temoin, titre_temoin in (("Dev2","dev.2"), ("GoCompact","Go optimisé")):
        comparaisons.append([nom + " / " + titre_temoin, *(gagner(relev,"Dev3",temoin,k)
                                for k in ("p50", "p95", "p99", "maximum"))])
tableau("Deux campagnes de 1 200 fichiers par cas · nombre de durées inférieures",
        ["Dev.3 face au témoin", "P50", "P95", "P99", "Maximum"],comparaisons)
texte("Le pilote précède l’ajout de l’index des grands numéros. Les calculs sur les 18 fichiers sont inchangés. "
      "Les mesures absolues varient entre les deux campagnes. Les comparaisons valent à l’intérieur d’une même "
      "campagne. Le tableau conserve le premier relevé pour rendre visible cette sensibilité à la charge.")
for centile in ("p50","p95","p99"):
    def rapport_temps(c):
        return c["stats"]["Dev3"][centile] / c["stats"]["Dev2"][centile]
    plus_lent = max(fichiers, key=rapport_temps)
    texte(centile.upper() + " · " + str(sum(rapport_temps(c)>1 for c in fichiers)) +
          " durées plus élevées que la dev.2. L’écart le plus défavorable concerne " +
          noms[plus_lent["id"]].lower() + " (" + ecart(rapport_temps(plus_lent),1) + ").")
texte("Le témoin Go des deux nouveaux exercices est spécialisé. Il lit, calcule et écrit en une passe. "
      "La voie rapide SiAlors exige un calcul entier analysable et sans effet externe. Le premier résultat "
      "n’est rendu qu’après validation du fichier. Une valeur hors du domaine optimisé renvoie le calcul à "
      "la machine générale sans rouvrir le fichier. Les opérations et la mémoire logique restent comptées.")
tableau("Nouveaux cas, délais élevés en µs et gain de temps médian",
        ["Calcul","P95 dev.3","P95 Go","P99 dev.3","P99 Go","Écart / dev.2","Écart / Go"],
        [[noms[x["id"]],*(nombre(st[m][q]/1000) for q in ("p95","p99") for m in ("Dev3","GoCompact")),
          *(ecart(st["Dev3"]["p50"],st[m]["p50"]) for m in ("Dev2","GoCompact"))]
          for x in fichiers[-2:] for st in [x["stats"]]])
max_lents = [noms[x["id"]] for x in fichiers if x["stats"]["Dev3"]["maximum"] > x["stats"]["GoCompact"]["maximum"]]
texte("Le P99 décrit un seuil, il ne garantit aucun plafond de durée. " +
      ("Go présente un maximum plus court sur " + str(len(max_lents)) + " cas, dont " +
       ", ".join(max_lents[:4]) + "." if max_lents else
       "Dans cette série, les dix-huit maximums mesurés sont aussi favorables à SiAlors."))

tableau("Autre série avec quatre langages, médiane en µs sur 40 fichiers par ligne",
        ["Calcul", "SiAlors", "Go optimisé", "Go direct", "JavaScript", "Python"],
        [[noms[x["id"]], *(nombre(x["stats"][m]["p50"] / 1000) for m in
                            ("SiAlors", "GoCompact", "Go", "JavaScript", "Python"))]
         for x in lire("flux")["cas"]])
courts = lire("flux")["cas"]
texte("Sur ce corpus court, SiAlors devance Go optimisé dans " +
      gagner([z["stats"] for z in courts], "SiAlors", "GoCompact", "p50") +
      " cas en médiane et " + gagner([z["stats"] for z in courts], "SiAlors", "GoCompact", "p95") + " au P95.")
for court, long in zip(courts[-2:], fichiers[-2:], strict=True):
    assert court["id"] == long["id"]
    def gagnants(c, cle, taille):
        vs, go = c["mesures"][cle], c["mesures"]["GoCompact"]
        assert len(vs) == len(go) and len(vs) % taille == 0
        n = sum(median(vs[i:i + taille]) < median(go[i:i + taille]) for i in range(0, len(vs), taille))
        return f"{n}/{len(vs) // taille}"
    texte(noms[long["id"]] + " · SiAlors prend moins de temps en médiane sur " +
          gagnants(court, "SiAlors", 10) + " groupes de 10 fichiers de la série courte et " +
          gagnants(long, "Dev3", 20) + " groupes de 20 fichiers de la série longue.")
texte("Le second corpus emploie une autre graine. Les témoins JavaScript et Python sont des implémentations directes. "
      "Ces chiffres renseignent sur ces programmes précis. Des bibliothèques spécialisées peuvent changer l’ordre.")

section("quais", "Colis", "Dix mille colis à répartir sur huit quais")
texte("Sur les mêmes données, chaque programme doit vérifier les numéros uniques et produire les huit totaux "
      "puis les détails de chaque quai dans l’ordre d’arrivée. Chaque quai est représenté. L’écriture par fiches "
      "utilise un index et des groupes. L’autre écriture range les numéros et cumule les masses. Les deux sources "
      "de la dev.2 restent inchangées.")
tableau("Durée par lot en ms, 180 lots par chemin après échauffement",
        ["Chemin", "P50", "P95", "P99", "Maximum"],
        [[nom, *(nombre(q[k][i] / 1e6, 5) for i in ("p50", "p95", "p99", "maximum"))]
          for k, nom in (("SiAlors", "Dev.3 · fiches"), ("SiAlorsDirect", "Dev.3 · numéros"),
                         ("Dev2", "Dev.2 · fiches"), ("Dev2Direct", "Dev.2 · numéros"),
                         ("Go", "Go · table de hachage"), ("GoDense", "Go · clés denses"),
                         ("JavaScript", "JavaScript"), ("Python", "Python"),
                         ("Reference", "Dev.3 · fiches via le lecteur Go"))])
texte("Sur ce lot avec fiches, la durée médiane est divisée par " +
      nombre(q["Dev2"]["p50"] / q["SiAlors"]["p50"], 1) + " face à la dev.2. L’écart face au témoin Go "
      "à clés denses est de " + ecart(q["SiAlors"]["p50"],q["GoDense"]["p50"]) +
      " en médiane et " + ecart(q["SiAlors"]["p99"],q["GoDense"]["p99"]) +
      " au P99. La dernière ligne correspond au même programme SiAlors compilé par le lecteur Go.")
texte("La machine reconnaît la suite complète des opérations et peut réutiliser la position du texte initial. "
      "Elle vérifie les doublons avec un bit par numéro, comme le second témoin Go. Des valeurs non admissibles "
      "ou un groupe absent réactivent la machine générale. La comparaison mesure un cas favorable à ce plan. "
      "Le gain ne vaut pas pour une collection quelconque. Les erreurs, les droits et les budgets sont testés séparément.")
texte("Le chronométrage couvre la lecture en mémoire, le traitement et la sortie. Les neuf chemins passent chacun "
      "en première position une fois. Les cinq lots d’échauffement par rotation ne sont pas comptés. "
      "Le vérificateur compare 1 801 440 lignes mesurées par chemin. Le P99 reste sensible à quelques observations. "
      "Les deux sources sont dans banc/v2/quais.sialors et banc/v2/quais-direct.sialors.")
variations_quais = lire("variations")
profils = {"decalage": "Numéros décalés", "disperses": "Numéros dispersés", "pointe": "93 % au même quai"}
assert list(variations_quais) == list(profils)
assert all(z["lots"] == 90 and z["version"] == quais["version"] for z in variations_quais.values())
tableau("Changer les numéros ou la charge, durée médiane en ms pour 90 lots par profil",
        ["Situation", "Dev.2", "Dev.3", "Go · table", "Go · fenêtre", "JavaScript", "Python"],
        [[titre_profil, *(nombre(variations_quais[k]["stats"][m]["p50"] / 1e6, 4)
                          for m in ("Dev2", "SiAlors", "Go", "GoDense", "JavaScript", "Python"))]
         for k, titre_profil in profils.items()])
texte("Les numéros décalés commencent à 9 810 001. Les numéros dispersés sont tirés sans remise "
      "entre 100 001 et 999 999 999. Le dernier profil dirige 9 300 colis au même quai. "
      "Les deux premiers auraient déclenché le traitement général avec la seule table de petites clés. "
      "Le nouvel index conserve la clé entière. Après quatre collisions il consulte un dictionnaire privé. "
      "Go centre sa fenêtre sur le premier grand numéro et garde un dictionnaire pour les valeurs extérieures.")
texte("Chaque chemin a produit 2 702 160 lignes supplémentaires sur ces trois profils. La version avec fiches "
      "devance les deux témoins Go en médiane dans " +
      str(sum(v["stats"]["SiAlors"]["p50"] < min(v["stats"][t]["p50"] for t in ("Go","GoDense"))
              for v in variations_quais.values())) + " cas sur trois. Les sources SiAlors sont inchangées.")
def rotations(releve):
    mesures = releve["mesures"]
    largeur, reste = divmod(releve["lots"], len(releve["ordres"]))
    assert reste == 0 and largeur > 0
    def plus_rapide(i):
        lot = slice(i, i + largeur)
        return median(mesures["SiAlors"][lot]) < min(median(mesures[k][lot]) for k in ("Go","GoDense"))
    return str(sum(plus_rapide(i) for i in range(0,releve["lots"],largeur))) + "/" + str(len(releve["ordres"]))
texte("Pour juger de la régularité, on compare les médianes par rotation, avant tout arrondi. "
      "La version avec fiches devance les deux témoins Go sur " + rotations(quais) +
      " rotations du lot initial, " + rotations(variations_quais["decalage"]) +
      " avec le décalage, " + rotations(variations_quais["disperses"]) +
      " avec les clés dispersées et " + rotations(variations_quais["pointe"]) +
      " avec le quai dominant. Ces répétitions sur un seul ordinateur ne permettent pas de prédire les délais sur un autre hôte.")
mem = lire("allocations")["stats"]
tableau("Mémoire par lot de 10 000 colis, médiane de cinq séries de 20 passages",
        ["Chemin", "Octets alloués", "Allocations", "Coût en opérations", "Octets logiques"],
        [[nom, *(nombre(mem[k][champ], 0) if champ in mem[k] else "—"
                 for champ in ("octets", "allocations", "operations", "memoireLogique"))]
         for nom, k in (("SiAlors · fiches", "quais"), ("SiAlors · numéros", "quais-direct"), ("Go · table de hachage", "Go"), ("Go · clés denses", "GoDense"))])
texte("Ce relevé utilise un lot distinct. Les octets alloués s’additionnent, même si la machine réutilise la mémoire "
      "ensuite. La consommation maximale simultanée demanderait une autre mesure. Les deux dernières colonnes sont "
      "les compteurs qui limitent le travail de SiAlors. Ils restent actifs dans les deux programmes.")
avant_affichage = lire("dev.2/allocations")["stats"]
texte("Les deux compteurs logiques restent identiques à ceux de la dev.2. "
      "Le nombre d’allocations par lot avec numéros passe de " +
      nombre(avant_affichage["quais-direct"]["allocations"], 0) + " à " +
      nombre(mem["quais-direct"]["allocations"], 0) + ". Avec les fiches, il passe de " +
      nombre(avant_affichage["quais"]["allocations"], 0) + " à " +
      nombre(mem["quais"]["allocations"], 0) + ". Les tests contrôlent le cas exact de 1 Mio, "
      "le premier octet de trop et les deux extrémités de l’intervalle des entiers signés.")
section("disque", "Stockage", "Enregistrer un message dans SQLite")
texte("La première insertion contrôle la capacité de tout le lot. Un conflit entraîne une vérification détaillée. Les 100 connexions sont ouvertes avant le départ. En continu, elles travaillent toutes en parallèle. "
      "En rafales, le nombre de clients actifs passe de 1 à 8, 32, 100 puis redescend à 8 et à 1. "
      "Chaque passage traite 10 000 demandes. Les 1 080 000 enregistrements ont été contrôlés, sans conflit. "
      "Go conserve la clé et le message. SiAlors conserve aussi l’état et le résultat.")
stock = []
for cle, legende in (("continu", "Continu"), ("rafales", "Rafales")):
    d = lire(cle)
    for m, nom in (("Dev2", "Dev.2"), ("Dev3", "Dev.3"), ("GoMultiple", "Go optimisé")):
        v = d["cas"][m]
        stock.append([legende + " · " + nom, str(len(v)), nombre(median(x["debit"] for x in v), 1),
                      *(nombre(median(x[k] for x in v) / 1e6) for k in ("p50Ns", "p95Ns", "p99Ns")),
                      nombre(max(x["p99Ns"] for x in v) / 1e6)])
tableau("Débits et délais médians par passage",
        ["Essai", "Passages", "Reçus/s", "P50 ms", "P95 ms", "P99 ms", "Pire P99 ms"], stock)
texte("Un débit supérieur est préférable. Pour les délais, une valeur basse est préférable. La colonne P99 donne "
      "la médiane des P99 de chaque passage. La dernière donne le plus élevé de ces P99. Les résultats varient "
      "selon la charge, le support de stockage et les autres processus présents sur la même machine.")
for cle, legende in (("continu", "En continu"), ("rafales", "En rafales")):
    cas = lire(cle)["cas"]
    def difference(champ):
        return ecart(*(median(x[champ] for x in cas[moteur]) for moteur in ("Dev3", "GoMultiple")))
    texte(legende + ", l’écart de débit de SiAlors par rapport à Go vaut " + difference("debit") +
          " et l’écart de P99 vaut " + difference("p99Ns") + ".")

section("prevision", "Prévision", "Prévoir la prochaine période")
texte("Le moteur reçoit les 23 premiers relevés de chaque série. La valeur du 24ᵉ reste cachée jusqu’à la comparaison. "
      "Il évalue plusieurs méthodes sur les six derniers points connus puis prévoit le suivant. Une rupture soupçonnée "
      "peut déclencher une relecture. Les deux lecteurs ont fourni les mêmes réponses sur 3 000 séries fictives.")
erreurs = ("naif", "stable", "tendance")
tableau("Erreur absolue moyenne en unités, 500 séries par famille",
        ["Historique", "Dernier relevé", "Médiane sur 12", "ia.tendance", "À relire"],
        [[x["nom"], *(nombre(x[m]) for m in erreurs), str(x["incertains"])] for x in series] +
        [["Ensemble", *(nombre(sum(x[m] for x in series) / len(series)) for m in erreurs),
          str(sum(x["incertains"] for x in series))]])
texte("Plus l’erreur est petite, mieux c’est. La fonction ia.tendance gagne sur les hausses, les baisses et les cycles. "
      "Le dernier relevé gagne nettement lors des ruptures. La médiane reste préférable sur les pointes isolées et "
      "sur les séries stationnaires. Les 679 prévisions marquées à relire entrent toutes dans le calcul. "
      "Le résultat moyen dépend du poids de chaque famille.")
texte("Deux essais exploratoires ont orienté la conception. La série finale utilise d’autres données générées avec "
      "la même logique. La généralisation à de vraies données métier reste à tester. ia.arbitrer maintient "
      "le refus ou la demande de relecture face à une classe inconnue, une ambiguïté, une autorisation absente "
      "ou un score insuffisant. Aucun modèle externe n’est requis.")

section("preuves", "Contrôles", "Ce qui a été vérifié")
tableau("Portée des essais locaux", ["Contrôle", "Résultat", "Limite"], [
    ["Deux voies de compilation",
     f"{verif['pariteProgrammes']} programmes et {verif['pariteDecisions']} règles ou workflows comparés. " +
     verif["compatibilite"], "Une partie de la machine d’exécution est commune."],
    ["Reconstruction", "Trois générations identiques sur Mac arm64 et dans chaque invité Linux arm64 et amd64.",
     "Les machines virtuelles utilisent le même ordinateur."],
    ["Service", verif["bases"] + " " + verif["retours"],
     "Les essais de débit concernent SQLite sur un Mac."],
    ["Vérifications", nombre(sum(verif["fuzz"].values()), 0) + " exécutions sur dix tests à entrées générées. "
     "Détection des courses, analyse des dépendances Go et npm sans alerte relevée.",
     "Les contrôles automatiques et les répétitions ne constituent pas un audit indépendant."],
    ["Retour à la dev.2", verif["migration"], "Sur copie temporaire. La restauration ne transfère pas les écritures ultérieures."],
    ["Site et formation", "56 pages sur cinq configurations. Atelier WebAssembly essayé sur serveur local et hors ligne.",
     "Les ateliers publics restent en RC8. Le guide LLM distingue les versions. Les binaires Mac portent une signature locale sans notarisation Apple."],
], True)
texte("Les résultats et les empreintes sont dans docs/mesures, dans les fichiers terminés par -v2.json. "
      "Le dossier dev.2 garde les mesures précédentes. Le dossier dev.3-pilote conserve la première campagne avant extension aux grands numéros. Les fichiers confirmation et seconde conservent la répétition. "
      "Les essais chronométrés ne couvrent pas la migration.")
texte("Dans le dossier extrait, consultez docs/architecture-2.0-dev.3.md pour l’exercice. "
      "La commande « python3 -B scripts/preuves-v2.py » recalcule les statistiques et vérifie les sorties attendues. "
      "Le protocole de chronométrage figure dans banc/README.md et les critères de sortie dans docs/architecture-2.0.md.")
texte("L’index /llms.txt, le guide autonome /llms-full.txt et le sommaire /llms.json sont générés à partir "
      "des sources du projet. Les versions, les lignes et les empreintes sont vérifiées. Les neuf exemples ont "
      "été contrôlés sur les deux lecteurs de la dev.3 et les quatre fichiers communs sur ceux de la RC8.")
texte("Conserver les deux lecteurs. Les prochaines priorités sont les petites règles avec appels d’outils, "
      "le P99 de la file durable et les regroupements avec des clés textuelles ou des groupes absents. "
      "Pour un projet réel, commencer par un traitement parallèle sans écriture, vérifier les décisions et "
      "qualifier la restauration sur une autre machine avant de lui confier des données critiques.")
html.append("</section>")


def police(nom, fichier):
    chemin = PUBLIC / "polices" / fichier
    donnees = base64.b64encode(chemin.with_suffix(".woff2").read_bytes()).decode()
    licence = chemin.with_suffix(".txt").read_text().replace("*/", "* /")
    return (f"/* {licence} */\n@font-face{{font-family:{nom};font-weight:100 1000;"
            f"src:url(data:font/woff2;base64,{donnees})}}")


STYLE = """
:root{--encre:#10382f;--fond:#f8f6ed;--trait:#bdccc1;--clair:#e2f1e7;--rouge:#9b351b;--mono:Plex,monospace}
*{box-sizing:border-box}body{margin:0;background:var(--fond);color:var(--encre);font:17px/1.55 DM,Arial,sans-serif;letter-spacing:-.012em}
main,nav,header>div,footer{width:min(90%,1140px);margin:auto}
header{background:#0b3027;color:var(--fond);padding:28px 0 54px}
.marque,nav,aside,.choix{display:flex;align-items:center;flex-wrap:wrap;gap:12px}
.marque{justify-content:space-between;font:13px var(--mono);padding-bottom:20px;border-bottom:1px solid #527368}
.marque svg{width:136px;height:auto}.marque strong,small{font:inherit}
.entree{display:grid;grid-template-columns:1.5fr 1fr;gap:5%;align-items:center;margin-top:48px}
h1,h2{letter-spacing:-.06em;line-height:1.03;text-wrap:balance;margin:0}
h1{font-size:clamp(40px,5.7vw,78px)}h1 em{color:#ff906e;font-style:normal}
header p{margin:24px 0 0;max-width:58ch;color:#d1e4da;font-size:clamp(17px,1.5vw,20px)}
aside{border:1px solid #527368;border-radius:8px;padding:24px 26px 28px}
aside h2{font-size:24px;letter-spacing:-.04em}
aside div{width:100%;font:14px var(--mono);display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px}
aside strong{font-weight:400;color:#ffad96}aside small{font:12px var(--mono);color:#bdd2c8}
meter{display:block;width:100%;height:10px;margin-bottom:6px;background:#47685f;border:0;appearance:none;border-radius:1px}
meter::-webkit-meter-bar{border:0;background:#47685f;height:10px;border-radius:1px}
meter::-webkit-meter-optimum-value{background:#ff946d}meter::-moz-meter-bar{background:#ff946d}
nav{padding:18px 0 14px;border-bottom:1px solid var(--trait);justify-content:space-between}
a,button{color:inherit;font:14px var(--mono);text-decoration-thickness:1px;text-underline-offset:4px;padding:8px 0}
a:focus-visible,button:focus-visible{outline:3px solid var(--rouge);outline-offset:4px}a:hover{color:var(--rouge)}
section{padding:54px 0 44px;scroll-margin-top:10px;border-bottom:1px solid var(--trait)}
section h2{font-size:clamp(32px,4vw,50px);margin-bottom:24px}
h2 span{font:17px var(--mono);color:var(--rouge);margin-right:18px;vertical-align:top;display:inline-block;padding-top:.35em}
main p{max-width:79ch;overflow-wrap:anywhere;margin:16px 0}
table{border-collapse:collapse;width:100%;font:14px/1.45 var(--mono);font-variant-numeric:tabular-nums}
caption{text-align:left;font:650 20px/1.2 DM,Arial,sans-serif;letter-spacing:-.03em;margin:32px 0 15px}
th,td{padding:11px 12px;border-bottom:1px solid var(--trait);text-align:right}
th{font:600 15px/1.35 DM,Arial,sans-serif}th:first-child{text-align:left}
thead{background:var(--encre);color:var(--fond)}
tbody tr:nth-child(even){background:#edf0e6}tbody tr:hover{background:#d6eadc}
.texte td,.texte th{text-align:left;vertical-align:top;width:41%;font:16px/1.45 DM,Arial,sans-serif}
.texte th:first-child{width:18%;font-weight:700}.texte td,.texte tbody th{padding-block:16px}
.choix{margin:30px 0 0}button{background:none;border:1px solid var(--encre);border-radius:28px;padding:12px 18px;cursor:pointer}
button[aria-pressed=true]{color:var(--fond);background:var(--encre)}
footer{padding:24px 0 52px}footer a{font-weight:600}
@media screen and (max-width:980px){
 .entree{grid-template-columns:1fr;gap:28px;margin-top:30px}header{padding-bottom:32px}
 h1{max-width:14ch}aside{max-width:520px;padding:18px}nav{justify-content:start;gap:8px 22px}
 th,td{padding-inline:6px}table{font-size:12px}main,nav,header>div,footer{width:92%}
}
@media screen and (max-width:820px){
 section{padding:36px 0 28px}body{font-size:16px}
 .marque{font-size:12px}.marque svg{width:106px}h2 span{display:block;margin-bottom:8px;font-size:14px}
 table,caption,tbody,tr,th,td{display:block}table{font-size:14px}
 thead{position:absolute;clip-path:inset(100%);width:1px;height:1px;overflow:hidden}
 tbody{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px}
 tr{border:1px solid var(--trait);background:#fffdf6;border-radius:6px;padding:12px}
 tbody th,.texte tbody th:first-child{background:transparent;color:var(--encre);font-size:18px;padding:0 0 6px;width:100%}
 tr td,.texte td{display:flex;justify-content:space-between;align-items:baseline;gap:8px;text-align:right;border:none;padding:6px 0;width:100%}
 td:before{content:attr(data-col);font:500 14px/1.4 DM,Arial,sans-serif;text-align:left}
 .texte td{display:block;text-align:left;padding-block:5px}.texte td:before{display:block;color:var(--rouge);font-weight:650;margin:8px 0 2px}
 .choix{gap:6px}button{padding-inline:10px}main p,td,th{overflow-wrap:anywhere}
}
@media print{
 .cpu[hidden]{display:block}nav,footer,.choix{display:none}section{padding:20px 0}body{font-size:10pt}
 header{padding:24px 0}header p{font-size:11pt}.entree{margin-top:15px}h1{font-size:30pt}section h2{font-size:22pt}
 h2,caption{break-after:avoid}tr{break-inside:avoid}th,td,.texte td,.texte th{font-size:8pt;padding:4px}
 *{print-color-adjust:exact}main{width:100%}
}
"""


def document():
    barres = []
    for nom, val, *_ in res[1:4]:
        x, total = val.split("/")
        barres.append(f'<div>{nom}<strong>{val}</strong></div>'
                      f'<meter aria-label="{nom}" value="{x}" max="{total}"></meter>')
    code = """
    const boutons = document.createElement('div');
    boutons.className='choix';
    boutons.setAttribute('role','group');
    boutons.setAttribute('aria-label','Nombre de processeurs logiques');
    const cas=[...document.querySelectorAll('.cpu')];
    cas[0].before(boutons);
    for(const n of [1,2,4]){
      const b=document.createElement('button');
      b.textContent=n+' CPU';
      b.setAttribute('aria-controls','cpu'+n);
      b.addEventListener('click',()=>{
        for(const c of cas)c.hidden=c.id!=='cpu'+n;
        for(const t of boutons.children)t.setAttribute('aria-pressed',String(t===b));
      });
      boutons.appendChild(b);
    }
    boutons.lastChild.click();
    """
    return f"""<!doctype html><html lang="fr" id="debut"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>{titre}</title><style>{police("DM", "dm-sans")}{police("Plex", "plex-mono")}{STYLE}</style></head>
<body><header><div><div class="marque">{(PUBLIC / "logo-inverse.svg").read_text()}
<strong>v{VERSION} · 23 déc. 2026</strong></div><div class="entree">
<div><h1>SiAlors face<br>à <em>Go optimisé.</em></h1><p>{escape(chapeau)}</p></div>
<aside><h2>Règles métier</h2><small>10 000 dossiers par lot</small>{''.join(barres)}
<small>Cas où SiAlors obtient la meilleure médiane sur 16 situations.</small></aside>
</div></div></header><nav aria-label="Sommaire">{''.join(navigation)}</nav>
<main>{''.join(html)}</main><footer><a href="#debut">Revenir au début ↑</a></footer>
<script>{code}</script></body></html>"""


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage : python3 -B banc/v2/rapport.py fichier.html")
    sortie = Path(sys.argv[1])
    if sortie.suffix != ".html":
        raise SystemExit("Fichier HTML attendu")
    sortie.write_text(document(), encoding="utf-8")
    (RACINE / "docs/bilan-2.0-dev.3.md").write_text("\n\n".join(md) + "\n", encoding="utf-8")
