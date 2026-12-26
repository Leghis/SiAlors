# SiAlors 2.0.0-dev.2 · Bilan du 23 décembre 2026

La dev.2 ajoute les fonctions et structures à plusieurs types. Le temps du premier lot d’emballage est divisé par 4,8 puis 3,6 face à la dev.1. SiAlors devance Go en médiane sur les 16 transformations. Go garde un avantage net pour répartir les colis entre huit quais.

## 1. Ce que vous pouvez essayer

Ouvrez Atelier.html. Un colis pèse 400 g et son emballage 50 g. Si le premier nombre devient un texte entre guillemets, le compilateur vous dit pourquoi l’addition ne peut plus se faire. Les étapes suivantes suivent trois colis et leurs destinations.

Une fonction peut maintenant transformer des colis en numéros. Une autre les regroupe par ville. Un même numéro doit rester unique, une ville peut recevoir plusieurs envois. La boutique trouve 1 000 g pour Lyon et garde séparément les 250 g de Tours. Les exemples et les deux tests du projet sont dans projets/programmes/expedition.

### Opérations disponibles dans cette édition

| Besoin | Comment l’écrire | Contrôle |
| --- | --- | --- |
| Repérer un colis | Etiquette[A, B] associe un code et un contenu de types distincts. | Le compilateur déduit les deux types et contrôle chaque champ. |
| Extraire les numéros | series.appliquer(colis, numero) | Le résultat est une liste de textes, dans l’ordre des colis. |
| Additionner des masses | series.reduire(colis, 0, peser) | Le total reste un entier et la liste vide rend le départ. |
| Trouver un envoi | series.indexer(colis, numero) | Un deuxième numéro identique arrête le traitement. |
| Regrouper par ville | series.regrouper(colis, ville) | Les clés sont entières ou textuelles. Chaque groupe conserve l’ordre des valeurs. |
| Compléter un groupe | ajouter 400 à groupes["Lyon"] | Le premier ajout crée la liste. Les copies existantes restent intactes. |

### Les six chantiers de la 2.0

| Chantier | Disponible dans cet aperçu | À terminer |
| --- | --- | --- |
| Langage | Un à huit paramètres de type, déduction des signatures, clés contrôlées et collections composables. | Étendre les contraintes, les types distincts et le traitement des variantes. |
| Métier | Règle importée, décision explicable et reçu conservé dans la transaction. | Rejouer les décisions après une évolution de politique et valider les accords en équipe. |
| Données | Décimaux au millionième, champs facultatifs, comptage, recherche, intervalles et pages par clé. | Compléter les types temporels, les requêtes combinées et les migrations réversibles. |
| Infrastructure | Paramètre de route, cinq méthodes HTTP, contrat OpenAPI, droits et reprise par compte. | Qualifier les files distribuées, les pannes réseau et les échanges entre hôtes. |
| Intelligence | Prévision locale à une période et orientation vers une personne en cas de doute ou de refus. | Mesurer les ruptures et les décisions complexes sur des historiques réels autorisés. |
| Autonomie | Grammaire en SiAlors, reconstruction du compilateur, application autonome et atelier hors ligne. | Rendre la machine indépendante de Go, approfondir les outils d’édition et éprouver la distribution. |

Les listes, dictionnaires et options acceptent des structures récursives sous certaines conditions. Une branche peut être vide et les paramètres de type restent identiques à chaque niveau. Les schémas JSON récursifs sont refusés. La seule contrainte générique disponible est clé. Les variantes de types et le passage d’une fonction générique sans signature concrète restent à concevoir.

L’application de démonstration est entièrement en SiAlors. Le compilateur siac peut se reconstruire sans installer Go. La machine et ses pilotes comportent encore du Go. La RC8 reste la version publique de référence.

## 2. Où SiAlors devance Go

Une victoire compte une durée strictement plus courte. Le P50 est la médiane. Le P95 est le délai que 95 % des mesures ne dépassent pas. Le P99 fait de même pour 99 %. Un écart négatif sur une durée indique un gain de temps. Les calculs précèdent les arrondis.

### Cas gagnés sur les cas mesurés

| Opération | P50 | P95 | Témoin |
| --- | ---: | ---: | ---: |
| Compilation | 9/9 | 5/9 | Lecteur Go du même texte |
| 1 processeur | 13/16 | 14/16 | Go spécialisé |
| 2 processeurs | 14/16 | 12/16 | Go spécialisé |
| 4 processeurs | 15/16 | 14/16 | Go spécialisé |
| Fichiers | 16/16 | 16/16 | Go optimisé |
| Quais avec numéros | 0/1 | 0/1 | Go optimisé |
| Quais avec fiches | 0/1 | 0/1 | Go optimisé |

Sur les 16 calculs de fichiers, SiAlors gagne aussi au P99 dans 14/16 cas. Par rapport à la dev.1 réévaluée, 4 médianes sont plus lentes. Le gain le plus élevé concerne la masse facturable.

Mesures locales sur macOS 26.6.2 · Apple M3 arm64, go1.27.5, Node.js v22.20.0 et Python 3.14.6. Les données sont synthétiques. Le Mac est partagé avec d’autres tâches. Les essais sur une seule machine ne permettent pas de classer les langages dans leur ensemble.

## 3. Du fichier au programme vérifié

Les deux lecteurs reçoivent la même source SiAlors dans chaque version. La mesure inclut la traduction, les contrôles et la liaison. La fabrication d’un binaire signé et la compilation d’un programme Go sont des opérations distinctes. Quatre séries de 40 mesures par chemin, dans l’ordre ABBA puis BAAB pour les versions A (dev.1) et B (dev.2). Le code source du compilateur évolue entre A et B.

### Compilation complète en µs

| Fichier | P50 dev.1 | P50 siac | P50 Go | Écart / Go | P95 siac | P95 Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Colisage | 10,6670 | 10,0210 | 10,6250 | -5,68 % | 40,209 | 34,834 |
| Tri | 11,7710 | 11,5415 | 12,5625 | -8,13 % | 22,500 | 31,792 |
| Relais | 16,1460 | 16,1455 | 16,5205 | -2,27 % | 38,125 | 35,750 |
| Remises | 15,1250 | 16,7290 | 18,1040 | -7,60 % | 48,917 | 43,083 |
| Anomalies | 15,5625 | 17,3960 | 20,3125 | -14,36 % | 83,959 | 76,958 |
| Stable | 18,2295 | 20,1870 | 23,2915 | -13,33 % | 36,958 | 44,833 |
| Boutique | 53,5415 | 58,2290 | 67,3330 | -13,52 % | 96,125 | 116,958 |
| Achats | 195,1875 | 206,6250 | 252,6465 | -18,22 % | 295,750 | 355,792 |
| Compilateur | 668,9790 | 748,4170 | 1 645,7915 | -54,53 % | 892,042 | 1 909,792 |

### Mémoire allouée pendant la compilation, médiane en octets

| Fichier | siac | Lecteur Go | Écart / Go |
| --- | ---: | ---: | ---: |
| Colisage | 5 480 | 3 768 | +45,44 % |
| Tri | 6 352 | 4 320 | +47,04 % |
| Relais | 10 432 | 7 376 | +41,43 % |
| Remises | 23 312 | 39 536 | -41,04 % |
| Anomalies | 25 336 | 59 672 | -57,54 % |
| Stable | 30 048 | 68 016 | -55,82 % |
| Boutique | 72 792 | 137 072 | -46,90 % |
| Achats | 324 472 | 782 000 | -58,51 % |
| Compilateur | 1 145 168 | 3 109 208 | -63,17 % |

Pour les trois petites règles, siac alloue encore plus de mémoire. Le témoin Go reste utile pour les diagnostics et les comparaisons. Ces deux chemins utilisent la même machine une fois la traduction achevée.

### Exécution en mémoire en µs, préparation comprise sur le premier lot

| Calcul | siac premier | Go premier | siac suivants | Go suivants | Go direct |
| --- | ---: | ---: | ---: | ---: | ---: |
| Emballage | 34,6040 | 34,0625 | 14,2295 | 18,2085 | 63,5005 |
| Médianes | 46,8540 | 57,6670 | 13,7500 | 17,7705 | 405,8125 |

Go optimisé et SiAlors peuvent préparer une table de calcul. Go direct recalcule chaque donnée. La dev.2 peut examiner jusqu’à 64 chemins à la fois et ranger les codes par indice. Seuls des calculs entiers purs et bornés sont admissibles. Aucun fichier ni lot reçu d’un utilisateur n’est conservé.

### Compilation répétée, 160 paires par version et par série

| Campagne | P50 | P95 | Fichiers où le P95 de SiAlors reste derrière ou à égalité |
| --- | ---: | ---: | ---: |
| Série 1 · dev.1 | 9/9 | 5/9 | tri, relais, anomalies, stable |
| Série 1 · dev.2 | 9/9 | 5/9 | colisage, relais, remises, anomalies |
| Série 2 · dev.1 | 7/9 | 4/9 | colisage, relais, remises, anomalies, boutique |
| Série 2 · dev.2 | 6/9 | 5/9 | colisage, tri, relais, achats |

### Emballage en µs, médianes et P95 du premier lot de 10 000 valeurs

| Campagne | P50 siac | P50 Go | P95 siac | P95 Go | Suite siac | Suite Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Série 1 · dev.1 | 165,6460 | 32,7710 | 184,2500 | 39,2500 | 18,8125 | 17,8750 |
| Série 1 · dev.2 | 34,6040 | 34,0625 | 44,5000 | 41,1670 | 14,2295 | 18,2085 |
| Série 2 · dev.1 | 202,4795 | 41,0630 | 354,5840 | 106,3750 | 33,6875 | 22,9375 |
| Série 2 · dev.2 | 56,4790 | 43,4585 | 178,8750 | 130,7500 | 21,3335 | 24,1460 |

La dispersion des essais préliminaires a motivé une seconde campagne complète. Le lancement du processus et la compilation du fichier sont exclus du premier lot. Les deux campagnes sont conservées. Les tableaux détaillés précédents donnent la première.

Dans la première campagne, l’écart de SiAlors face à Go optimisé atteint +1,59 % en médiane au démarrage et +8,10 % au P95. Sur les lots suivants, l’écart médian est de -21,85 %.

Dans la seconde campagne, l’écart de SiAlors face à Go optimisé atteint +29,96 % en médiane au démarrage et +36,81 % au P95. Sur les lots suivants, l’écart médian est de -11,65 %.

## 4. Deux politiques sur 10 000 dossiers

Chaque solution prend les mêmes décisions sur les mêmes entrées. Les sorties sont contrôlées séparément. Quatre passages alternés de 25 mesures par cas, par moteur et par budget de processeurs logiques donnent 9 600 durées. Le réglage GOMAXPROCS est commun. Il ne réserve pas de cœurs physiques.

### Victoires face à Go spécialisé sur trois campagnes distinctes

| Processeurs | RC8 P50 | RC8 P95 | Dev.1 P50 | Dev.1 P95 | Dev.2 P50 | Dev.2 P95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 12/16 | 10/16 | 15/16 | 15/16 | 13/16 | 14/16 |
| 2 | 13/16 | 13/16 | 15/16 | 14/16 | 14/16 | 12/16 |
| 4 | 15/16 | 12/16 | 16/16 | 11/16 | 15/16 | 14/16 |

Chaque édition a été mesurée avec Go au moment de sa propre campagne. Le nombre de victoires est un repère historique. Les essais alternés de compilation et de fichiers permettent une comparaison plus directe des deux versions de développement.

### Deux campagnes sur le même Mac, avec une charge variable

| Campagne | CPU | P50 | P95 | P50 gagnés sur les 4 passages |
| --- | ---: | ---: | ---: | ---: |
| Avant l’affichage optimisé | 1 | 15/16 | 15/16 | 15/16 |
| Avant l’affichage optimisé | 2 | 15/16 | 15/16 | 15/16 |
| Avant l’affichage optimisé | 4 | 16/16 | 12/16 | 15/16 |
| Version livrée | 1 | 13/16 | 14/16 | 8/16 |
| Version livrée | 2 | 14/16 | 12/16 | 13/16 |
| Version livrée | 4 | 15/16 | 14/16 | 8/16 |

Ces séries ont été réalisées à des moments différents. L’optimisation de l’affichage des entiers concerne les programmes qui utilisent afficher. Les décisions sur CSV servent ici à observer la variabilité des mesures. Une variation du nombre de victoires ne permet pas de conclure à un effet de cette modification.

La dernière colonne de chaque tableau ci-dessous indique combien des quatre passages ont donné une meilleure médiane à SiAlors. Pour repérer un résultat sensible aux conditions d’exécution, regarder à la fois le P95 et le nombre de passages favorables.

1 processeur · Go fait au moins aussi bien en médiane sur « Support · accusés automatiques », « Support · quatre réponses », « Stock après commande ». Go fait au moins aussi bien au P95 sur « Support · accusés automatiques », « Préparation des cartons ».

2 processeurs · Go fait au moins aussi bien en médiane sur « Support · accusés automatiques », « Cadences de production ». Go fait au moins aussi bien au P95 sur « Brouillons et pièces jointes », « Cadences de production », « Commandes de matériel », « Préparation des cartons ».

4 processeurs · Go fait au moins aussi bien en médiane sur « Exports à relire ». Go fait au moins aussi bien au P95 sur « Cadences de production », « Exports à relire ».

### 4 processeurs logiques · ms par lot

| Situation | P50 SiAlors | P50 Go | Écart / Go | P95 SiAlors | P95 Go | Passages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,24838 | 0,34562 | -28,14 % | 0,48550 | 0,77733 | 3/4 |
| Support · quatre réponses | 0,29163 | 0,30142 | -3,25 % | 0,51583 | 1,13729 | 3/4 |
| Stock après commande | 0,28802 | 0,33204 | -13,26 % | 0,54046 | 0,69637 | 3/4 |
| Brouillons et pièces jointes | 0,22281 | 0,26987 | -17,44 % | 0,36921 | 0,45783 | 4/4 |
| Cadences de production | 0,26271 | 0,30898 | -14,98 % | 0,50842 | 0,49750 | 3/4 |
| Échéances de contrats | 0,24533 | 0,39244 | -37,48 % | 0,79983 | 0,86200 | 3/4 |
| Exports à relire | 0,25435 | 0,23813 | +6,82 % | 0,53212 | 0,37771 | 2/4 |
| Contrôle de fabrication | 0,24862 | 0,27244 | -8,74 % | 0,45800 | 0,48558 | 3/4 |
| Durée des prêts | 0,44335 | 0,95127 | -53,39 % | 0,85567 | 2,73183 | 4/4 |
| Calendrier de maintenance | 0,53752 | 1,07090 | -49,81 % | 0,93425 | 1,87637 | 4/4 |
| Commandes de matériel | 0,24460 | 0,27873 | -12,24 % | 0,42567 | 0,55029 | 3/4 |
| Classement local de messages | 0,90252 | 1,17362 | -23,10 % | 1,36571 | 2,15425 | 4/4 |
| Agent de réclamation | 0,58658 | 0,86656 | -32,31 % | 1,20287 | 1,37429 | 4/4 |
| Préparation des cartons | 0,18960 | 0,24612 | -22,96 % | 0,23550 | 0,31754 | 4/4 |
| Messages tous distincts | 1,34633 | 1,93233 | -30,33 % | 1,88467 | 3,99842 | 4/4 |
| Relais entre deux agents | 0,71367 | 2,15908 | -66,95 % | 1,00079 | 3,04292 | 4/4 |

### 2 processeurs logiques · ms par lot

| Situation | P50 SiAlors | P50 Go | Écart / Go | P95 SiAlors | P95 Go | Passages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,25148 | 0,24617 | +2,16 % | 0,39967 | 0,49200 | 2/4 |
| Support · quatre réponses | 0,21504 | 0,26510 | -18,88 % | 0,28658 | 0,34287 | 4/4 |
| Stock après commande | 0,24746 | 0,26765 | -7,54 % | 0,29642 | 0,32554 | 4/4 |
| Brouillons et pièces jointes | 0,20231 | 0,22481 | -10,01 % | 0,28300 | 0,26625 | 4/4 |
| Cadences de production | 0,29140 | 0,27760 | +4,97 % | 0,38538 | 0,35296 | 0/4 |
| Échéances de contrats | 0,27342 | 0,35548 | -23,08 % | 0,33087 | 0,46175 | 4/4 |
| Exports à relire | 0,24756 | 0,26169 | -5,40 % | 0,27654 | 0,29971 | 4/4 |
| Contrôle de fabrication | 0,25446 | 0,27740 | -8,27 % | 0,28763 | 0,38767 | 4/4 |
| Durée des prêts | 0,35860 | 0,81662 | -56,09 % | 0,45854 | 1,14700 | 4/4 |
| Calendrier de maintenance | 0,67044 | 1,12815 | -40,57 % | 1,22171 | 1,49583 | 4/4 |
| Commandes de matériel | 0,25746 | 0,28013 | -8,09 % | 0,46667 | 0,31238 | 4/4 |
| Classement local de messages | 1,36181 | 1,66688 | -18,30 % | 1,87050 | 2,33029 | 4/4 |
| Agent de réclamation | 0,62125 | 0,98921 | -37,20 % | 0,74862 | 1,29987 | 4/4 |
| Préparation des cartons | 0,24115 | 0,26994 | -10,67 % | 0,33429 | 0,30612 | 3/4 |
| Messages tous distincts | 1,83629 | 2,61813 | -29,86 % | 2,07496 | 3,37833 | 4/4 |
| Relais entre deux agents | 0,89904 | 2,63531 | -65,88 % | 1,03429 | 3,24000 | 4/4 |

### 1 processeur logique · ms par lot

| Situation | P50 SiAlors | P50 Go | Écart / Go | P95 SiAlors | P95 Go | Passages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,41181 | 0,39104 | +5,31 % | 0,80925 | 0,76262 | 1/4 |
| Support · quatre réponses | 0,57662 | 0,56506 | +2,05 % | 0,83375 | 0,98375 | 2/4 |
| Stock après commande | 0,60998 | 0,54708 | +11,50 % | 1,15529 | 1,42558 | 2/4 |
| Brouillons et pièces jointes | 0,40458 | 0,44565 | -9,21 % | 0,58771 | 0,73137 | 3/4 |
| Cadences de production | 0,50167 | 0,54215 | -7,47 % | 0,72783 | 0,90917 | 3/4 |
| Échéances de contrats | 0,49567 | 0,62688 | -20,93 % | 0,83662 | 1,09571 | 4/4 |
| Exports à relire | 0,46210 | 0,49252 | -6,18 % | 0,66092 | 0,78929 | 3/4 |
| Contrôle de fabrication | 0,48350 | 0,51940 | -6,91 % | 0,68329 | 0,97642 | 3/4 |
| Durée des prêts | 0,76794 | 1,96667 | -60,95 % | 1,46446 | 4,30717 | 4/4 |
| Calendrier de maintenance | 1,19656 | 2,47546 | -51,66 % | 1,66596 | 5,30433 | 4/4 |
| Commandes de matériel | 0,53115 | 0,57765 | -8,05 % | 0,77296 | 0,87138 | 4/4 |
| Classement local de messages | 2,60315 | 3,16527 | -17,76 % | 3,56346 | 3,98896 | 4/4 |
| Agent de réclamation | 1,11681 | 2,04658 | -45,43 % | 1,43196 | 4,70329 | 4/4 |
| Préparation des cartons | 0,43015 | 0,48798 | -11,85 % | 0,63929 | 0,60521 | 3/4 |
| Messages tous distincts | 3,56946 | 4,86840 | -26,68 % | 4,12475 | 6,23471 | 4/4 |
| Relais entre deux agents | 1,79417 | 5,15356 | -65,19 % | 1,93921 | 5,99737 | 4/4 |

## 5. Du texte aux résultats numériques

Chaque fichier contient 10 000 entiers. La lecture, le calcul et la production des réponses ont lieu en mémoire après préparation du programme. Le chronomètre exclut le disque et la comparaison des sorties. Sur la longue série, chaque chemin traite 1 200 fichiers par exercice, soit 192 millions de valeurs. Les trois chemins passent dans les six ordres possibles.

### Durée par fichier en µs, 1 200 fichiers par ligne

| Calcul | P50 dev.1 | P50 SiAlors | P50 Go | Écart / dev.1 | P99 SiAlors | P99 Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Capteurs | 111,9790 | 112,2290 | 225,6665 | +0,22 % | 196,667 | 408,875 |
| Commandes | 226,6875 | 226,6040 | 376,3750 | -0,04 % | 392,458 | 706,291 |
| Chaîne du froid | 82,2910 | 83,2080 | 209,0210 | +1,11 % | 192,625 | 391,625 |
| Expéditions | 229,5205 | 229,4170 | 357,3335 | -0,05 % | 298,875 | 526,542 |
| Retards | 115,6870 | 114,3340 | 228,6670 | -1,17 % | 187,875 | 321,459 |
| Énergie | 259,6670 | 257,8330 | 374,4580 | -0,71 % | 389,459 | 574,792 |
| File d’attente | 91,3340 | 90,7500 | 211,8750 | -0,64 % | 158,750 | 350,000 |
| Stock | 189,9580 | 189,6250 | 299,4580 | -0,18 % | 508,167 | 453,708 |
| Postes | 116,3955 | 113,8330 | 226,7500 | -2,20 % | 276,417 | 456,625 |
| Colis en attente | 199,9375 | 199,6455 | 329,2915 | -0,15 % | 740,833 | 886,833 |
| Cartons | 178,6660 | 178,7080 | 303,2500 | +0,02 % | 511,541 | 852,666 |
| Thermostat | 180,0000 | 181,7920 | 340,2080 | +1,00 % | 633,375 | 1 072,583 |
| Palettes de 24 | 206,3745 | 204,4370 | 447,8335 | -0,94 % | 1 179,458 | 1 684,833 |
| Jours restants | 163,8750 | 150,9165 | 262,7915 | -7,91 % | 615,250 | 894,208 |
| Masse facturable | 1 709,4165 | 108,3335 | 158,0835 | -93,66 % | 302,708 | 296,834 |
| Retard de 45 min | 653,1460 | 74,1670 | 81,1665 | -88,64 % | 138,667 | 201,084 |

La masse facturable déduit un kilo, sans descendre sous zéro. Pour un retard de 45 minutes ou plus, l’autre programme affiche vrai. La dev.2 applique une fonction à chaque ligne avec series.appliquer. Pour les alertes, la dev.1 utilise une boucle équivalente, car sa fonction appliquer ne pouvait pas transformer des entiers en booléens. Pour la masse, le même code fonctionne dans les deux versions.

Le témoin Go des deux nouveaux exercices est spécialisé. Il lit, calcule et écrit en une passe. La voie rapide SiAlors exige une transformation pure immédiatement consommée. Le premier résultat n’est rendu qu’après validation du fichier. Une valeur hors du domaine optimisé renvoie le calcul à la machine générale sans rouvrir le fichier. Les opérations et la mémoire logique restent comptées.

### Nouveaux cas, délais élevés en µs et gain de temps médian

| Calcul | P95 dev.2 | P95 Go | P99 dev.2 | P99 Go | Écart / dev.1 | Écart / Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Masse facturable | 189,917 | 229,083 | 302,708 | 296,834 | -93,66 % | -31,47 % |
| Retard de 45 min | 104,625 | 133,208 | 138,667 | 201,084 | -88,64 % | -8,62 % |

Le P99 décrit un seuil, il ne garantit aucun plafond de durée. Go présente un maximum plus court sur 4 cas, dont Retards, Colis en attente, Palettes de 24, Masse facturable.

### Autre série avec quatre langages, médiane en µs sur 40 fichiers par ligne

| Calcul | SiAlors | Go optimisé | Go direct | JavaScript | Python |
| --- | ---: | ---: | ---: | ---: | ---: |
| Capteurs | 108,708 | 215,562 | 688,333 | 5 813,708 | 7 695,500 |
| Commandes | 219,750 | 354,521 | 469,771 | 997,958 | 2 237,688 |
| Chaîne du froid | 78,041 | 206,438 | 240,875 | 855,938 | 1 556,854 |
| Expéditions | 231,666 | 360,084 | 496,729 | 1 041,188 | 2 286,458 |
| Retards | 112,353 | 224,833 | 260,416 | 1 046,522 | 1 620,833 |
| Énergie | 254,604 | 374,542 | 498,959 | 1 178,876 | 2 293,333 |
| File d’attente | 89,354 | 200,562 | 236,417 | 870,188 | 1 050,917 |
| Stock | 195,083 | 308,104 | 322,188 | 885,000 | 1 682,542 |
| Postes | 121,355 | 246,083 | 274,271 | 990,875 | 1 223,625 |
| Colis en attente | 212,292 | 331,896 | 382,688 | 1 092,646 | 1 698,542 |
| Cartons | 174,375 | 302,750 | 350,271 | 802,417 | 1 545,812 |
| Thermostat | 145,354 | 233,250 | 268,646 | 835,980 | 1 763,625 |
| Palettes de 24 | 136,833 | 325,000 | 456,646 | 908,208 | 1 403,521 |
| Jours restants | 131,854 | 210,625 | 237,687 | 917,917 | 1 435,938 |
| Masse facturable | 100,937 | 150,603 | 326,250 | 868,958 | 1 369,438 |
| Retard de 45 min | 77,334 | 75,938 | 220,417 | 764,188 | 833,375 |

Sur ce corpus court, SiAlors devance Go optimisé dans 15/16 cas en médiane et 13/16 au P95.

Masse facturable · SiAlors prend moins de temps en médiane sur 4/4 groupes de 10 fichiers de la série courte et 60/60 groupes de 20 fichiers de la série longue.

Retard de 45 min · SiAlors prend moins de temps en médiane sur 2/4 groupes de 10 fichiers de la série courte et 57/60 groupes de 20 fichiers de la série longue.

Le second corpus emploie une autre graine. Les témoins JavaScript et Python sont des implémentations directes. Ces chiffres renseignent sur ces programmes précis. Des bibliothèques spécialisées peuvent changer l’ordre.

## 6. Dix mille colis à répartir sur huit quais

Au lieu de rendre chaque réponse aussitôt, cette application garde une fiche par colis. Elle contrôle les doublons, recherche les colis par numéro et conserve l’ordre d’arrivée sur chaque quai. Les quatre langages reçoivent la même chaîne de caractères et rendent huit totaux et 10 000 lignes.

### Durée par lot en ms, 120 lots par chemin après échauffement

| Chemin | P50 | P95 | P99 | Maximum |
| --- | ---: | ---: | ---: | ---: |
| SiAlors · fiches | 10,799 | 23,164 | 26,047 | 27,235 |
| SiAlors · numéros | 4,247 | 6,841 | 8,063 | 11,013 |
| Go optimisé | 0,619 | 1,314 | 1,497 | 3,534 |
| JavaScript | 2,142 | 5,485 | 8,780 | 9,169 |
| Python | 3,532 | 6,082 | 7,042 | 7,279 |
| Fiches · lecteur Go | 10,505 | 16,486 | 19,935 | 22,196 |

La durée médiane de SiAlors avec fiches est 17,4 fois celle de Go sur ce programme. Le code Go réserve la place et regroupe les calculs. SiAlors construit plusieurs collections et appelle les fonctions fournies. La dernière ligne réexécute la même application SiAlors avec fiches compilée par le lecteur historique. La dev.1 ne sait pas compiler ce programme.

Une seconde version en SiAlors conserve les numéros par quai et additionne les masses pendant le rangement. Elle gagne 60,7 % de temps en médiane et prend encore 6,9 fois le temps de Go. Sur ces lots, chaque quai est utilisé. Les essais vérifient sur les deux lecteurs qu’un doublon, une lecture refusée, un entier invalide ou une limite d’opérations empêchent toute sortie partielle.

Le chronométrage couvre la lecture en mémoire, le traitement et la sortie. Les six chemins passent chacun en première position une fois. Les cinq lots d’échauffement par rotation ne sont pas comptés. Le vérificateur compare 1 200 960 lignes mesurées par chemin. Le P99 reste sensible à quelques observations. Les deux sources sont dans banc/v2/quais.sialors et banc/v2/quais-direct.sialors.

### Mémoire par lot de 10 000 colis, médiane de cinq séries de 20 passages

| Chemin | Octets alloués | Allocations | Coût en opérations | Octets logiques |
| --- | ---: | ---: | ---: | ---: |
| SiAlors · fiches | 8 711 000 | 20 266 | 486 352 | 5 623 470 |
| SiAlors · numéros | 3 865 384 | 248 | 276 286 | 3 144 110 |
| Go optimisé | 707 200 | 42 | — | — |

Ce relevé utilise un lot distinct. Les octets alloués s’additionnent, même si la machine réutilise la mémoire ensuite. La consommation maximale simultanée demanderait une autre mesure. Les deux dernières colonnes sont les compteurs qui limitent le travail de SiAlors. Ils restent actifs dans les deux programmes.

L’affichage écrit les chiffres dans un tampon de 21 octets, signe et saut de ligne inclus. À travail logique identique, le nombre d’allocations par lot avec numéros passe de 10 257 à 248. Avec les fiches, il passe de 30 275 à 20 266. Les tests contrôlent le cas exact de 1 Mio, le premier octet de trop et les deux extrémités de l’intervalle des entiers signés.

## 7. Enregistrer un message dans SQLite

Les 100 connexions sont ouvertes avant le départ. En continu, elles travaillent toutes en parallèle. En rafales, le nombre de clients actifs passe de 1 à 8, 32, 100 puis redescend à 8 et à 1. Chaque passage traite 10 000 demandes. Les 1 080 000 enregistrements ont été contrôlés, sans conflit. Go conserve la clé et le message. SiAlors conserve aussi l’état et le résultat.

### Débits et délais médians par passage

| Essai | Passages | Reçus/s | P50 ms | P95 ms | P99 ms | Pire P99 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Continu · Dev.1 | 24 | 40 444,0 | 1,820 | 5,911 | 10,394 | 359,472 |
| Continu · Dev.2 | 24 | 42 735,5 | 1,796 | 5,621 | 9,485 | 28,200 |
| Continu · Go optimisé | 24 | 47 252,0 | 1,670 | 4,659 | 7,122 | 18,416 |
| Rafales · Dev.1 | 12 | 44 172,0 | 1,226 | 3,059 | 4,841 | 16,421 |
| Rafales · Dev.2 | 12 | 42 809,0 | 1,250 | 3,304 | 5,409 | 16,347 |
| Rafales · Go optimisé | 12 | 52 630,5 | 1,221 | 2,580 | 3,752 | 15,277 |

Un débit supérieur est préférable. Pour les délais, une valeur basse est préférable. La colonne P99 donne la médiane des P99 de chaque passage. La dernière donne le plus élevé de ces P99. Les résultats varient selon la charge, le support de stockage et les autres processus présents sur la même machine.

En continu, l’écart de débit de SiAlors par rapport à Go vaut -9,56 % et l’écart de P99 vaut +33,18 %.

En rafales, l’écart de débit de SiAlors par rapport à Go vaut -18,66 % et l’écart de P99 vaut +44,16 %.

## 8. Prévoir la prochaine période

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

Plus l’erreur est petite, mieux c’est. La méthode de la dev.1 gagne sur les hausses, les baisses et les cycles. Le dernier relevé gagne nettement lors des ruptures. La médiane reste préférable sur les pointes isolées et sur les séries stationnaires. Les 679 prévisions marquées à relire entrent toutes dans le calcul. Le résultat moyen dépend du poids de chaque famille.

Deux essais exploratoires ont orienté la conception. La série finale utilise d’autres données générées avec la même logique. La généralisation à de vraies données métier reste à tester. ia.arbitrer maintient le refus ou la demande de relecture face à une classe inconnue, une ambiguïté, une autorisation absente ou un score insuffisant. Aucun modèle externe n’est requis.

## 9. Ce qui a été vérifié

### Portée des essais locaux

| Contrôle | Résultat | Limite |
| --- | --- | --- |
| Deux voies de compilation | 49 programmes et 51 règles ou workflows comparés. 101 résultats JSON identiques, 123 lignes en simulation. | Une partie de la machine d’exécution est commune. |
| Reconstruction | Trois générations identiques sur Mac arm64 et dans chaque invité Linux arm64 et amd64. | Les machines virtuelles utilisent le même ordinateur. |
| Service | SQLite et PostgreSQL 16.16, tests Dernier et ApplicationV2, 3 passages sous -race par lecteur. Règle verrouillée, service autonome, refus après révocation, reprise unique et précision au millionième vérifiés. | Les essais de débit concernent SQLite sur un Mac. |
| Vérifications | 721 581 exécutions sur neuf tests à entrées générées. Détection des courses, analyse des dépendances Go et npm sans alerte relevée. | Les contrôles automatiques et les répétitions ne constituent pas un audit indépendant. |
| Retour à la dev.1 | Installation interrompue, état SiAlors 2.0.0-dev.1, reprise unique, restauration SQLite et retour vérifiés. | Sur copie temporaire. La restauration ne transfère pas les écritures ultérieures. |
| Site et formation | 56 pages sur cinq configurations. Atelier WebAssembly essayé sur serveur local et hors ligne. | Le site public conserve la RC8. Les binaires Mac portent une signature locale sans notarisation Apple. |

Les résultats et les empreintes sont dans docs/mesures, dans les fichiers terminés par -v2.json. Le dossier dev.1 garde les mesures précédentes. Le dossier pilote-types conserve les mesures préparatoires. Les fichiers confirmation et seconde conservent la répétition. Les essais chronométrés ne couvrent pas la migration.

Dans le dossier extrait, consultez docs/types-2.0-dev.2.md pour l’exercice. La commande « python3 -B scripts/preuves-v2.py » recalcule les statistiques et vérifie les sorties attendues. Le protocole de chronométrage figure dans banc/README.md et les critères de sortie dans docs/architecture-2.0.md.

Je recommande de garder les deux chemins de compilation. La prochaine optimisation doit viser les collections intermédiaires, les appels de fonctions et les recherches du programme des huit quais. Il faut aussi réduire les allocations des petites règles et stabiliser le premier lot et les délais élevés à quatre processeurs.
