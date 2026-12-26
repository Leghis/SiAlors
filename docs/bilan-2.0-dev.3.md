# SiAlors 2.0.0-dev.3 · Bilan du 23 décembre 2026

Dix mille colis répartis sur huit quais en 0,188 ms contre 0,219 ms pour Go à clés denses. Sur les fichiers, SiAlors devance Go optimisé en médiane dans 18 cas sur 18. La compilation et le stockage donnent des résultats partagés.

## 1. Ce que vous pouvez essayer

SiAlors est un langage en français pour les traitements locaux, les règles métier et les services. La dev.3 est un aperçu pour développeurs. Un premier projet raisonnable consiste à rejouer des dossiers fictifs ou anonymisés, comparer les décisions et faire relire les écarts avant toute action réelle.

Ouvrez Atelier.html. Les cinq étapes vont de la masse d’un colis au calcul du prix. Un colis de 400 grammes coûte 290 centimes. Inverser les unités provoque une erreur à la compilation. Si le poids est nul, le programme demande une nouvelle pesée. Un oubli de ce cas peut aussi être détecté. Le projet complet et ses trois tests figurent dans projets/programmes/affranchissement.

### Opérations disponibles dans cette édition

| Besoin | Comment l’écrire | Contrôle |
| --- | --- | --- |
| Distinguer les unités | type Grammes = entier | Grammes(400) et Centimes(400) restent distincts. Le signe est contrôlé par le programme. |
| Prévoir un refus | variante Offre = Tarif(Centimes) ou Refus(texte) ou AVerifier | Avec selon, traiter chaque cas une seule fois ou ajouter sinon. |
| Comparer deux valeurs | moindre[T: ordonné] | Le même type pour les deux paramètres. La contrainte nombre autorise aussi la somme et la différence. |
| Repérer un colis | Etiquette[A, B] associe un code et un contenu de types distincts. | Le compilateur déduit les deux types et contrôle chaque champ. |
| Extraire les numéros | series.appliquer(colis, numero) | Le résultat est une liste de textes, dans l’ordre des colis. |
| Additionner des masses | series.reduire(colis, 0, peser) | Le total reste un entier et la liste vide rend le départ. |
| Trouver un envoi | series.indexer(colis, numero) | Un deuxième numéro identique arrête le traitement. |
| Regrouper par ville | series.regrouper(colis, ville) | Les clés sont entières ou textuelles. Chaque groupe conserve l’ordre des valeurs. |
| Compléter un groupe | ajouter 400 à groupes["Lyon"] | Le premier ajout crée la liste. Les copies existantes restent intactes. |

### Les six chantiers de la 2.0

| Chantier | Disponible dans cet aperçu | À terminer |
| --- | --- | --- |
| Langage | Génériques, types nominaux, variantes, contraintes et regroupements ordonnés. | Étendre les conversions JSON vérifiées et la composition des fonctions génériques. |
| Métier | Règle importée, décision explicable et reçu conservé dans la transaction. | Rejouer les décisions après une évolution de politique et valider les accords en équipe. |
| Données | Décimaux au millionième, champs facultatifs, comptage, recherche, intervalles et pages par clé. | Compléter les types temporels, les requêtes combinées et les migrations réversibles. |
| Infrastructure | Paramètre de route, cinq méthodes HTTP, contrat OpenAPI, droits et reprise par compte. | Qualifier les files distribuées, les pannes réseau et les échanges entre hôtes. |
| Intelligence | Prévision locale à une période et orientation vers une personne en cas de doute ou de refus. | Mesurer les ruptures et les décisions complexes sur des historiques réels autorisés. |
| Autonomie | Grammaire en SiAlors, reconstruction du compilateur, application autonome et atelier hors ligne. | Rendre la machine indépendante de Go, approfondir les outils d’édition et éprouver la distribution. |

Le compilateur vérifie l’exhaustivité des variantes et les contraintes clé, nombre ou ordonné. Les variantes ne sont pas des schémas JSON publics. Aux frontières HTTP, construire et vérifier les données avec un schéma pris en charge. Les fonctions passées en paramètres exigent encore une signature concrète.

L’application de démonstration est entièrement en SiAlors. Le compilateur siac peut se reconstruire sans installer Go. La machine et ses pilotes comportent encore du Go. La RC8 reste la version publique de référence.

## 2. Où SiAlors devance Go

Une victoire compte une durée strictement plus courte. Le P50 est la médiane. Le P95 est le délai que 95 % des mesures ne dépassent pas. Le P99 fait de même pour 99 %. Un écart négatif sur une durée indique un gain de temps. Les calculs précèdent les arrondis.

### Cas gagnés sur les cas mesurés

| Opération | P50 | P95 | Témoin |
| --- | ---: | ---: | ---: |
| Compilation | 6/9 | 4/9 | Lecteur Go du même texte |
| 1 processeur | 15/16 | 14/16 | Go spécialisé |
| 2 processeurs | 15/16 | 12/16 | Go spécialisé |
| 4 processeurs | 15/16 | 15/16 | Go spécialisé |
| Fichiers | 18/18 | 18/18 | Go optimisé |
| Quais avec numéros | 1/1 | 0/1 | Go à clés denses |
| Quais avec fiches | 1/1 | 0/1 | Go à clés denses |

Sur les 18 calculs de fichiers, SiAlors gagne aussi au P99 dans 18/18 cas. Par rapport à la dev.2 réévaluée, 6 médianes sont plus lentes. Les écarts avec la version précédente sont détaillés pour chaque calcul.

Mesures locales sur macOS 26.6.2 · Apple M3 arm64, go1.27.5, Node.js v22.20.0 et Python 3.14.6. Les données sont synthétiques. Le Mac est partagé avec d’autres tâches. Les essais sur une seule machine ne permettent pas de classer les langages dans leur ensemble.

## 3. Du fichier au programme vérifié

Les deux lecteurs reçoivent la même source SiAlors dans chaque version. La mesure inclut la traduction, les contrôles et la liaison. La fabrication d’un binaire signé et la compilation d’un programme Go sont des opérations distinctes. Quatre séries de 40 mesures par chemin, dans l’ordre ABBA puis BAAB pour les versions A (dev.2) et B (dev.3). Le code source du compilateur évolue entre A et B.

### Compilation complète en µs

| Fichier | P50 dev.2 | P50 siac | P50 Go | Écart / Go | P95 siac | P95 Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Colisage | 34,4790 | 30,9790 | 34,3955 | -9,93 % | 88,750 | 94,833 |
| Tri | 41,0210 | 44,4585 | 45,3335 | -1,93 % | 99,375 | 98,541 |
| Relais | 60,4375 | 72,4790 | 65,6460 | +10,41 % | 173,083 | 174,666 |
| Remises | 47,4370 | 53,8330 | 45,2085 | +19,08 % | 162,084 | 126,500 |
| Anomalies | 49,7500 | 54,5625 | 55,4375 | -1,58 % | 150,000 | 137,916 |
| Stable | 48,2705 | 66,7085 | 60,5210 | +10,22 % | 147,292 | 129,125 |
| Boutique | 123,1045 | 143,5420 | 145,4585 | -1,32 % | 265,250 | 260,792 |
| Achats | 421,8960 | 373,7080 | 476,8540 | -21,63 % | 688,417 | 819,208 |
| Compilateur | 1 113,9790 | 1 265,5835 | 2 972,5000 | -57,42 % | 2 430,041 | 5 006,792 |

### Mémoire allouée pendant la compilation, médiane en octets

| Fichier | siac | Lecteur Go | Écart / Go |
| --- | ---: | ---: | ---: |
| Colisage | 4 616 | 3 800 | +21,47 % |
| Tri | 6 384 | 4 352 | +46,69 % |
| Relais | 10 464 | 7 408 | +41,25 % |
| Remises | 23 344 | 39 568 | -41,00 % |
| Anomalies | 25 384 | 59 720 | -57,49 % |
| Stable | 30 096 | 68 064 | -55,78 % |
| Boutique | 72 824 | 137 104 | -46,88 % |
| Achats | 324 504 | 782 032 | -58,51 % |
| Compilateur | 1 196 960 | 3 249 016 | -63,16 % |

Pour les trois petites règles, siac alloue encore plus de mémoire. Le témoin Go reste utile pour les diagnostics et les comparaisons. Ces deux chemins utilisent la même machine une fois la traduction achevée.

### Exécution en mémoire en µs, préparation comprise sur le premier lot

| Calcul | siac premier | Go premier | siac suivants | Go suivants | Go direct |
| --- | ---: | ---: | ---: | ---: | ---: |
| Emballage | 77,2705 | 74,8960 | 28,1460 | 38,8745 | 120,6460 |
| Médianes | 80,9170 | 91,6250 | 20,4370 | 30,2085 | 527,6875 |

Go optimisé et SiAlors peuvent préparer une table de calcul. Go direct recalcule chaque donnée. La dev.3 peut réutiliser une période complète de sortie vérifiée dans le lot en cours. Seuls des calculs entiers purs et bornés sont admissibles. Aucun fichier ni lot reçu d’un utilisateur n’est conservé.

### Compilation répétée, 160 paires par version et par série

| Campagne | P50 | P95 | Fichiers où le P95 de SiAlors reste derrière ou à égalité |
| --- | ---: | ---: | ---: |
| Série 1 · dev.2 | 6/9 | 3/9 | colisage, tri, relais, remises, anomalies, boutique |
| Série 1 · dev.3 | 6/9 | 4/9 | tri, remises, anomalies, stable, boutique |
| Série 2 · dev.2 | 7/9 | 4/9 | colisage, relais, remises, anomalies, stable |
| Série 2 · dev.3 | 4/9 | 3/9 | colisage, tri, relais, remises, anomalies, achats |

### Emballage en µs, médianes et P95 du premier lot de 10 000 valeurs

| Campagne | P50 siac | P50 Go | P95 siac | P95 Go | Suite siac | Suite Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Série 1 · dev.2 | 69,6665 | 51,5415 | 121,3340 | 97,5830 | 28,3335 | 27,8755 |
| Série 1 · dev.3 | 77,2705 | 74,8960 | 166,4580 | 130,7500 | 28,1460 | 38,8745 |
| Série 2 · dev.2 | 62,8955 | 50,9585 | 181,3750 | 126,4170 | 26,0625 | 27,8330 |
| Série 2 · dev.3 | 65,6250 | 54,8750 | 135,3750 | 124,8340 | 25,5835 | 34,5630 |

La dispersion des essais préliminaires a motivé une seconde campagne complète. Le lancement du processus et la compilation du fichier sont exclus du premier lot. Les deux campagnes sont conservées. Les tableaux détaillés précédents donnent la première.

Dans la première campagne, l’écart de SiAlors face à Go optimisé atteint +3,17 % en médiane au démarrage et +27,31 % au P95. Sur les lots suivants, l’écart médian est de -27,60 %.

Dans la seconde campagne, l’écart de SiAlors face à Go optimisé atteint +19,59 % en médiane au démarrage et +8,44 % au P95. Sur les lots suivants, l’écart médian est de -25,98 %.

## 4. Deux politiques sur 10 000 dossiers

Chaque solution prend les mêmes décisions sur les mêmes entrées. Les sorties sont contrôlées séparément. Quatre passages alternés de 25 mesures par cas, par moteur et par budget de processeurs logiques donnent 9 600 durées. Le réglage GOMAXPROCS est commun. Il ne réserve pas de cœurs physiques.

### Victoires face à Go spécialisé sur trois campagnes distinctes

| Processeurs | RC8 P50 | RC8 P95 | Dev.2 P50 | Dev.2 P95 | Dev.3 P50 | Dev.3 P95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 12/16 | 10/16 | 13/16 | 14/16 | 15/16 | 14/16 |
| 2 | 13/16 | 13/16 | 14/16 | 12/16 | 15/16 | 12/16 |
| 4 | 15/16 | 12/16 | 15/16 | 14/16 | 15/16 | 15/16 |

Chaque édition a été mesurée avec Go au moment de sa propre campagne. Le nombre de victoires est un repère historique. Les essais alternés de compilation et de fichiers permettent une comparaison plus directe des deux versions de développement.

### Deux campagnes sur le même Mac, avec une charge variable

| Campagne | CPU | P50 | P95 | P50 gagnés sur les 4 passages |
| --- | ---: | ---: | ---: | ---: |
| Dev.2 | 1 | 13/16 | 14/16 | 8/16 |
| Dev.2 | 2 | 14/16 | 12/16 | 13/16 |
| Dev.2 | 4 | 15/16 | 14/16 | 8/16 |
| Dev.3 | 1 | 15/16 | 14/16 | 13/16 |
| Dev.3 | 2 | 15/16 | 12/16 | 8/16 |
| Dev.3 | 4 | 15/16 | 15/16 | 9/16 |

Les décisions sur CSV servent ici à observer la variabilité des mesures. Le nombre de passages favorables permet de repérer les écarts qui se répètent malgré le partage du Mac.

La dernière colonne de chaque tableau ci-dessous indique combien des quatre passages ont donné une meilleure médiane à SiAlors. Pour repérer un résultat sensible aux conditions d’exécution, regarder à la fois le P95 et le nombre de passages favorables.

1 processeur · Go fait au moins aussi bien en médiane sur « Support · accusés automatiques ». Go fait au moins aussi bien au P95 sur « Cadences de production », « Messages tous distincts ».

2 processeurs · Go fait au moins aussi bien en médiane sur « Brouillons et pièces jointes ». Go fait au moins aussi bien au P95 sur « Brouillons et pièces jointes », « Échéances de contrats », « Exports à relire », « Contrôle de fabrication ».

4 processeurs · Go fait au moins aussi bien en médiane sur « Commandes de matériel ». Go fait au moins aussi bien au P95 sur « Commandes de matériel ».

### 4 processeurs logiques · ms par lot

| Situation | P50 SiAlors | P50 Go | Écart / Go | P95 SiAlors | P95 Go | Passages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,23294 | 0,24296 | -4,12 % | 0,46175 | 0,50475 | 3/4 |
| Support · quatre réponses | 0,25354 | 0,34267 | -26,01 % | 0,54121 | 0,79675 | 2/4 |
| Stock après commande | 0,35433 | 0,39415 | -10,10 % | 0,74625 | 1,69663 | 3/4 |
| Brouillons et pièces jointes | 0,21767 | 0,27544 | -20,97 % | 0,37562 | 0,68529 | 4/4 |
| Cadences de production | 0,27081 | 0,36673 | -26,15 % | 0,79896 | 0,83067 | 3/4 |
| Échéances de contrats | 0,26981 | 0,31219 | -13,57 % | 0,47104 | 0,71417 | 3/4 |
| Exports à relire | 0,26948 | 0,32946 | -18,21 % | 0,54096 | 0,82604 | 4/4 |
| Contrôle de fabrication | 0,25367 | 0,29810 | -14,91 % | 0,54692 | 0,89979 | 3/4 |
| Durée des prêts | 0,41687 | 0,93094 | -55,22 % | 0,77167 | 2,20746 | 4/4 |
| Calendrier de maintenance | 0,61529 | 1,21435 | -49,33 % | 1,33758 | 2,57179 | 4/4 |
| Commandes de matériel | 0,29248 | 0,28008 | +4,43 % | 0,68017 | 0,51346 | 2/4 |
| Classement local de messages | 1,55794 | 2,31817 | -32,79 % | 3,21833 | 15,05592 | 4/4 |
| Agent de réclamation | 0,62792 | 0,93325 | -32,72 % | 1,35558 | 1,85400 | 4/4 |
| Préparation des cartons | 0,24469 | 0,28925 | -15,41 % | 0,60083 | 0,81808 | 4/4 |
| Messages tous distincts | 1,65996 | 2,52429 | -34,24 % | 3,10192 | 4,30663 | 4/4 |
| Relais entre deux agents | 0,95144 | 2,64181 | -63,99 % | 1,68333 | 5,31483 | 4/4 |

### 2 processeurs logiques · ms par lot

| Situation | P50 SiAlors | P50 Go | Écart / Go | P95 SiAlors | P95 Go | Passages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,28738 | 0,35081 | -18,08 % | 0,41942 | 0,62813 | 4/4 |
| Support · quatre réponses | 0,32137 | 0,37594 | -14,51 % | 0,50496 | 0,74350 | 2/4 |
| Stock après commande | 0,37223 | 0,45940 | -18,97 % | 0,72317 | 1,11879 | 3/4 |
| Brouillons et pièces jointes | 0,29767 | 0,29723 | +0,15 % | 0,47642 | 0,47008 | 1/4 |
| Cadences de production | 0,38494 | 0,42608 | -9,66 % | 0,75279 | 0,92446 | 4/4 |
| Échéances de contrats | 0,38685 | 0,46465 | -16,74 % | 1,14192 | 0,62375 | 3/4 |
| Exports à relire | 0,37083 | 0,38860 | -4,57 % | 0,81708 | 0,65221 | 1/4 |
| Contrôle de fabrication | 0,43290 | 0,47329 | -8,54 % | 0,84108 | 0,83050 | 3/4 |
| Durée des prêts | 0,76635 | 1,69573 | -54,81 % | 2,31217 | 3,70312 | 4/4 |
| Calendrier de maintenance | 0,89040 | 1,84158 | -51,65 % | 1,54021 | 2,96846 | 4/4 |
| Commandes de matériel | 0,29490 | 0,31296 | -5,77 % | 0,39729 | 0,48504 | 2/4 |
| Classement local de messages | 1,60831 | 1,94462 | -17,29 % | 2,01437 | 2,63612 | 4/4 |
| Agent de réclamation | 1,01229 | 1,63304 | -38,01 % | 1,58004 | 2,16671 | 4/4 |
| Préparation des cartons | 0,37829 | 0,47781 | -20,83 % | 0,46142 | 1,00896 | 3/4 |
| Messages tous distincts | 2,69206 | 3,90596 | -31,08 % | 3,40537 | 6,65029 | 4/4 |
| Relais entre deux agents | 1,30342 | 3,69633 | -64,74 % | 1,82133 | 4,45471 | 4/4 |

### 1 processeur logique · ms par lot

| Situation | P50 SiAlors | P50 Go | Écart / Go | P95 SiAlors | P95 Go | Passages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,45960 | 0,44275 | +3,81 % | 0,83017 | 0,95513 | 2/4 |
| Support · quatre réponses | 0,46608 | 0,56500 | -17,51 % | 0,63579 | 0,83879 | 4/4 |
| Stock après commande | 0,68321 | 0,82510 | -17,20 % | 1,68700 | 2,62862 | 3/4 |
| Brouillons et pièces jointes | 0,42912 | 0,51675 | -16,96 % | 0,74613 | 0,81150 | 4/4 |
| Cadences de production | 0,62213 | 0,66087 | -5,86 % | 1,24238 | 1,10062 | 3/4 |
| Échéances de contrats | 0,64135 | 0,80508 | -20,34 % | 0,93975 | 1,34600 | 4/4 |
| Exports à relire | 0,56496 | 0,58594 | -3,58 % | 0,85283 | 0,85858 | 4/4 |
| Contrôle de fabrication | 0,55250 | 0,69973 | -21,04 % | 0,83367 | 1,26717 | 4/4 |
| Durée des prêts | 0,87131 | 2,11615 | -58,83 % | 1,76458 | 3,72008 | 4/4 |
| Calendrier de maintenance | 1,40058 | 2,82192 | -50,37 % | 2,60654 | 5,68817 | 4/4 |
| Commandes de matériel | 0,59721 | 0,66994 | -10,86 % | 0,79187 | 1,00896 | 4/4 |
| Classement local de messages | 3,58054 | 4,47025 | -19,90 % | 5,07396 | 6,91358 | 4/4 |
| Agent de réclamation | 1,50606 | 2,71729 | -44,57 % | 2,30471 | 4,47567 | 4/4 |
| Préparation des cartons | 0,57183 | 0,64802 | -11,76 % | 0,86621 | 0,97113 | 4/4 |
| Messages tous distincts | 5,06246 | 6,73969 | -24,89 % | 9,68879 | 8,96417 | 4/4 |
| Relais entre deux agents | 2,34758 | 7,38110 | -68,19 % | 3,27483 | 10,71175 | 4/4 |

## 5. Du texte aux résultats numériques

Chaque fichier contient 10 000 entiers. La lecture, le calcul et la production des réponses ont lieu en mémoire après préparation du programme. Le chronomètre exclut le disque et la comparaison des sorties. Sur la longue série, chaque chemin traite 1 200 fichiers par exercice, soit 216 millions de valeurs. Les trois chemins passent dans les six ordres possibles.

### Durée par fichier en µs, 1 200 fichiers par ligne

| Calcul | P50 dev.2 | P50 SiAlors | P50 Go | Écart / dev.2 | P99 SiAlors | P99 Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Capteurs | 142,9995 | 142,5415 | 312,5840 | -0,32 % | 525,459 | 880,167 |
| Commandes | 316,3130 | 311,7085 | 543,7920 | -1,46 % | 1 244,125 | 1 486,500 |
| Chaîne du froid | 128,3750 | 136,3955 | 309,3545 | +6,25 % | 678,667 | 791,708 |
| Expéditions | 348,2500 | 341,4585 | 544,8540 | -1,95 % | 1 212,666 | 1 865,417 |
| Retards | 147,9580 | 149,5835 | 305,4375 | +1,10 % | 401,208 | 615,250 |
| Énergie | 376,6455 | 363,5830 | 548,2295 | -3,47 % | 852,208 | 1 356,791 |
| File d’attente | 124,8960 | 127,7295 | 307,0625 | +2,27 % | 469,917 | 938,000 |
| Stock | 272,6875 | 274,2920 | 432,1250 | +0,59 % | 655,709 | 1 203,834 |
| Postes | 164,4370 | 161,5205 | 306,2080 | -1,77 % | 478,541 | 745,916 |
| Colis en attente | 264,1455 | 261,1045 | 427,7085 | -1,15 % | 741,167 | 922,375 |
| Cartons | 239,2085 | 248,8745 | 419,5625 | +4,04 % | 896,292 | 903,834 |
| Thermostat | 195,0000 | 190,2705 | 342,3960 | -2,43 % | 452,750 | 1 146,041 |
| Palettes de 24 | 216,2295 | 235,6665 | 519,1665 | +8,99 % | 665,459 | 1 210,708 |
| Jours restants | 175,4170 | 173,3330 | 291,2710 | -1,19 % | 525,583 | 647,666 |
| Masse facturable | 131,9375 | 129,5620 | 189,8545 | -1,80 % | 385,500 | 401,125 |
| Retard de 45 min | 93,7090 | 93,3125 | 106,3960 | -0,42 % | 273,083 | 319,500 |
| Tarif des colis | 258,1045 | 165,1670 | 288,0835 | -36,01 % | 439,958 | 729,416 |
| Plafond de 24 places | 156,5205 | 109,9585 | 229,1460 | -29,75 % | 401,625 | 860,708 |

Tarif des colis utilise un type Grammes et une variante. Le résultat est de 290 centimes jusqu’à 500 g, 490 jusqu’à 2 000 g, puis un signal de dépassement. Le plafond conserve au plus 24 places. La dev.2 exécute des fonctions équivalentes sur entiers. Les fichiers de mesure utilisent des données synthétiques.

Sur les 16 fichiers historiques, l’écart médian des temps P50 par rapport à la dev.2 est de -0,79 %. Le plus grand ralentissement est de 8,99 %. Les gains constatés pour le tri des colis ne se transfèrent donc pas à tous les calculs.

### Deux campagnes de 1 200 fichiers par cas · nombre de durées inférieures

| Dev.3 face au témoin | P50 | P95 | P99 | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Pilote / dev.2 | 6/18 | 7/18 | 10/18 | 12/18 |
| Pilote / Go optimisé | 18/18 | 18/18 | 18/18 | 11/18 |
| Édition du paquet / dev.2 | 12/18 | 3/18 | 6/18 | 8/18 |
| Édition du paquet / Go optimisé | 18/18 | 18/18 | 18/18 | 15/18 |

Le pilote précède l’ajout de l’index des grands numéros. Les calculs sur les 18 fichiers sont inchangés. Les mesures absolues varient entre les deux campagnes. Les comparaisons valent à l’intérieur d’une même campagne. Le tableau conserve le premier relevé pour rendre visible cette sensibilité à la charge.

P50 · 6 durées plus élevées que la dev.2. L’écart le plus défavorable concerne palettes de 24 (+8,99 %).

P95 · 15 durées plus élevées que la dev.2. L’écart le plus défavorable concerne file d’attente (+15,44 %).

P99 · 12 durées plus élevées que la dev.2. L’écart le plus défavorable concerne capteurs (+31,28 %).

Le témoin Go des deux nouveaux exercices est spécialisé. Il lit, calcule et écrit en une passe. La voie rapide SiAlors exige un calcul entier analysable et sans effet externe. Le premier résultat n’est rendu qu’après validation du fichier. Une valeur hors du domaine optimisé renvoie le calcul à la machine générale sans rouvrir le fichier. Les opérations et la mémoire logique restent comptées.

### Nouveaux cas, délais élevés en µs et gain de temps médian

| Calcul | P95 dev.3 | P95 Go | P99 dev.3 | P99 Go | Écart / dev.2 | Écart / Go |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tarif des colis | 303,958 | 557,875 | 439,958 | 729,416 | -36,01 % | -42,67 % |
| Plafond de 24 places | 243,334 | 536,625 | 401,625 | 860,708 | -29,75 % | -52,01 % |

Le P99 décrit un seuil, il ne garantit aucun plafond de durée. Go présente un maximum plus court sur 3 cas, dont Chaîne du froid, File d’attente, Cartons.

### Autre série avec quatre langages, médiane en µs sur 40 fichiers par ligne

| Calcul | SiAlors | Go optimisé | Go direct | JavaScript | Python |
| --- | ---: | ---: | ---: | ---: | ---: |
| Capteurs | 151,896 | 301,666 | 1 057,333 | 9 251,459 | 11 206,479 |
| Commandes | 364,229 | 506,166 | 649,125 | 1 441,000 | 3 161,416 |
| Chaîne du froid | 108,854 | 277,188 | 315,750 | 1 182,521 | 2 053,750 |
| Expéditions | 293,146 | 472,978 | 712,208 | 1 541,604 | 3 272,771 |
| Retards | 144,083 | 294,834 | 337,583 | 1 524,271 | 2 102,417 |
| Énergie | 446,667 | 630,062 | 873,875 | 2 528,375 | 4 003,542 |
| File d’attente | 151,146 | 316,229 | 415,875 | 1 815,021 | 2 344,896 |
| Stock | 277,583 | 424,104 | 488,042 | 1 331,521 | 2 658,959 |
| Postes | 171,438 | 313,979 | 409,166 | 1 739,021 | 2 584,584 |
| Colis en attente | 259,792 | 424,563 | 568,375 | 1 859,104 | 2 398,249 |
| Cartons | 213,917 | 471,146 | 552,771 | 1 228,583 | 2 116,584 |
| Thermostat | 186,646 | 293,229 | 341,771 | 1 139,875 | 2 344,584 |
| Palettes de 24 | 228,771 | 466,291 | 622,667 | 1 781,542 | 2 344,354 |
| Jours restants | 203,980 | 284,396 | 301,875 | 1 207,792 | 2 118,166 |
| Masse facturable | 145,625 | 186,980 | 413,522 | 1 460,146 | 2 396,521 |
| Retard de 45 min | 108,021 | 121,354 | 392,333 | 1 437,333 | 1 749,042 |
| Tarif des colis | 239,938 | 322,188 | 424,750 | 2 027,062 | 1 736,625 |
| Plafond de 24 places | 145,083 | 290,271 | 367,916 | 1 470,667 | 2 151,958 |

Sur ce corpus court, SiAlors devance Go optimisé dans 18/18 cas en médiane et 14/18 au P95.

Tarif des colis · SiAlors prend moins de temps en médiane sur 3/4 groupes de 10 fichiers de la série courte et 60/60 groupes de 20 fichiers de la série longue.

Plafond de 24 places · SiAlors prend moins de temps en médiane sur 4/4 groupes de 10 fichiers de la série courte et 59/60 groupes de 20 fichiers de la série longue.

Le second corpus emploie une autre graine. Les témoins JavaScript et Python sont des implémentations directes. Ces chiffres renseignent sur ces programmes précis. Des bibliothèques spécialisées peuvent changer l’ordre.

## 6. Dix mille colis à répartir sur huit quais

Sur les mêmes données, chaque programme doit vérifier les numéros uniques et produire les huit totaux puis les détails de chaque quai dans l’ordre d’arrivée. Chaque quai est représenté. L’écriture par fiches utilise un index et des groupes. L’autre écriture range les numéros et cumule les masses. Les deux sources de la dev.2 restent inchangées.

### Durée par lot en ms, 180 lots par chemin après échauffement

| Chemin | P50 | P95 | P99 | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Dev.3 · fiches | 0,18848 | 0,48263 | 1,01871 | 1,43717 |
| Dev.3 · numéros | 0,17510 | 0,41750 | 1,07804 | 1,24517 |
| Dev.2 · fiches | 15,45956 | 27,10663 | 35,67329 | 41,56608 |
| Dev.2 · numéros | 6,10715 | 9,47496 | 13,40050 | 20,64596 |
| Go · table de hachage | 0,84490 | 1,62375 | 2,99933 | 3,05292 |
| Go · clés denses | 0,21879 | 0,41129 | 1,10042 | 2,43021 |
| JavaScript | 3,06292 | 7,26888 | 9,84417 | 10,49708 |
| Python | 5,17396 | 7,62237 | 9,39392 | 9,48304 |
| Dev.3 · fiches via le lecteur Go | 0,18877 | 0,49021 | 0,83567 | 0,88287 |

Sur ce lot avec fiches, la durée médiane est divisée par 82,0 face à la dev.2. L’écart face au témoin Go à clés denses est de -13,85 % en médiane et -7,43 % au P99. La dernière ligne correspond au même programme SiAlors compilé par le lecteur Go.

La machine reconnaît la suite complète des opérations et peut réutiliser la position du texte initial. Elle vérifie les doublons avec un bit par numéro, comme le second témoin Go. Des valeurs non admissibles ou un groupe absent réactivent la machine générale. La comparaison mesure un cas favorable à ce plan. Le gain ne vaut pas pour une collection quelconque. Les erreurs, les droits et les budgets sont testés séparément.

Le chronométrage couvre la lecture en mémoire, le traitement et la sortie. Les neuf chemins passent chacun en première position une fois. Les cinq lots d’échauffement par rotation ne sont pas comptés. Le vérificateur compare 1 801 440 lignes mesurées par chemin. Le P99 reste sensible à quelques observations. Les deux sources sont dans banc/v2/quais.sialors et banc/v2/quais-direct.sialors.

### Changer les numéros ou la charge, durée médiane en ms pour 90 lots par profil

| Situation | Dev.2 | Dev.3 | Go · table | Go · fenêtre | JavaScript | Python |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Numéros décalés | 16,6549 | 0,3814 | 1,1050 | 0,3022 | 4,8201 | 5,7664 |
| Numéros dispersés | 16,3976 | 0,4522 | 1,2397 | 0,7220 | 6,4885 | 7,9674 |
| 93 % au même quai | 12,2599 | 0,2838 | 0,9266 | 0,2746 | 3,8584 | 5,2177 |

Les numéros décalés commencent à 9 810 001. Les numéros dispersés sont tirés sans remise entre 100 001 et 999 999 999. Le dernier profil dirige 9 300 colis au même quai. Les deux premiers auraient déclenché le traitement général avec la seule table de petites clés. Le nouvel index conserve la clé entière. Après quatre collisions il consulte un dictionnaire privé. Go centre sa fenêtre sur le premier grand numéro et garde un dictionnaire pour les valeurs extérieures.

Chaque chemin a produit 2 702 160 lignes supplémentaires sur ces trois profils. La version avec fiches devance les deux témoins Go en médiane dans 1 cas sur trois. Les sources SiAlors sont inchangées.

Pour juger de la régularité, on compare les médianes par rotation, avant tout arrondi. La version avec fiches devance les deux témoins Go sur 7/9 rotations du lot initial, 2/9 avec le décalage, 9/9 avec les clés dispersées et 3/9 avec le quai dominant. Ces répétitions sur un seul ordinateur ne permettent pas de prédire les délais sur un autre hôte.

### Mémoire par lot de 10 000 colis, médiane de cinq séries de 20 passages

| Chemin | Octets alloués | Allocations | Coût en opérations | Octets logiques |
| --- | ---: | ---: | ---: | ---: |
| SiAlors · fiches | 107 894 | 3 | 486 352 | 5 623 470 |
| SiAlors · numéros | 108 918 | 9 | 276 286 | 3 144 110 |
| Go · table de hachage | 707 200 | 42 | — | — |
| Go · clés denses | 215 040 | 9 | — | — |

Ce relevé utilise un lot distinct. Les octets alloués s’additionnent, même si la machine réutilise la mémoire ensuite. La consommation maximale simultanée demanderait une autre mesure. Les deux dernières colonnes sont les compteurs qui limitent le travail de SiAlors. Ils restent actifs dans les deux programmes.

Les deux compteurs logiques restent identiques à ceux de la dev.2. Le nombre d’allocations par lot avec numéros passe de 248 à 9. Avec les fiches, il passe de 20 266 à 3. Les tests contrôlent le cas exact de 1 Mio, le premier octet de trop et les deux extrémités de l’intervalle des entiers signés.

## 7. Enregistrer un message dans SQLite

La première insertion contrôle la capacité de tout le lot. Un conflit entraîne une vérification détaillée. Les 100 connexions sont ouvertes avant le départ. En continu, elles travaillent toutes en parallèle. En rafales, le nombre de clients actifs passe de 1 à 8, 32, 100 puis redescend à 8 et à 1. Chaque passage traite 10 000 demandes. Les 1 080 000 enregistrements ont été contrôlés, sans conflit. Go conserve la clé et le message. SiAlors conserve aussi l’état et le résultat.

### Débits et délais médians par passage

| Essai | Passages | Reçus/s | P50 ms | P95 ms | P99 ms | Pire P99 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Continu · Dev.2 | 24 | 37 032,0 | 2,058 | 6,056 | 8,817 | 33,803 |
| Continu · Dev.3 | 24 | 37 060,0 | 2,082 | 5,536 | 9,151 | 27,433 |
| Continu · Go optimisé | 24 | 38 889,0 | 1,948 | 5,501 | 9,365 | 29,368 |
| Rafales · Dev.2 | 12 | 38 712,5 | 1,590 | 3,667 | 5,152 | 10,544 |
| Rafales · Dev.3 | 12 | 42 502,5 | 1,524 | 3,364 | 4,330 | 7,144 |
| Rafales · Go optimisé | 12 | 41 889,5 | 1,396 | 3,405 | 5,120 | 9,937 |

Un débit supérieur est préférable. Pour les délais, une valeur basse est préférable. La colonne P99 donne la médiane des P99 de chaque passage. La dernière donne le plus élevé de ces P99. Les résultats varient selon la charge, le support de stockage et les autres processus présents sur la même machine.

En continu, l’écart de débit de SiAlors par rapport à Go vaut -4,70 % et l’écart de P99 vaut -2,28 %.

En rafales, l’écart de débit de SiAlors par rapport à Go vaut +1,46 % et l’écart de P99 vaut -15,44 %.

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

Plus l’erreur est petite, mieux c’est. La fonction ia.tendance gagne sur les hausses, les baisses et les cycles. Le dernier relevé gagne nettement lors des ruptures. La médiane reste préférable sur les pointes isolées et sur les séries stationnaires. Les 679 prévisions marquées à relire entrent toutes dans le calcul. Le résultat moyen dépend du poids de chaque famille.

Deux essais exploratoires ont orienté la conception. La série finale utilise d’autres données générées avec la même logique. La généralisation à de vraies données métier reste à tester. ia.arbitrer maintient le refus ou la demande de relecture face à une classe inconnue, une ambiguïté, une autorisation absente ou un score insuffisant. Aucun modèle externe n’est requis.

## 9. Ce qui a été vérifié

### Portée des essais locaux

| Contrôle | Résultat | Limite |
| --- | --- | --- |
| Deux voies de compilation | 52 programmes et 51 règles ou workflows comparés. 101 résultats JSON identiques, 123 lignes en simulation. | Une partie de la machine d’exécution est commune. |
| Reconstruction | Trois générations identiques sur Mac arm64 et dans chaque invité Linux arm64 et amd64. | Les machines virtuelles utilisent le même ordinateur. |
| Service | SQLite et PostgreSQL 16.16, tests Dernier et ApplicationV2, 3 passages sous -race par lecteur. Règle verrouillée, service autonome, refus après révocation, reprise unique et précision au millionième vérifiés. | Les essais de débit concernent SQLite sur un Mac. |
| Vérifications | 405 521 exécutions sur dix tests à entrées générées. Détection des courses, analyse des dépendances Go et npm sans alerte relevée. | Les contrôles automatiques et les répétitions ne constituent pas un audit indépendant. |
| Retour à la dev.2 | Installation interrompue, état SiAlors 2.0.0-dev.2, reprise unique, restauration SQLite et retour vérifiés. | Sur copie temporaire. La restauration ne transfère pas les écritures ultérieures. |
| Site et formation | 56 pages sur cinq configurations. Atelier WebAssembly essayé sur serveur local et hors ligne. | Les ateliers publics restent en RC8. Le guide LLM distingue les versions. Les binaires Mac portent une signature locale sans notarisation Apple. |

Les résultats et les empreintes sont dans docs/mesures, dans les fichiers terminés par -v2.json. Le dossier dev.2 garde les mesures précédentes. Le dossier dev.3-pilote conserve la première campagne avant extension aux grands numéros. Les fichiers confirmation et seconde conservent la répétition. Les essais chronométrés ne couvrent pas la migration.

Dans le dossier extrait, consultez docs/architecture-2.0-dev.3.md pour l’exercice. La commande « python3 -B scripts/preuves-v2.py » recalcule les statistiques et vérifie les sorties attendues. Le protocole de chronométrage figure dans banc/README.md et les critères de sortie dans docs/architecture-2.0.md.

L’index /llms.txt, le guide autonome /llms-full.txt et le sommaire /llms.json sont générés à partir des sources du projet. Les versions, les lignes et les empreintes sont vérifiées. Les neuf exemples ont été contrôlés sur les deux lecteurs de la dev.3 et les quatre fichiers communs sur ceux de la RC8.

Conserver les deux lecteurs. Les prochaines priorités sont les petites règles avec appels d’outils, le P99 de la file durable et les regroupements avec des clés textuelles ou des groupes absents. Pour un projet réel, commencer par un traitement parallèle sans écriture, vérifier les décisions et qualifier la restauration sur une autre machine avant de lui confier des données critiques.
