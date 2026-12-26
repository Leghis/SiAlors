# SiAlors 1.0.1-rc.3 · Compilation, premier lot et fichiers irréguliers

**Les deux compilateurs sont conservés.** Au 22 décembre 2026, le compilateur écrit en SiAlors se reconstruit en 2,34 ms, contre 4,13 ms en RC2. Le lecteur historique garde l’avantage pour les neuf compilations complètes. L’exécution des lots préparés approche celle des deux variantes Go les plus optimisées. La première exécution des médianes et les deux nouveaux flux progressent particulièrement. Le premier lot de colis et les temps de réponse les plus lents des fichiers restent des points faibles.

[Comparateur de lots](https://sialors.ayinamaerik.workers.dev/performances#lots-repetes) · [Capteurs et commandes](https://sialors.ayinamaerik.workers.dev/performances#valeurs-melangees) · [Exercice sur les capteurs](https://sialors.ayinamaerik.workers.dev/guide#mesures-fichier)

## 1. Traduire le programme

Mesures locales sur un Mac M3 sous macOS 26.6.2, Go 1.27.5, un processeur logique pour les comparaisons internes. Les versions A (RC2, révision 428c131) et B (RC3) passent dans l’ordre ABBA puis BAAB. Par édition et par colonne, quatre séries de 40 temps donnent 160 observations. Les neuf traductions sont complètes avec liaison et contrôles, sur des sources déjà en mémoire, machine chargée. Cinq échauffements, alternance du lecteur Go et du compilateur en SiAlors et nettoyage mémoire avant chaque mesure. Les temporaires nettoyés du compilateur peuvent être réutilisés. Le démarrage du processus, le chargement de l’amorce, la signature et le disque sont exclus.

| Source | SiAlors RC2 (ms) | SiAlors RC3 (ms) | Gain | Lecteur Go RC3 (ms) |
|---|---:|---:|---:|---:|
| Colisage | 0,0531 | 0,0458 | 1,16 × | 0,0095 |
| Tri des demandes | 0,0518 | 0,0433 | 1,20 × | 0,0097 |
| Relais d’agents | 0,0882 | 0,0708 | 1,25 × | 0,0132 |
| Remises | 0,0575 | 0,0404 | 1,42 × | 0,0137 |
| Anomalies | 0,0705 | 0,0475 | 1,48 × | 0,0151 |
| Prévision stable | 0,0901 | 0,0582 | 1,55 × | 0,0170 |
| Boutique | 0,2342 | 0,1624 | 1,44 × | 0,0521 |
| Achats | 1,0366 | 0,6711 | 1,54 × | 0,1965 |
| Compilateur | 4,1267 | 2,3435 | 1,76 × | 1,2920 |

Les huit premiers fichiers sont identiques. Chaque compilateur traduit sa propre source pour le neuvième, passée de 744 à 736 lignes. Les allocations cumulées de cette reconstruction passent de 2,03 à 1,03 Mo, soit environ 49 % de moins. Le lecteur historique alloue 2,90 Mo sur le même fichier RC3. Le volume alloué et la mémoire maximale sont deux mesures distinctes.

Quand seul le port d’écoute du service d’achats change, l’éditeur reprend 176 traductions de lignes, puis revérifie les permissions, imports et types. La médiane passe de 0,366 à 0,297 ms. Une reprise complète dans ce test prend 0,670 ms en SiAlors et 0,207 ms avec le lecteur historique.

Deux séries sont conservées. Les tableaux de cette section et du premier passage utilisent la répétition équilibrée. Le passage initial isolé de 40 mesures figure aussi dans les fichiers `autonomie.json` et `phases.json`. Il présentait une compilation plus lente de la règle de colisage que la RC2. Cet écart ne se retrouve pas sur la série équilibrée.

## 2. Exécuter 10 000 dossiers

### Chemins de traduction

Après traduction, les deux chaînes partagent la machine d’exécution écrite en Go. Les six écarts de médiane sont inférieurs à 2 % pour la RC3. Le colisage passe de 384 à 393 µs entre les deux éditions dans cette mesure. Une différence aussi faible sur cette machine demande confirmation.

| Lot déjà préparé | SiAlors RC2 (µs) | SiAlors RC3 (µs) | Lecteur Go RC3 (µs) |
|---|---:|---:|---:|
| Colisage | 384,33 | 393,31 | 393,25 |
| Tri des demandes | 2 077,56 | 2 073,33 | 2 063,40 |
| Relais d’agents | 1 416,19 | 1 412,44 | 1 414,81 |
| Remises | 2,58 | 2,50 | 2,46 |
| Anomalies | 20,46 | 15,90 | 15,96 |
| Prévision stable | 99,08 | 98,58 | 98,46 |

### Coût de préparation inclus

Pour le premier lot, chaque exécution part d’un programme fraîchement lié qui n’a pas encore été lancé. Les mesures suivantes réutilisent la même instance. Une commande relancée dans un autre processus doit payer la préparation à nouveau. Pour les deux premiers exercices, le programme reçoit le point de départ du lot en argument virtuel. Les 40 départs distincts sont repris à chaque série.

| Calcul | Premier RC2 (µs) | Premier RC3 (µs) | Gain | Suivants RC2 (µs) | Suivants RC3 (µs) |
|---|---:|---:|---:|---:|---:|
| Emballage | 580,92 | 145,60 | 3,99 × | 20,85 | 16,08 |
| Médianes | 944,06 | 42,04 | 22,46 × | 22,00 | 15,19 |
| Anomalies | 326,85 | 27,38 | 11,94 × | 19,69 | 13,75 |
| Offres | 761,29 | 482,46 | 1,58 × | 108,31 | 104,65 |
| Prévision stable | 637,27 | 117,62 | 5,42 × | 95,96 | 98,12 |
| Rythme cyclique | 3 697,96 | 670,46 | 5,52 × | 3 712,42 | 14,19 |
| Consommation par profil | 636,85 | 36,12 | 17,63 × | 18,88 | 14,17 |
| Consommation en hausse | 5 009,71 | 137,17 | 36,52 × | 4 977,69 | 119,19 |

Les huit premiers lots sont plus rapides. La prévision stable sur les lots suivants passe de 95,96 à 98,13 µs, un recul de 2,3 %. Le calcul cyclique traite rapidement les séries qui se décalent ensemble. Ce gain de spécialisation ne prédit pas celui de séries sans relation entre les observations.

### Trois témoins écrits en Go

| Programme | Colis, premier (µs) | Colis, suivants (µs) | Médianes, premier (µs) | Médianes, suivants (µs) |
|---|---:|---:|---:|---:|
| SiAlors | 145,60 | 16,08 | 42,04 | 15,19 |
| Go direct | 54,73 | 54,73 | 343,60 | 343,60 |
| Go avec table | 41,69 | 35,85 | 65,69 | 34,77 |
| Go compact | 29,48 | 16,60 | 48,77 | 15,33 |

Le témoin direct réserve sa sortie et recalcule chaque réponse. Son temps unique est repris dans les deux colonnes. Go avec table prépare les combinaisons. Go compact prépare également la conversion des petits nombres et écrit les résultats par blocs. Chaque réponse est comparée hors chronomètre. La table de SiAlors est bornée et le temps comprend le comptage des ressources logiques.

Avec les médianes mesurées, l’emballage rattrape Go direct vers le quatrième lot et Go avec table vers le septième. La médiane des ventes est plus rapide dès le premier lot. Les seuils sont estimés en additionnant le premier passage et N − 1 passages suivants. Face à Go compact, les médianes des lots suivants se tiennent à moins de 5 %. Le P95 de SiAlors est de 23,79 µs contre 21,42 µs pour les colis et 18,71 µs contre 17,42 µs pour les médianes. Aucun avantage universel ne peut être conclu.

### Entrées imprévisibles

Quatre séries de cinq échauffements puis dix fichiers mesurés par scénario. Chaque fichier contient 10 000 nombres générés avant le chronométrage. Le coût comprend la lecture du texte en mémoire, sa conversion en nombres, le calcul et le texte des résultats. Il exclut le disque. Chaque participant commun est comparé aux 800 000 réponses attendues sur les lots mesurés.

| Fichier et mesure | SiAlors | Go direct | Go optimisé | JavaScript | Python |
|---|---:|---:|---:|---:|---:|
| Capteurs · P50 (µs) | 167,58 | 579,52 | 187,52 | 4 832,65 | 6 054,92 |
| Capteurs · P95 (µs) | 225,62 | 610,62 | 195,33 | 5 349,38 | 6 484,21 |
| Commandes · P50 (µs) | 262,65 | 374,62 | 274,48 | 796,96 | 1 236,08 |
| Commandes · P95 (µs) | 351,58 | 406,21 | 302,83 | 1 060,00 | 1 334,08 |

Le P95 indique le temps que 95 % des passages ne dépassent pas. Pour les capteurs, Go direct calcule le seuil à chaque relevé. Un témoin qui le prépare une fois prend 210 µs. Le témoin optimisé accélère également la conversion des entiers. Les médianes de SiAlors sont plus basses sur les deux lots, avec un écart inférieur à 5 % pour les commandes. Go optimisé garde les deux meilleurs P95. Sans les transformations du moteur, la référence SiAlors prend respectivement 3,74 et 1,13 ms. La RC2 ne connaissait pas encore cette primitive de lecture.

### Calculs locaux après préparation

Médianes de 100 passages après échauffement pour 10 000 sorties contrôlées une à une. Les programmes Go appellent les mêmes primitives statistiques. Ces comparaisons ne mesurent pas la qualité d’un modèle prédictif.

| Calcul | SiAlors (ms) | Go (ms) | JavaScript (ms) | Python (ms) |
|---|---:|---:|---:|---:|
| Anomalies | 0,0133 | 0,4121 | 4,1571 | 7,8655 |
| Offres | 0,1114 | 0,7270 | 0,5510 | 3,5028 |
| Prévision stable | 0,1021 | 2,0107 | 18,4739 | 22,5674 |
| Rythme cyclique | 0,0129 | 1,2845 | 9,5815 | 17,7948 |
| Consommation par profil | 0,0143 | 0,4663 | 4,2555 | 8,0315 |
| Consommation en hausse | 0,1186 | 0,5191 | 4,2194 | 8,4142 |

### Autres vérifications

| Charge | Bilan |
|---|---|
| 16 comparaisons de règles | Le moteur spécialisé, écrit en Go, termine devant des programmes Go dédiés dans 12 cas sur 16 avec un processeur logique et 9 avec quatre. Les deux scores sont inchangés. |
| Programmes réguliers | SiAlors termine devant les quatre témoins Go directs. Les remises prennent 0,375 µs contre 8,791 µs. Une formule par tranches produit deux totaux, sans lecture de fichier. |
| Écho, 100 connexions | 175 702 réponses/s contre 176 334 en Go, écart inférieur à 1 %. Le précédent relevé donnait 184 933 réponses/s pour SiAlors. |
| File SQLite | Sur quatre passages, 43 250 dépôts/s pour SiAlors, 20 743 pour Go simple et 77 982 pour Go par lots. Le relevé précédent donnait 52 034 dépôts/s pour SiAlors. Le reçu confirme la mise en file et le traitement en arrière-plan peut finir plus tard. |

Un contrôle complémentaire alterne les deux versions et Go par lots douze fois chacun, en passant deux fois par chaque permutation. Le débit médian est de **52 790 dépôts/s en RC2, 50 118 en RC3 et 67 349 en Go par lots**. La RC2 termine devant la RC3 sur 7 des 12 passages. Pour la RC3 seule, le débit va de 12 401 à 59 762. Ce contrôle confirme un point à surveiller, avec un écart médian de 5,1 % entre éditions. La forte dispersion empêche d’attribuer précisément la cause à une modification du compilateur. Les mesures de remise en file et les temps individuels sont dans `docs/mesures/alternance.json`. Les 360 000 dépôts de ce contrôle ont été relus.

[Synthèse équilibrée](https://sialors.ayinamaerik.workers.dev/mediane160.json) · [Mesures individuelles](https://sialors.ayinamaerik.workers.dev/repetitions.json) · [Entrées mélangées](https://sialors.ayinamaerik.workers.dev/flux.json) · [Règles](https://sialors.ayinamaerik.workers.dev/duel.json) · [Calculs](https://sialors.ayinamaerik.workers.dev/intelligence.json) · [Réseau](https://sialors.ayinamaerik.workers.dev/services.json)

## 3. Portée de l’autonomie

Le compilateur de 736 lignes, `compilateur/independant.sialors`, transforme le texte en instructions symboliques SIA2. Il traite notamment fonctions, modules, collections, permissions, services, calculs IA, règles et workflows. La précédente image SIA2 exécutée sur la nouvelle machine a produit la nouvelle amorce. Le nouveau compilateur fonctionne sans installation de Go, de Node, de Python et sans appel réseau. Sur macOS, l’assemblage d’un exécutable appelle encore le programme système `/usr/bin/codesign`. La machine et ses pilotes, le contrôle des types, l’édition de liens, les primitives, la spécialisation des règles et les appels au système restent en Go. Reconstruire ce socle depuis ses sources exige encore une chaîne Go et, pour SQLite, un compilateur C.

| Épreuve d’autonomie | Résultat |
|---|---|
| Reconstruction | C0, C1 et C2 sont identiques octet par octet sur le Mac. Même propriété au sein de chacun des deux invités Linux, avec des exécutables propres à leur architecture. |
| Changement du langage | Seule la copie modifiée reconnaît `montrer`. C3 et C4 sont identiques et différents de C2. Le programme produit affiche 33 après suppression du fichier source. Le mot expérimental reste dans le test. |
| Indépendance | Contrôle des symboles de la machine sans les points d’entrée du lecteur de sources historique. Exécution sans chemin vers les outils de développement. |
| Compatibilité | 28 fichiers de programmes, services et mesures, 51 fichiers de décisions et workflows. Comparaison des contrats, des tests, des lots associés quand présents et des sorties locales sans droits. En complément, 101 résultats JSON identiques à la 1.0.0, à la RC1 et à la RC2 sur le terminal de référence. |
| Services | Tests de réservation, rôles et accords, refus de droits manquants, reprise après interruption, 10 000 messages uniques retrouvés. Essais des deux chemins et tests concurrents avec SQLite et PostgreSQL 16.16 en socket Unix privé. |
| Passage de version | Installation interrompue, transfert d’un dossier en attente, refus des dossiers modifiés ou validés, reprise unique et restauration depuis 0.9.0, 1.0.0, la RC1 et la RC2. |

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

Les essais incluent 220 variantes de remises, le changement d’ordre des entrées, les débordements, la suppression d’un droit dans l’éditeur, les budgets et les exécutions concurrentes. Quatre campagnes de génération d’entrées ont exercé les tranches affines (149 623 exécutions), les petits domaines (49 658), la traduction (29 544) et la liaison (23 779). Elles n’ont déclenché aucun échec. Un test concurrent vérifie aussi que chaque traduction retrouve son propre texte et qu’aucune référence à la source ne subsiste dans le tampon rendu. L’analyse des dépendances des sources, de la cible WebAssembly et des quatre binaires ainsi que le contrôle npm n’ont remonté aucun signalement. Ces contrôles ont une portée limitée.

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
