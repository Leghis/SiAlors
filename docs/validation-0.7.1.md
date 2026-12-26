# SiAlors 0.7.1 · Les deux défis avant la 0.8

**Résultat sur le Mac M3 du projet.** SiAlors termine plus vite que le témoin Go optimisé sur 12 des 16 scénarios avec un processeur logique et sur 9 avec quatre. La bibliothèque de classement retrouve 14 822 intentions sur 17 844 dans le test à 60 catégories. Le langage reste expérimental. Les résultats montrent des avantages mesurés dans des situations précises. Ils ne constituent ni une supériorité générale sur Go, ni un classement mondial des IA.

[Comparer à budget CPU égal](https://sialors.ayinamaerik.workers.dev/performances#duel) · [Essayer le tri enrichi](https://sialors.ayinamaerik.workers.dev/ia#enrichi) · [Explorer les résultats par langue](https://sialors.ayinamaerik.workers.dev/ia#langues) · [Apprendre en 24 leçons](https://sialors.ayinamaerik.workers.dev/formation)

## 1. Les deux programmes avec le même budget CPU

Un comparateur spécialisé en Go traite les fichiers du banc avec les règles codées directement, une lecture adaptée au format connu, un index compact des identifiants et des tâches parallèles. SiAlors lit des règles modifiables, vérifie les entrées et calcule les décisions. Les deux programmes utilisent Go 1.27.5 arm64 sans modification du compilateur. Le plafond `GOMAXPROCS` ne réserve pas des cœurs physiques. Il limite la quantité de code Go exécutée simultanément.

Médianes en millisecondes sur 10 000 dossiers. Cent temps par colonne et par situation. Dans la dernière colonne, une valeur négative indique un temps plus court pour SiAlors.

| Situation | SiAlors 1 | Go 1 | SiAlors 4 | Go 4 | Écart à 4 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 0,3136 | 0,2903 | 0,1257 | 0,1118 | +12,5 % |
| Support · quatre réponses | 0,3252 | 0,3820 | 0,1271 | 0,1365 | -6,9 % |
| Stock après commande | 0,3667 | 0,3945 | 0,1334 | 0,1377 | -3,1 % |
| Brouillons et pièces jointes | 0,3433 | 0,3264 | 0,1299 | 0,1182 | +9,9 % |
| Cadences de production | 0,3895 | 0,4021 | 0,1410 | 0,1392 | +1,3 % |
| Échéances de contrats | 0,3539 | 0,4952 | 0,1352 | 0,1636 | -17,4 % |
| Exports à relire | 0,3570 | 0,3681 | 0,1345 | 0,1304 | +3,2 % |
| Contrôle de fabrication | 0,4870 | 0,3990 | 0,1669 | 0,1377 | +21,2 % |
| Durée des prêts | 0,5569 | 1,2992 | 0,1883 | 0,3740 | -49,7 % |
| Calendrier de maintenance | 0,8510 | 1,6816 | 0,2665 | 0,4742 | -43,8 % |
| Commandes de matériel | 0,3805 | 0,4128 | 0,1403 | 0,1411 | -0,6 % |
| Classement local de messages | 2,2244 | 2,2296 | 0,6264 | 0,6166 | +1,6 % |
| Agent de réclamation | 0,8973 | 1,4439 | 0,2781 | 0,4127 | -32,6 % |
| Préparation des cartons | 0,4900 | 0,4070 | 0,1692 | 0,1424 | +18,9 % |
| Messages tous distincts | 3,4123 | 3,9100 | 0,9373 | 0,9838 | -4,7 % |
| Relais entre deux agents | 1,4491 | 4,2346 | 0,4278 | 1,0903 | -60,8 % |

**Ce qu’il faut retenir.** Sur le relais entre agents, 0,428 ms contre 1,090 ms représentent 60,8 % de temps en moins pour SiAlors. La lecture de 10 000 messages tous distincts est également plus rapide. Le contrôle de fabrication et le colisage restent plus lents. Pour le tri classique, le résultat change de sens selon le plafond CPU. À quatre processeurs, six gains dépassent 5 %, quatre retards dépassent 5 % et six écarts restent dans cette zone de 5 %. Ce repère de lecture ne remplace pas un intervalle de confiance.

Le 95ᵉ percentile correspond au 95ᵉ temps parmi 100 résultats triés. Il est inférieur pour SiAlors dans 12 cas avec un processeur et 10 cas avec quatre. [Voir les 6 400 mesures et les percentiles](https://sialors.ayinamaerik.workers.dev/duel.json).

Les quatre configurations passent à tour de rôle en premier. Chaque processus réalise 12 échauffements puis 25 mesures. Quatre passages produisent 100 temps par configuration. Les données sont des CSV synthétiques déjà en mémoire. Lecture, vérification des identifiants, comparaison de deux décisions et bilan sont chronométrés. Compilation, entraînement, accès au disque, envoi des résultats, approbation humaine et vérifications exhaustives sont exclus.

## 2. Comment évolue SiAlors face à la 0.7.0 ?

Deux exécutables de tests distincts, Apple M3 sous macOS arm64, même Go, plafond à quatre processeurs. Cinq cycles alternent 0.7.0, 0.7.1, 0.7.1 et 0.7.0. La cible est de 500 ms par mesure. Médianes sur dix mesures pour chaque version.

| Opération | 0.7.0 | 0.7.1 | Écart |
| --- | ---: | ---: | ---: |
| Compiler le support et ses tests | 3,406 µs | 3,455 µs | +1,4 % |
| Décider sur un dossier en mémoire | 28,610 ns | 28,390 ns | -0,8 % |
| Expliquer une décision après le premier appel | 170,300 ns | 166,600 ns | -2,2 % |
| Simuler 10 000 tickets en lecture directe | 0,384 ms | 0,106 ms | -72,4 % |
| Comparer deux règles sur 10 000 tickets | 0,444 ms | 0,118 ms | -73,4 % |
| Comparer les champs entre guillemets | 0,574 ms | 0,568 ms | -1,1 % |
| Comparer avec identifiants textuels et réponses variées | 0,488 ms | 0,114 ms | -76,6 % |
| Comparer deux règles sur 100 000 tickets | 4,444 ms | 0,864 ms | -80,6 % |
| Simuler 10 000 devis avec listes et modules | 1,652 ms | 1,640 ms | -0,7 % |
| Préparer 10 000 tickets | 0,386 ms | 0,389 ms | +0,7 % |
| Rejouer 10 000 tickets préparés | 0,127 ms | 0,062 ms | -50,7 % |
| Préparer 50 000 lignes de huit champs | 3,791 ms | 3,788 ms | -0,1 % |
| Octets alloués pour préparer 10 000 tickets | 0,394 Mo | 0,394 Mo | -0,0 % |
| Octets alloués pour préparer 50 000 lignes | 4,270 Mo | 4,270 Mo | 0,0 % |
| Octets alloués pour une explication | 400,000 octets | 400,000 octets | 0,0 % |

La comparaison du support sur 100 000 lignes passe de 4,444 à 0,864 ms. La reprise d’un lot déjà préparé prend 50,7 % de temps en moins. Pour des fichiers cités, le lecteur de référence reste disponible et le gain est faible. La compilation varie de +1,4 %. Sur 10 000 tickets, le nouveau calcul alloue environ 24,4 ko par comparaison contre 23,4 ko auparavant. Les mesures après échauffement ne donnent pas le pic de mémoire.

Le moteur distribue les lignes indépendantes, fusionne les identifiants et conserve l’ordre des résultats. Les tranches n’ouvrent aucune connexion. Les données incompatibles et les erreurs renvoient au lecteur séquentiel. Le budget maximal tient compte de cette seconde lecture. Le moteur peut réutiliser un petit nombre de classements identiques au sein du même lot. Les références aux textes sont effacées à la fin de l’appel. Chaque comparaison vérifie les droits des deux versions.

En mesure mémoire séparée, le relais à deux agents alloue environ 25 ko par passage de 10 000 dossiers contre 1,12 Mo pour le Go spécialisé. Pour le colisage, SiAlors alloue environ 25,8 ko contre 22,6 ko pour Go. [Mesures de mémoire](https://sialors.ayinamaerik.workers.dev/memoire-duel.txt).

## 3. L’IA interne, du test de langage à la bibliothèque

La syntaxe `modèle demande enrichi` active un apprentissage qui prend en compte les mots, les paires voisines et les fragments de trois et quatre caractères. Le moteur corrige les poids quand le bon sujet est trop proche d’un concurrent. Il combine huit passages d’apprentissage. Les règles existantes gardent la méthode classique. Les deux méthodes se construisent localement, sans serveur d’inférence, poids téléchargés ou appel à un fournisseur. La voie enrichie ne donne aucune permission.

**Comparaison directe du langage.** La grammaire permet huit catégories par modèle. Pour confronter le vrai binaire 0.7.0 à la 0.7.1, les 60 intentions ont été réparties en dix groupes de six par ordre alphabétique. Les deux versions connaissent le groupe attendu et apprennent avec les mêmes douze phrases par classe au maximum. La 0.7.0 retrouve 10 561 intentions sur 17 844, soit 59,19 %. Le mode enrichi de la 0.7.1 en retrouve 12 316, soit 69,02 %. Le gain de 1 755 réponses justes représente 9,84 points avant arrondi des taux.

**Bibliothèque à 60 catégories simultanées.** Le paquet Go `sialors/classement` accepte jusqu’à 64 classes. Il a été entraîné séparément dans chaque langue sur 11 514 exemples, sans indication de groupe. La comparaison porte ici sur une extension bayésienne du calcul classique aux 60 catégories. Le volume d’apprentissage et la tâche changent. Il faut comparer les deux méthodes à l’intérieur de chaque expérience.

| Langue · 2 974 demandes par ligne | Bayes 60 | Enrichi 60 | Gain en points | Macro-F1 enrichie |
| --- | ---: | ---: | ---: | ---: |
| Français | 70,88 % | 84,67 % | +13,79 | 82,07 % |
| Anglais | 75,45 % | 84,80 % | +9,35 | 80,87 % |
| Espagnol | 71,65 % | 83,42 % | +11,77 | 79,86 % |
| Swahili | 74,71 % | 83,22 % | +8,51 | 80,79 % |
| Arabe | 71,99 % | 78,78 % | +6,79 | 75,53 % |
| Hindi | 57,26 % | 83,49 % | +26,23 | 79,30 % |

Le mode enrichi passe de 70,33 % pour la référence à 83,06 % de bonnes réponses sur toutes les demandes, relectures comprises. Il corrige 2 846 cas et en perd 573, soit 2 273 bonnes réponses supplémentaires. Retirer les phrases normalisées déjà rencontrées à l’apprentissage laisse 16 959 demandes. Les résultats sont alors de 69,44 % pour la référence et de 82,50 % pour le mode enrichi. La macro-F1 donne le même poids à chaque intention, y compris celles qui sont peu fréquentes.

### Que se passe-t-il si les erreurs coûtent cher ?

| Réglage | Justes | Erreurs | À relire | Justes sur le total | Justes parmi les réponses données |
| --- | ---: | ---: | ---: | ---: | ---: |
| Référence bayésienne · seuil 0 | 12 549 | 5 230 | 65 | 70,33 % | 70,58 % |
| Enrichi · seuil 0 | 14 822 | 2 992 | 30 | 83,06 % | 83,20 % |
| Enrichi · seuil 20 | 14 428 | 2 264 | 1 152 | 80,86 % | 86,44 % |
| Enrichi · seuil 40 | 13 893 | 1 618 | 2 333 | 77,86 % | 89,57 % |
| Enrichi · seuil 60 | 13 021 | 1 022 | 3 801 | 72,97 % | 92,72 % |
| Enrichi · seuil 80 | 11 443 | 476 | 5 925 | 64,13 % | 96,01 % |

À 80, 96,01 % des réponses données sont justes, mais il faut relire 5 925 demandes sur 17 844. Ce taux de 96,01 % ne décrit pas l’ensemble du corpus. Il reste 476 erreurs. Une décision sensible exige des contrôles indépendants de ce score.

### Origine et limites

Les auteurs de [MASSIVE 1.0, Amazon Science](https://github.com/alexa/massive) proposent des requêtes d’assistant vocal localisées dans plusieurs langues. Les six populations sont liées par traduction. Il ne s’agit pas de 17 844 situations économiques indépendantes. Les paramètres ont été fixés après le développement français, avant l’évaluation des partitions de test. Les seuls ajustements du banc après ce gel concernent le contrôle des catégories absentes d’un groupe et une phrase hindi de 1 065 octets comptée en relecture. La référence historique a ensuite été vérifiée avec l’ancien exécutable. [Résultats détaillés](https://sialors.ayinamaerik.workers.dev/massive.json).

Les résultats de ce corpus ne démontrent pas qu’un seul modèle reconnaît toutes les langues, qu’une faute sera toujours récupérée ou qu’un sujet hors domaine sera toujours rejeté. Pour une entreprise, réserver de nouvelles demandes réelles anonymisées et choisies indépendamment, avec des sujets mixtes et des exemples qui ne devraient aller vers aucune équipe.

## 4. Un usage concret, l’assistance informatique

Brancher ce moteur sur le support commence par déterminer les équipes et les exemples autorisés. Ouvrir le fichier `projets/assistance/tri.sialors` dans la distribution. Il contient 18 exemples d’apprentissage.

| Test local, seuil numérique 60 | Justes | Erreurs | À relire | Temps médian pour 36 messages |
| --- | ---: | ---: | ---: | ---: |
| Classique | 4 | 3 | 29 | 10,01 µs |
| Enrichi | 13 | 2 | 21 | 31,62 µs |

Les scores ne sont pas calibrés de la même manière. Le mode enrichi traite « imprimnte » et « identifant ». Il attribue à tort « Mon écran est cassé » aux accès. La méthode classique peut donc être préférable pour un petit vocabulaire stable. Les temps mesurent dix séries avec les mêmes 36 messages après compilation, hors terminal. Le mode enrichi alloue environ 2,8 ko pour les 36 messages contre zéro octet observé en mode classique après échauffement. [Voir les cas difficiles](https://sialors.ayinamaerik.workers.dev/assistance.json).

## 5. Quatre programmes sur les fichiers historiques

Dans cette campagne distincte, les témoins Go historique, JavaScript et Python traitent les lignes en série. SiAlors peut utiliser jusqu’à quatre processeurs logiques. Il obtient une médiane inférieure aux trois témoins sur les 16 situations. Ce résultat mélange le choix d’algorithme et le parallélisme. Utiliser le premier tableau pour comparer les ressources à égalité.

| Situation | Changements | SiAlors, ms | Go historique, ms | JavaScript, ms | Python, ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Support · accusés automatiques | 4 960 | 0,1225 | 0,3851 | 2,2108 | 4,2896 |
| Support · quatre réponses | 877 | 0,1251 | 0,4456 | 2,2535 | 4,4917 |
| Stock après commande | 492 | 0,1337 | 0,4610 | 2,6898 | 4,0990 |
| Brouillons et pièces jointes | 965 | 0,1305 | 0,3939 | 2,0006 | 3,7099 |
| Cadences de production | 1 191 | 0,1411 | 0,4639 | 2,5116 | 4,1093 |
| Échéances de contrats | 1 652 | 0,1354 | 0,5264 | 2,8686 | 4,3867 |
| Exports à relire | 1 689 | 0,1345 | 0,4203 | 2,3610 | 3,9194 |
| Contrôle de fabrication | 1 973 | 0,1665 | 0,4536 | 2,6329 | 4,4977 |
| Durée des prêts | 1 602 | 0,1870 | 1,4188 | 13,3458 | 4,6476 |
| Calendrier de maintenance | 2 196 | 0,2654 | 1,8267 | 13,5435 | 8,5561 |
| Commandes de matériel | 2 566 | 0,1402 | 0,4566 | 2,6053 | 3,9464 |
| Classement local de messages | 5 195 | 0,6301 | 2,2571 | 4,8965 | 11,1479 |
| Agent de réclamation | 1 571 | 0,2778 | 1,4832 | 4,2441 | 8,3344 |
| Préparation des cartons | 2 137 | 0,1661 | 0,4556 | 2,6773 | 4,3574 |
| Messages tous distincts | 3 729 | 0,9421 | 3,6678 | 5,4693 | 15,5931 |
| Relais entre deux agents | 618 | 0,4280 | 4,0821 | 7,0602 | 19,0285 |

Les quatre programmes donnent les mêmes 320 000 décisions, dont 33 413 changements. La graine est 76501. Node.js 22.20.0 et Python 3.14.6. Le jeu supplémentaire comporte 10 000 textes distincts par leur numéro de référence. Ce ne sont pas 10 000 intentions distinctes. [Mesures brutes](https://sialors.ayinamaerik.workers.dev/comparatif.json).

## 6. Contrôles et reproduction

- 101 sorties JSON identiques à la 0.7.0, sur les anciens exemples et 117 lignes historiques. Les deux versions du pilote lient chaque accord à la version du moteur. Un dossier protégé de la version antérieure doit faire l’objet d’une nouvelle validation.
- 3 652 059 dates du calendrier civil confrontées à la bibliothèque de référence, des années 1 à 9999.
- 16 campagnes de tests aléatoires avec **5 713 374 exécutions**. Détection de concurrence, fenêtres de comparaison tournantes, entrées UTF-8, doublons entre tranches, seuils, contrôles d’accès et bornes de mémoire. Une campagne de tests ne remplace pas un audit indépendant.
- 24 leçons, 48 pages et 194 fichiers publics comparés à la construction locale. Les essais sont disponibles sur [le site du projet](https://sialors.ayinamaerik.workers.dev/).

Depuis le dossier de la distribution Mac Apple Silicon, ouvrir **Essayer SiAlors.command** ou utiliser les commandes ci-dessous. La distribution expérimentale n’est pas signée avec un certificat Developer ID ni notariée.

```sh
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=imprimnte"
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=Imprimante et wifi"
```

Pour le développement, `make verifier`, `make comparer` et `make duel` sont les trois entrées. Le protocole linguistique complet est expliqué dans `docs/classement.md`. Les 12 800 temps et les résultats par langue se trouvent dans `docs/mesures`. La prochaine étape de la feuille de route reste la 0.8. Cette livraison s’arrête à la 0.7.1.
