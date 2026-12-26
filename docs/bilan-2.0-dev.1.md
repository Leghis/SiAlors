# SiAlors 2.0.0-dev.1 · Bilan du 22 décembre 2026

Le compilateur SiAlors devance le lecteur historique sur les neuf fichiers mesurés. Les règles courtes progressent. Go conserve l’avantage sur le débit du stockage et sur plusieurs délais élevés. Je recommande de garder les deux moteurs.

## 1. Ce que vous pouvez essayer

Ouvrez l’atelier hors ligne. Le trentième jour, passez de 100 € à 100,01 €. La ligne 6 propose une revue simplifiée. Avec un centime de plus, la ligne 5 demande une vérification. Au 31ᵉ jour, la ligne 4 classe le dossier hors délai. Ces seuils sont fictifs. Aucun paiement ne part.

Le programme s’exécute dans la page. Le service séparé de l’archive enregistre aussi la décision, sa ligne et l’empreinte de la règle. Une requête répétée avec la même clé retrouve le même reçu si l’utilisateur a toujours les droits requis.

### Les six chantiers de la 2.0

| Chantier | Disponible dans cet aperçu | À terminer |
| --- | --- | --- |
| Langage | Champs nommés, contrôle des types, erreurs de liaison et compatibilité des anciens appels. | Étendre les types, les fonctions génériques et les collections. |
| Métier | Règle importée, décision explicable et reçu conservé dans la transaction. | Rejouer les décisions après une évolution de politique et valider les accords en équipe. |
| Données | Décimaux au millionième, champs facultatifs, comptage, recherche, intervalles et pages par clé. | Compléter les types temporels, les requêtes combinées et les migrations réversibles. |
| Infrastructure | Paramètre de route, cinq méthodes HTTP, contrat OpenAPI, droits et reprise par compte. | Qualifier les files distribuées, les pannes réseau et les échanges entre hôtes. |
| Intelligence | Prévision locale à une période et orientation vers une personne en cas de doute ou de refus. | Mesurer les ruptures et les décisions complexes sur des historiques réels autorisés. |
| Autonomie | Grammaire en SiAlors, reconstruction du compilateur, application autonome et atelier hors ligne. | Rendre la machine indépendante de Go, approfondir les outils d’édition et éprouver la distribution. |

L’application de démonstration est entièrement en SiAlors. Le compilateur siac peut se reconstruire sans installer Go. La machine et ses pilotes comportent encore du Go. La RC8 reste la version publique de référence.

## 2. Où SiAlors devance Go

Une victoire compte une durée strictement plus courte. Le P50 est la médiane. Le P95 est le délai que 95 % des mesures ne dépassent pas. Le P99 fait de même pour 99 %. Un écart négatif sur une durée indique un gain de temps. Les calculs précèdent les arrondis.

### Cas gagnés sur les cas mesurés

| Opération | P50 | P95 | Témoin |
| --- | ---: | ---: | ---: |
| Compilation | 9/9 | 9/9 | Lecteur Go du même texte |
| 1 processeur | 15/16 | 15/16 | Go spécialisé |
| 2 processeurs | 15/16 | 14/16 | Go spécialisé |
| 4 processeurs | 16/16 | 11/16 | Go spécialisé |
| Fichiers | 14/14 | 14/14 | Go optimisé |

Sur les 14 calculs numériques de fichiers, SiAlors gagne aussi au P99 dans 14/14 cas. Par rapport à la RC8 réévaluée, 9 médianes sont plus lentes. Le plus grand gain vient des palettes de 24.

Mesures locales sur macOS 26.6.2 · Apple M3 arm64, go1.27.5, Node.js v22.20.0 et Python 3.14.6. Les données sont synthétiques. Les essais sur une seule machine ne permettent pas de classer les langages dans leur ensemble.

## 3. Du fichier au programme vérifié

Les deux lecteurs reçoivent la même source SiAlors dans chaque version. La mesure inclut la traduction, les contrôles et la liaison. La fabrication d’un binaire signé et la compilation d’un programme Go sont des opérations distinctes. Quatre séries de 40 mesures par chemin, dans l’ordre ABBA puis BAAB pour les versions A (RC8) et B (aperçu). Le code source du compilateur évolue entre A et B.

### Compilation complète en µs

| Fichier | P50 RC8 | P50 siac | P50 Go | Écart / Go | P95 siac | P95 Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Colisage | 8,6670 | 8,0625 | 8,2085 | -1,78 % | 15,291 | 15,666 |
| Tri | 8,3750 | 8,2920 | 9,1045 | -8,92 % | 11,167 | 12,167 |
| Relais | 12,3545 | 12,2500 | 12,5625 | -2,49 % | 16,167 | 17,584 |
| Remises | 12,1250 | 12,3340 | 14,1660 | -12,93 % | 18,250 | 19,917 |
| Anomalies | 13,0840 | 12,8960 | 15,0000 | -14,03 % | 15,875 | 19,458 |
| Stable | 15,1045 | 15,1660 | 17,0000 | -10,79 % | 20,542 | 23,834 |
| Boutique | 44,5830 | 46,0415 | 53,5835 | -14,08 % | 63,209 | 71,166 |
| Achats | 160,1250 | 158,5205 | 197,3330 | -19,67 % | 179,958 | 221,666 |
| Compilateur | 542,8750 | 553,5205 | 1 284,2085 | -56,90 % | 587,250 | 1 380,209 |

### Mémoire allouée pendant la compilation, médiane en octets

| Fichier | siac | Lecteur Go | Écart / Go |
| --- | ---: | ---: | ---: |
| Colisage | 5 480 | 3 768 | +45,44 % |
| Tri | 6 352 | 4 320 | +47,04 % |
| Relais | 10 432 | 7 376 | +41,43 % |
| Remises | 23 216 | 39 440 | -41,14 % |
| Anomalies | 25 240 | 59 576 | -57,63 % |
| Stable | 29 952 | 67 920 | -55,90 % |
| Boutique | 72 632 | 137 072 | -47,01 % |
| Achats | 323 960 | 784 048 | -58,68 % |
| Compilateur | 1 068 744 | 2 978 360 | -64,12 % |

Pour les trois petites règles, siac alloue encore plus de mémoire. Le témoin Go reste utile pour les diagnostics et les comparaisons. Ces deux chemins utilisent la même machine une fois la traduction achevée.

### Exécution en mémoire en µs, préparation comprise sur le premier lot

| Calcul | siac premier | Go premier | siac suivants | Go suivants | Go direct |
| --- | ---: | ---: | ---: | ---: | ---: |
| Emballage | 146,5415 | 28,7915 | 16,4170 | 15,9585 | 55,5625 |
| Médianes | 41,0835 | 50,0420 | 15,7500 | 15,9580 | 352,3750 |

Go optimisé et SiAlors peuvent préparer une table de calcul. Go direct recalcule chaque donnée. Pour l’emballage, le coût initial de SiAlors est particulièrement élevé et Go optimisé conserve une petite avance sur les lots suivants.

## 4. Deux politiques sur 10 000 dossiers

Chaque solution prend les mêmes décisions sur les mêmes entrées. Les sorties sont contrôlées séparément. Quatre passages alternés de 25 mesures par cas, par moteur et par budget de processeurs logiques donnent 9 600 durées. Le réglage GOMAXPROCS est commun. Il ne réserve pas de cœurs physiques.

### Victoires face à Go spécialisé sur trois campagnes distinctes

| Processeurs | RC8 P50 | RC8 P95 | Pilote P50 | Pilote P95 | Aperçu P50 | Aperçu P95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 12/16 | 10/16 | 12/16 | 13/16 | 15/16 | 15/16 |
| 2 | 13/16 | 13/16 | 12/16 | 12/16 | 15/16 | 14/16 |
| 4 | 15/16 | 12/16 | 13/16 | 11/16 | 16/16 | 11/16 |

La RC8 publiée et le premier essai de développement ont été mesurés à d’autres moments. Depuis le pilote, le moteur traite plus directement les règles sans calcul local et certaines branches finales. L’écart entre deux campagnes mêle l’effet du changement et celui de la machine.

Les accusés de réception du support restent plus lents à un et deux processeurs. À quatre, l’écart médian est inférieur à 1 % et cinq P95 sur seize donnent encore l’avantage à Go. La dernière colonne indique combien des quatre passages ont donné une meilleure médiane à SiAlors.

### 4 processeurs logiques · ms par lot

| Situation | P50 SiAlors | P50 Go | Écart / Go | P95 SiAlors | P95 Go | Passages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,10927 | 0,11004 | -0,70 % | 0,11854 | 0,11317 | 3/4 |
| Support · quatre réponses | 0,11533 | 0,13502 | -14,58 % | 0,11933 | 0,14596 | 4/4 |
| Stock après commande | 0,12787 | 0,13729 | -6,86 % | 0,17854 | 0,14292 | 4/4 |
| Brouillons et pièces jointes | 0,10650 | 0,11910 | -10,58 % | 0,12987 | 0,12458 | 4/4 |
| Cadences de production | 0,13506 | 0,13962 | -3,27 % | 0,14071 | 0,18267 | 4/4 |
| Échéances de contrats | 0,13379 | 0,16400 | -18,42 % | 0,13725 | 0,20817 | 4/4 |
| Exports à relire | 0,12525 | 0,13029 | -3,87 % | 0,13833 | 0,13271 | 4/4 |
| Contrôle de fabrication | 0,12929 | 0,13750 | -5,97 % | 0,15983 | 0,14121 | 4/4 |
| Durée des prêts | 0,17554 | 0,37225 | -52,84 % | 0,23817 | 0,53371 | 4/4 |
| Calendrier de maintenance | 0,25377 | 0,47346 | -46,40 % | 0,27487 | 0,48833 | 4/4 |
| Commandes de matériel | 0,12948 | 0,14140 | -8,43 % | 0,13208 | 0,14458 | 4/4 |
| Classement local de messages | 0,54931 | 0,61858 | -11,20 % | 0,57850 | 0,79283 | 4/4 |
| Agent de réclamation | 0,26446 | 0,40729 | -35,07 % | 0,26675 | 0,55829 | 4/4 |
| Préparation des cartons | 0,12456 | 0,13794 | -9,70 % | 0,12825 | 0,14188 | 4/4 |
| Messages tous distincts | 0,80529 | 1,00675 | -20,01 % | 0,85958 | 1,24687 | 4/4 |
| Relais entre deux agents | 0,41158 | 1,10029 | -62,59 % | 0,43458 | 1,47946 | 4/4 |

### 2 processeurs logiques · ms par lot

| Situation | P50 SiAlors | P50 Go | Écart / Go | P95 SiAlors | P95 Go | Passages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,17087 | 0,16523 | +3,42 % | 0,18279 | 0,17125 | 0/4 |
| Support · quatre réponses | 0,18169 | 0,21227 | -14,41 % | 0,18983 | 0,22054 | 4/4 |
| Stock après commande | 0,20496 | 0,21919 | -6,49 % | 0,21367 | 0,22542 | 4/4 |
| Brouillons et pièces jointes | 0,16252 | 0,18358 | -11,47 % | 0,16887 | 0,18896 | 4/4 |
| Cadences de production | 0,21775 | 0,22331 | -2,49 % | 0,23133 | 0,22900 | 4/4 |
| Échéances de contrats | 0,21437 | 0,27167 | -21,09 % | 0,22133 | 0,28421 | 4/4 |
| Exports à relire | 0,19748 | 0,20613 | -4,19 % | 0,20350 | 0,21333 | 4/4 |
| Contrôle de fabrication | 0,20515 | 0,21881 | -6,25 % | 0,21025 | 0,22496 | 4/4 |
| Durée des prêts | 0,29677 | 0,67390 | -55,96 % | 0,30496 | 0,69588 | 4/4 |
| Calendrier de maintenance | 0,44917 | 0,87352 | -48,58 % | 0,46017 | 0,88704 | 4/4 |
| Commandes de matériel | 0,20619 | 0,22683 | -9,10 % | 0,21471 | 0,23212 | 4/4 |
| Classement local de messages | 1,02127 | 1,16671 | -12,47 % | 1,05296 | 1,39371 | 4/4 |
| Agent de réclamation | 0,46971 | 0,74590 | -37,03 % | 0,48862 | 0,91175 | 4/4 |
| Préparation des cartons | 0,19660 | 0,22058 | -10,87 % | 0,20617 | 0,22621 | 4/4 |
| Messages tous distincts | 1,52692 | 1,94392 | -21,45 % | 1,55125 | 2,35175 | 4/4 |
| Relais entre deux agents | 0,75727 | 2,08581 | -63,69 % | 0,78146 | 2,46629 | 4/4 |

### 1 processeur logique · ms par lot

| Situation | P50 SiAlors | P50 Go | Écart / Go | P95 SiAlors | P95 Go | Passages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,31015 | 0,29027 | +6,85 % | 0,32179 | 0,29604 | 0/4 |
| Support · quatre réponses | 0,31875 | 0,38177 | -16,51 % | 0,33229 | 0,39675 | 4/4 |
| Stock après commande | 0,36440 | 0,39158 | -6,94 % | 0,38129 | 0,40387 | 4/4 |
| Brouillons et pièces jointes | 0,28485 | 0,32723 | -12,95 % | 0,29000 | 0,34587 | 4/4 |
| Cadences de production | 0,39233 | 0,40056 | -2,05 % | 0,41400 | 0,41583 | 4/4 |
| Échéances de contrats | 0,38490 | 0,49917 | -22,89 % | 0,40279 | 0,51171 | 4/4 |
| Exports à relire | 0,35131 | 0,37200 | -5,56 % | 0,36200 | 0,38100 | 4/4 |
| Contrôle de fabrication | 0,36790 | 0,39160 | -6,05 % | 0,37308 | 0,39650 | 4/4 |
| Durée des prêts | 0,54500 | 1,27921 | -57,40 % | 0,57767 | 1,32767 | 4/4 |
| Calendrier de maintenance | 0,85600 | 1,66921 | -48,72 % | 0,87567 | 1,74771 | 4/4 |
| Commandes de matériel | 0,36575 | 0,40763 | -10,27 % | 0,37442 | 0,41596 | 4/4 |
| Classement local de messages | 1,96856 | 2,23150 | -11,78 % | 2,01608 | 2,71171 | 4/4 |
| Agent de réclamation | 0,89448 | 1,43121 | -37,50 % | 0,92992 | 1,80412 | 4/4 |
| Préparation des cartons | 0,34696 | 0,39513 | -12,19 % | 0,35879 | 0,43017 | 4/4 |
| Messages tous distincts | 2,95821 | 3,87235 | -23,61 % | 3,01883 | 4,25662 | 4/4 |
| Relais entre deux agents | 1,44877 | 4,13952 | -65,00 % | 1,49633 | 4,59804 | 4/4 |

## 5. Du texte aux résultats numériques

Chaque fichier contient 10 000 entiers. La lecture, le calcul et la production des réponses ont lieu en mémoire après préparation du programme. Le chronomètre exclut le disque et la comparaison des sorties. Sur la longue série, chaque chemin traite 1 200 fichiers par exercice, soit 168 millions de valeurs. Les trois chemins passent dans les six ordres possibles.

### Durée par fichier en µs, 1 200 fichiers par ligne

| Calcul | P50 RC8 | P50 SiAlors | P50 Go | Écart / RC8 | P99 SiAlors | P99 Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Capteurs | 100,5000 | 100,5625 | 190,5000 | +0,06 % | 126,334 | 233,334 |
| Commandes | 193,3545 | 193,0000 | 310,1660 | -0,18 % | 226,375 | 502,334 |
| Chaîne du froid | 76,6660 | 76,6250 | 182,2080 | -0,05 % | 86,833 | 293,167 |
| Expéditions | 205,2910 | 206,0210 | 311,2500 | +0,36 % | 282,500 | 507,209 |
| Retards | 103,8330 | 104,7500 | 197,5000 | +0,88 % | 150,792 | 256,167 |
| Énergie | 229,0415 | 227,1875 | 322,0000 | -0,81 % | 278,833 | 502,417 |
| File d’attente | 83,1250 | 83,3750 | 184,9795 | +0,30 % | 108,292 | 225,875 |
| Stock | 171,7500 | 172,3340 | 262,5000 | +0,34 % | 222,208 | 404,750 |
| Postes | 100,4580 | 101,2080 | 191,3335 | +0,75 % | 135,917 | 234,542 |
| Colis en attente | 169,4170 | 168,6045 | 260,6250 | -0,48 % | 194,500 | 392,500 |
| Cartons | 150,3330 | 153,0420 | 253,4170 | +1,80 % | 178,750 | 280,792 |
| Thermostat | 129,6250 | 129,8750 | 197,9380 | +0,19 % | 185,167 | 347,750 |
| Palettes de 24 | 712,6875 | 120,2500 | 270,6250 | -83,13 % | 157,458 | 305,125 |
| Jours restants | 117,7295 | 118,1250 | 176,2295 | +0,34 % | 179,083 | 299,667 |

Sur les palettes, le compilateur exploite un quotient entier par une constante. Avec 47 articles il compte une palette pleine, avec 48 il en compte deux. Le calcul des jours restants concerne une garantie de 30 jours. Le service de retour et ses accès à la base sont testés séparément.

### Autre série avec quatre langages, médiane en µs sur 40 fichiers par ligne

| Calcul | SiAlors | Go optimisé | Go direct | JavaScript | Python |
| --- | ---: | ---: | ---: | ---: | ---: |
| Capteurs | 100,604 | 189,854 | 584,938 | 4 707,354 | 6 255,230 |
| Commandes | 191,917 | 307,250 | 408,292 | 803,562 | 1 997,917 |
| Chaîne du froid | 76,105 | 179,145 | 210,270 | 721,520 | 1 144,812 |
| Expéditions | 205,042 | 310,292 | 420,417 | 867,292 | 1 754,812 |
| Retards | 103,042 | 195,104 | 222,125 | 916,146 | 1 229,958 |
| Énergie | 226,000 | 322,166 | 431,166 | 972,312 | 1 920,479 |
| File d’attente | 82,937 | 183,271 | 210,354 | 754,312 | 802,063 |
| Stock | 170,667 | 265,354 | 267,375 | 741,417 | 1 333,333 |
| Postes | 99,334 | 188,229 | 215,083 | 734,583 | 877,000 |
| Colis en attente | 173,958 | 263,916 | 306,646 | 834,000 | 1 228,417 |
| Cartons | 150,312 | 253,396 | 291,125 | 665,729 | 1 229,229 |
| Thermostat | 129,667 | 197,021 | 236,312 | 745,980 | 1 419,063 |
| Palettes de 24 | 114,562 | 270,812 | 387,188 | 765,000 | 1 162,188 |
| Jours restants | 116,291 | 172,667 | 195,105 | 747,896 | 1 143,458 |

Le second corpus emploie une autre graine. Les témoins JavaScript et Python sont des implémentations directes. Ces chiffres renseignent sur ces programmes précis. Des bibliothèques spécialisées peuvent changer l’ordre.

## 6. Enregistrer un message dans SQLite

Les 100 connexions sont ouvertes avant le départ. En continu, elles travaillent toutes en parallèle. En rafales, le nombre de clients actifs passe de 1 à 8, 32, 100 puis redescend à 8 et à 1. Chaque passage traite 10 000 demandes. Les 1 080 000 enregistrements ont été contrôlés, sans conflit. Go conserve la clé et le message. SiAlors conserve aussi l’état et le résultat.

### Débits et délais médians par passage

| Essai | Passages | Reçus/s | P50 ms | P95 ms | P99 ms | Pire P99 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Continu · RC8 | 24 | 124 116,0 | 0,714 | 1,376 | 1,834 | 19,639 |
| Continu · SiAlors | 24 | 124 275,5 | 0,711 | 1,383 | 1,739 | 6,247 |
| Continu · Go optimisé | 24 | 125 411,5 | 0,700 | 1,392 | 1,755 | 5,954 |
| Rafales · RC8 | 12 | 101 640,0 | 0,641 | 0,988 | 1,418 | 7,801 |
| Rafales · SiAlors | 12 | 101 177,5 | 0,641 | 0,983 | 1,211 | 7,141 |
| Rafales · Go optimisé | 12 | 105 089,5 | 0,608 | 0,993 | 1,624 | 4,821 |

Un débit supérieur est préférable. Pour les délais, une valeur basse est préférable. Chaque colonne P99 donne la médiane des P99 de chaque passage. La dernière donne le plus élevé de ces P99. Go gagne en débit dans les deux scénarios. SiAlors obtient un P99 médian inférieur. En continu, la différence de P99 est trop faible pour garantir cet ordre sur un autre essai.

## 7. Prévoir la prochaine période

Le moteur reçoit les 23 premiers relevés de chaque série. La valeur du 24ᵉ reste cachée jusqu’à la comparaison. Il évalue plusieurs méthodes sur les six derniers points connus puis prévoit le suivant. Une rupture soupçonnée peut déclencher une relecture. Les deux lecteurs ont fourni les mêmes réponses sur 3 000 séries fictives.

### Erreur absolue moyenne en unités, 500 séries par famille

| Historique | Dernier relevé | Médiane sur 12 | ia.tendance | À relire |
| --- | ---: | ---: | ---: | ---: |
| Hausse | 4,424 | 27,538 | 1,578 | 0 |
| Stationnaire | 4,088 | 3,368 | 3,388 | 0 |
| Pointes isolées | 54,672 | 32,090 | 34,924 | 255 |
| Cycle | 19,810 | 13,250 | 0,820 | 0 |
| Rupture | 2,326 | 96,004 | 37,562 | 423 |
| Baisse | 5,084 | 28,120 | 2,968 | 1 |
| Ensemble | 15,067 | 33,395 | 13,540 | 679 |

Plus l’erreur est petite, mieux c’est. La nouvelle méthode gagne sur les hausses, les baisses et les cycles. Le dernier relevé gagne nettement lors des ruptures. La médiane reste préférable sur les pointes isolées et sur les séries stationnaires. Les 679 prévisions marquées à relire entrent toutes dans le calcul. Le résultat moyen dépend du poids de chaque famille.

Deux essais exploratoires ont orienté la conception. La série finale utilise d’autres données générées avec la même logique. La généralisation à de vraies données métier reste à tester. ia.arbitrer maintient le refus ou la demande de relecture face à une classe inconnue, une ambiguïté, une autorisation absente ou un score insuffisant. Aucun modèle externe n’est requis.

## 8. Ce qui a été vérifié

### Portée des essais locaux

| Contrôle | Résultat | Limite |
| --- | --- | --- |
| Deux voies de compilation | 44 programmes et 51 règles ou workflows comparés. 101 résultats JSON identiques, 123 lignes en simulation. | Une partie de la machine d’exécution est commune. |
| Reconstruction | Trois générations identiques sur Mac arm64 et dans chaque invité Linux arm64 et amd64. | Les machines virtuelles utilisent le même ordinateur. |
| Service | SQLite et PostgreSQL 16.16, tests Dernier et ApplicationV2, 3 passages sous -race par lecteur. Règle verrouillée, service autonome, refus après révocation, reprise unique et précision au millionième vérifiés. | Les essais de débit concernent SQLite sur un Mac. |
| Vérifications | 1 240 293 exécutions sur six tests à entrées générées. Détection des courses, analyse des dépendances Go et npm sans alerte relevée. | Les contrôles automatiques et les répétitions ne constituent pas un audit indépendant. |
| Retour à la RC8 | Installation interrompue, état SiAlors 1.0.1-rc.8, reprise unique, restauration SQLite et retour vérifiés. | Sur copie temporaire. La restauration ne transfère pas les écritures ultérieures. |
| Site et formation | 55 pages sur cinq configurations. Atelier WebAssembly essayé sur serveur local et hors ligne. | Le site public conserve la RC8. Les binaires Mac portent une signature locale sans notarisation Apple. |

Les résultats et les empreintes sont dans docs/mesures, dans les fichiers terminés par -v2.json. Le dossier pilote-2 garde les explorations. La procédure de migration a été complétée après les mesures. Les essais chronométrés ne couvrent pas la migration.

Dans le dossier extrait, consultez projets/services/retours/README.md pour l’exercice. La commande « python3 -B scripts/preuves-v2.py » recalcule les statistiques et vérifie les sorties attendues. Le protocole de chronométrage figure dans banc/README.md et les critères de sortie dans docs/architecture-2.0.md.

Je propose de réduire le temps de préparation du premier lot d’emballage et les cinq P95 encore en retrait à quatre processeurs. Pour le stockage, il faudrait reproduire les essais sur un autre disque. Pour la prévision, la prochaine étape est de vérifier la détection des ruptures sur des historiques autorisés.
