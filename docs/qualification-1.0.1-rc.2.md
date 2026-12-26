# SiAlors 1.0.1-rc.2 · Compilation et exécution face à Go

**22 décembre 2026 · Les deux compilateurs restent disponibles.** La reconstruction du compilateur écrit en SiAlors est 5,75 fois plus rapide que dans la première candidate. Le compilateur historique garde la meilleure durée sur les neuf traductions complètes. Sur deux calculs répétitifs, la machine dépasse le programme Go direct après préparation. Une implémentation Go optimisée à la main conserve l’avantage.

[Comparer le nombre de lots](https://sialors.ayinamaerik.workers.dev/performances#lots-repetes) · [Comparer les deux compilateurs](https://sialors.ayinamaerik.workers.dev/performances#duel-interne) · [Atelier](https://sialors.ayinamaerik.workers.dev/compilateur)

## 1. Traduire un fichier et vérifier ses droits

Chronométrages sur le même Mac M3, macOS 26.6.2 arm64, Go 1.27.5, un processeur logique pour le moteur. Pour chaque édition, cinq échauffements puis quarante paires alternées. Le ramasse-miettes passe avant chaque participant hors chronomètre. Les sources sont déjà en mémoire. La liaison, les vérifications et les optimisations sont incluses. Le démarrage, l’écriture du fichier et sa signature sont exclus.

Le lecteur intégré à `sialors` est écrit en Go. `siac` utilise le compilateur SIA2 écrit en SiAlors. Les deux utilisent la même machine écrite en Go. La colonne du gain compare les deux versions de SIA2. La RC1 a été reconstruite depuis `b09574b` et rejouée avant la RC2.

| Source | SIA2 RC1 (ms) | SIA2 RC2 (ms) | Gain | Lecteur Go RC2 (ms) |
|---|---:|---:|---:|---:|
| Colisage | 0,3340 | 0,0622 | 5,37 × | 0,0099 |
| Tri des demandes | 0,3418 | 0,0512 | 6,68 × | 0,0095 |
| Relais d’agents | 0,5737 | 0,0853 | 6,73 × | 0,0130 |
| Remises | 0,2179 | 0,0562 | 3,88 × | 0,0142 |
| Détection des écarts | 0,2496 | 0,0701 | 3,56 × | 0,0165 |
| Prévisions | 0,3174 | 0,0886 | 3,58 × | 0,0192 |
| Boutique | 1,0959 | 0,2308 | 4,75 × | 0,0566 |
| Achats | 4,6120 | 1,0152 | 4,54 × | 0,2034 |
| Compilateur | 23,3986 | 4,0695 | 5,75 × | 1,2344 |

Huit sources sont inchangées. Pour la dernière ligne, chaque compilateur traduit sa propre source, passée de 855 à 744 lignes. Les allocations cumulées de cette reconstruction passent de 7,82 à 2,03 Mo. Le lecteur historique alloue 3,29 Mo pour la même source RC2. Les autres dossiers où SIA2 alloue moins de mémoire que lui sont la boutique et les achats.

Sur quarante changements du port d’écoute des achats, l’éditeur réutilise 176 traductions de lignes. Il met 0,373 ms pour valider le fichier, contre 1,054 ms en reprenant toute la traduction et 0,220 ms avec le lecteur Go. Chaque modification déclenche une nouvelle vérification des types, des imports et des droits.

## 2. Exécuter 10 000 dossiers

### Deux chemins de traduction, une machine commune

| Lot déjà préparé | SIA2 RC1 (ms) | SIA2 RC2 (ms) | Lecteur Go RC2 (ms) |
|---|---:|---:|---:|
| Colisage | 0,3798 | 0,3867 | 0,3870 |
| Tri des demandes | 2,0505 | 2,0452 | 2,0447 |
| Relais d’agents | 1,4086 | 1,4205 | 1,4203 |
| Remises | 0,1847 | 0,0025 | 0,0025 |
| Détection des écarts | 2,6590 | 0,0231 | 0,0231 |
| Prévisions | 4,9405 | 0,0978 | 0,0972 |

Entre les deux traductions de la RC2, les six médianes diffèrent de moins de 1 %. Par rapport à la RC1, les lots de colisage et de relais ont des médianes un peu plus longues. Les autres baissent. Les hausses inférieures à 2 % demandent davantage de répétitions sur d’autres machines avant d’en tirer une conclusion.

### Du premier lot aux suivants

Les cas d’emballage et de médiane reçoivent 40 points de départ différents. Les programmes déjà traduits produisent les 10 000 réponses dans l’ordre. SiAlors lit le départ en argument virtuel, Go reçoit l’entier. Les temps sont en microsecondes. Le premier lot paie la préparation et les suivants réutilisent la même instance.

| Programme | Colis, premier | Colis, suivants | Médiane, premier | Médiane, suivants |
|---|---:|---:|---:|---:|
| SiAlors | 586,12 | 21,42 | 930,65 | 20,38 |
| Go direct | 54,15 | 54,15 | 336,33 | 336,33 |
| Go avec table | 40,27 | 38,75 | 65,27 | 33,88 |
| Go compact | 29,73 | 16,35 | 49,12 | 15,48 |

Le témoin direct réserve la sortie et recalcule chaque réponse. Il n’a aucune préparation et son temps est repris dans les deux colonnes. Le deuxième prépare manuellement les combinaisons. Le troisième prépare aussi la représentation des petits entiers et écrit les résultats par blocs. SiAlors prend ces décisions automatiquement et compte les ressources logiques du programme.

Sur les lots suivants, SiAlors est **2,53 fois plus rapide** pour les colis et **16,51 fois plus rapide** pour les médianes face à Go direct. Le rattrapage du premier lot se situe vers les lots 18 et 3. Face à Go avec table, compter 33 et 66 lots. Ces estimations utilisent le coût du premier lot puis la médiane des suivants. Go compact reste devant. Relancer la commande dans un processus neuf fait repayer la préparation.

La boucle Go historique des deux exercices donne 84,21 et 337,13 µs. SiAlors donne 19,75 et 19,23 µs après échauffement sur ces entrées fixes. La RC1 donnait 1 727,21 et 13 718,35 µs. La comparaison avec entrées variables et sorties optimisées est plus exigeante.

### Six calculs de décision

Pour le premier lot SiAlors, médiane de 40 programmes neufs, compilation exclue. Les autres colonnes indiquent les médianes de 100 passages après échauffement. Temps en millisecondes pour 10 000 résultats vérifiés hors chronomètre.

| Calcul | SiAlors premier | SiAlors suivants | Go | JavaScript | Python |
|---|---:|---:|---:|---:|---:|
| Anomalie | 0,322 | 0,021 | 0,407 | 4,039 | 7,727 |
| Offres | 0,733 | 0,101 | 0,676 | 0,490 | 3,305 |
| Prévision stable | 0,633 | 0,096 | 1,968 | 17,862 | 22,285 |
| Rythme cyclique | 3,701 | 3,693 | 1,263 | 9,354 | 17,024 |
| Consommation par profil | 0,618 | 0,019 | 0,446 | 4,192 | 8,002 |
| Consommation en hausse | 4,882 | 4,671 | 0,512 | 4,233 | 8,362 |

Les deux derniers cas sont nouveaux. Avec 53 profils et 31 écarts possibles, la machine peut préparer 1 643 combinaisons. Une référence qui monte à chaque ligne exige le traitement général. Il prend environ 9,1 fois le temps de Go. Le rythme cyclique aurait 36 519 combinaisons et dépasse le plafond de sécurité. Go y reste environ 2,9 fois plus rapide. Les fonctions statistiques sont communes aux témoins Go et SiAlors.

### Règles, programmes et services

| Charge | Résultat et limite |
|---|---|
| 16 comparaisons de règles, 10 000 lignes CSV | Le moteur spécialisé SiAlors, écrit en Go, gagne 12 fois sur 16 avec un processeur logique et 9 fois avec quatre. La campagne publiée précédemment donnait 12 et 13. Avec quatre, cinq résultats de cette édition sont à moins de 5 % d’écart. Les 16 durées absolues ont baissé pour les deux concurrents entre les campagnes. Cette baisse de classement ne démontre pas un ralentissement du moteur. |
| Quatre programmes réguliers | Les quatre passent devant les témoins directs. Les remises prennent 0,375 µs contre 8,583 µs pour le témoin Go. Cette mesure porte sur deux totaux, avec des plages calculables par tranches. Elle ne représente pas 10 000 achats indépendants lus sur disque. |
| Écho, 100 connexions | Médiane de quatre débits locaux, 184 933 réponses/s pour SiAlors et 180 399 pour Go. Écart de 2,5 % à confirmer. |
| File SQLite, 100 connexions | 52 034 dépôts/s pour SiAlors, 21 426 pour Go simple et 38 795 pour Go par lots. Le reçu confirme la mise en file. Le travail en arrière-plan se termine séparément. |

[Traduction](https://sialors.ayinamaerik.workers.dev/autonomie.json) · [Base RC1](https://sialors.ayinamaerik.workers.dev/base-rc1.json) · [Lots variables](https://sialors.ayinamaerik.workers.dev/phases.json) · [Règles](https://sialors.ayinamaerik.workers.dev/duel.json) · [Calculs](https://sialors.ayinamaerik.workers.dev/intelligence.json) · [Programmes](https://sialors.ayinamaerik.workers.dev/programmes.json) · [Services](https://sialors.ayinamaerik.workers.dev/services.json)

## 3. Portée de l’autonomie

Le compilateur de 744 lignes, `compilateur/independant.sialors`, transforme le texte en instructions symboliques SIA2. Il traite notamment fonctions, modules, collections, permissions, services, calculs IA, règles et workflows. La précédente image SIA2 exécutée sur la nouvelle machine a produit la nouvelle amorce. Le nouveau compilateur fonctionne sans installation de Go, de Node, de Python et sans appel réseau. Sur macOS, l’assemblage d’un exécutable appelle encore le programme système `/usr/bin/codesign`. La machine et ses pilotes, le contrôle des types, l’édition de liens, les primitives, la spécialisation des règles et les appels au système restent en Go. Reconstruire ce socle depuis ses sources exige encore une chaîne Go et, pour SQLite, un compilateur C.

| Épreuve d’autonomie | Résultat |
|---|---|
| Reconstruction | C0, C1 et C2 sont identiques octet par octet sur le Mac. Même propriété au sein de chacun des deux invités Linux, avec des exécutables propres à leur architecture. |
| Changement du langage | Seule la copie modifiée reconnaît `montrer`. C3 et C4 sont identiques et différents de C2. Le programme produit affiche 33 après suppression du fichier source. Le mot expérimental reste dans le test. |
| Indépendance | Contrôle des symboles de la machine sans les points d’entrée du lecteur de sources historique. Exécution sans chemin vers les outils de développement. |
| Compatibilité | 26 fichiers de programmes, services et mesures, 51 fichiers de décisions et workflows. Comparaison des contrats, des tests, des lots associés quand présents et des sorties locales sans droits. En complément, 101 résultats JSON identiques à la 1.0.0 et à la RC1 sur le terminal de référence. |
| Services | Tests de réservation, rôles et accords, refus de droits manquants, reprise après interruption, 10 000 messages uniques retrouvés. Essais des deux chemins et tests concurrents avec SQLite et PostgreSQL 16.16 en socket Unix privé. |
| Passage de version | Installation interrompue, transfert d’un dossier en attente, refus des dossiers modifiés ou validés, reprise unique et restauration depuis 0.9.0, 1.0.0 et la RC1. |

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

Les essais incluent 220 variantes de remises, le changement d’ordre des entrées, les débordements, la suppression d’un droit dans l’éditeur, les budgets et les exécutions concurrentes. Trois campagnes de génération d’entrées ont exercé les petits domaines (83 507 exécutions), la traduction (44 575) et la liaison (37 922). L’analyse des dépendances des sources, de la cible WebAssembly et des quatre binaires ainsi que le contrôle npm n’ont remonté aucun signalement. Ces contrôles ont une portée limitée.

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
