# SiAlors, parcours de découverte et de formation

## Parcours actuel · 2.0.0-dev.8

Le premier texte invitait à comprendre une règle appliquée à une activité. Les retours de lecteurs indiquent que cela pouvait leur faire croire que le langage était réservé à cette activité. Énumérer quelques domaines juste sous le titre donnait une impression semblable. L’accueil présente désormais un langage de programmation en français et invite à choisir librement une expérience. Les cas commerciaux gardent leur place dans les historiques, les mesures et les projets où ils servent la démonstration.

- [Changer une valeur et comparer les dessins](https://sialors.ayinamaerik.workers.dev/?programme=relief#comprendre). Une île de 361 parcelles peut être inondée en changeant le niveau de la mer. La vue est calculée depuis les hauteurs du moteur. Le nombre de parcelles reste lisible sans déduire une valeur d’une couleur.
- [Examiner un algorithme](https://sialors.ayinamaerik.workers.dev/?programme=reines#comprendre). La recherche essaie successivement les colonnes libres et revient sur ses placements. Comparer les plateaux à six et huit reines. Une solution suffit, l’exemple ne compte pas toutes les solutions.
- [Progresser dans le cours](https://sialors.ayinamaerik.workers.dev/formation). Les 45 étapes de programmation et les 24 leçons de règles se relient à la syntaxe, aux explications et aux essais. Les exercices avancés liés aux permissions indiquent ce qui nécessite le terminal. La galerie et les 11 chapitres en texte brut sont repris dans la documentation des assistants.
- [Retrouver un bulletin météo](https://sialors.ayinamaerik.workers.dev/formation?projet=relais). La panne se suit aussi bien par le texte que sur le schéma. Après les exercices 43 à 45, comparer le registre de la station et celui de l’observatoire. Un lien ouvre la ligne de décision dans l’éditeur. Les réponses de la simulation et les temps réels de deux machines sont présentés séparément.
- [Continuer seul](https://sialors.ayinamaerik.workers.dev/formation?projet=programmes#libre). L’aide au curseur est partagée avec les autres éditeurs. `Editeur.html` permet aussi de reprendre des fichiers ensemble, hors connexion. Les brouillons restent en mémoire jusqu’à la fermeture. La version pour navigateur ne propose pas une application de bureau installée.

Les contrôles automatiques confrontent les compilateurs et WebAssembly pour les deux entrées de chaque programme. Le navigateur compare les réponses, vérifie les commandes, les téléchargements et les changements de taille. Les tests d’accessibilité et l’examen visuel sont décrits dans [la preuve de publication](publication-site-2.0-dev.8.md). Aucune nouvelle étude de compréhension auprès d’un groupe de débutants n’a été menée.

## Historique · cadrage de la dev.3 du 26 décembre 2026

La demande porte sur la compréhension du langage, la formation et la comparaison. La base de travail est la branche 2.0 au commit 006773c, moteur 2.0.0-dev.3. La [feuille de route](feuille-de-route.md) conserve le périmètre de la 2.0 et la qualification RC8. Cette refonte du site ne crée aucune édition du moteur. Les relevés, les versions et les règles du langage gardent leur provenance. Après la démonstration locale, le propriétaire a demandé la [mise en ligne de cette version et son contrôle](publication-site-2.0-dev.3.md).

Relevé de départ dans Chrome à 1 366 × 865, mouvements réduits. Le site génère 56 documents HTML avec la page d’erreur. L’accueil atteint 8 485 px de haut et propose plusieurs sujets avant l’exemple des douze places. Le menu Apprendre comporte dix choix, dont deux départs concurrents. Le guide atteint 38 190 px et la performance 25 928 px. Les visiteurs ont signalé qu’ils ne savaient pas à quoi sert le langage ni comment l’utiliser.

## Choix à vérifier

1. L’accueil nomme le langage, montre un seul problème jusqu’au résultat et permet de faire varier un fait. Le lecteur doit pouvoir dire ce qui se passe à 12 puis 13 invités, quel mot change la réponse et qui réserve réellement. Relier ensuite les usages, les destinataires, la raison de partager une règle, les limites et l’intégration.
2. La formation affiche une activité à la fois. Garder les acquis des 18 étapes et 24 leçons, le démarrage sans installation, les essais libres et les projets avec plusieurs fichiers. Vérifier que voir un corrigé, faire une erreur et revenir à son essai n’efface pas la saisie. Le lecteur peut retrouver un concept ou un atelier sans parcourir une liste de pages.
3. Le comparatif commence par la même tâche dans plusieurs langages et sépare la lecture du code, le choix d’outil et les temps. N’afficher de vitesse que pour un programme réellement mesuré. Garder la provenance des jeux et les résultats défavorables. Les 18 fichiers de la dev.3 sur 40 lots et la campagne longue ont des graines et des effectifs distincts. La variabilité des délais, les clés décalées et le stockage continu interdisent une conclusion générale. Voir [le bilan](bilan-2.0-dev.3.md) et [le protocole](../banc/README.md).

## Frontières

Résultats de la salle vérifiés par le moteur natif. Exercices dans le Worker local. Garder les permissions, la révocation, les conflits de sujets, les refus et les relectures. Le calcul du site ne déclenche aucune réservation, écriture dans une base distante ni communication avec un service d’IA. Les seuls exemples publiables sont les cas fictifs du projet. Conserver les en-têtes de sécurité. Tester les téléchargements, les liens anciens, les deux ateliers autonomes et le manifeste local. Mesurer la compréhension auprès de personnes débutantes demeure un travail séparé des tests automatiques.

## Parcours retenus

| Question à l’arrivée | Réponse sur le site | Étape suivante |
| --- | --- | --- |
| Qu’est-ce que SiAlors ? | L’accueil le présente comme un langage pour apprendre à coder et créer des applications en français. Le lecteur peut passer de la phrase au code sans perdre son choix. | Passer de 12 à 13 invités puis relire la ligne 5. |
| Pourquoi en faire une règle ? | La personne qui demande une place de réserve et la développeuse retrouvent ensemble l’unique groupe affecté. La réservation reste une action de l’application ou d’une personne habilitée. | Ouvrir la comparaison des deux règles sur les mêmes groupes. |
| Par quoi commencer ? | Formation ouvre trois lignes et une consigne. Après un premier affichage, une commande place le curseur au bon endroit. Un indice, le retour à la ligne fautive et une correction consultable sont disponibles. | Afficher « Bonjour Léa », puis calculer le prix de trois places. |
| Comment passer à un vrai projet ? | Après les bases et les règles, un tableau de trois réservations donne un lot de décisions à relire. L’export reste masqué si les données ont changé. | Corriger la ligne D3, lire la décision et exporter le JSON. Ouvrir ensuite un projet du niveau choisi. |
| Quelle différence avec un autre langage ? | Comparer montre un même cas à deux valeurs. La condition, le calcul et la boucle sont lisibles dans les quinze écritures. | Ouvrir le programme SiAlors dans l’éditeur libre, le modifier puis revenir à la sélection initiale. |
| Où retrouver une commande ou une preuve ? | La recherche couvre les leçons, projets, exemples, chapitres de référence, langages et relevés. La référence débute sur huit thèmes. Les autres sujets apparaissent par sélection ou recherche. | Saisir « comment faire une boucle », « API locale » ou « IA », ou utiliser un ancien favori. |

Les trois entrées restent visibles sur téléphone et ordinateur. Les liens directs des activités partagent les documents de Formation et Comparer. L’inventaire comprend 53 anciens chemins et leurs variantes en `.html`. Le sélecteur du journal conserve les éditions. Les 32 exemples restent consultables et téléchargeables. Le filtre porte sur tous les exemples. L’interface en montre huit à la fois et conserve la sélection en revenant d’une fiche. Les dix projets se répartissent en trois niveaux. La formation garde deux séries de progression dans le même plan, les 18 exercices de bases et les 24 exercices de règles. Les 16 exercices des projets suivis ont des compteurs distincts.

## Évaluations successives

1. La première revue de la couverture a comparé trois compositions. Le texte nomme maintenant le langage et explique « si », « alors » et « sinon » avant le code. La deuxième revue a rapproché l’action du résultat, clarifié le premier essai et différencié les exercices réussis du numéro de l’étape.
2. La recherche ne retrouvait pas certains sujets avec les mots d’un débutant. Le traitement des accents, des pluriels et des mots courts distingue par exemple IA, Go, C, C++ et C#. Vingt requêtes de contrôle sont rejouées dans `site/tests/recherche.mjs`.
3. Les premières vérifications à petite largeur et au grossissement ont révélé des collisions du S, des commandes trop larges et un débordement dans l’exercice des six demandes. Les tailles qui l’entourent font partie du test permanent. Le clavier et les interruptions sont couverts par `tests/reprise.mjs`. L’analyse automatique a également fait corriger le contraste des mots de la salle et le nom accessible de la commande « Essayer ».
4. Les vérifications de navigation parcourent les 60 vues de la liste de compatibilité à 320, 768 et 1 440 px dans les deux thèmes. Pour chacune des 32 fiches, les trois situations sont rapprochées de la ligne de la règle. Le contrôle complémentaire ouvre chaque destination de la recherche et vérifie que le sujet est visible. Les deux ateliers autonomes se rejouent depuis une autre extraction, sans connexion.

### Repères de lecture

Mesures locales dans Chrome, fenêtre de 1 366 × 865 px, thème clair, polices chargées, mouvements réduits, avant toute interaction. La hauteur est celle du document entier. La colonne « document actuel » correspond à la première activité ouverte. Les informations spécialisées restent consultables.

| Lecture | Avant | Document actuel |
| --- | ---: | ---: |
| Accueil | 8 485 px | 3 808 px |
| Première lecture du guide | 38 190 px | 1 621 px |
| Première lecture des mesures détaillées | 25 928 px | 1 711 px |

L’accueil compte environ 300 mots dans le contenu principal visible avant toute manipulation. Les mesures locales du navigateur sont d’environ 238 Kio au premier chargement de l’accueil, contre 376 Kio quand l’affiche de fin était téléchargée immédiatement. Ces deux derniers relevés comparent deux états de la refonte. Ils incluent le document et les ressources du premier écran, sans cache, sur le serveur local. Les polices et les illustrations sont locales. La machine WebAssembly est absente de la première vue des trois entrées. Le chargement de l’index attend l’ouverture de la recherche.

### Ce que prouve le comparatif

La commande `npm run test:langages` contrôle les 90 sorties sur les sources proposées, soit 15 langages, trois tâches et deux valeurs. Les deux lecteurs natifs de SiAlors et le Worker WebAssembly doivent donner la même réponse. Le lien « Essayer » recrée l’exemple à partir du catalogue local. L’URL ne transporte aucun programme saisi par le lecteur.

Les temps reprennent exclusivement les mesures existantes de la dev.3. La série de 40 fichiers par cas permet de comparer quatre implémentations, dont le témoin Go optimisé. La série de 1 200 fichiers par cas permet de comparer les versions de SiAlors. La construction recalcule les médianes et vérifie les centiles fournis. Les six ralentissements sur 18 situations de la série longue sont signalés. Les comparaisons de décisions par lots, l’évaluation de l’IA avec erreurs et relectures, et les mesures des services conservent leurs propres protocoles. Ces résultats décrivent les programmes et la machine du relevé.

### Résultats de cette refonte

| Vérification locale | Résultat |
| --- | --- |
| `make verifier` et `make verifier-v2` | Les deux suites ont abouti dans une copie de travail distincte. |
| Reconstruction après relecture des textes | 282 fichiers identiques octet pour octet sur une nouvelle copie. La synchronisation des exemples conserve les mêmes fichiers et les mêmes octets. |
| Navigation, formation et comparaison | Les parcours principaux sont passés sous Chrome, Firefox et WebKit à 320, 390, 768, 1 024 et 1 440 px. |
| Dimensions, zoom et recherche | 715 contrôles de largeur et de grossissement sans alerte. 234 destinations ouvertes à 320, 768 et 1 440 px. |
| Accessibilité | Aucune violation signalée par axe-core sur 44 vues. Contrôles complémentaires du clavier, du mode paysage, de la réduction du mouvement et de la reprise après interruption. |
| Programme de comparaison | 90 réponses conformes à l’affichage. Le passage par l’éditeur SiAlors permet de refaire le calcul avec les deux valeurs puis de retrouver le même comparatif. |
| Copie décompressée | 280 ressources servies et deux fichiers de configuration. Exercices Colis et Remboursement contrôlés sans réseau dans cinq configurations chacun, exports compris. |
| Aperçu autonome | 60 captures en deux thèmes, vérifiées hors ligne avec changement de taille, agrandissement et enregistrement du PNG. |

Les largeurs et le toucher sont simulés dans des navigateurs. Les contrôles automatiques ne constituent ni un audit complet de l’accessibilité ni une étude avec des personnes débutantes. [Reproduire les vérifications](site.md#vérifications-du-site).

## Faire essayer à des personnes débutantes

Cette revue est prévue pour la prochaine rencontre avec des utilisateurs. Aucune participation extérieure ni mesure de compréhension humaine n’est revendiquée ici. Utiliser des données fictives. Montrer la page sans la commenter, laisser la personne agir et éviter de lui souffler le nom des commandes.

- « En quelques mots, qu’est-ce que c’est ? Que pourrait-on en faire ? » Vérifier qu’elle identifie un langage, une consigne et un usage.
- « Notre salle a douze places. Que prévoyez-vous à douze, puis à treize ? Montrez-moi pourquoi. » Observer si elle relie la situation à la condition et distingue une réponse d’une réservation.
- « Faites apparaître Bonjour Léa. Puis montrez comment reprendre votre travail. » Noter le premier blocage, la réaction à l’erreur, l’usage de l’indice et le repérage du résultat.
- « Un collègue connaît Python. Comment lui montrer la même décision dans son langage ? Les temps affichés concernent-ils ce petit programme ? » Vérifier la distinction entre les exemples et les campagnes sur fichiers.
- « Vous avez trois dossiers dans un tableur. Comment récupérer leurs décisions ? » Réserver cette tâche à la personne qui a terminé les bases.

Pour chaque tâche, noter uniquement en local la réussite autonome, la réussite après aide ou l’abandon, l’endroit du premier arrêt et le mot mal compris. Refaire l’essai sur l’autre format après correction. Une réussite automatique ne remplace pas cette observation.
