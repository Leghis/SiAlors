# SiAlors 0.8.0 · Programmes autonomes

[Atelier des programmes](https://sialors.ayinamaerik.workers.dev/programmes) · [Exercices](https://sialors.ayinamaerik.workers.dev/programmes#exercices) · [Mesures](https://sialors.ayinamaerik.workers.dev/performances#mesures08) · [Référence](https://sialors.ayinamaerik.workers.dev/langage.txt)

## Ce que vous pouvez réaliser

Vous pouvez créer un outil qui lit une commande, vérifie les quantités, calcule un total, puis affiche son résultat. L’application et ses tests sont écrits en SiAlors. La personne qui reçoit l’exécutable sur un Mac compatible peut le lancer sans installer SiAlors, Go, Python ou JavaScript.

### Premier essai

Décompressez le dossier SiAlors. Sur Mac avec puce Apple, ouvrez le fichier **Essayer SiAlors.command** ou placez-vous dans le dossier extrait depuis le terminal.

```sh
./bin/sialors executer projets/programmes/panier
./bin/sialors creer boutique
./bin/sialors tester boutique
./bin/sialors executer boutique --lire commandes.csv
./bin/sialors construire boutique boutique/devis
(cd boutique && ./devis --lire commandes.csv)
```

Le panier de 500 lignes affiche **3 000,00 EUR**. Les deux lignes du projet boutique donnent **24,00 EUR**. Modifiez la quantité de la seconde ligne de 4 à 2 et le devis affichera **15,00 EUR**. La commande de construction refuse d’écraser une version existante.

## Les deux chantiers

| Capacité | Réalisation 0.8 | Preuve |
|---|---|---|
| Écrire un programme | Variables fixes ou modifiables, fonctions courtes ou multilignes, boucles, branches, récursion bornée | Devis de 500 lignes et recherche d’un chemin dans un cycle |
| Organiser des données | Structures, listes extensibles, dictionnaires, ensembles, options, résultats, octets, décimaux exacts et flottants | Catalogue avec tri, doublons et index |
| Réutiliser du code | Paramètre de type générique, fonctions en argument, modules locaux, membres privés | Bibliothèque de séries en SiAlors et paquet tarif partagé par deux projets |
| Développer | Création, vérification, formatage, tests, profilage, débogage, documentation, serveur de langage | Définition, survol, références et renommage testés via LSP |
| Contrôler l’accès | Déclaration et accord distincts, droits exacts, budgets par exécution, empreintes des dépendances | Refus des droits absents, des modules modifiés, des chemins interdits, des liens symboliques et de l’écrasement |
| Distribuer | Exécutable local pour macOS arm64 avec moteur et projet embarqués | Fabrication puis lancement dans un dossier isolé sans outils de développement sur le chemin des commandes |
| Apprendre | 24 leçons conservées, quatre exercices supplémentaires, trois programmes libres | Tests dans Chrome en 320, 390, 768, 1 024 et 1 440 px, thèmes clair et sombre |

## Performances des programmes

Les chiffres représentent la durée médiane en **microsecondes pour 10 000 éléments**. Une valeur plus petite indique un temps plus court. La référence est le même moteur 0.8 sans spécialisation. Le mode programme n’existait pas dans la 0.7.1.

| Situation | 0.8 | Réf. 0.8 | Gain sur la réf. | Go | JavaScript | Python |
|---|---:|---:|---:|---:|---:|---:|
| Addition de numéros | 4,77 | 158,42 | ×33,2 | 2,58 | 40,58 | 109,04 |
| Somme des carrés | 5,00 | 225,54 | ×45,1 | 2,58 | 7,21 | 218,90 |
| Inventaire de 97 références | 119,58 | 1 089,48 | ×9,1 | 53,42 | 117,94 | 402,44 |
| Remise dès 50 € | 289,10 | 744,44 | ×2,6 | 8,58 | 10,25 | 430,29 |

Les optimisations évitent des listes intermédiaires, regroupent des mises à jour par clé et accélèrent les boucles numériques. Go reste devant sur les quatre programmes. La remise commerciale reste l’écart principal, avec un temps 33,7 fois plus long en SiAlors. Les 5 135 remises et le total de 503 137,00 € concordent. Sur l’inventaire, les 97 compteurs sont comparés individuellement.

Sur le Mac M3, chaque implémentation effectue quatre passages de 25 mesures avec dix échauffements par passage. Les boucles sont séquentielles. Les contrôles arithmétiques et les quotas de SiAlors restent actifs. Les témoins sont des programmes spécialisés. Le chronomètre exclut compilation et lancement, mais comprend la préparation du texte de sortie. Les vérifications ont lieu hors chronomètre. Les très petites boucles sont sensibles à l’échauffement, notamment avec JavaScript. Les données brutes et les 95es centiles permettent d’apprécier cette variabilité.

## Décisions historiques

À ressources égales, SiAlors termine devant le témoin Go optimisé dans **12 des 16 situations avec un processeur logique** et **9 sur 16 avec quatre**. Sur un processeur, Go garde l’avantage pour le support simple, la diffusion, le contrôle qualité et le colisage. Les comparatifs de règles et de programmes ne mesurent pas le même travail.

Le contrôle de migration donne 101 sorties JSON identiques à la 0.7.1, dont les simulations portant sur 123 lignes en comptant deux versions du support. Dix essais de chaque moteur, dans l’ordre alterné ancien, nouveau, nouveau, ancien, donnent 30,01 puis 30,21 ns pour une décision préchargée et 118,83 puis 118,99 µs pour comparer 10 000 tickets. Les 17 médianes varient de −1,1 % à +0,7 %. Ces faibles écarts ne permettent pas d’affirmer une accélération générale des anciennes règles.

## Lancement d’une application complète

Le test suivant inclut la création du processus, la vérification du programme, la lecture du CSV, le calcul et la récupération du texte. Les médianes proviennent de 25 lancements après un premier essai. La mémoire résidente maximale est relevée lors d’un autre lancement par volume. L’exécutable de devis mesuré occupe 9 032 320 octets, soit environ 8,61 Mio.

| Lignes | Durée médiane | Mémoire résidente maximale | Total attendu |
|---:|---:|---:|---:|
| 2 | 5,68 ms | 13,47 Mio | 12 € |
| 500 | 5,90 ms | 13,83 Mio | 3 000 € |
| 100 000 | 30,43 ms | 43,06 Mio | 600 000 € |

Ce test répète des articles fictifs à 3 € par lots de deux. Le fichier de démarrage contient deux références différentes et donne donc un autre total.

## Limites à conserver en vue

- La chaîne de développement fonctionne en français. Le moteur de lancement est encore écrit en Go. Il embarque les sources du programme et les transforme en instructions au démarrage. La compilation directe en code machine et la reconstruction du compilateur en SiAlors restent à développer.
- La distribution a été vérifiée sur le même Mac dans deux dossiers distincts avec un environnement isolé. Un second appareil physique, Linux et Windows restent à tester. Le binaire est signé localement, sans notarisation Apple.
- Les paquets sont locaux, les dépendances directes et le serveur LSP travaille sur les documents ouverts. Le JSON intégré couvre des objets de textes. Les sources ne doivent contenir aucun secret.
- Les droits sont vérifiés par le moteur. Ils ne remplacent pas l’isolation du système ni une revue indépendante. Les quotas de mémoire sont logiques. Le réseau généralisé, les files persistantes, les API sur mesure et les interfaces web écrites en SiAlors restent au programme de la 0.9.

## Reproduire les essais

L’archive contient les sources, les tests et les relevés sous `docs/mesures`. Les campagnes s’appellent `make comparer`, `make duel` et `make programmes`. `make verifier` contrôle le moteur, le site et la distribution. La commande `python3 scripts/compatibilite.py chemin/vers/le/binaire-0.7.1` compare les sorties historiques. Ces commandes de maintenance nécessitent les outils du dépôt, contrairement à l’usage normal de SiAlors.
