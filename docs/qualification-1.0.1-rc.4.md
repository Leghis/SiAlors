# SiAlors 1.0.1-rc.4 · Compilation, latences et stockage durable

**Décision du 22 décembre 2026 — conserver les deux compilateurs.** Le lecteur historique est plus rapide sur les neuf compilations complètes. Pour la modification d’une ligne, le compilateur en SiAlors revient à égalité pratique. La machine commune traite plus vite les quatre flux irréguliers que nos témoins Go optimisés, y compris au P99. Sur disque, regrouper les écritures aide beaucoup les deux implémentations. Go garde l’avantage quand il regroupe aussi les lignes dans une seule requête.

[Explorer les délais](https://sialors.ayinamaerik.workers.dev/performances#latences) · [Comparer les dépôts](https://sialors.ayinamaerik.workers.dev/performances#confirmer) · [Apprendre les tranches de prix](https://sialors.ayinamaerik.workers.dev/guide#tarif-envoi)

## 1. Traduire le programme

Les versions A (RC3, révision `d7fed13`) et B (RC4) passent dans l’ordre ABBA puis BAAB sur un Mac M3 sous macOS 26.6.2, Go 1.27.5. Un processeur logique pour les essais internes. Chaque série de 40 paires chronométrées suit cinq échauffements. Les résultats cumulent 160 mesures par chemin. Ce temps inclut la traduction en mémoire et la vérification. Il exclut le démarrage, le disque et la signature. Chaque compilateur se reconstruit avec son propre texte. Les huit autres fichiers sont identiques. Un facteur inférieur à 1 indique un ralentissement.

| Source | SiAlors RC3 (ms) | SiAlors RC4 (ms) | Facteur | Lecteur Go RC4 (ms) |
|---|---:|---:|---:|---:|
| Colisage | 0,0451 | 0,0448 | 1,007 × | 0,0093 |
| Tri des demandes | 0,0431 | 0,0438 | 0,983 × | 0,0100 |
| Relais d’agents | 0,0724 | 0,0723 | 1,001 × | 0,0143 |
| Remises | 0,0389 | 0,0390 | 0,997 × | 0,0157 |
| Anomalies | 0,0465 | 0,0440 | 1,059 × | 0,0161 |
| Prévision stable | 0,0578 | 0,0520 | 1,111 × | 0,0176 |
| Boutique | 0,1620 | 0,1517 | 1,068 × | 0,0530 |
| Achats | 0,6659 | 0,5880 | 1,133 × | 0,2042 |
| Compilateur | 2,3769 | 2,1218 | 1,120 × | 1,3698 |

La reconstruction en mémoire passe de 2,377 à 2,122 ms, soit 10,7 % de temps en moins. Le lecteur Go met 1,370 ms sur le même texte. Le tri et les remises ont légèrement ralenti en médiane. Les petites sources sont sensibles à la mesure. Sur les remises, le P95 passe de 47,6 à 63,8 µs. Les chiffres détaillés et les allocations sont dans le comparatif HTML.

### Modifier le port du service d’achats

| Validation | Médiane (µs) | P95 (µs) | Volume alloué (Kio) |
|---|---:|---:|---:|
| Édition RC3 | 294,94 | 335,88 | 308,4 |
| Édition RC4 | 213,83 | 264,21 | 139,6 |
| Traduction complète RC4 | 604,90 | 718,29 | 306,8 |
| Lecteur Go RC4 | 214,46 | 328,25 | 769,0 |

La validation du document ouvert réutilise 176 traductions de lignes et contrôle à nouveau les types et les permissions. Le temps médian baisse de 27,5 % et les allocations de 54,7 %. L’écart inférieur à 1 % avec une lecture complète par Go ne départage pas ces chemins. Ce test concerne une retouche précise, sans mesurer un éditeur Go incrémental.

## 2. Exécution et stockage

### Délais sur des données qui changent à chaque lot

Fichiers de 10 000 nombres en mémoire. Le temps comprend la lecture des nombres, le calcul et l’écriture de toutes les réponses en mémoire. Les contrôles de contenu, la compilation et les transferts sont hors chronomètre. Les valeurs sont synthétiques. Les six ordres de passage sont utilisés dix fois. Chaque série comporte cinq échauffements et vingt fichiers mesurés. Les 1 200 observations classées donnent le P95 au rang 1 140 et le P99 au rang 1 188.

| Situation | Mesure (µs) | RC3 | RC4 | Go optimisé | Évolution RC4 face à Go |
|---|---|---:|---:|---:|---:|
| Capteurs | P50 | 147,92 | 100,38 | 189,10 | -46,9 % |
| Capteurs | P95 | 230,33 | 120,79 | 234,42 | -48,5 % |
| Capteurs | P99 | 322,17 | 226,54 | 332,92 | -32,0 % |
| Capteurs | MAXIMUM | 1 325,50 | 878,79 | 1 276,42 | -31,2 % |
| Commandes | P50 | 282,90 | 194,46 | 283,17 | -31,3 % |
| Commandes | P95 | 347,42 | 215,21 | 393,08 | -45,3 % |
| Commandes | P99 | 426,50 | 234,42 | 430,46 | -45,5 % |
| Commandes | MAXIMUM | 1 077,92 | 963,67 | 938,29 | 2,7 % |
| Chaîne du froid | P50 | 131,73 | 76,65 | 177,25 | -56,8 % |
| Chaîne du froid | P95 | 215,00 | 98,25 | 213,88 | -54,1 % |
| Chaîne du froid | P99 | 251,00 | 125,79 | 240,04 | -47,6 % |
| Chaîne du froid | MAXIMUM | 448,83 | 222,00 | 407,88 | -45,6 % |
| Expéditions | P50 | 268,29 | 206,62 | 289,29 | -28,6 % |
| Expéditions | P95 | 335,12 | 239,79 | 385,96 | -37,9 % |
| Expéditions | P99 | 389,38 | 267,50 | 421,04 | -36,5 % |
| Expéditions | MAXIMUM | 957,42 | 432,75 | 782,08 | -44,7 % |

La RC4 est devant le témoin Go optimisé sur les quatre médianes, P95 et P99. Le maximum des commandes reste un peu plus élevé qu’en Go. Les premiers 240 fichiers donnaient 314 µs contre 279 µs au P99 des capteurs. Le résultat s’inverse avec 1 200 fichiers, premiers passages inclus. Les retards rares dépendent aussi du système, du ramasse-miettes et des autres activités du Mac. Ces chiffres ne garantissent pas un délai maximal.

### Comparaison dans les quatre langages

Autre série, avec une graine différente. Quarante fichiers de 10 000 valeurs par situation, après préparation. Les sorties sont comparées intégralement à un calcul indépendant, y compris pour les valeurs juste avant et juste après les seuils.

| Durée médiane (µs) | SiAlors | Go direct | Go optimisé | JavaScript | Python |
|---|---:|---:|---:|---:|---:|
| Capteurs | 101,94 | 594,35 | 190,29 | 5 013,33 | 6 142,69 |
| Commandes | 196,71 | 382,88 | 281,73 | 811,67 | 1 325,10 |
| Chaîne du froid | 75,17 | 194,67 | 175,63 | 643,50 | 763,92 |
| Expéditions | 204,92 | 392,85 | 290,42 | 862,35 | 1 344,12 |

### Stockage SQLite

100 clients sur la boucle locale, 10 000 messages par passage. Chaque campagne parcourt les six ordres de passage deux fois. Le tableau indique les médianes des douze débits, P95, P99 et pics de mémoire observés. La mémoire est échantillonnée et ne représente pas une limite. Le chronomètre s’arrête au reçu du dépôt.

| Campagne et serveur | Dépôts/s | P95 (ms) | P99 (ms) | Mémoire (Mio) |
|---|---:|---:|---:|---:|
| A · RC3 | 56 419 | 2,585 | 3,223 | 24,4 |
| A · RC4 | 102 080 | 1,476 | 1,803 | 23,2 |
| A · Go par lots | 39 061,5 | 4,756 | 5,155 | 18,4 |
| B · RC4 avec siac | 90 742 | 1,683 | 2,575 | 24,2 |
| B · RC4 avec le lecteur Go | 97 329,5 | 1,579 | 1,956 | 23,3 |
| B · Go avec insertions multiples | 123 004,5 | 1,335 | 1,576 | 18,1 |

- **Campagne A.** Avec le lecteur historique, le débit progresse de 80,9 % par rapport à la RC3. Le P99 baisse de 44,1 %. Go par lots groupe des insertions individuelles dans une transaction. Sa dispersion est forte, de 33 147 à 80 047 reçus/s.
- **Campagne B.** Le témoin Go regroupe également les lignes d’une même requête. Il est plus rapide que les deux variantes SiAlors. Le service lancé avec `siac` obtient 26,2 % de débit en moins. Les deux compilateurs partagent la machine après démarrage. Leur écart sur ce relevé ne démontre pas une différence de qualité du code produit.
- **Travail réalisé.** Les serveurs utilisent SQLite WAL et la synchronisation FULL. Go écrit une clé et un contenu. SiAlors vérifie aussi la capacité, l’idempotence et l’état du traitement. Dans cet exercice le traitement renvoie le message reçu. La RC4 écrit le résultat dans la transaction du dépôt. Les traitements ordonnés, les échecs et les appels externes gardent le parcours asynchrone. Le reçu ne garantit pas une livraison distante.
- **Résistance aux arrêts.** Les 720 000 dépôts ont été relus. Un essai séparé par compilateur vérifie l’intégrité de la base après arrêt forcé immédiatement après 64 reçus, puis 64 rejeux identiques et 64 refus de conflits. Un autre interrompt un envoi en cours et vérifie 10 000 clés uniques après reprise. Un échec SQL provoqué en fin de lot fait annuler les insertions précédentes. Une contrainte différée testée au moment de la validation empêche aussi toute confirmation anticipée. Aucun essai de coupure électrique ou de défaillance physique du disque.

Une variante avec un lecteur réseau supplémentaire et un paramètre SQL partagé a été écartée. Son débit médian est tombé à 86 388 dépôts/s avec `siac` dans la campagne B et son P99 a augmenté. La charge du système affectait aussi les témoins.

### Deux compilateurs, une machine commune

| Programme déjà traduit, 10 000 résultats | RC3 (µs) | RC4 (µs) | Lecteur Go RC4 (µs) |
|---|---:|---:|---:|
| Colisage | 395,46 | 388,29 | 388,48 |
| Tri des demandes | 2 046,69 | 2 065,94 | 2 069,67 |
| Relais d’agents | 1 405,90 | 1 426,35 | 1 425,25 |
| Remises | 2,38 | 2,42 | 2,42 |
| Anomalies | 15,88 | 15,33 | 16,04 |
| Prévision stable | 98,21 | 98,29 | 98,29 |

Le comparatif de règles sur 16 scénarios place le moteur de règles SiAlors, lui-même écrit en Go, devant les programmes Go dédiés dans 12 cas sur un processeur logique et 9 cas sur quatre. Les six scénarios de calcul local restent plus rapides en médiane que les témoins Go directs après préparation. L’avantage varie selon le travail réellement effectué. Sur le premier lot d’emballage, Go compact met 29,7 µs contre 145,4 µs pour SiAlors. Pour les suivants, 16,8 µs contre 16,7 µs.

### Calculs locaux après préparation

| Calcul | SiAlors (ms) | Go direct (ms) | JavaScript (ms) | Python (ms) |
|---|---:|---:|---:|---:|
| Anomalies | 0,0134 | 0,4202 | 4,0589 | 7,7168 |
| Offres | 0,1057 | 0,6943 | 0,4860 | 3,3182 |
| Prévision stable | 0,0981 | 1,9636 | 18,0469 | 22,1621 |
| Rythme cyclique | 0,0129 | 1,2834 | 9,3948 | 17,1800 |
| Consommation par profil | 0,0141 | 0,4549 | 4,1986 | 8,0692 |
| Consommation en hausse | 0,1173 | 0,5130 | 4,1852 | 8,4304 |

## 3. Portée de l’autonomie

Le compilateur de 756 lignes, `compilateur/independant.sialors`, transforme le texte en instructions symboliques SIA2. Il traite notamment fonctions, modules, collections, permissions, services, calculs IA, règles et workflows. La précédente image SIA2 exécutée sur la nouvelle machine a produit la nouvelle amorce. Le nouveau compilateur fonctionne sans installation de Go, de Node, de Python et sans appel réseau. Sur macOS, l’assemblage d’un exécutable appelle encore le programme système `/usr/bin/codesign`. La machine et ses pilotes, le contrôle des types, l’édition de liens, les primitives, la spécialisation des règles et les appels au système restent en Go. Reconstruire ce socle depuis ses sources exige encore une chaîne Go et, pour SQLite, un compilateur C.

| Épreuve d’autonomie | Résultat |
|---|---|
| Reconstruction | C0, C1 et C2 sont identiques octet par octet sur le Mac. Même propriété au sein de chacun des deux invités Linux, avec des exécutables propres à leur architecture. |
| Changement du langage | Seule la copie modifiée reconnaît `montrer`. C3 et C4 sont identiques et différents de C2. Le programme produit affiche 33 après suppression du fichier source. Le mot expérimental reste dans le test. |
| Indépendance | Contrôle des symboles de la machine sans les points d’entrée du lecteur de sources historique. Exécution sans chemin vers les outils de développement. |
| Compatibilité | 30 fichiers de programmes, services et mesures, 51 fichiers de décisions et workflows. Comparaison des contrats, des tests, des lots associés quand présents et des sorties locales sans droits. En complément, 101 résultats JSON identiques à la 1.0.0, à la RC1, à la RC2 et à la RC3 sur le terminal de référence. |
| Services | Tests de réservation, rôles et accords, refus de droits manquants, reprise après interruption, 10 000 messages uniques retrouvés. Essais des deux chemins et tests concurrents avec SQLite et PostgreSQL 16.16 en socket Unix privé. |
| Passage de version | Installation interrompue, transfert d’un dossier en attente, refus des dossiers modifiés ou validés, reprise unique et restauration depuis 0.9.0, 1.0.0, la RC1, la RC2 et la RC3. |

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

Le calcul anticipé accepte exclusivement des instructions vérifiées, sans accès aux fichiers ou au réseau. Au plus 4 096 points, 800 000 opérations de préparation et 12 Mio de mémoire logique cumulée pour cette phase. Aucun historique de requêtes ni de sorties n’est conservé. La machine vérifie chaque nouvel indice, conserve les budgets et revient au chemin ordinaire en cas d’incertitude. L’observation pas à pas et l’annulation restent disponibles.

Les essais incluent 220 variantes de remises, le changement d’ordre des entrées, les débordements, la suppression d’un droit dans l’éditeur, les budgets et les exécutions concurrentes. Quatre campagnes de génération d’entrées ont exercé les tranches affines (135 600 exécutions), les petits domaines (48 773), la traduction (33 600) et la liaison (14 773). Elles n’ont déclenché aucun échec. Un test concurrent vérifie aussi que chaque traduction retrouve son propre texte et qu’aucune référence à la source ne subsiste dans le tampon rendu. L’analyse des dépendances des sources, de la cible WebAssembly et des quatre binaires ainsi que le contrôle npm n’ont remonté aucun signalement. Ces contrôles ont une portée limitée.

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
