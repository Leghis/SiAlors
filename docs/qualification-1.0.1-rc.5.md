# SiAlors 1.0.1-rc.5 · Compilation, latences et stockage durable

**Décision du 22 décembre 2026 — conserver les deux compilateurs.** La RC5 dépasse le lecteur Go sur six des neuf compilations complètes, en médiane et au P95. Les trois petites règles et workflows restent à l’avantage de Go. La reprise de messages gagne 12,6 % de débit face au témoin Go optimisé, mais les nouveaux dépôts restent 4,4 % derrière avec `siac`.

[Explorer les délais](https://sialors.ayinamaerik.workers.dev/performances#latences) · [Comparer les dépôts](https://sialors.ayinamaerik.workers.dev/performances#confirmer) · [Apprendre les tranches de prix](https://sialors.ayinamaerik.workers.dev/guide#tarif-envoi)

## 1. Traduire le programme

Les versions A (RC4, révision `028789c`) et B (RC5) passent dans l’ordre ABBA puis BAAB sur un Mac M3 sous macOS 26.6.2, Go 1.27.5. Un processeur logique pour les essais internes. Chaque série de 40 paires chronométrées suit cinq échauffements. Les résultats cumulent 160 mesures par chemin. Ce temps inclut la traduction en mémoire et la vérification. Il exclut le démarrage, le disque et la signature. Les neuf fichiers sont identiques, y compris la source du compilateur. Le lecteur Go lit le langage SiAlors. Aucune mesure de ce tableau ne correspond à la commande go build. Un facteur inférieur à 1 indique un ralentissement.

| Source | SiAlors RC4 (ms) | SiAlors RC5 (ms) | Facteur | Lecteur Go RC5 (ms) |
|---|---:|---:|---:|---:|
| Colisage | 0,0447 | 0,0196 | 2,279 × | 0,0097 |
| Tri des demandes | 0,0438 | 0,0204 | 2,142 × | 0,0104 |
| Relais d’agents | 0,0709 | 0,0289 | 2,449 × | 0,0131 |
| Remises | 0,0366 | 0,0128 | 2,871 × | 0,0149 |
| Anomalies | 0,0443 | 0,0149 | 2,979 × | 0,0175 |
| Prévision stable | 0,0524 | 0,0176 | 2,981 × | 0,0193 |
| Boutique | 0,1532 | 0,0470 | 3,259 × | 0,0553 |
| Achats | 0,5924 | 0,1650 | 3,590 × | 0,2028 |
| Compilateur | 2,1279 | 0,5503 | 3,867 × | 1,3018 |

Le passage de 2,128 à 0,550 ms représente 74,1 % de temps en moins sur la reconstruction du compilateur. Le lecteur Go atteint 1,302 ms sur le même texte. Go reste plus rapide sur les trois fichiers de décision, avec un écart proche d’un facteur deux. Certains petits projets consomment plus de mémoire que la RC4 en échange de la réduction du temps de traduction.

Le socle intègre une traduction native produite par un générateur en Go à partir des instructions vérifiées de la grammaire SiAlors. Les octets de la grammaire doivent correspondre intégralement. Une modification passe par la machine interprétée. Aucun programme déjà compilé n’est mémorisé pour ces essais. Les deux chaînes contrôlent les types et les permissions avant l’exécution.

### 120 sources entièrement nouvelles

Chaque taille comprend quatre échauffements puis 40 fichiers distincts. Chaque atelier applique un seuil et un tarif différents. Les deux lecteurs reçoivent les mêmes octets en alternant l’ordre. Un programme est exécuté après chaque mesure et tous les prix sont vérifiés.

| Nombre de fonctions | Médiane SiAlors (µs) | Médiane Go (µs) | P95 SiAlors (µs) | P95 Go (µs) |
|---|---:|---:|---:|---:|
| 1 | 8,54 | 9,04 | 18,38 | 14,54 |
| 16 | 54,27 | 70,31 | 64,88 | 90,12 |
| 128 | 386,81 | 924,81 | 432,08 | 1 006,00 |

La médiane est meilleure pour SiAlors sur les trois tailles. Pour une seule fonction, son P95 est moins bon. À 128 fonctions, le temps médian baisse de 58,2 % face au témoin Go sur ces fichiers générés. Ce cas présente de nombreuses fonctions courtes et régulières.

### De la commande à l’exécutable Mac

Quand tu lances `siac compiler` ou `siac reconstruire`, tu attends aussi le démarrage du processus, la lecture, les tests intégrés, l’écriture du fichier et sa signature locale. Ce second chronomètre couvre toute la commande. Les deux distributions utilisent SIA2 pour cette étape. Le lecteur Go historique ne fabrique pas d’exécutables, ce qui exclut une attribution de ces temps à ce lecteur.

| Exécutable | Médiane RC4 (ms) | Médiane RC5 (ms) | P95 RC4 (ms) | P95 RC5 (ms) |
|---|---:|---:|---:|---:|
| Colisage | 43,12 | 42,33 | 56,85 | 72,25 |
| Achats | 42,48 | 42,09 | 62,82 | 62,69 |
| Compilateur reconstruit | 44,05 | 42,83 | 51,15 | 49,58 |

Au terminal, le temps médian de reconstruction baisse de 2,8 % sur ce Mac, contre 74,1 % pour la traduction en mémoire. Le P95 du colisage augmente. Ces petits écarts de médiane restent sensibles à l’activité de la machine. Le prochain profil devra isoler le lancement, la copie de la machine et la signature.

Pour chaque cas et chaque version, deux échauffements précèdent vingt mesures. Les deux versions passent à tour de rôle en premier. Chaque commande écrit dans un répertoire temporaire neuf. Les 132 exécutables ont passé une vérification stricte de signature locale hors chronomètre. Pour chaque source et chaque version, toutes les sorties binaires sont identiques. Les compilateurs reconstruits correspondent aux exécutables de départ.

### Modifier le port du service d’achats

| Validation | Médiane (µs) | P95 (µs) | Volume alloué (Kio) |
|---|---:|---:|---:|
| Édition RC4 | 206,98 | 237,29 | 139,6 |
| Édition RC5 | 209,88 | 257,29 | 136,3 |
| Traduction complète RC5 | 167,50 | 220,92 | 319,9 |
| Lecteur Go RC5 | 209,85 | 273,25 | 768,8 |

La validation du document ouvert réutilise 176 traductions de lignes et contrôle à nouveau les types et les permissions. Le chemin de l’éditeur reste interprété. Sa médiane passe de 207 à 210 µs, un léger recul. La compilation complète accélérée de la RC5 est désormais plus rapide que cette retouche. La mémoire allouée reste plus faible en édition. Ce test concerne une retouche précise, sans mesurer un éditeur Go incrémental.

## 2. Exécution et stockage

### Délais sur des données qui changent à chaque lot

Fichiers de 10 000 nombres en mémoire. Le temps comprend la lecture des nombres, le calcul et l’écriture de toutes les réponses en mémoire. Les contrôles de contenu, la compilation et les transferts sont hors chronomètre. Les valeurs sont synthétiques. Les six ordres de passage sont utilisés dix fois. Chaque série comporte cinq échauffements et vingt fichiers mesurés. Les 1 200 observations classées donnent le P95 au rang 1 140 et le P99 au rang 1 188.

| Situation | Mesure (µs) | RC4 | RC5 | Go optimisé | Évolution RC5 face à Go |
|---|---|---:|---:|---:|---:|
| Capteurs | P50 | 100,75 | 100,67 | 190,21 | -47,1 % |
| Capteurs | P95 | 124,50 | 112,46 | 230,83 | -51,3 % |
| Capteurs | P99 | 179,46 | 179,58 | 275,00 | -34,7 % |
| Capteurs | MAXIMUM | 309,17 | 353,46 | 326,00 | 8,4 % |
| Commandes | P50 | 197,50 | 196,88 | 293,44 | -32,9 % |
| Commandes | P95 | 228,17 | 225,50 | 410,88 | -45,1 % |
| Commandes | P99 | 303,88 | 283,62 | 503,50 | -43,7 % |
| Commandes | MAXIMUM | 415,71 | 558,71 | 1 249,21 | -55,3 % |
| Chaîne du froid | P50 | 77,12 | 76,88 | 180,42 | -57,4 % |
| Chaîne du froid | P95 | 112,33 | 92,08 | 221,58 | -58,4 % |
| Chaîne du froid | P99 | 146,00 | 134,75 | 265,71 | -49,3 % |
| Chaîne du froid | MAXIMUM | 173,17 | 233,21 | 424,71 | -45,1 % |
| Expéditions | P50 | 206,79 | 205,71 | 292,54 | -29,7 % |
| Expéditions | P95 | 255,42 | 249,25 | 391,58 | -36,3 % |
| Expéditions | P99 | 347,04 | 367,00 | 421,92 | -13,0 % |
| Expéditions | MAXIMUM | 824,21 | 1 154,92 | 530,54 | 117,7 % |
| Retards | P50 | 103,17 | 104,00 | 192,92 | -46,1 % |
| Retards | P95 | 120,54 | 130,12 | 232,33 | -44,0 % |
| Retards | P99 | 155,96 | 157,04 | 258,83 | -39,3 % |
| Retards | MAXIMUM | 385,46 | 325,42 | 360,62 | -9,8 % |
| Énergie | P50 | 227,60 | 227,17 | 300,75 | -24,5 % |
| Énergie | P95 | 261,50 | 265,38 | 406,83 | -34,8 % |
| Énergie | P99 | 286,12 | 299,50 | 438,83 | -31,8 % |
| Énergie | MAXIMUM | 1 091,25 | 1 909,08 | 630,83 | 202,6 % |

La RC5 devance le témoin Go optimisé sur les six médianes, P95 et P99. Les maxima restent plus élevés pour les capteurs, les expéditions et l’énergie. Le P99 des expéditions augmente de 347 à 367 µs par rapport à la RC4. Les retards rares dépendent de l’activité du système. Les mesures portent sur un seul Mac et ne garantissent pas un délai maximal.

### Comparaison dans les quatre langages

Autre série, avec une graine différente. Quarante fichiers de 10 000 valeurs par situation, après préparation. Les sorties sont comparées intégralement à un calcul indépendant, y compris pour les valeurs juste avant et juste après les seuils.

| Durée médiane (µs) | SiAlors | Go direct | Go optimisé | JavaScript | Python |
|---|---:|---:|---:|---:|---:|
| Capteurs | 100,08 | 592,50 | 188,25 | 5 041,15 | 6 126,75 |
| Commandes | 197,04 | 385,27 | 286,90 | 806,19 | 1 382,92 |
| Chaîne du froid | 74,88 | 210,29 | 180,04 | 647,35 | 848,98 |
| Expéditions | 205,38 | 400,25 | 298,08 | 849,31 | 1 439,12 |
| Retards | 102,23 | 217,21 | 192,19 | 762,00 | 808,06 |
| Énergie | 226,00 | 406,98 | 308,10 | 917,83 | 1 467,23 |

### Stockage SQLite

100 clients sur la boucle locale, 10 000 messages par passage. Chaque campagne parcourt les six ordres de passage deux fois pour A et C, quatre fois pour B. Le tableau donne la médiane des débits, des P95, des P99 et des pics de mémoire observés. C compte les réponses aux rejeux ou conflits, sans nouveau dépôt. La mémoire est échantillonnée et ne représente pas une limite. Le chronomètre s’arrête au reçu du dépôt.

| Campagne et serveur | Réponses/s | P95 (ms) | P99 (ms) | Mémoire (Mio) |
|---|---:|---:|---:|---:|
| A · RC4 | 87 272,5 | 1,928 | 4,271 | 23,2 |
| A · RC5 | 106 063,5 | 1,760 | 4,272 | 23,2 |
| A · Go par lots | 54 207,0 | 4,889 | 5,979 | 18,7 |
| B · RC5 avec siac | 109 360,5 | 1,724 | 2,860 | 25,1 |
| B · RC5 avec le lecteur Go | 106 323,0 | 1,712 | 2,929 | 23,2 |
| B · Go avec insertions multiples | 114 365,0 | 1,576 | 2,816 | 18,0 |
| C · RC4 | 77 130,0 | 1,820 | 2,175 | 23,6 |
| C · RC5 | 200 284,5 | 0,644 | 1,105 | 24,5 |
| C · Go avec vérification groupée | 177 921,0 | 0,724 | 0,994 | 19,2 |

- **Campagne A.** À lecteur identique, le débit médian progresse de 21,5 % par rapport à la RC4. Le P95 baisse de 1,928 à 1,760 ms. Le P99 reste proche de 4,27 ms. Le témoin Go classique utilise une requête par message dans une transaction commune.
- **Campagne B.** Le témoin Go regroupe également les lignes d’une même requête. Sur les douze premiers passages, `siac` atteint 116 657 dépôts/s contre 123 004,5 pour Go. Les douze supplémentaires ont été ajoutés aux mesures initiales. Sur 24 passages, `siac` mène dix fois. Sa médiane de débit est inférieure de 4,4 %. La dispersion est forte, de 43 371 à 127 850 pour `siac` et de 51 164 à 137 775 pour Go. Les deux compilateurs partagent la machine après démarrage.
- **Campagne C.** Chaque serveur retrouve 10 000 messages déjà enregistrés. Sur chaque passage, 9 000 textes identiques doivent être confirmés et 1 000 contenus différents refusés. Le journal initial reste intact. Les deux versions de SiAlors utilisent le lecteur historique. La RC5 traite 159,7 % de réponses en plus par rapport à la RC4. Face à Go, elle mène 11 passages sur 12, gagne 12,6 % de débit et améliore le P95. Go a un meilleur P99 et consomme moins de mémoire.
- **Travail réalisé.** Les serveurs utilisent SQLite WAL et la synchronisation FULL. Go écrit une clé et un contenu. SiAlors vérifie aussi la capacité, l’idempotence et l’état du traitement. Dans cet exercice le traitement renvoie le message reçu. La RC5 écrit le résultat dans la transaction du dépôt. Les traitements ordonnés, les échecs et les appels externes gardent le parcours asynchrone. Le reçu ne garantit pas une livraison distante.
- **Résistance aux arrêts.** Les 1 080 000 dépôts de A et B ont été relus. Les 360 000 réponses aux rejeux et conflits de C sont contrôlées séparément. Un essai séparé par compilateur vérifie l’intégrité de la base après arrêt forcé immédiatement après 64 reçus, puis 64 rejeux identiques et 64 refus de conflits. Un autre interrompt un envoi en cours et vérifie 10 000 clés uniques après reprise. Un échec SQL provoqué en fin de lot fait annuler les insertions précédentes. Aucun essai de coupure électrique ou de défaillance physique du disque.

Une campagne intermédiaire a motivé le contrôle groupé préalable des corps déjà enregistrés. Sur le même Mac, un essai exploratoire interrompu pendant une forte charge système a subi une coupure de connexion. Il n’a pas fourni de série complète et aucune valeur partielle n’entre dans les tableaux. Les campagnes finales ont été réalisées après retour des débits habituels. Un essai sur machine dédiée reste utile pour caractériser les délais de pointe.

### Deux compilateurs, une machine commune

| Programme déjà traduit, 10 000 résultats | RC4 (µs) | RC5 (µs) | Lecteur Go RC5 (µs) |
|---|---:|---:|---:|
| Colisage | 391,77 | 394,40 | 393,04 |
| Tri des demandes | 2 079,65 | 2 089,58 | 2 090,65 |
| Relais d’agents | 1 415,19 | 1 411,23 | 1 411,69 |
| Remises | 2,67 | 2,67 | 2,52 |
| Anomalies | 16,06 | 16,08 | 16,04 |
| Prévision stable | 98,79 | 98,46 | 99,17 |

Le comparatif de règles sur 16 scénarios place le moteur de règles SiAlors, lui-même écrit en Go, devant les programmes Go dédiés dans 12 cas sur un processeur logique et 10 cas sur quatre. Les six scénarios de calcul local restent plus rapides en médiane que les témoins Go directs après préparation. L’avantage varie selon le travail réellement effectué. Sur le premier lot d’emballage, Go compact a l’avantage. Pour les suivants, les médianes de Go compact et SiAlors sont proches.

### Calculs locaux après préparation

| Calcul | SiAlors (ms) | Go direct (ms) | JavaScript (ms) | Python (ms) |
|---|---:|---:|---:|---:|
| Anomalies | 0,0137 | 0,4098 | 4,1363 | 7,7700 |
| Offres | 0,1097 | 0,7010 | 0,5025 | 3,3983 |
| Prévision stable | 0,1018 | 2,0259 | 18,2772 | 22,5533 |
| Rythme cyclique | 0,0136 | 1,2731 | 9,5862 | 17,2984 |
| Consommation par profil | 0,0139 | 0,4409 | 4,2946 | 8,1014 |
| Consommation en hausse | 0,1190 | 0,5154 | 4,3154 | 8,4492 |

## 3. Portée de l’autonomie

Le compilateur de 756 lignes, `compilateur/independant.sialors`, transforme le texte en instructions symboliques SIA2. Il traite notamment fonctions, modules, collections, permissions, services, calculs IA, règles et workflows. La RC4 et la RC5 partagent la même grammaire et la même amorce SIA2. Le générateur natif est vérifié par régénération. Le nouveau compilateur fonctionne sans installation de Go, de Node, de Python et sans appel réseau. Sur macOS, l’assemblage d’un exécutable appelle encore le programme système `/usr/bin/codesign`. La machine et ses pilotes, le contrôle des types, l’édition de liens, les primitives, la spécialisation des règles et les appels au système restent en Go. Reconstruire ce socle depuis ses sources exige encore une chaîne Go et, pour SQLite, un compilateur C.

| Épreuve d’autonomie | Résultat |
|---|---|
| Reconstruction | C0, C1 et C2 sont identiques octet par octet sur le Mac. Même propriété au sein de chacun des deux invités Linux, avec des exécutables propres à leur architecture. |
| Changement du langage | Seule la copie modifiée reconnaît `montrer`. C3 et C4 sont identiques et différents de C2. Le programme produit affiche 33 après suppression du fichier source. Le mot expérimental reste dans le test. |
| Indépendance | Contrôle des symboles de la machine sans les points d’entrée du lecteur de sources historique. Exécution sans chemin vers les outils de développement. |
| Compatibilité | 32 fichiers de programmes, services et mesures, 51 fichiers de décisions et workflows. Comparaison des contrats, des tests, des lots associés quand présents et des sorties locales sans droits. En complément, 101 résultats JSON identiques à la 1.0.0, à la RC1, à la RC2, à la RC3 et à la RC4 sur le terminal de référence. |
| Services | Tests de réservation, rôles et accords, refus de droits manquants, reprise après interruption, 10 000 messages uniques retrouvés. Essais des deux chemins et tests concurrents avec SQLite et PostgreSQL 16.16 en socket Unix privé. |
| Passage de version | Installation interrompue, transfert d’un dossier en attente, refus des dossiers modifiés ou validés, reprise unique et restauration depuis 0.9.0, 1.0.0, la RC1, la RC2, la RC3 et la RC4. |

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

Le nouveau chemin natif a été comparé à l’interpréteur sur 88 fichiers, y compris le compilateur lui-même. Les sorties, opérations et volumes de mémoire logique concordent. Les tests couvrent les limites de budget, une variante de grammaire, les groupes de 1 à 128 messages, les trames incomplètes et l’expiration des reçus. Un test interdit les insertions dans SQLite pour vérifier qu’une reprise intégrale ne réécrit pas les dépôts confirmés.

Le calcul anticipé accepte exclusivement des instructions vérifiées, sans accès aux fichiers ou au réseau. Au plus 4 096 points, 800 000 opérations de préparation et 12 Mio de mémoire logique cumulée pour cette phase. Aucun historique de requêtes ni de sorties n’est conservé. La machine vérifie chaque nouvel indice, conserve les budgets et revient au chemin ordinaire en cas d’incertitude. L’observation pas à pas et l’annulation restent disponibles.

Les essais incluent 220 variantes de remises, le changement d’ordre des entrées, les débordements, la suppression d’un droit dans l’éditeur, les budgets et les exécutions concurrentes. Les cinq campagnes de génération d’entrées totalisent 631 756 exécutions sur la traduction native, les tranches affines, les petits domaines, la traduction et la liaison. Elles n’ont déclenché aucun échec. Un test concurrent vérifie aussi que chaque traduction retrouve son propre texte et qu’aucune référence à la source ne subsiste dans le tampon rendu. L’analyse des dépendances des sources, de la cible WebAssembly et des quatre binaires ainsi que le contrôle npm n’ont remonté aucun signalement. Ces contrôles ont une portée limitée.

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
