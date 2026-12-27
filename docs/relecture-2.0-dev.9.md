# Ce que l’on apprend avec les exemples · SiAlors 2.0.0-dev.9

La [galerie](https://sialors.ayinamaerik.workers.dev/#comprendre) donne 25 portes d’entrée. La [formation](https://sialors.ayinamaerik.workers.dev/formation) organise les prérequis. Un visiteur peut manipuler le trajet dès l’accueil. Pour apprendre à le programmer, il commence par des instructions courtes puis assemble une simulation dans les étapes 46 à 50. Cette distinction permet de montrer une réalisation avancée sans imposer près de cent lignes de code au premier exercice.

## Les 25 expériences

Chaque nom renvoie au fichier qui produit les données. Les valeurs ci-dessous correspondent aux deux entrées proposées. Les contrôles du terminal et du navigateur relisent aussi les valeurs intermédiaires. Un dessin sert à répondre à la question de la colonne centrale.

| Programme | Que regarder en modifiant l’entrée ? | Décision de relecture |
| --- | --- | --- |
| 01 [Conduite](../exemples/panorama/conduite.sialors) | Le feu est-il encore rouge à l’arrivée ? Où se trouve la voiture bleue au moment du déport ? | Nouvelle scène en tête. Vue en perspective, ruban des positions futures, feu, travaux, trafic, six repères, allure et déport sur le même axe temporel. Le choix mène à sa ligne. |
| 02 [Rosace](../exemples/panorama/rosace.sialors) | Que devient la boucle quand le facteur passe de 5 à 3 ? | Conserver les 160 points. Le tracé progressif permet de retrouver le segment calculé par le reste de la division. |
| 03 [Solaire](../exemples/panorama/energie.sialors) | Pourquoi tous les cumuls changent-ils quand seul le premier jour est modifié ? | Distinguer la production du jour du cumul. La semaine passe de 177 à 197 kWh. |
| 04 [Vélos](../exemples/panorama/velos.sialors) | Après une chute du dernier relevé, le modèle prolonge-t-il la tendance ? | Revoir chaque observation, puis faire apparaître le point prévu avec un trait discontinu et la méthode choisie. L’estimation de 12 est signalée comme incertaine. |
| 05 [Radio](../exemples/panorama/signal.sialors) | Quel port change et où va le stockage ? | Remplacer le second diagramme réseau par un récepteur. Le cadran porte le numéro de port, le socle le nom de la base. La vérification n’ouvre aucun port. |
| 06 [Arbre](../exemples/panorama/canopee.sialors) | Combien de branches reste-t-il avec deux étages de moins ? | Conserver le dessin par profondeur et le cadrage adaptatif. Compter 255 puis 63 branches. |
| 07 [Reines](../exemples/panorama/reines.sialors) | Les reines se menacent-elles sur une grille de six ou huit cases de côté ? | Conserver l’échiquier. Contrôler les colonnes et diagonales de la solution. L’apparition ligne par ligne montre le placement trouvé. Les essais rejetés restent internes à la recherche. |
| 08 [Météo](../exemples/panorama/meteo.sialors) | En modifiant la pluie, la température et le vent changent-ils ? | Conserver la scène et ses trois mesures. Préciser le rôle des lignes qui décodent puis valident le document JSON fictif. |
| 09 [Relief](../exemples/panorama/relief.sialors) | Que reste-t-il au-dessus de la mer ? | Dessiner les rangées dans l’ordre de sortie, compter eau et terres et afficher leur proportion. Sur 361 parcelles, 251 puis 99 émergent. |
| 10 [Labyrinthe](../exemples/panorama/labyrinthe.sialors) | Une graine différente dessine-t-elle le même chemin ? | Montrer les murs, le départ et la sortie. Les deux trajets ont 28 déplacements, mais les suites de cases diffèrent. |
| 11 [Ciel ou mer](../exemples/panorama/ciel.sialors) | Comment une autre phrase transforme-t-elle le classement ? | Conserver le télescope et le bateau, avec le score lisible. Les quatre exemples d’apprentissage ne permettent aucune conclusion générale sur la précision. |
| 12 [Tournesol](../exemples/panorama/tournesol.sialors) | Comment apparaissent les rayons à 140° ? | Conserver les 410 graines placées par angle et par rang. Distinguer le dixième de degré calculé du rayon choisi pour le dessin. |
| 13 [Métro](../exemples/panorama/metro.sialors) | Si une liaison passe de 12 à 2 minutes, quel itinéraire devient préférable ? | Lire les sept arêtes avec leurs coûts. Parc, Canal, Quai, Phare en 14 minutes deviennent Parc, Atelier, Jardin, Phare en 9 minutes. |
| 14 [Robot](../exemples/panorama/robot.sialors) | Que change l’ordre des instructions ? | Conserver les pas, l’orientation et les coordonnées. Les deux arrivées sont (6, 1) et (6, 2). |
| 15 [Cellules](../exemples/panorama/cellules.sialors) | Une règle locale peut-elle changer toute la figure ? | Conserver la lecture par génération. Expliquer la numérotation 30 et 90 et distinguer les 533 et 211 cellules cumulées sur 31 rangées. |
| 16 [Sonar](../exemples/panorama/sonar.sialors) | Une neuvième valeur de 60 ou 20 ressemble-t-elle aux huit premières ? | Donner le balayage au curseur. L’angle indique l’ordre, le rayon la valeur, l’anneau les repères de 18 à 22. L’alerte vient du programme. |
| 17 [Février](../exemples/panorama/fevrier.sialors) | Pourquoi 2100 n’a-t-il pas de 29 février ? | Conserver les colonnes des jours de la semaine et la marque sur le dernier jour. Expliquer le cas des années de siècle. |
| 18 [Triangle](../exemples/panorama/triangle.sialors) | Que devient le motif si l’on déplace un seul sommet ? | Changer la variante pour préserver la construction par milieux. Compter les points placés par lots de 50 parmi 3 600. |
| 19 [Tri](../exemples/panorama/tri.sialors) | Où s’insère chaque élément dans les deux ordres ? | Préciser lequel des deux signes changer. La flèche relie la place d’origine à la nouvelle place. Le code conserve chaque état. |
| 20 [Protocoles](../exemples/panorama/echo.sialors) | Quelle adresse reste inchangée quand on déplace UDP ? | Conserver le schéma pour HTTP, TCP et UDP. Distinguer le chemin WebSocket, qui partage l’écoute HTTP. |
| 21 [Sonde](../exemples/panorama/trajectoire.sialors) | À vitesse initiale identique, que change la gravité ? | Montrer les coordonnées et le sommet avec des axes communs. La portée passe de 66 à 165 m dans ce modèle sans frottement. |
| 22 [Compression](../exemples/panorama/archive.sialors) | Une archive est-elle toujours plus petite ? | Afficher les deux tailles et la variation signée. Les 1 024 octets deviennent 62, mais les 32 octets d’une seule phrase deviennent 57. |
| 23 [Palette](../exemples/panorama/vocabulaire.sialors) | Combien de fois chaque couleur apparaît-elle ? | Signaler toutes les premières places. Jade et corail apparaissent chacun trois fois dans la variante. La largeur correspond au nombre d’occurrences. |
| 24 [Motifs](../exemples/panorama/ondes.sialors) | Quel effet produit le rapprochement des centres ? | Afficher 39 rangées de 55 produits et une légende signée. Le centre clair de l’échelle est proche de zéro. |
| 25 [Calcul parallèle](../exemples/panorama/parallele.sialors) | Comment la dernière surface change-t-elle la somme ? | Représenter les aires en carrés et séparer répartition, calcul et addition. Le total passe de 164 à 99. Le schéma ne mesure aucune durée. |

## Conduite et limites de l’expérience

Le programme écrit des mesures tous les deux dixièmes de seconde. La première ligne de données situe le feu, la suivante le chantier, puis vient la ligne d’arrivée. Chaque groupe de six valeurs décrit la distance, le déport, le déplacement par pas, la position du voisin, l’état du feu et la consigne. Les coordonnées sont en centimètres. Pour obtenir des kilomètres par heure, multiplier le déplacement par pas par 0,18. Dans le dessin, les positions intermédiaires sont interpolées. La lecture accélérée ne change aucune consigne.

Avec 46 pas au rouge, le véhicule s’immobilise à 47,72 m et attend le vert pendant 2,6 s. Il laisse le voisin le dépasser, contourne les travaux et s’arrête à 215 m en 34 s. Au vert dès le départ, il atteint 213,72 m en 23,4 s. Les deux fins satisfont la marge de l’exercice. Le véhicule ne roule donc pas sur la marque de fin. Les courbes et le bouton « Voir la ligne » permettent d’examiner les instants où les deux calculs divergent.

Les 51 configurations du [banc](mesures/conduite-v2.json) couvrent les attentes entières de 0 à 50. Les deux bornes extérieures −1 et 51 doivent échouer. Les contrôles portent sur les positions discrètes, la limite au feu rouge, le chantier, l’écart au voisin et l’arrêt final. Les observations sont écrites par le programme. Il n’y a ni perception de la route, ni commande de véhicule, ni validation de sécurité routière. Cette maquette illustre ce que l’on peut simuler en SiAlors.

## Progression et prérequis

Le plan conserve les adresses déjà partagées et les réussites enregistrées. Il distingue deux parcours que l’on peut reprendre séparément. Le plan affiche le niveau, le but du chapitre et les rappels nécessaires pour entrer en cours de route. Le premier chapitre de chaque parcours se suffit à lui-même. Les 15 autres offrent un lien vers les acquis précédents. La liste des projets vient ensuite, avec ses propres niveaux.

| Étapes des programmes | Ce que l’apprenant doit savoir faire avant la suite |
| --- | --- |
| [1 à 5](https://sialors.ayinamaerik.workers.dev/formation#etape-1) · Découverte | Afficher, nommer, modifier et choisir. Lire un premier calcul d’images. |
| [6 à 10](https://sialors.ayinamaerik.workers.dev/formation#etape-6) · Découverte | Parcourir une liste, accumuler, arrêter une boucle et traiter plusieurs cas. |
| [11 à 14](https://sialors.ayinamaerik.workers.dev/formation#etape-11) · Découverte | Définir une fonction, tester le résultat et travailler avec quotient et reste. |
| [15 à 18](https://sialors.ayinamaerik.workers.dev/formation#etape-15) · Pratique | Lire une fiche puis décoder et contrôler une réponse JSON. |
| [19 à 23](https://sialors.ayinamaerik.workers.dev/formation#etape-19) · Pratique | Manipuler du texte, un ensemble et un index, distinguer texte et octets, vérifier une compression. |
| [24 à 29](https://sialors.ayinamaerik.workers.dev/formation#etape-24) · Pratique | Éviter un mélange d’unités, traiter l’absence et les variantes, conserver la précision et calculer avec dates et durées. |
| [30 à 33](https://sialors.ayinamaerik.workers.dev/formation#etape-30) · Pratique | Réutiliser une fonction sur plusieurs types, passer une fonction, calculer des points et répartir un travail. |
| [34 à 37](https://sialors.ayinamaerik.workers.dev/formation#etape-34) · Pratique | Prévoir, repérer une rupture, classer un texte et vérifier une régression. |
| [38 à 42](https://sialors.ayinamaerik.workers.dev/formation#etape-38) · Avancé | Déclarer les accès aux fichiers, comprendre TCP et UDP, vérifier une API et isoler le stockage. Les accès réels exigent le terminal. |
| [43 à 45](https://sialors.ayinamaerik.workers.dev/formation#etape-43) · Avancé | Vérifier un reçu, fixer une échéance et déclarer une livraison. L’atelier météo montre une coupure et deux reprises possibles. |
| [46 à 50](https://sialors.ayinamaerik.workers.dev/formation#etape-46) · Projet | Convertir des pas en distance, choisir la manœuvre, étudier une borne, calculer le déport et mesurer un arrêt. |
| [51 à 54](https://sialors.ayinamaerik.workers.dev/formation#etape-51) · Projet | Isoler le calcul, préserver les décimaux, borner le travail, tester et livrer. Exporter la source SiAlors et le code C, puis compiler sur son poste. |

| Leçons de règles | Contrôle attendu |
| --- | --- |
| [1 à 5](https://sialors.ayinamaerik.workers.dev/formation#lecon-1) · Découverte | Écrire une condition, combiner deux faits et calculer à partir de champs et de listes. |
| [6 à 11](https://sialors.ayinamaerik.workers.dev/formation#lecon-6) · Pratique | Réutiliser une fonction, lire une structure, prévoir une erreur et tester le refus. |
| [12 à 14](https://sialors.ayinamaerik.workers.dev/formation#lecon-12) · Pratique | Protéger un export et tester les bornes d’un délai. |
| [15 à 20](https://sialors.ayinamaerik.workers.dev/formation#lecon-15) · Avancé | Interpréter un score, enchaîner les étapes, choisir un outil et arrêter une proposition douteuse. |
| [21 à 24](https://sialors.ayinamaerik.workers.dev/formation#lecon-21) · Avancé | Distinguer exclusions, sujets multiples et fautes de frappe, puis choisir quand relire. |

L’éditeur des programmes relie chaque ligne non vide à son explication. Le second essai varie une entrée ou reprend explicitement l’exemple de référence quand le texte a été réécrit. La validation est attachée aux résultats attendus. Un test automatique vérifie la présence des explications. La compréhension et la difficulté ressentie restent à observer avec de futurs volontaires.

## Au-delà du parcours principal

- Le [guide](https://sialors.ayinamaerik.workers.dev/formation?aide=guide) relie le premier fichier au terminal. Les projets de types, d’avis, d’IA, de données et de réseau donnent une suite aux chapitres d’introduction. L’aide technique, la grammaire et les manuels de projets restent nécessaires pour les options de commandes, la configuration des pilotes et l’exploitation sur plusieurs postes. Les 78 activités ne constituent pas une leçon autonome pour chaque fonction de bibliothèque.
- Les rubriques sur le langage, les usages et l’intégration distinguent la simulation dans le navigateur, le programme local, les services et l’extension de l’éditeur. Les textes sur la motivation personnelle du projet restent en place. Les exemples de boutique gardent leur rôle de tests de compatibilité et d’intégration.
- Les performances donnent les tailles et les temps de construction séparément du temps de lancement. L’IA garde les cas d’erreur, les relectures et les effets d’un changement de population. Les agents et l’automatisation gardent la séparation entre droit déclaré et effet autorisé. L’installation et la sécurité distinguent la signature de contenu de l’identité du distributeur.
- Les [fichiers des assistants](../llms.txt), le [guide du dépôt](guide-llm.md), le journal et les éditions autonomes doivent suivre la même version. Le document de publication conserve les résultats du contrôle du domaine. Les paquets de poste et les éventuels relevés d’essai restent privés.

## Refaire cette revue

1. Inventorier les programmes, leurs variantes, les étapes et les liens. Lire les consignes avec la sortie brute sous les yeux. Examiner les affirmations de performance ou de précision dans les deux séries. Corriger en priorité une valeur fausse, un dessin ambigu ou une opération présentée comme disponible au mauvais endroit.
2. Exécuter les deux lecteurs, les tests du navigateur et les contrôles hors ligne. Revoir les écrans de 320 px au bureau, dans les deux thèmes. Essayer une saisie incorrecte, le clavier, le défilement, le mouvement réduit et les exports. Un format de sortie inconnu doit rester lisible comme texte.
3. Noter pour chaque changement la notion à apprendre et l’effet prévu sur le code, les contrôles, la formation et les anciens liens. Retirer les exemples devenus obsolètes du parcours courant tout en préservant l’historique de mesure. Un seul exemple mieux expliqué peut suffire.
