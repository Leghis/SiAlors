# SiAlors 1.0.1-rc.7 · Petites règles, régularité du stockage et multicœur

**Décision du 22 décembre 2026 — conserver les deux compilateurs.** Les petites règles prennent 19,0 à 22,7 % de temps en moins que dans la RC6. Le lecteur Go garde la meilleure médiane dans ces trois cas. Le compilateur SiAlors devance le lecteur Go sur les six autres traductions. Sous charge continue avec les deux versions de `siac` et Go optimisé, la RC7 traite 117 925,0 messages par seconde contre 118 372,5 pour Go. Le P99 varie de -6,8 % par rapport à Go. En charge variable, il varie de -2,1 %.

[Comparer un, deux ou quatre processeurs](https://sialors.ayinamaerik.workers.dev/performances#duel) · [Observer une pointe de trafic](https://sialors.ayinamaerik.workers.dev/performances#rafales) · [Essayer les deux nouvelles situations](https://sialors.ayinamaerik.workers.dev/guide#postes)

### Lecture rapide

| Épreuve | Résultat RC7 | Limite |
|---|---|---|
| Petites règles, fichier complet | 19,0 à 22,7 % de temps en moins face à la RC6 | Le lecteur Go reste plus rapide de 0,71 à 1,42 µs sur ces trois cas |
| Petites règles, document ouvert | 3 médianes et 3 P95 sur 3 devant le lecteur Go | Go repart du fichier complet |
| Deux règles sur 10 000 dossiers | 13, 14 puis 13 médianes gagnées sur 16 à 1, 2 et 4 processeurs logiques | Le calcul des cartons prend encore 14,7 % de temps en plus à quatre |
| 10 flux de nombres | SiAlors gagne les dix médianes, P95 et P99 sur 1 200 fichiers par cas | Lecture et écriture en mémoire, programme déjà compilé |
| Dépôts à charge variable | P99 médian de 1,247 ms, contre 1,539 en RC6 et 1,274 pour Go | P95 plus élevé et débit inférieur à Go. Après la pointe, P99 de 0,445 ms contre 0,183 pour Go |
| Dépôts en continu | Les deux essais donnent des débits à moins de 1,1 % de Go | L’ordre au P99 s’inverse entre les deux séries. La dispersion reste importante |
| Rejeux et conflits | Débit supérieur de 14,1 % à Go, P99 inférieur de 4,9 % | Le P99 reste supérieur de 10,8 % à celui de la RC6 |

Le document ouvert repasse devant le lecteur Go complet sur les trois familles de petites règles. Sans document préalable, Go conserve les trois meilleures médianes. Sur les 16 comparaisons par lots, SiAlors en gagne 13 à un processeur logique, 14 à deux et 13 à quatre. Le moteur de règles et la machine qui font tourner le langage restent écrits en Go. Ces mesures comparent des implémentations concrètes, sur des données synthétiques.

## 1. Compiler un fichier entier

Les versions A (RC6, révision `a7d44db`) et B (RC7) passent dans l’ordre ABBA puis BAAB sur un Mac M3 sous macOS 26.6.2 avec Go 1.27.5. Chaque série de 40 paires chronométrées suit cinq échauffements. Les lecteurs passent à tour de rôle en premier, sur un processeur logique, avec un cycle du ramasse-miettes avant chaque mesure. Les 160 mesures par chemin comprennent la traduction et la vérification en mémoire du fichier entier. Le démarrage, le disque et la signature sont mesurés à part. Le lecteur Go lit les mêmes programmes SiAlors. Aucune ligne ne mesure la commande `go build`.

| Fichier · médiane en µs | SiAlors RC6 | SiAlors RC7 | Durée face à RC6 | Lecteur Go | P95 RC7 | P95 Go |
|---|---:|---:|---:|---:|---:|---:|
| Colisage | 12,19 | 9,88 | -19,0 % | 8,52 | 19,67 | 15,96 |
| Tri des demandes | 12,83 | 9,92 | -22,7 % | 9,21 | 13,83 | 13,12 |
| Relais d’agents | 18,17 | 14,38 | -20,9 % | 12,96 | 21,50 | 21,38 |
| Remises | 11,88 | 12,15 | +2,3 % | 13,75 | 20,21 | 23,12 |
| Anomalies | 12,81 | 13,15 | +2,6 % | 15,46 | 19,12 | 23,58 |
| Prévision stable | 14,92 | 15,83 | +6,1 % | 17,67 | 21,46 | 24,21 |
| Boutique | 44,88 | 44,98 | +0,2 % | 52,73 | 68,62 | 69,75 |
| Achats | 158,06 | 157,33 | -0,5 % | 194,40 | 190,88 | 220,38 |
| Compilateur | 543,79 | 543,67 | 0,0 % | 1 259,81 | 614,96 | 1 346,67 |

Une valeur négative dans la colonne de variation indique un gain. Les règles courtes progressent face à la RC6. Les remises, les anomalies, la prévision stable et la boutique reculent de 0,2 à 6,1 %. Elles devancent quand même le lecteur historique sur ce banc. La traduction du compilateur lui-même varie de moins de 0,1 %. Des écarts aussi petits peuvent changer de sens avec la charge du Mac.

Les opérations simples sont déduites de la grammaire officielle. La même instruction garde le même coût logique et les mêmes contrôles. Les calculs composés passent au traducteur général. Les instructions externes sont contrôlées à la liaison. Aucune mémoire de source entre les compilations complètes.

### 120 petites règles modifiées

Les trois familles font varier le seuil de colisage, la destination d’un envoi ou le délai de réponse d’un agent. Après quatre échauffements, chaque lecteur compile 40 fichiers distincts par famille. Les trois exemples de chaque fichier sont exécutés et comparés après chronométrage. Le nom et les valeurs changent selon la famille. Les fichiers d’une même famille partagent une structure.

| Famille · µs | Médiane SiAlors | Médiane Go | P95 SiAlors | P95 Go |
|---|---:|---:|---:|---:|
| Colisage | 10,00 | 8,56 | 14,42 | 14,38 |
| Tri des demandes | 10,21 | 9,31 | 14,83 | 12,29 |
| Relais d’agents | 14,29 | 12,81 | 17,46 | 14,79 |

Le lecteur Go garde la meilleure médiane dans ces trois familles lors d’une compilation complète.

### Les mêmes 120 variantes dans l’éditeur

On garde un document ouvert par famille. Chaque variante modifie le texte. Le compilateur reprend uniquement les lignes identiques à la même place et refait toute la liaison. Go lit chaque fichier entier. Les trois exemples de chaque variante sont contrôlés sur les deux résultats.

| Famille · µs | SiAlors ouvert | Go complet | P95 ouvert | P95 Go | Lignes reprises sur la dernière modification |
|---|---:|---:|---:|---:|---:|
| Colisage | 8,69 | 9,04 | 13,88 | 16,42 | 21 |
| Tri des demandes | 9,02 | 10,12 | 10,08 | 11,67 | 23 |
| Relais d’agents | 11,31 | 13,12 | 15,46 | 18,50 | 42 |

Ce test mesure un usage de l’éditeur. Le résultat ne s’applique pas à un premier fichier ni à une modification de la grammaire.

### 120 programmes de tarification

Les deux lecteurs reçoivent 40 programmes distincts par taille après quatre échauffements. Les tarifs, les noms et les commandes changent. Chaque prix produit est vérifié hors chronomètre. Ce corpus comporte beaucoup de fonctions courtes et régulières.

| Fonctions · µs | Médiane SiAlors | Médiane Go | P95 SiAlors | P95 Go |
|---|---:|---:|---:|---:|
| 1 | 8,04 | 8,85 | 17,33 | 17,67 |
| 16 | 53,35 | 69,92 | 57,38 | 81,62 |
| 128 | 385,10 | 856,19 | 396,67 | 1 001,46 |

### Du terminal à un fichier signé

Quand tu utilises `siac compiler` ou `siac reconstruire`, il faut aussi lancer la machine, lire le fichier, tester le programme, écrire l’exécutable et le signer localement. Ce second chronomètre couvre toute la commande. Dans les deux éditions, seul SIA2 produit l’exécutable. Le lecteur historique n’a pas d’opération équivalente.

| Commande · ms | Médiane RC6 | Médiane RC7 | Durée face à RC6 | P95 RC6 | P95 RC7 | RC7 devant sur 60 paires |
|---|---:|---:|---:|---:|---:|---:|
| Colisage | 43,02 | 41,35 | -3,9 % | 86,30 | 77,60 | 33 |
| Achats | 41,92 | 41,83 | -0,2 % | 59,52 | 58,72 | 34 |
| Compilateur | 44,49 | 44,02 | -1,0 % | 90,34 | 103,73 | 28 |

Trois séries par commande et version, chacune avec deux échauffements et vingt mesures. Les versions alternent l’ordre de passage. Un nouveau dossier temporaire reçoit chaque fichier. Les 396 exécutables ont passé la vérification de signature locale après chronométrage. Chaque couple source et version produit exactement les mêmes octets sur tous les passages. Les compilateurs reconstruits correspondent aux exécutables de départ. Les médianes des deux colonnes sont calculées séparément. Le nombre de paires gagnées donne un autre indice de régularité.

La signature et le lancement sont sensibles à la charge. La construction des exécutables et la qualification des entrées en mémoire ont donc des chronomètres distincts. Les valeurs extrêmes restent dans les relevés. Le P95 du compilateur lui-même passe de 90,34 à 103,73 ms alors que sa médiane baisse légèrement.

La RC7 conserve la copie séquentielle par blocs de la RC6 et le contrôle de la capsule complète. Toute sortie déjà présente est refusée. La signature reste locale.

### Modifier le port du service d’achats

| Validation | Médiane (µs) | P95 (µs) | Volume alloué (Kio) |
|---|---:|---:|---:|
| Édition RC6 | 204,81 | 250,88 | 136,3 |
| Édition RC7 | 187,00 | 210,42 | 120,7 |
| Traduction complète RC7 | 163,60 | 216,58 | 319,9 |
| Lecteur Go RC7 | 202,17 | 258,79 | 768,8 |

Sur le service d’achats, le document ouvert réutilise 176 traductions de lignes et recommence les contrôles des types et des permissions. Ce service relève du chemin interprété des programmes. Le nouveau mode pour les petites règles a son essai séparé ci-dessus.

## 2. Exécution et stockage

### Délais sur des données qui changent à chaque lot

Fichiers de 10 000 entiers déjà en mémoire. La durée inclut la lecture, le calcul et la production du texte de toutes les réponses. La vérification intégrale est hors chronomètre. Les six ordres de passage sont utilisés dix fois. Les cinq échauffements précèdent vingt mesures par série. Les 1 200 observations classées donnent le P95 au rang 1 140 et le P99 au rang 1 188. Le maximum est le plus long délai observé.

| Situation | Mesure (µs) | RC6 | RC7 | Go optimisé | Durée RC7 face à Go |
|---|---|---:|---:|---:|---:|
| Capteurs | P50 | 100,83 | 100,62 | 188,83 | -46,7 % |
| Capteurs | P95 | 115,54 | 109,67 | 221,21 | -50,4 % |
| Capteurs | P99 | 159,67 | 148,21 | 323,12 | -54,1 % |
| Capteurs | MAXIMUM | 303,29 | 241,08 | 977,50 | -75,3 % |
| Commandes | P50 | 193,48 | 193,21 | 297,17 | -35,0 % |
| Commandes | P95 | 209,96 | 209,25 | 401,21 | -47,8 % |
| Commandes | P99 | 226,92 | 227,21 | 416,29 | -45,4 % |
| Commandes | MAXIMUM | 249,29 | 249,42 | 430,71 | -42,1 % |
| Chaîne du froid | P50 | 76,75 | 76,71 | 182,21 | -57,9 % |
| Chaîne du froid | P95 | 86,58 | 86,88 | 203,83 | -57,4 % |
| Chaîne du froid | P99 | 91,00 | 89,92 | 231,46 | -61,2 % |
| Chaîne du froid | MAXIMUM | 104,58 | 123,96 | 277,67 | -55,4 % |
| Expéditions | P50 | 205,21 | 204,40 | 297,23 | -31,2 % |
| Expéditions | P95 | 244,33 | 242,42 | 397,50 | -39,0 % |
| Expéditions | P99 | 295,08 | 291,08 | 434,21 | -33,0 % |
| Expéditions | MAXIMUM | 755,08 | 529,83 | 949,75 | -44,2 % |
| Retards | P50 | 104,21 | 104,12 | 195,42 | -46,7 % |
| Retards | P95 | 143,17 | 143,38 | 255,67 | -43,9 % |
| Retards | P99 | 178,67 | 165,12 | 353,25 | -53,3 % |
| Retards | MAXIMUM | 295,58 | 655,50 | 1 247,96 | -47,5 % |
| Énergie | P50 | 228,27 | 227,71 | 308,77 | -26,3 % |
| Énergie | P95 | 267,71 | 267,21 | 415,17 | -35,6 % |
| Énergie | P99 | 302,46 | 326,62 | 446,04 | -26,8 % |
| Énergie | MAXIMUM | 578,25 | 672,96 | 829,04 | -18,8 % |
| File d’attente | P50 | 83,33 | 83,38 | 182,71 | -54,4 % |
| File d’attente | P95 | 89,33 | 89,50 | 208,83 | -57,1 % |
| File d’attente | P99 | 110,92 | 103,88 | 229,08 | -54,7 % |
| File d’attente | MAXIMUM | 146,96 | 142,04 | 257,75 | -44,9 % |
| Stock | P50 | 172,83 | 172,19 | 249,04 | -30,9 % |
| Stock | P95 | 202,88 | 205,08 | 348,12 | -41,1 % |
| Stock | P99 | 257,50 | 233,54 | 359,33 | -35,0 % |
| Stock | MAXIMUM | 300,33 | 267,42 | 380,58 | -29,7 % |
| Postes à ouvrir | P50 | 100,96 | 101,17 | 190,29 | -46,8 % |
| Postes à ouvrir | P95 | 122,88 | 121,21 | 210,96 | -42,5 % |
| Postes à ouvrir | P99 | 146,75 | 152,92 | 256,12 | -40,3 % |
| Postes à ouvrir | MAXIMUM | 154,29 | 164,17 | 292,12 | -43,8 % |
| Colis à reporter | P50 | 169,71 | 169,42 | 246,42 | -31,2 % |
| Colis à reporter | P95 | 183,33 | 182,12 | 349,12 | -47,8 % |
| Colis à reporter | P99 | 191,75 | 190,79 | 387,42 | -50,8 % |
| Colis à reporter | MAXIMUM | 242,46 | 199,42 | 432,00 | -53,8 % |

La RC7 devance le témoin Go optimisé sur les dix médianes, les dix P95 et les dix P99. Ces calculs utilisent exclusivement des données en mémoire. Le cas des postes simule une recommandation de renfort, le calcul des colis détermine le nombre à reporter au prochain camion. Aucun de ces calculs ne mesure la durée d’un dépôt sur disque.

### Comparaison dans les quatre langages

Autre série, avec une graine distincte. Quarante fichiers de 10 000 valeurs par situation après préparation. Les sorties sont comparées intégralement à un calcul indépendant, y compris de part et d’autre des seuils.

| Durée médiane (µs) | SiAlors | Go direct | Go optimisé | JavaScript | Python |
|---|---:|---:|---:|---:|---:|
| Capteurs | 100,02 | 584,58 | 188,27 | 4 834,19 | 6 065,50 |
| Commandes | 190,50 | 395,96 | 293,69 | 787,02 | 1 524,04 |
| Chaîne du froid | 75,96 | 208,17 | 179,69 | 706,96 | 999,40 |
| Expéditions | 202,46 | 407,69 | 297,12 | 839,69 | 1 533,63 |
| Retards | 103,00 | 218,25 | 193,19 | 861,15 | 1 003,06 |
| Énergie | 225,98 | 414,75 | 307,83 | 934,67 | 1 680,15 |
| File d’attente | 82,71 | 206,69 | 181,25 | 744,35 | 796,96 |
| Stock | 172,23 | 251,79 | 250,35 | 740,69 | 1 187,83 |
| Postes à ouvrir | 99,52 | 211,96 | 189,04 | 757,12 | 875,10 |
| Colis à reporter | 173,58 | 286,35 | 244,27 | 823,96 | 1 093,10 |

### Stockage SQLite

100 clients en boucle locale, 10 000 messages par passage. Chaque campagne parcourt les six ordres de passage deux fois pour A et C, quatre fois pour B. Le tableau donne la médiane des débits, des P95, des P99 et des pointes de mémoire observées. La mémoire est échantillonnée. Le chronomètre s’arrête au reçu. C mesure des réponses sur des demandes déjà enregistrées.

| Campagne et serveur | Réponses/s | P95 (ms) | P99 (ms) | Mémoire (Mio) |
|---|---:|---:|---:|---:|
| A · RC6 | 136 993,0 | 1,350 | 1,702 | 23,1 |
| A · RC7 | 125 552,5 | 1,369 | 1,726 | 23,2 |
| A · Go par lots | 38 256,0 | 4,657 | 5,684 | 18,5 |
| B · RC7 avec siac | 122 988,0 | 1,392 | 1,766 | 23,2 |
| B · RC7 avec le lecteur Go | 123 371,0 | 1,364 | 1,643 | 23,2 |
| B · Go avec insertions multiples | 124 251,0 | 1,378 | 1,718 | 18,0 |
| C · RC6 | 207 201,0 | 0,612 | 0,834 | 24,2 |
| C · RC7 | 204 781,0 | 0,621 | 0,925 | 24,3 |
| C · Go avec contrôle groupé | 179 482,5 | 0,719 | 0,972 | 19,2 |

- **Campagne A.** Les deux éditions utilisent le lecteur historique. Le débit médian de la RC7 varie de -8,4 % face à la RC6. Le témoin Go classique emploie une requête par message dans une transaction commune.
- **Campagne B.** Go regroupe plusieurs lignes dans chaque instruction d’insertion. Face à ce témoin, `siac` mène 9 passages sur 24 en débit. Le délai au P99 varie de +2,8 % face à Go. Pour un délai, un signe positif indique une attente plus longue. Les deux compilateurs de SiAlors partagent la même machine après démarrage.
- **Campagne C.** Pour chaque passage, 9 000 textes identiques doivent être confirmés et 1 000 contenus différents refusés. Le journal initial reste intact. Les deux versions utilisent le lecteur historique. La RC7 mène 11 passages sur 12 en débit face à Go. Son P99 varie de -4,9 % face au témoin optimisé.
- **Travail effectué.** SQLite conserve WAL et la synchronisation FULL. Le témoin Go enregistre la clé et le contenu. SiAlors vérifie aussi la capacité et conserve le résultat et l’état du traitement. Ici, le traitement local renvoie le texte d’entrée. Aucune action externe n’est garantie par le reçu. Les traitements ordonnés, longs ou externes restent asynchrones.
- **Résistance aux arrêts.** Les 1 080 000 dépôts des campagnes A et B ont été relus. Les 360 000 réponses aux répétitions et conflits de C ont été contrôlées. Un arrêt forcé après 64 reçus, suivi de 64 renvois identiques et de 64 conflits par compilateur, vérifie la reprise. Un second scénario interrompt un envoi et retrouve 10 000 clés uniques. Les échecs SQL en fin de lot entraînent une annulation complète. Aucun test ne reproduit une coupure électrique ou une panne matérielle.

### Campagne D · Montée et retour au calme

Les trois services passent douze fois, dans les six ordres possibles. Cent connexions restent ouvertes et envoient en six phases. Chaque phase attend les derniers reçus de la précédente. Les deux versions SiAlors utilisent `siac`. Le témoin Go utilise les insertions multiples.

| Serveur | Reçus/s | P50 (ms) | P95 (ms) | P99 (ms) | P99 le plus haut des 12 passages (ms) |
|---|---:|---:|---:|---:|---:|
| RC6 | 104 057,5 | 0,573 | 0,889 | 1,539 | 2,012 |
| RC7 | 102 817,0 | 0,641 | 1,019 | 1,247 | 2,428 |
| Go optimisé | 107 151,5 | 0,615 | 0,963 | 1,274 | 9,870 |

| P99 par phase (ms) | Messages | SiAlors RC6 | SiAlors RC7 | Go optimisé |
|---|---:|---:|---:|---:|
| Départ · 1 client | 40 | 0,361 | 0,388 | 0,347 |
| Montée · 8 | 320 | 0,536 | 0,469 | 0,476 |
| Affluence · 32 | 1 280 | 0,625 | 0,559 | 0,646 |
| Pointe · 100 | 8 000 | 1,610 | 1,284 | 1,322 |
| Retour · 8 | 320 | 0,254 | 0,445 | 0,183 |
| Fin · 1 | 40 | 0,090 | 0,186 | 0,070 |

Le P99 global varie de -18,9 % face à la RC6 et de -2,1 % face à Go optimisé. Le P99 d’une phase de 40 messages est le maximum de la phase. Ces percentiles ne s’additionnent pas. Les 360 000 réponses et les valeurs relues ont été vérifiées. Les mesures ne constituent pas un engagement de délai.

### Régularité des dépôts à charge constante

Une nouvelle campagne de 720 000 messages compare directement les deux versions de `siac` et Go optimisé. Les cent clients sont actifs durant tout le passage. Elle complète la campagne B qui compare les deux lecteurs de la RC7. Les variantes ne sont pas mélangées. Pour chaque passage, les délais sont triés séparément. Les quartiles suivants décrivent la dispersion du P99 entre les 24 passages, par médianes des demi-séries. Un chiffre inférieur est préférable.

| Serveur | Reçus/s | P95 (ms) | P99 Q1 (ms) | P99 médian (ms) | P99 Q3 (ms) | Pire P99 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| RC6 | 127 770,5 | 1,311 | 1,691 | 1,960 | 2,501 | 8,818 |
| RC7 | 117 925,0 | 1,362 | 1,542 | 1,821 | 5,077 | 15,191 |
| Go optimisé | 118 372,5 | 1,378 | 1,621 | 1,954 | 4,729 | 8,769 |

À charge constante, le P99 médian varie de -7,1 % face à la RC6, et de -6,8 % face à Go optimisé. Le débit varie respectivement de -7,7 % et de -0,4 %. Sur les 24 passages, le P99 de la RC7 est plus court que celui de Go 13 fois. Un P99 faible indique une réponse plus rapide. Un écart étroit entre Q1 et Q3 indique des résultats plus réguliers.

Le premier candidat utilisait une minuterie pour réunir les dépôts. Le P99 à charge variable dépassait alors celui de la RC6 de 10,1 %. Après comparaison de quatre autres réglages, la RC7 supprime cette minuterie. Une autre série a montré un retard concentré juste après la pointe. Les points de contrôle SQLite se déclenchent désormais à 256 pages sur les files locales concernées. Les tests confirment que la synchronisation FULL, le journal WAL et les contrôles de clés étrangères restent activés. Le [fonctionnement du journal SQLite](https://www.sqlite.org/wal.html) distingue ces points de contrôle de la confirmation de chaque transaction. Les messages prêts sont réunis, puis une seule transaction tranche sur le groupe. Les notifications partent après confirmation du journal.

### Vérifier que le gain se maintient

Les pilotes sont conservés dans `docs/mesures/pilote-1-rc7.json`, `pilote-2-rc7.json`, `regroupement-rc7.json` et `journal-rc7.json` avec leurs niveaux de charge. Le premier essai sans minuterie a mesuré un P99 de 1,135 ms lors du retour à huit clients, après la pointe. Après modification de la fréquence des points de contrôle, cette phase a donné 0,445 ms dans la campagne finale. Il s’agit de séries successives, avec des variations de charge du Mac. La phase à un seul client comprend 40 requêtes et son P99 est donc beaucoup plus instable.

| Épreuve | P99 RC7 (ms) | P99 Go optimisé (ms) | Écart de débit RC7 face à Go | P99 RC7 inférieur à Go |
|---|---:|---:|---:|---:|
| Dépôts · deux lecteurs | 1,766 | 1,718 | -1,0 % | 8 sur 24 |
| Dépôts · deux éditions | 1,821 | 1,954 | -0,4 % | 13 sur 24 |
| Variation de charge | 1,247 | 1,274 | -4,0 % | 6 sur 12 |
| Rejeux et conflits | 0,925 | 0,972 | +14,1 % | 9 sur 12 |

**Le stockage n’a pas de vainqueur constant.** Dans la comparaison directe des éditions, la RC7 réduit le P99 médian de 7,1 % par rapport à la RC6 mais ne gagne que 9 paires sur 24. Son débit recule de 7,7 %. La moitié centrale de ses P99 va de 1,542 à 5,077 ms, contre 1,691 à 2,501 ms en RC6. Son pire P99 vaut 15,191 ms. Le service Go optimisé connaît lui aussi une forte dispersion dans cette série. Les données ne permettent pas d’en attribuer l’origine au moteur ou à la machine.

En trafic variable, l’intervalle central des P99 de la RC7 va de 1,228 à 1,425 ms, contre 1,401 à 1,616 en RC6. Sur 12 paires, la RC7 bat la RC6 dix fois au P99 mais passe devant Go six fois. Le débit variable est plus faible de 4,0 % face à Go et le P95 plus élevé de 5,7 %. La phase de retour après le pic reste la plus importante à surveiller.

Les deux séries de dépôts ne constituent pas une seule moyenne. L’une oppose les deux lecteurs du langage, l’autre les deux éditions du compilateur. Un petit avantage qui change de sens d’une série à l’autre doit être lu comme une quasi-égalité. Chaque programme Go de stockage traite des messages locaux et ne fait pas le travail de gestion des droits ou de traitement applicatif du langage. Les résultats des essais exploratoires ne sont pas ajoutés aux échantillons des exécutables diffusés.

### Deux compilateurs, une machine commune

| Programme traduit, 10 000 résultats | RC6 (µs) | RC7 (µs) | Lecteur Go RC7 (µs) |
|---|---:|---:|---:|
| Colisage | 388,96 | 391,42 | 389,96 |
| Tri des demandes | 2 068,12 | 2 053,29 | 2 050,88 |
| Relais d’agents | 1 397,25 | 1 391,48 | 1 394,19 |
| Remises | 2,33 | 2,42 | 2,33 |
| Anomalies | 13,67 | 14,25 | 14,33 |
| Prévision stable | 98,75 | 98,42 | 98,46 |

### Comparaison avec les programmes Go spécialisés

Chaque colonne correspond à un budget égal de processeurs logiques. Le même CSV de 10 000 dossiers est relu pour les deux politiques. Les décisions inchangées sont aussi contrôlées. Cent passages par programme et par situation. Le témoin Go est spécialisé pour chaque situation.

| Processeurs logiques | Médianes gagnées RC6 publiée | Médianes gagnées RC7 | P95 gagnés RC7 | Durée médiane RC7 rapportée à Go, médiane des 16 ratios |
|---|---:|---:|---:|---:|
| 1 | 12/16 | 13/16 | 13/16 | 0,869 × |
| 2 | Non mesuré | 14/16 | 13/16 | 0,895 × |
| 4 | 9/16 | 13/16 | 13/16 | 0,901 × |

| Durée médiane (ms) | SiAlors 1 | Go 1 | SiAlors 2 | Go 2 | SiAlors 4 | Go 4 | Gain de SiAlors de 1 à 4 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Support · accusés automatiques | 0,2904 | 0,2890 | 0,1647 | 0,1663 | 0,1066 | 0,1099 | 2,72 × |
| Support · quatre réponses | 0,3140 | 0,3825 | 0,1785 | 0,2116 | 0,1133 | 0,1339 | 2,77 × |
| Stock après commande | 0,3648 | 0,3946 | 0,2033 | 0,2195 | 0,1270 | 0,1370 | 2,87 × |
| Brouillons et pièces jointes | 0,3030 | 0,3322 | 0,1712 | 0,1839 | 0,1112 | 0,1176 | 2,72 × |
| Cadences de production | 0,3951 | 0,4049 | 0,2176 | 0,2233 | 0,1346 | 0,1385 | 2,93 × |
| Échéances de contrats | 0,3437 | 0,5025 | 0,1923 | 0,2733 | 0,1224 | 0,1651 | 2,81 × |
| Exports à relire | 0,3118 | 0,3694 | 0,1778 | 0,2054 | 0,1138 | 0,1303 | 2,74 × |
| Contrôle de fabrication | 0,4071 | 0,3967 | 0,2267 | 0,2214 | 0,1387 | 0,1378 | 2,93 × |
| Durée des prêts | 0,5499 | 1,2928 | 0,2958 | 0,6796 | 0,1743 | 0,3707 | 3,15 × |
| Calendrier de maintenance | 0,8475 | 1,6685 | 0,4532 | 0,8677 | 0,2529 | 0,4718 | 3,35 × |
| Commandes de matériel | 0,3601 | 0,4126 | 0,2024 | 0,2271 | 0,1271 | 0,1407 | 2,83 × |
| Classement local de messages | 2,2325 | 2,2394 | 1,1517 | 1,1560 | 0,6173 | 0,6161 | 3,62 × |
| Agent de réclamation | 0,9055 | 1,4416 | 0,4740 | 0,7461 | 0,2677 | 0,4079 | 3,38 × |
| Préparation des cartons | 0,4751 | 0,3985 | 0,2624 | 0,2202 | 0,1581 | 0,1378 | 3,01 × |
| Messages tous distincts | 3,4226 | 3,9539 | 1,7662 | 1,9653 | 0,9266 | 1,0311 | 3,69 × |
| Relais entre deux agents | 1,4581 | 4,0891 | 0,7593 | 2,0857 | 0,4135 | 1,0716 | 3,53 × |

Par rapport aux mesures publiées en RC6, les 16 durées médianes à quatre processeurs diminuent. La médiane des 16 variations est de −6,0 %. À un processeur, 12 diminuent et quatre augmentent. Les quatre hausses portent sur la réserve, le rendement, les recours et le relais. Les deux campagnes n’ont pas été intercalées. Le témoin Go à quatre processeurs a lui-même progressé de 0,8 % en médiane des variations.

Passer de un à quatre processeurs logiques divise la durée de SiAlors par 2,93 en médiane des 16 rapports individuels. Le facteur de Go est également de 2,93. La RC7 gagne plus souvent des comparaisons à quatre processeurs que la RC6 publiée, mais les deux moteurs profitent du parallélisme dans des proportions proches. Sur quatre processeurs, le P95 est inférieur à celui de Go dans 13 cas sur 16.

Le contrôle qualité, le tri des demandes et le colisage restent derrière Go sur quatre processeurs logiques. Les deux premiers écarts sont inférieurs à 1 %. Sur le colisage, SiAlors prend environ 15 % de temps supplémentaire. La colonne RC6 est le résultat publié lors de la campagne précédente. Les nouveaux chiffres à deux processeurs sont issus d’une série séparée. Une mesure de vitesse ne prouve ni la qualité du classement de textes ni la supériorité générale d’un langage.

### Calculs locaux après préparation

| Calcul | SiAlors (ms) | Go direct (ms) | JavaScript (ms) | Python (ms) |
|---|---:|---:|---:|---:|
| Anomalies | 0,0132 | 0,4143 | 4,0104 | 7,7252 |
| Offres | 0,1071 | 0,7141 | 0,5052 | 3,3750 |
| Prévision stable | 0,0986 | 1,9852 | 17,9061 | 22,4939 |
| Rythme cyclique | 0,0132 | 1,2803 | 9,3969 | 17,0959 |
| Consommation par profil | 0,0140 | 0,4438 | 4,1942 | 8,0605 |
| Consommation en hausse | 0,1218 | 0,5095 | 4,2007 | 8,4172 |

## 3. Portée de l’autonomie

Le compilateur de 756 lignes, `compilateur/independant.sialors`, transforme le texte en instructions symboliques SIA2. Il traite notamment fonctions, modules, collections, permissions, services, calculs IA, règles et workflows. La RC6 et la RC7 partagent la même grammaire et la même amorce SIA2. Le générateur natif est vérifié par régénération. Le nouveau compilateur fonctionne sans installation de Go, de Node, de Python et sans appel réseau. Sur macOS, l’assemblage d’un exécutable appelle encore le programme système `/usr/bin/codesign`. La machine et ses pilotes, le contrôle des types, l’édition de liens, les primitives, la spécialisation des règles et les appels au système restent en Go. Reconstruire ce socle depuis ses sources exige encore une chaîne Go et, pour SQLite, un compilateur C.

| Épreuve d’autonomie | Résultat |
|---|---|
| Reconstruction | C0, C1 et C2 sont identiques octet par octet sur le Mac. Même propriété au sein de chacun des deux invités Linux, avec des exécutables propres à leur architecture. |
| Changement du langage | Seule la copie modifiée reconnaît `montrer`. C3 et C4 sont identiques et différents de C2. Le programme produit affiche 33 après suppression du fichier source. Le mot expérimental reste dans le test. |
| Indépendance | Contrôle des symboles de la machine sans les points d’entrée du lecteur de sources historique. Exécution sans chemin vers les outils de développement. |
| Compatibilité | 36 fichiers de programmes, services et mesures, 51 fichiers de décisions et workflows. Comparaison des contrats, des tests, des lots associés quand présents et des sorties locales sans droits. En complément, 101 résultats JSON identiques à la 1.0.0, à la RC1, à la RC2, à la RC3, à la RC4, à la RC5 et à la RC6 sur le terminal de référence. |
| Services | Tests de réservation, rôles et accords, refus de droits manquants, reprise après interruption, 10 000 messages uniques retrouvés. Essais des deux chemins et tests concurrents avec SQLite et PostgreSQL 16.16 en socket Unix privé. |
| Passage de version | Installation interrompue, transfert d’un dossier en attente, refus des dossiers modifiés ou validés, reprise unique et restauration depuis 0.9.0, 1.0.0, la RC1, la RC2, la RC3, la RC4, la RC5 et la RC6. |

Les applications embarquent des instructions et des données littérales. La source du projet n’est plus recompilée au démarrage. Les noms et les textes utilisés restent observables. Ne jamais inclure de secret dans le code. La machine valide les instructions à chaque lancement. Une empreinte de contenu ne suffit pas pour identifier l’éditeur. L’image est bornée à 1 Mio, en-tête et sérialisation compris pour la capsule. Une source très longue peut atteindre les limites d’opérations, de mémoire ou d’image. Le corpus passé ne prouve pas la parité de toute combinaison syntaxique.

Dans le dossier extrait, avec des noms de sortie libres, voici une expérience reproductible.

```sh
./bin/siac reconstruire compilateur/independant.sialors C1
./C1 reconstruire compilateur/independant.sialors C2
cmp C1 C2
./C2 compiler projets/achats/commande.sialors achat
./achat quantite=10 prix=500
./achat --autoriser engagement quantite=10 prix=500
```

Le premier appel demande une vérification. Le second propose une revue des achats. L’application ne passe pas de commande. Un workflow compilé calcule une orientation locale. Le pilotage persistant, les journaux, la reprise et l’éditeur complet restent dans `sialors`. `siac editeur` ne fournit que le diagnostic local du document.

### Contrôles des optimisations

Le nouveau chemin natif a été comparé à l’interpréteur sur 92 fichiers, y compris le compilateur lui-même. Les sorties, opérations et volumes de mémoire logique concordent. Les tests couvrent les limites de budget, une variante de grammaire, les groupes de 1 à 128 messages, les trames incomplètes et l’expiration des reçus. Un test interdit les insertions dans SQLite pour vérifier qu’une reprise intégrale ne réécrit pas les dépôts confirmés.

Le calcul anticipé accepte exclusivement des instructions vérifiées, sans accès aux fichiers ou au réseau. Au plus 4 096 points, 800 000 opérations de préparation et 12 Mio de mémoire logique cumulée pour cette phase. Aucun historique de requêtes ni de sorties n’est conservé. La machine vérifie chaque nouvel indice, conserve les budgets et revient au chemin ordinaire en cas d’incertitude. L’observation pas à pas et l’annulation restent disponibles.

Les essais incluent 220 variantes de remises, le changement d’ordre des entrées, les débordements, la suppression d’un droit dans l’éditeur, les budgets et les exécutions concurrentes. Les sept campagnes de génération d’entrées totalisent 2 202 623 exécutions sur les plans courts, la traduction native, les tranches affines, les petits domaines, la traduction, la liaison et la lecture des colonnes CSV. Elles n’ont déclenché aucun échec. Un test concurrent vérifie aussi que chaque traduction retrouve son propre texte et qu’aucune référence à la source ne subsiste dans le tampon rendu. L’analyse des dépendances des sources, de la cible WebAssembly et des quatre binaires ainsi que le contrôle npm n’ont remonté aucun signalement. Ces contrôles ont une portée limitée.

## 4. Intelligence interne et données publiques réelles

Les scores ci-dessous proviennent de l’évaluation de la RC1. Aucun nouvel entraînement dans cette édition. Les mesures de vitesse de la section 2 ont été refaites.

### Messages

Les 5 574 entrées brutes de [SMS Spam Collection, UCI](https://archive.ics.uci.edu/dataset/228/sms+spam+collection), de Tiago Almeida et José María Gómez Hidalgo, ont été normalisées, filtrées et dédupliquées. Les familles dont seuls les chiffres changent restent ensemble. 3 590 messages ont servi à apprendre, 781 à régler, 756 au test final, dont 86 indésirables. Le coût choisi avant test vaut 10 par fausse alerte, 3 par indésirable manqué et 1 par relecture. Ce coût hypothétique varie selon le métier. Le score du classifieur représente une marge.

| Méthode | Justes | Fausses alertes | Indésirables manqués | À relire | Coût |
|---|---:|---:|---:|---:|---:|
| `ia.apprendre` | 743 | 3 | 10 | 0 | 60 |
| `ia.renforcer` | 743 | 3 | 10 | 0 | 60 |
| `ia.apprendreFormes` | 748 | 1 | 7 | 0 | 31 |
| Formes et `ia.orienter` au seuil de 70 | 745 | 0 | 4 | 7 | 19 |

À couverture complète, la nouvelle méthode réduit les erreurs de 13 à 8, soit 38,5 % sur ce lot. Avec 7 relectures, 745 décisions sur 749 automatiques sont correctes. Ce gain sur des SMS anglais n’établit aucune avance générale dans les autres langues ou métiers.

### Ventes

[Online Retail, UCI](https://archive.ics.uci.edu/dataset/352/online+retail), de Daqing Chen. 541 909 lignes brutes, 502 665 retenues sur 52 semaines complètes après exclusion des annulations, quantités non positives et prix non positifs. Les 100 références sont choisies sur 24 semaines passées. Les 16 semaines suivantes servent au réglage puis les 12 dernières au test chronologique. À chaque date, seules les semaines antérieures sont visibles. Les deux corpus sont sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les données individuelles ne figurent ni dans cette distribution ni sur le site.

| Prévision à sept jours | Erreur absolue moyenne sur 1 200 prévisions, en unités |
|---|---:|
| Dernière semaine | 173,22 |
| Moyenne des quatre dernières | 139,51 |
| `ia.prevoir` | 156,36 |
| `ia.prevoirStable` | 138,21 |

La médiane sur douze semaines réduit l’erreur de 11,61 % face à l’ancien moteur et de 0,93 % face à la moyenne des quatre semaines. Elle signale 1 197 prévisions incertaines. Toutes restent incluses dans l’erreur. Dans cette situation, il faut maintenir le contrôle humain avant tout engagement. L’incertitude a besoin d’une calibration par métier.

### Futur avis spécialisé

`intelligence/arbitrage.go` propose un contrat pur, testé avec un substitut. Pas de poids, de connecteur, de téléchargement ni d’accès à l’expérience Colab en cours. L’avis facultatif peut suspendre un classement. Il ne lève aucun refus et n’accorde aucun droit. Sa référence, sa version, son délai déclaré, sa classe et son score sont vérifiés. Un futur exécuteur devra mesurer le délai, isoler le modèle, limiter les ressources et vérifier l’origine des poids. Son intégration attend une comparaison indépendante et une décision explicite.

## 5. Ce qui conditionne la mise en production

| Chantier | Acquis | Ce qui reste à établir |
|---|---|---|
| Autonomie | Reconstruction et livraison sans kit Go avec la machine fournie. | Supprimer Go du socle nécessiterait de remplacer les pilotes et la machine. Les mesures ne justifient pas cette suppression. |
| Sécurité | Tests de concurrence, refus, données altérées, budgets, fuzzing, analyse statique et scans automatisés. Aucun signalement dans les périmètres scannés. | Une personne ou équipe indépendante doit examiner le code, produire son avis et contrôler les corrections. |
| Distribution | Mac de développement, deux machines virtuelles Linux isolées ARM64 et x86‑64. Signature locale et extraction neuve. | Pour une diffusion macOS publique, préparer une identité Developer ID Application, la notarisation et un test sur un autre Mac. Les invités Linux n’évaluent ni Gatekeeper ni le pilote SQLite. |
| Terrain | Essais réels publics et reproductibles sur le classement et la demande. | Choisir un pilote représentatif, obtenir des dossiers anonymisés autorisés et faire valider les erreurs et la charge de relecture par un responsable métier. |

Un second Mac et une identité Apple ne sont pas requis pour développer et comparer localement. Pour la diffusion, consulter [le parcours Apple](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution). Aucune identité n’a été créée et aucun fichier n’a été soumis à Apple. Les scripts de contrôle, le mandat de revue et les sources complètes sont dans l’archive. Aucun audit indépendant n’a été revendiqué.
