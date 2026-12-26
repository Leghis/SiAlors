# SiAlors 1.0.1-rc.8 · Bilan du 22 décembre 2026

**Recommandation.** Utiliser `siac` pour les pilotes isolés et garder `sialors` comme témoin, outil de débogage et solution de repli. Sur le Mac testé, les trois petites compilations complètes et les trois lots multicœurs visés passent devant leurs témoins Go en médiane. La régularité des écritures reste à améliorer. Une seule machine et des charges synthétiques ne suffisent pas pour généraliser ces résultats à la production.

[Mesures interactives](https://sialors.ayinamaerik.workers.dev/performances) · [Nouveau parcours](https://sialors.ayinamaerik.workers.dev/debuter) · [Installation](https://sialors.ayinamaerik.workers.dev/installer) · [Guide](https://sialors.ayinamaerik.workers.dev/guide)

| Question | Résultat RC8 | Limite à retenir |
|---|---|---|
| Le compilateur SiAlors gagne-t-il sur un fichier entier ? | 9 médianes sur 9, contre 6 sur 9 pour la RC7 réévaluée | 7 P95 sur 9. Les petites règles allouent encore davantage. |
| Que se passe-t-il sur des fichiers différents ? | 3 familles sur 3 en médiane, y compris sans document ouvert | 1 P95 sur 3 sur les variantes courtes complètes. |
| Le calcul des cartons passe-t-il devant Go ? | 0,1233 ms contre 0,1382 ms pour 10 000 dossiers à quatre processeurs logiques | Au P95, 0,1542 ms contre 0,1436 ms. |
| Le moteur gagne-t-il partout ? | 15 des 16 médianes à quatre, 12 des 16 à un | Les accusés de réception du support restent derrière aux trois budgets. |
| Les nouveaux flux confirment-ils les gains ? | 12 médianes, 12 P95 et 12 P99 sur 12 | Fichiers en mémoire après préparation du programme. |
| Les messages sont-ils enregistrés plus régulièrement ? | P99 médian en continu de 1,736 ms contre 1,780 pour la RC7 et 1,801 pour Go | L’intervalle central s’élargit. Une deuxième campagne et les rafales favorisent Go. |

**Trois références Go différentes.** Pour la compilation, les deux lecteurs reçoivent le même texte SiAlors et produisent un programme lié, contrôlé et prêt à exécuter. La commande `go build` n’intervient pas dans le chronomètre. Pour le calcul, un programme Go spécialisé résout chaque problème. Pour la file, le serveur Go optimisé insère plusieurs lignes par requête. Il garde la clé et le contenu. SiAlors conserve aussi le résultat et l’état de la tâche. Les deux exécutables SiAlors partagent une machine, des pilotes et des vérifications écrits en Go.

Le P50 est la médiane. Au P95, 95 % des mesures sont au plus à ce niveau. Le P99 met en évidence les réponses les plus lentes. Pour une durée, une valeur plus basse est préférable. Pour un débit, c’est l’inverse. Les écarts sont calculés avant arrondi. Aucune significativité statistique n’est revendiquée pour les classements serrés.

## 1. Compilation complète

Mac Apple M3, macOS 26.6.2, Go 1.27.5. Les versions A (RC7, révision `16cb361`) et B (RC8) passent dans l’ordre ABBA puis BAAB. Chaque série comporte cinq échauffements puis 40 paires alternées, soit 160 observations par lecteur et par version pour chaque fichier. Un processeur logique, nettoyage de la mémoire avant mesure, fichiers en mémoire. Aucune réutilisation du document dans ce tableau. Les contrôles des types et des permissions sont inclus.

| Fichier · µs | RC7 | RC8 | Écart RC8 / RC7 | Lecteur Go | Écart RC8 / Go | P95 RC8 | P95 Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Préparation des cartons | 9,9580 | 8,4375 | -15,27 % | 8,9790 | -6,03 % | 15,667 | 17,459 |
| Tri des messages | 10,0830 | 8,9795 | -10,94 % | 9,6250 | -6,71 % | 14,250 | 14,833 |
| Relais entre agents | 14,3330 | 13,4795 | -5,95 % | 13,6250 | -1,07 % | 27,583 | 22,000 |
| Remises | 12,2920 | 12,5840 | +2,38 % | 14,0000 | -10,11 % | 26,875 | 24,500 |
| Anomalies | 13,0835 | 13,3125 | +1,75 % | 15,6460 | -14,91 % | 19,792 | 25,125 |
| Prévision stable | 16,1245 | 15,8960 | -1,42 % | 17,2080 | -7,62 % | 22,042 | 23,750 |
| Boutique | 45,2090 | 44,7910 | -0,92 % | 53,2500 | -15,89 % | 68,666 | 77,417 |
| Achats | 160,5205 | 160,4585 | -0,04 % | 203,5830 | -21,18 % | 217,167 | 246,917 |
| Compilateur | 554,3335 | 552,9580 | -0,25 % | 1 284,4165 | -56,95 % | 614,833 | 1 423,583 |

Le gain des trois premières lignes vient de la traduction directe d’expressions courantes et d’une liaison plus courte. Le document est toujours relu. Remises et anomalies ralentissent face à la RC7. Le relais et les remises perdent au P95 contre Go. Les trois petits fichiers allouent respectivement 5 480, 6 352 et 10 432 octets avec SIA2, contre 3 768, 4 320 et 7 376 avec le lecteur Go. Le volume alloué ne donne pas le pic de mémoire résidente.

Quand on sépare les quatre séries de 40 mesures de la RC8, les trois petites compilations gagnent chacune quatre fois sur quatre en médiane. La marge du relais descend jusqu’à 0,3 % sur une série. Les valeurs des quatre répétitions sont dans `docs/mesures/repetitions.json`.

### Quand le fichier change

Chaque famille comporte 40 entrées distinctes après quatre échauffements. La série « Entier » repart du texte. « Ouvert » conserve les lignes non modifiées dans SIA2, tandis que le témoin Go relit le fichier. « Fonctions » change les données, les noms et les calculs. Les exemples ou prix produits sont vérifiés en dehors de la mesure.

| Série · µs | Médiane SIA2 | Médiane Go | P95 SIA2 | P95 Go |
| --- | ---: | ---: | ---: | ---: |
| Entier · Préparation des cartons | 9,042 | 9,312 | 18,417 | 15,292 |
| Entier · Tri des messages | 10,000 | 10,666 | 15,167 | 13,333 |
| Entier · Relais entre agents | 13,541 | 13,916 | 16,166 | 17,458 |
| Ouvert · Préparation des cartons | 7,895 | 9,500 | 13,458 | 17,791 |
| Ouvert · Tri des messages | 9,292 | 10,875 | 13,000 | 13,875 |
| Ouvert · Relais entre agents | 11,187 | 13,708 | 14,917 | 18,208 |
| Fonctions · 1 | 8,500 | 9,104 | 14,542 | 16,709 |
| Fonctions · 16 | 54,562 | 70,562 | 61,000 | 86,792 |
| Fonctions · 128 | 393,479 | 937,625 | 426,125 | 1 008,458 |

### De la commande au fichier exécutable

Les deux versions utilisent `siac`. Lancement, tests, lecture, compilation, écriture et signature locale sont inclus. Sur 396 commandes, on retient 60 durées par version et projet après les échauffements. Le lecteur historique ne fournit pas de commande de livraison équivalente.

| Exécutable · ms | RC7 | RC8 | Écart | P95 RC7 | P95 RC8 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Préparation des cartons | 37,415 | 36,978 | -1,17 % | 50,387 | 46,356 |
| Achats | 36,605 | 36,647 | +0,12 % | 46,984 | 41,803 |
| Compilateur | 37,320 | 37,358 | +0,10 % | 56,886 | 52,782 |

Le coût d’une petite traduction pèse peu dans une commande d’environ 37 ms. Les deux médianes du service d’achat et de la reconstruction augmentent très légèrement, même si les trois P95 diminuent.

### Une fois le programme traduit

Les six mêmes programmes exécutent les instructions de chacun des deux lecteurs sur la machine commune. Le lecteur historique obtient cinq médianes inférieures sur six. Ces écarts ne démontrent pas une différence de qualité de la machine.

| Exécution · µs | Issue de SIA2 | Issue du lecteur Go | Écart |
| --- | ---: | ---: | ---: |
| Préparation des cartons | 271,646 | 271,375 | +0,10 % |
| Tri des messages | 1 784,396 | 1 780,062 | +0,24 % |
| Relais entre agents | 1 406,125 | 1 403,104 | +0,22 % |
| Remises | 2,375 | 2,334 | +1,76 % |
| Anomalies | 14,292 | 14,167 | +0,88 % |
| Prévision stable | 98,292 | 99,063 | -0,78 % |

Attention au coût du premier lot. Sur deux programmes en mémoire, le témoin Go optimisé peut préparer une table, tout comme SiAlors. La différence entre le premier lot et les suivants donne une indication du coût de préparation. Go direct recalcule chaque donnée.

| Programme · µs | SIA2 premier | Go optimisé premier | SIA2 suivants | Go optimisé suivants | Go direct |
| --- | ---: | ---: | ---: | ---: | ---: |
| Emballage | 143,875 | 28,771 | 15,584 | 16,041 | 54,542 |
| Médianes | 40,708 | 49,666 | 15,166 | 15,729 | 346,416 |

## 2. Traitement de 10 000 dossiers

Cent mesures par moteur et situation sur chaque budget de processeurs logiques. Les deux politiques sont appliquées et les résultats sont vérifiés hors chronomètre. Chaque colonne de victoires compte les durées strictement inférieures à celles du programme Go optimisé. Les scores de la RC7 proviennent de sa campagne publiée, menée à un autre moment. Il s’agit d’une tendance, à distinguer de l’alternance des compilateurs.

| Processeurs logiques | RC7 médianes | RC8 médianes | RC8 P95 | Médianes en faveur de Go en RC8 |
| --- | ---: | ---: | ---: | ---: |
| 1 | 13/16 | 12/16 | 10/16 | Support · accusés automatiques, Stock après commande, Cadences de production, Contrôle de fabrication |
| 2 | 14/16 | 13/16 | 13/16 | Support · accusés automatiques, Cadences de production, Contrôle de fabrication |
| 4 | 13/16 | 15/16 | 12/16 | Support · accusés automatiques |

| Médiane · ms | SiAlors 1 | Go 1 | SiAlors 2 | Go 2 | SiAlors 4 | Go 4 | Écart à 4 | P95 SiAlors 4 | P95 Go 4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,3105 | 0,3001 | 0,1685 | 0,1672 | 0,1414 | 0,1363 | +3,71 % | 0,1968 | 0,1664 |
| Support · quatre réponses | 0,3295 | 0,3978 | 0,1833 | 0,2128 | 0,1322 | 0,1790 | -26,16 % | 0,2025 | 0,3801 |
| Stock après commande | 0,4134 | 0,4097 | 0,2195 | 0,2215 | 0,1917 | 0,1965 | -2,45 % | 0,2219 | 0,2378 |
| Brouillons et pièces jointes | 0,3351 | 0,3365 | 0,1847 | 0,1849 | 0,1141 | 0,1183 | -3,54 % | 0,1559 | 0,1586 |
| Cadences de production | 0,4413 | 0,4223 | 0,2371 | 0,2236 | 0,1984 | 0,2041 | -2,81 % | 0,2346 | 0,2370 |
| Échéances de contrats | 0,3816 | 0,5010 | 0,2116 | 0,2736 | 0,1323 | 0,1648 | -19,72 % | 0,1876 | 0,1760 |
| Exports à relire | 0,3459 | 0,3711 | 0,1929 | 0,2076 | 0,1242 | 0,1314 | -5,50 % | 0,1765 | 0,1615 |
| Contrôle de fabrication | 0,4063 | 0,3962 | 0,2242 | 0,2212 | 0,1368 | 0,1377 | -0,62 % | 0,1423 | 0,1882 |
| Durée des prêts | 0,5541 | 1,3021 | 0,2979 | 0,6873 | 0,1757 | 0,3734 | -52,94 % | 0,2488 | 0,4768 |
| Calendrier de maintenance | 0,8544 | 1,6780 | 0,4550 | 0,8936 | 0,2544 | 0,4734 | -46,27 % | 0,3359 | 0,5551 |
| Commandes de matériel | 0,3903 | 0,4158 | 0,2203 | 0,2273 | 0,1353 | 0,1419 | -4,64 % | 0,1685 | 0,1701 |
| Classement local de messages | 2,0051 | 2,3113 | 1,0325 | 1,1784 | 0,6078 | 0,7370 | -17,53 % | 0,7636 | 0,9849 |
| Agent de réclamation | 0,9039 | 1,4560 | 0,4807 | 0,7632 | 0,2672 | 0,4117 | -35,11 % | 0,3517 | 0,5625 |
| Préparation des cartons | 0,3403 | 0,3995 | 0,1941 | 0,2212 | 0,1233 | 0,1382 | -10,76 % | 0,1542 | 0,1436 |
| Messages tous distincts | 3,0310 | 3,9989 | 1,5301 | 1,9931 | 0,8090 | 1,0999 | -26,45 % | 0,9653 | 1,3636 |
| Relais entre deux agents | 1,4649 | 4,3289 | 0,7654 | 2,1903 | 0,4142 | 1,1692 | -64,58 % | 0,5386 | 1,6947 |

Les trois retards ciblés à quatre processeurs sont comblés en médiane. Sur le contrôle de fabrication, moins d’une microseconde sépare les deux résultats. Au P95, Go reste devant sur le support automatique, les échéances, les exports et la préparation des cartons. Le gain de vitesse du classement local ne mesure aucune progression de sa précision.

### Le classement se répète-t-il ?

Chaque passage de 25 mesures change le départ des participants. Voici le nombre de passages où la médiane de SiAlors est strictement inférieure à celle de Go. Exiger quatre victoires sur quatre donne un deuxième critère, plus strict que la médiane des 100 observations. Ce contrôle décrit les répétitions sur le même Mac.

| Passages gagnés | 1 processeur | 2 processeurs | 4 processeurs |
| --- | ---: | ---: | ---: |
| Support · accusés automatiques | 0/4 | 1/4 | 2/4 |
| Support · quatre réponses | 4/4 | 4/4 | 4/4 |
| Stock après commande | 1/4 | 3/4 | 2/4 |
| Brouillons et pièces jointes | 2/4 | 2/4 | 3/4 |
| Cadences de production | 0/4 | 0/4 | 3/4 |
| Échéances de contrats | 3/4 | 4/4 | 4/4 |
| Exports à relire | 4/4 | 4/4 | 4/4 |
| Contrôle de fabrication | 1/4 | 0/4 | 2/4 |
| Durée des prêts | 4/4 | 4/4 | 4/4 |
| Calendrier de maintenance | 4/4 | 4/4 | 4/4 |
| Commandes de matériel | 4/4 | 4/4 | 4/4 |
| Classement local de messages | 4/4 | 4/4 | 4/4 |
| Agent de réclamation | 4/4 | 4/4 | 4/4 |
| Préparation des cartons | 4/4 | 4/4 | 4/4 |
| Messages tous distincts | 4/4 | 4/4 | 4/4 |
| Relais entre deux agents | 4/4 | 4/4 | 4/4 |
| Quatre victoires sur quatre | 10/16 | 11/16 | 11/16 |

Le tri et les cartons gagnent les quatre passages pour chaque budget. Le contrôle de fabrication n’en gagne que deux à quatre processeurs. Son avance de 0,62 % sur la médiane globale est fragile.

## 3. Fichiers d’entiers changeants

Deux nouveaux programmes complètent les dix historiques. Le premier donne le reste après remplissage de cartons de douze pièces. Le second calcule l’écart à une plage de température. Chaque moteur reçoit les mêmes entrées, lit le texte, calcule et écrit les 10 000 réponses en mémoire. Les contrôles de résultats sont séparés de la durée. Le disque, le réseau et le démarrage du processus sont exclus.

### Série longue

Les six ordres de passage sont répétés dix fois avec cinq échauffements puis vingt fichiers chronométrés. Les 1 200 valeurs par situation et participant donnent 43 200 durées et 144 millions de réponses attendues. Le P95 et le P99 sont aux rangs 1 140 et 1 188. Les maxima isolés figurent dans le comparatif HTML.

| Fichier · µs | RC7 | RC8 | Go optimisé | Écart RC8 / Go | P95 RC8 | P95 Go | P99 RC8 | P99 Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Capteurs | 101,041 | 100,875 | 190,166 | -46,95 % | 116,208 | 222,791 | 167,625 | 270,625 |
| Commandes | 193,500 | 193,938 | 304,771 | -36,37 % | 210,750 | 411,458 | 234,333 | 421,834 |
| Chaîne du froid | 76,917 | 76,625 | 181,770 | -57,85 % | 89,417 | 211,417 | 143,667 | 246,584 |
| Expéditions | 204,709 | 206,480 | 306,146 | -32,56 % | 245,667 | 406,083 | 304,917 | 428,000 |
| Retards | 104,750 | 103,812 | 195,250 | -46,83 % | 144,167 | 243,584 | 168,625 | 299,291 |
| Énergie | 227,208 | 229,667 | 318,646 | -27,92 % | 270,792 | 423,125 | 296,875 | 458,125 |
| File d’attente | 83,250 | 83,042 | 183,542 | -54,76 % | 90,334 | 218,792 | 151,000 | 262,708 |
| Stock | 172,625 | 172,208 | 254,834 | -32,42 % | 215,625 | 356,334 | 269,208 | 369,500 |
| Postes à ouvrir | 101,500 | 100,917 | 190,500 | -47,03 % | 134,333 | 231,542 | 170,000 | 320,333 |
| Colis à reporter | 170,000 | 170,167 | 256,417 | -33,64 % | 192,584 | 360,584 | 228,000 | 385,083 |
| Reste par douzaine | 493,146 | 151,375 | 244,833 | -38,17 % | 164,500 | 276,042 | 182,708 | 390,708 |
| Thermostat | 129,958 | 129,541 | 190,271 | -31,92 % | 167,042 | 299,583 | 202,125 | 320,666 |

### Comparaison en quatre langages

Autre graine et quarante fichiers par situation. Les 4,8 millions de résultats attendus sont vérifiés intégralement par participant commun. Go direct assure une première référence. Go optimisé accélère aussi la conversion des petits entiers.

| Médiane · µs | SiAlors | Go direct | Go optimisé | JavaScript | Python |
| --- | ---: | ---: | ---: | ---: | ---: |
| Capteurs | 100,812 | 626,417 | 188,583 | 4 800,000 | 6 068,708 |
| Commandes | 193,708 | 399,688 | 300,500 | 807,917 | 1 769,771 |
| Chaîne du froid | 75,479 | 208,000 | 180,688 | 712,687 | 1 059,062 |
| Expéditions | 205,604 | 419,667 | 305,541 | 852,458 | 1 633,708 |
| Retards | 102,645 | 220,417 | 193,750 | 897,167 | 1 106,917 |
| Énergie | 227,833 | 424,479 | 318,083 | 971,792 | 1 839,208 |
| File d’attente | 83,271 | 207,938 | 181,145 | 734,042 | 808,479 |
| Stock | 170,458 | 262,084 | 252,437 | 741,833 | 1 252,875 |
| Postes à ouvrir | 99,042 | 214,792 | 188,083 | 720,312 | 875,396 |
| Colis à reporter | 173,354 | 294,729 | 251,313 | 830,917 | 1 158,688 |
| Reste par douzaine | 148,583 | 286,021 | 243,938 | 662,605 | 1 147,688 |
| Thermostat | 129,625 | 231,125 | 187,792 | 714,854 | 1 363,521 |

Le pilote du calcul de reste prenait 491,208 µs. Après spécialisation d’une fonction pure qui calcule le reste par une constante positive, on mesure 148,583 µs sur le même jeu. Le décompte d’instructions et les refus restent vérifiés. Le pilote initial a été gardé dans `docs/mesures/flux-pilote-rc8.json`.

## 4. Écritures durables et reprise

100 connexions locales, 10 000 demandes par passage. Les serveurs utilisent SQLite en mode WAL, synchronisation FULL. Un dépôt valide n’est confirmé qu’après validation de la transaction. La RC8 réutilise une seule représentation vérifiée du message lorsque c’est possible. Pour la file concernée, le point de contrôle automatique est demandé à 128 pages au lieu de 256.

Les quatre campagnes sont distinctes. Le débit est la médiane des débits et chaque délai est la médiane des centiles calculés passage par passage. Une reprise compte aussi les refus attendus. Les deux dernières colonnes donnent les passages où le résultat SiAlors est meilleur que Go à indice identique.

| Série | RC8/s | Go/s | Écart de débit | P95 RC8 ms | P95 Go ms | P99 RC8 ms | P99 Go ms | Débits gagnés | P99 gagnés |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Continu A · siac | 127 174,0 | 126 689,0 | +0,38 % | 1,414 | 1,433 | 1,736 | 1,801 | 13/24 | 15/24 |
| Continu B · siac | 124 057,0 | 125 083,5 | -0,82 % | 1,431 | 1,448 | 1,770 | 1,738 | 13/24 | 13/24 |
| Six phases · siac | 103 182,5 | 105 409,0 | -2,11 % | 1,060 | 1,051 | 1,367 | 1,339 | 5/12 | 5/12 |
| Reprises · sialors | 196 623,5 | 171 492,5 | +14,65 % | 0,742 | 0,905 | 1,070 | 1,126 | 12/12 | 10/12 |

En continu A, les trois participants sont les deux versions de `siac` et Go. Le deuxième essai oppose les deux lecteurs RC8 au même témoin Go. Le classement s’inverse entre les deux séries. L’écart est inférieur à 1 % en débit dans les deux cas. Avec le lecteur historique, les reprises couvrent 9 000 demandes identiques et 1 000 conflits par passage. La RC7 réévaluée atteint 197 728,5 réponses/s. La RC8 recule légèrement mais conserve son avance sur le témoin.

### La médiane ne suffit pas

Pour les 24 passages de la série continue A, Q1 et Q3 sont les médianes des moitiés basse et haute des P99 triés. La dernière colonne donne le plus haut P99 observé sur un passage entier.

| Série continue A | Reçus/s | Q1 ms | P99 médian ms | Q3 ms | Largeur Q3 − Q1 ms | Pire P99 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RC7 | 126 434,5 | 1,708 | 1,780 | 1,843 | 0,135 | 2,179 |
| RC8 | 127 174,0 | 1,669 | 1,736 | 1,834 | 0,165 | 2,200 |
| Go optimisé | 126 689,0 | 1,763 | 1,801 | 1,863 | 0,100 | 2,034 |

La valeur centrale baisse, mais la bande des 50 % centraux s’élargit et le pire P99 monte légèrement. L’objectif de régularité reste ouvert. Pour lire ces résultats par rotation, regrouper les 24 passages dans leur ordre de mesure par blocs de six. Chaque bloc contient les six ordres de départ possibles. SiAlors obtient un meilleur débit médian et un P99 médian inférieur à Go sur les quatre blocs de la série A, puis sur seulement deux des quatre blocs de la série B.

Le réglage retenu fait suite à deux pilotes distincts, 12 puis 20 passages par variante et par profil. Les données de conception dans `docs/mesures/pilotes-rc8.json` ne sont pas regroupées avec les résultats de la version distribuée.

### Après une pointe de trafic

Les six phases comportent 40, 320, 1 280, 8 000, 320 et 40 demandes. Chaque phase attend toutes les confirmations de la précédente. Sur les phases de seulement 40 demandes, le P99 est le maximum. Les valeurs ci-dessous sont les médianes des douze P99 par phase.

| Phase | P99 RC7 ms | P99 RC8 ms | P99 Go ms |
| --- | ---: | ---: | ---: |
| 1 · 40 demandes | 0,402 | 0,422 | 0,350 |
| 2 · 320 demandes | 0,438 | 0,347 | 0,327 |
| 3 · 1 280 demandes | 0,611 | 0,578 | 0,633 |
| 4 · 8 000 demandes | 1,433 | 1,410 | 1,354 |
| 5 · 320 demandes | 0,394 | 0,366 | 0,193 |
| 6 · 40 demandes | 0,216 | 0,188 | 0,072 |

## 5. Sécurité, indépendance et vérifications

**Périmètre.** La source du compilateur est en SiAlors. Une traduction native générée accélère la grammaire connue. Une variante peut repasser par l’interpréteur. La machine de base et les pilotes sont écrits en Go. Le binaire fourni peut reconstruire son compilateur sans installer les outils Go. Reconstruire cette machine depuis les sources demande la chaîne Go.

- Les formes courtes ne se déclenchent que sur les structures vérifiées. Les plafonds, positions de diagnostic, permissions et coûts restent contrôlés. Les traitements parallèles conservent l’ordre des dossiers et disposent d’un chemin séquentiel pour expliquer les erreurs.
- Les réponses JSON sont typées et bornées. Le lecteur strict refuse les champs inattendus. La projection reste explicite et détecte aussi les doublons dans les champs ignorés. Les paramètres réseau ne peuvent être placés que dans des emplacements prévus par une destination déclarée puis accordée.
- Espace SQLite limité à ses pages actuelles. La tentative échoue, aucune des 125 lignes n’est écrite. Après rétablissement, deux présentations du même lot laissent 125 lignes, chacune livrée une seule fois.
- Arrêt forcé et reprise sous 100 connexions dans les deux chaînes. Après redémarrage, rapprochement des 10 000 clés et contenus, sans doublon observé. Par chaîne, 64 reçus retrouvés, 64 reprises et 64 conflits vérifiés. Une vraie coupure électrique et la panne physique du support restent à vérifier séparément.
- Sur PostgreSQL 16.16 par connexion locale privée et sur SQLite, trois essais par chaîne du dernier article disponible. Une réservation réussie, un refus et un événement. Le compte propriétaire et la reprise sont vérifiés.

**Reconstruction et compatibilité.** Trois générations identiques sur le Mac, puis dans chacun des deux invités Linux arm64 et amd64 isolés. Les empreintes diffèrent suivant la plateforme. L’empreinte SHA-256 de `siac` sur Mac est `8049a48e9ae3c59616faa3e8efd05b16a7ac6b81bafb4ef346e7c60293a6d08a`. Les deux lecteurs ont été confrontés sur 39 programmes ou services et 51 décisions ou workflows. 9 états d’origine ont servi aux essais de migration interrompue, reprise et retour, depuis la 0.9.0 jusqu’à la RC7.

**Tests automatisés.** Analyse statique, tests avec détection de courses et contrôles natifs et WebAssembly. Les sept exécutions de `govulncheck` et `npm audit` n’ont signalé aucune vulnérabilité dans leur périmètre au moment de la mesure. Ces vérifications ne remplacent pas une revue de conception indépendante. Les huit campagnes de génération d’entrées comptent 2 096 220 exécutions, doublons possibles.

| Cible de génération | Exécutions |
| --- | ---: |
| `FuzzColonnes` | 1 162 545 |
| `FuzzJSONType` | 241 125 |
| `FuzzLiaison` | 12 868 |
| `FuzzPetitsDomaines` | 37 593 |
| `FuzzPlanCourt` | 113 810 |
| `FuzzTraductionNative` | 311 673 |
| `FuzzTraduire` | 120 455 |
| `FuzzZonesAffines` | 96 151 |

## 6. Utilité et décisions issues des trois rapports

**Apprendre.** Le cours part de trois lignes et propose 18 étapes, dont quatre exercices sur page blanche, avec variantes. La formation existante conserve ses 24 leçons. Un exercice de frontière doit distinguer 59 minutes d’une heure exacte. Le guide montre aussi une règle et un programme sur un même trajet, puis deux exercices sur les cartons et le thermostat. Les tests rejouent le code dans les deux lecteurs et le navigateur. Observer de vrais débutants sans assistance reste nécessaire pour évaluer la clarté.

**Construire.** Les ajouts comprennent `minimum`, `maximum`, `quotient`, `textes.remplacer`, `textes.decimal`, les messages de vérification, `permissions`, `json.decoder`, `json.projeter`, `json.encoder`, `réseau.interroger` et deux méthodes GET et POST sur une adresse. Le projet `projets/programmes/meteo` couvre les coordonnées et la température. Les deux lecteurs ont obtenu la même sortie en direct pour la ville de démonstration. Deux tests locaux restent disponibles sans connexion.

**Diffuser.** Contrôle local de 54 pages, cinq combinaisons de largeur et thème, clavier, mouvement réduit et affichage mobile. Vérification du site Cloudflare par comparaison des 265 ressources publiques. La référence, le fichier pour les assistants et la grammaire sont servis en UTF-8. Les analyses originales et la distribution Mac restent privées.

**Décision de version.** Cette candidate poursuit la série 1.0. Les ajouts compatibles peuvent être essayés maintenant. La refonte des indices, des types persistants et de l’identité exige une stratégie de compatibilité. Le registre `docs/decisions-rapports-rc8.md` détaille les points adoptés, partiels, différés et écartés. La carte `ARCHITECTURE.md` indique les frontières entre les composants. La grammaire pédagogique est partielle.

## 7. Prochaines décisions

1. **Stabiliser les écritures.** Observer les synchronisations et les points de contrôle sur un autre support, à charge constante et variable. Ne valider un gain que s’il se retrouve dans les deux séries, sur le débit et sur les délais élevés.
2. **Réduire les coûts restants.** Traiter le support automatique aux trois budgets, le P95 des cartons, les allocations des petites règles et le premier lot d’emballage. Conserver les cas perdants et les sorties de référence.
3. **Vérifier une application de bout en bout.** Relier une décision de remboursement à une action autorisée, conserver son explication dans la transaction et tester la révocation puis la restauration. Étendre ensuite les données persistantes et les routes sur cette base.

Avant une diffusion générale restent ouverts le second Mac physique, la signature d’éditeur et la notarisation, l’audit indépendant et le pilote métier. Cette archive porte une signature locale sur ses exécutables. Les deux machines virtuelles ne sont pas deux ordinateurs physiques indépendants.

Pour reproduire ces chiffres, consulter dans l’archive `banc/README.md`, `docs/editions.md` et les échantillons de `docs/mesures`. Le fichier `docs/mesures/distribution-sia2.json` contient les empreintes. Le comparatif HTML associé peut être consulté hors ligne. Les mesures du site et de ce rapport sont des observations sur la plateforme indiquée.
