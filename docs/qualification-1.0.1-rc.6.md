# SiAlors 1.0.1-rc.6 · Petites règles, exécutables et stockage durable

**Décision du 22 décembre 2026 — conserver les deux compilateurs.** Les petites règles prennent 29,0 à 33,3 % de temps en moins que dans la RC5. Le lecteur Go garde la meilleure médiane dans ces trois cas. Le compilateur SiAlors devance le lecteur Go sur les six autres traductions. Face au service Go optimisé, SiAlors traite 4,2 % de nouveaux dépôts et 13,7 % de reprises supplémentaires par seconde.

[Explorer les deux chronomètres](https://sialors.ayinamaerik.workers.dev/performances#livraison) · [Comparer les dépôts](https://sialors.ayinamaerik.workers.dev/performances#confirmer) · [Essayer les deux nouvelles situations](https://sialors.ayinamaerik.workers.dev/guide#stock-lampes)

## 1. Compiler un fichier entier

Les versions A (RC5, révision `7f7da33`) et B (RC6) passent dans l’ordre ABBA puis BAAB sur un Mac M3 sous macOS 26.6.2 avec Go 1.27.5. Chaque série de 40 paires chronométrées suit cinq échauffements. Les lecteurs passent à tour de rôle en premier, sur un processeur logique, avec un cycle du ramasse-miettes avant chaque mesure. Les 160 mesures par chemin comprennent la traduction et la vérification en mémoire du fichier entier. Le démarrage, le disque et la signature sont mesurés à part. Le lecteur Go lit les mêmes programmes SiAlors. Aucune ligne ne mesure la commande `go build`.

| Fichier · médiane en µs | SiAlors RC5 | SiAlors RC6 | Durée face à RC5 | Lecteur Go | P95 RC6 | P95 Go |
|---|---:|---:|---:|---:|---:|---:|
| Colisage | 18,35 | 12,83 | -30,1 % | 9,12 | 23,08 | 16,00 |
| Tri des demandes | 18,25 | 12,17 | -33,3 % | 9,23 | 17,29 | 13,79 |
| Relais d’agents | 29,12 | 20,67 | -29,0 % | 14,35 | 25,75 | 18,50 |
| Remises | 12,38 | 13,48 | +8,9 % | 14,94 | 21,88 | 24,29 |
| Anomalies | 12,71 | 14,67 | +15,4 % | 17,25 | 16,50 | 18,88 |
| Prévision stable | 15,38 | 17,33 | +12,7 % | 19,17 | 21,38 | 23,38 |
| Boutique | 44,83 | 44,56 | -0,6 % | 52,35 | 60,83 | 65,38 |
| Achats | 159,02 | 159,77 | +0,5 % | 198,98 | 185,08 | 223,29 |
| Compilateur | 539,92 | 547,29 | +1,4 % | 1 269,98 | 714,67 | 2 234,33 |

Une valeur négative signifie que le travail a pris moins de temps. Les neuf fichiers restent identiques, compilateur compris. La baisse sur les trois petites règles s’accompagne de régressions mesurées pour les remises, les anomalies et la prévision. Ces trois programmes restent plus rapides que le lecteur Go dans ce test. La traduction du compilateur lui-même recule de 1,4 % par rapport à la RC5. Les fluctuations de charge limitent la portée des écarts modestes.

L’accélérateur extrait les mots fixes de la grammaire SiAlors à la construction du socle. Les expressions utilisent la traduction native issue de cette grammaire. La liaison des petites règles lit les cadres SIA2 et vérifie les opérandes dans le même parcours. Aucune mise en cache du programme testé. Toute autre grammaire conserve une voie interprétée autonome. Les deux compilateurs conservent le contrôle des types et des droits.

### 120 petites règles modifiées

Les trois familles font varier le seuil de colisage, la destination d’un envoi ou le délai de réponse d’un agent. Après quatre échauffements, chaque lecteur compile 40 fichiers distincts par famille. Les trois exemples de chaque fichier sont exécutés et comparés après chronométrage. Le nom et les valeurs changent selon la famille. Les fichiers d’une même famille partagent une structure.

| Famille · µs | Médiane SiAlors | Médiane Go | P95 SiAlors | P95 Go |
|---|---:|---:|---:|---:|
| Colisage | 18,88 | 10,42 | 54,50 | 64,92 |
| Tri des demandes | 17,60 | 14,33 | 36,79 | 55,42 |
| Relais d’agents | 21,04 | 15,35 | 34,58 | 28,17 |

Le lecteur Go garde la meilleure médiane dans ces trois familles. La production et la liaison des instructions SIA2 ont encore un coût sur les petits fichiers.

### 120 programmes de tarification

Les deux lecteurs reçoivent 40 programmes distincts par taille après quatre échauffements. Les tarifs, les noms et les commandes changent. Chaque prix produit est vérifié hors chronomètre. Ce corpus comporte beaucoup de fonctions courtes et régulières.

| Fonctions · µs | Médiane SiAlors | Médiane Go | P95 SiAlors | P95 Go |
|---|---:|---:|---:|---:|
| 1 | 8,31 | 8,96 | 19,21 | 20,88 |
| 16 | 56,27 | 70,94 | 61,96 | 77,58 |
| 128 | 413,56 | 971,81 | 553,79 | 1 196,62 |

### Du terminal à un fichier signé

Quand tu utilises `siac compiler` ou `siac reconstruire`, il faut aussi lancer la machine, lire le fichier, tester le programme, écrire l’exécutable et le signer localement. Ce second chronomètre couvre toute la commande. Dans les deux éditions, seul SIA2 produit l’exécutable. Le lecteur historique n’a pas d’opération équivalente.

| Commande · ms | Médiane RC5 | Médiane RC6 | Durée face à RC5 | P95 RC5 | P95 RC6 | RC6 devant sur 60 paires |
|---|---:|---:|---:|---:|---:|---:|
| Colisage | 44,34 | 42,66 | -3,8 % | 167,23 | 167,99 | 42 |
| Achats | 42,67 | 40,75 | -4,5 % | 62,33 | 79,46 | 48 |
| Compilateur | 45,50 | 43,52 | -4,3 % | 208,74 | 207,42 | 40 |

Trois séries par commande et version, chacune avec deux échauffements et vingt mesures. Les versions alternent l’ordre de passage. Un nouveau dossier temporaire reçoit chaque fichier. Les 396 exécutables ont passé la vérification de signature locale après chronométrage. Chaque couple source et version produit exactement les mêmes octets sur tous les passages. Les compilateurs reconstruits correspondent aux exécutables de départ. Les médianes des deux colonnes sont calculées séparément. Le nombre de paires gagnées donne un autre indice de régularité.

Les médianes de la RC6 sont plus courtes dans les trois cas. Le P95 de l’application d’achats monte de 62,33 à 79,46 ms et celui des cartons varie de 167,23 à 167,99 ms. La troisième série est particulièrement dispersée. Toutes les mesures restent incluses. La stabilité des commandes devra être vérifiée sur une machine dédiée.

Le clonage du fichier sur ce Mac réduisait le temps de copie, mais allongeait l’opération de signature. La RC6 retient une copie séquentielle par blocs, avec contrôle de la zone complète à remplacer. La commande appelle toujours le programme système de signature macOS. La signature est locale et les fichiers produits sont réservés à leur propriétaire.

### Modifier le port du service d’achats

| Validation | Médiane (µs) | P95 (µs) | Volume alloué (Kio) |
|---|---:|---:|---:|
| Édition RC5 | 206,10 | 248,00 | 136,3 |
| Édition RC6 | 203,15 | 241,67 | 136,3 |
| Traduction complète RC6 | 163,71 | 219,42 | 319,9 |
| Lecteur Go RC6 | 203,12 | 261,50 | 768,8 |

La validation du document ouvert réutilise 176 traductions de lignes et recommence les contrôles des types et des permissions. Le document déjà ouvert reste sur la voie interprétée. Il alloue moins de mémoire, mais son délai reste supérieur à celui d’une compilation complète sur cette retouche.

## 2. Exécution et stockage

### Délais sur des données qui changent à chaque lot

Fichiers de 10 000 entiers déjà en mémoire. La durée inclut la lecture, le calcul et la production du texte de toutes les réponses. La vérification intégrale est hors chronomètre. Les six ordres de passage sont utilisés dix fois. Les cinq échauffements précèdent vingt mesures par série. Les 1 200 observations classées donnent le P95 au rang 1 140 et le P99 au rang 1 188. Le maximum est le plus long délai observé.

| Situation | Mesure (µs) | RC5 | RC6 | Go optimisé | Durée RC6 face à Go |
|---|---|---:|---:|---:|---:|
| Capteurs | P50 | 100,29 | 100,54 | 188,71 | -46,7 % |
| Capteurs | P95 | 104,33 | 107,21 | 218,38 | -50,9 % |
| Capteurs | P99 | 116,25 | 117,83 | 245,42 | -52,0 % |
| Capteurs | MAXIMUM | 166,67 | 154,88 | 317,67 | -51,2 % |
| Commandes | P50 | 193,79 | 193,83 | 291,38 | -33,5 % |
| Commandes | P95 | 206,04 | 206,54 | 398,92 | -48,2 % |
| Commandes | P99 | 221,17 | 222,83 | 447,17 | -50,2 % |
| Commandes | MAXIMUM | 253,46 | 462,17 | 1 211,17 | -61,8 % |
| Chaîne du froid | P50 | 76,46 | 76,75 | 178,58 | -57,0 % |
| Chaîne du froid | P95 | 86,33 | 86,96 | 200,75 | -56,7 % |
| Chaîne du froid | P99 | 89,21 | 90,08 | 228,21 | -60,5 % |
| Chaîne du froid | MAXIMUM | 103,04 | 129,21 | 244,96 | -47,3 % |
| Expéditions | P50 | 204,25 | 204,69 | 294,54 | -30,5 % |
| Expéditions | P95 | 234,54 | 242,00 | 395,29 | -38,8 % |
| Expéditions | P99 | 334,54 | 348,58 | 425,96 | -18,2 % |
| Expéditions | MAXIMUM | 386,17 | 564,79 | 642,12 | -12,0 % |
| Retards | P50 | 103,67 | 104,04 | 194,54 | -46,5 % |
| Retards | P95 | 127,88 | 129,00 | 232,00 | -44,4 % |
| Retards | P99 | 157,12 | 156,29 | 252,46 | -38,1 % |
| Retards | MAXIMUM | 210,08 | 241,54 | 275,42 | -12,3 % |
| Énergie | P50 | 226,67 | 226,98 | 303,58 | -25,2 % |
| Énergie | P95 | 259,54 | 257,54 | 408,12 | -36,9 % |
| Énergie | P99 | 275,00 | 271,92 | 435,58 | -37,6 % |
| Énergie | MAXIMUM | 1 172,50 | 293,58 | 475,08 | -38,2 % |
| File d’attente | P50 | 82,96 | 82,96 | 181,54 | -54,3 % |
| File d’attente | P95 | 87,25 | 87,08 | 210,29 | -58,6 % |
| File d’attente | P99 | 118,71 | 133,75 | 237,00 | -43,6 % |
| File d’attente | MAXIMUM | 141,75 | 2 343,33 | 395,29 | +492,8 % |
| Stock | P50 | 170,94 | 171,71 | 241,79 | -29,0 % |
| Stock | P95 | 213,42 | 213,17 | 342,21 | -37,7 % |
| Stock | P99 | 232,12 | 232,38 | 367,58 | -36,8 % |
| Stock | MAXIMUM | 535,21 | 778,50 | 790,88 | -1,6 % |

La RC6 devance le témoin Go optimisé sur les huit médianes, P95 et P99. Le maximum de la file d’attente est supérieur à celui de Go. Cette simulation calcule un niveau d’alerte selon le nombre de messages. Elle ne mesure aucune écriture. Les retards rares dépendent de l’activité du système. Ces résultats ne garantissent aucun délai maximal.

### Comparaison dans les quatre langages

Autre série, avec une graine distincte. Quarante fichiers de 10 000 valeurs par situation après préparation. Les sorties sont comparées intégralement à un calcul indépendant, y compris de part et d’autre des seuils.

| Durée médiane (µs) | SiAlors | Go direct | Go optimisé | JavaScript | Python |
|---|---:|---:|---:|---:|---:|
| Capteurs | 100,58 | 585,17 | 187,79 | 4 904,60 | 6 136,00 |
| Commandes | 194,06 | 388,90 | 288,92 | 784,85 | 1 452,21 |
| Chaîne du froid | 75,85 | 204,21 | 176,08 | 672,06 | 926,92 |
| Expéditions | 202,40 | 402,65 | 295,25 | 850,12 | 1 476,33 |
| Retards | 102,92 | 215,81 | 193,02 | 838,44 | 917,81 |
| Énergie | 227,46 | 412,50 | 306,02 | 924,19 | 1 572,15 |
| File d’attente | 83,23 | 204,83 | 180,65 | 743,12 | 801,58 |
| Stock | 170,56 | 245,73 | 240,67 | 718,48 | 1 118,12 |

### Stockage SQLite

100 clients en boucle locale, 10 000 messages par passage. Chaque campagne parcourt les six ordres de passage deux fois pour A et C, quatre fois pour B. Le tableau donne la médiane des débits, des P95, des P99 et des pointes de mémoire observées. La mémoire est échantillonnée. Le chronomètre s’arrête au reçu. C mesure des réponses sur des demandes déjà enregistrées.

| Campagne et serveur | Réponses/s | P95 (ms) | P99 (ms) | Mémoire (Mio) |
|---|---:|---:|---:|---:|
| A · RC5 | 121 560,0 | 1,432 | 1,793 | 23,1 |
| A · RC6 | 123 574,5 | 1,481 | 2,325 | 22,9 |
| A · Go par lots | 35 903,5 | 4,851 | 5,300 | 18,6 |
| B · RC6 avec siac | 126 788,0 | 1,432 | 1,894 | 23,2 |
| B · RC6 avec le lecteur Go | 129 790,5 | 1,400 | 1,723 | 23,0 |
| B · Go avec insertions multiples | 121 698,0 | 1,359 | 1,635 | 18,0 |
| C · RC5 | 200 786,0 | 0,668 | 1,129 | 24,5 |
| C · RC6 | 200 227,5 | 0,661 | 1,004 | 24,2 |
| C · Go avec contrôle groupé | 176 158,0 | 0,766 | 1,034 | 19,1 |

- **Campagne A.** Les deux éditions utilisent le lecteur historique. Par rapport à la RC5, la RC6 gagne 1,7 % de débit et son P99 passe de 1,793 à 2,325 ms. Cette série montre un compromis défavorable pour les dépôts les plus lents. Le témoin Go classique emploie une requête par message dans une transaction commune.
- **Campagne B.** Go regroupe plusieurs lignes dans chaque instruction d’insertion. Face à ce témoin, `siac` mène 16 passages sur 24 en débit. Le délai au P99 est plus long de 15,8 % face à Go. La consommation de mémoire mesurée reste supérieure de 5,2 Mio avec `siac`. Les deux compilateurs de SiAlors partagent la même machine après démarrage.
- **Campagne C.** Pour chaque passage, 9 000 textes identiques doivent être confirmés et 1 000 contenus différents refusés. Le journal initial reste intact. Les deux versions utilisent le lecteur historique. La RC6 mène 10 passages sur 12 en débit face à Go. Son P99 baisse de 2,9 % face au témoin optimisé. Le débit reste proche de la RC5, avec un léger recul de 0,3 %.
- **Travail effectué.** SQLite conserve WAL et la synchronisation FULL. Le témoin Go enregistre la clé et le contenu. SiAlors vérifie aussi la capacité et conserve le résultat et l’état du traitement. Ici, le traitement local renvoie le texte d’entrée. Aucune action externe n’est garantie par le reçu. Les traitements ordonnés, longs ou externes restent asynchrones.
- **Résistance aux arrêts.** Les 1 080 000 dépôts des campagnes A et B ont été relus. Les 360 000 réponses aux répétitions et conflits de C ont été contrôlées. Un arrêt forcé après 64 reçus, suivi de 64 renvois identiques et de 64 conflits par compilateur, vérifie la reprise. Un second scénario interrompt un envoi et retrouve 10 000 clés uniques. Les échecs SQL en fin de lot entraînent une annulation complète. Aucun test ne reproduit une coupure électrique ou une panne matérielle.

Le test de migration a d’abord détecté l’absence de la RC5 dans la liste des versions admises. La liste a été corrigée et le transfert a été retesté, y compris les refus d’un reçu déjà utilisé ou d’une demande modifiée. Les nouvelles mesures sur disque et sur les fichiers signés correspondent aux binaires reconstruits. Les campagnes précédentes sont archivées séparément. Les durées de traduction en mémoire et des programmes de calcul ne passent pas par cette procédure de migration.

### Deux compilateurs, une machine commune

| Programme traduit, 10 000 résultats | RC5 (µs) | RC6 (µs) | Lecteur Go RC6 (µs) |
|---|---:|---:|---:|
| Colisage | 382,98 | 385,98 | 386,27 |
| Tri des demandes | 2 063,94 | 2 057,52 | 2 054,81 |
| Relais d’agents | 1 404,92 | 1 396,60 | 1 397,65 |
| Remises | 2,38 | 2,50 | 2,52 |
| Anomalies | 13,62 | 15,98 | 15,92 |
| Prévision stable | 97,92 | 98,60 | 98,65 |

Sur 16 scénarios de règles, SiAlors arrive devant les programmes Go dédiés sur 12 cas avec un processeur logique et 9 avec quatre. Le moteur de règles lui-même reste écrit en Go. Les programmes Go directs et ceux qui préparent leurs réponses ne mesurent pas le même travail. Les six calculs locaux ci-dessous restent plus rapides que les témoins directs après préparation.

### Calculs locaux après préparation

| Calcul | SiAlors (ms) | Go direct (ms) | JavaScript (ms) | Python (ms) |
|---|---:|---:|---:|---:|
| Anomalies | 0,0134 | 0,4076 | 4,0200 | 7,7546 |
| Offres | 0,1074 | 0,6952 | 0,4949 | 3,2949 |
| Prévision stable | 0,0982 | 1,9611 | 17,8950 | 22,2683 |
| Rythme cyclique | 0,0133 | 1,2624 | 9,3743 | 17,0014 |
| Consommation par profil | 0,0144 | 0,4512 | 4,2161 | 8,0174 |
| Consommation en hausse | 0,1181 | 0,5158 | 4,1858 | 8,3103 |

## 3. Portée de l’autonomie

Le compilateur de 756 lignes, `compilateur/independant.sialors`, transforme le texte en instructions symboliques SIA2. Il traite notamment fonctions, modules, collections, permissions, services, calculs IA, règles et workflows. La RC5 et la RC6 partagent la même grammaire et la même amorce SIA2. Le générateur natif est vérifié par régénération. Le nouveau compilateur fonctionne sans installation de Go, de Node, de Python et sans appel réseau. Sur macOS, l’assemblage d’un exécutable appelle encore le programme système `/usr/bin/codesign`. La machine et ses pilotes, le contrôle des types, l’édition de liens, les primitives, la spécialisation des règles et les appels au système restent en Go. Reconstruire ce socle depuis ses sources exige encore une chaîne Go et, pour SQLite, un compilateur C.

| Épreuve d’autonomie | Résultat |
|---|---|
| Reconstruction | C0, C1 et C2 sont identiques octet par octet sur le Mac. Même propriété au sein de chacun des deux invités Linux, avec des exécutables propres à leur architecture. |
| Changement du langage | Seule la copie modifiée reconnaît `montrer`. C3 et C4 sont identiques et différents de C2. Le programme produit affiche 33 après suppression du fichier source. Le mot expérimental reste dans le test. |
| Indépendance | Contrôle des symboles de la machine sans les points d’entrée du lecteur de sources historique. Exécution sans chemin vers les outils de développement. |
| Compatibilité | 34 fichiers de programmes, services et mesures, 51 fichiers de décisions et workflows. Comparaison des contrats, des tests, des lots associés quand présents et des sorties locales sans droits. En complément, 101 résultats JSON identiques à la 1.0.0, à la RC1, à la RC2, à la RC3, à la RC4 et à la RC5 sur le terminal de référence. |
| Services | Tests de réservation, rôles et accords, refus de droits manquants, reprise après interruption, 10 000 messages uniques retrouvés. Essais des deux chemins et tests concurrents avec SQLite et PostgreSQL 16.16 en socket Unix privé. |
| Passage de version | Installation interrompue, transfert d’un dossier en attente, refus des dossiers modifiés ou validés, reprise unique et restauration depuis 0.9.0, 1.0.0, la RC1, la RC2, la RC3, la RC4 et la RC5. |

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

Le nouveau chemin natif a été comparé à l’interpréteur sur 90 fichiers, y compris le compilateur lui-même. Les sorties, opérations et volumes de mémoire logique concordent. Les tests couvrent les limites de budget, une variante de grammaire, les groupes de 1 à 128 messages, les trames incomplètes et l’expiration des reçus. Un test interdit les insertions dans SQLite pour vérifier qu’une reprise intégrale ne réécrit pas les dépôts confirmés.

Le calcul anticipé accepte exclusivement des instructions vérifiées, sans accès aux fichiers ou au réseau. Au plus 4 096 points, 800 000 opérations de préparation et 12 Mio de mémoire logique cumulée pour cette phase. Aucun historique de requêtes ni de sorties n’est conservé. La machine vérifie chaque nouvel indice, conserve les budgets et revient au chemin ordinaire en cas d’incertitude. L’observation pas à pas et l’annulation restent disponibles.

Les essais incluent 220 variantes de remises, le changement d’ordre des entrées, les débordements, la suppression d’un droit dans l’éditeur, les budgets et les exécutions concurrentes. Les six campagnes de génération d’entrées totalisent 746 921 exécutions sur les plans courts, la traduction native, les tranches affines, les petits domaines, la traduction et la liaison. Elles n’ont déclenché aucun échec. Un test concurrent vérifie aussi que chaque traduction retrouve son propre texte et qu’aucune référence à la source ne subsiste dans le tampon rendu. L’analyse des dépendances des sources, de la cible WebAssembly et des quatre binaires ainsi que le contrôle npm n’ont remonté aucun signalement. Ces contrôles ont une portée limitée.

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
