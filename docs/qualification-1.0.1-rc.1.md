# SiAlors 1.0.1-rc.1 · Faut-il remplacer le moteur Go ?

**Décision recommandée le 22 décembre 2026 · conserver les deux chemins.** Pour le développement courant, conserver le compilateur Go de `sialors`. Valider `siac` comme compilateur SiAlors pour les projets testés et les essais de distribution. Conserver la machine d’exécution et ses pilotes Go, qui font fonctionner les deux chemins. La diffusion générale en entreprise reste ouverte.

[Comparatif interactif](https://sialors.ayinamaerik.workers.dev/performances#duel-interne) · [Atelier du compilateur](https://sialors.ayinamaerik.workers.dev/compilateur) · [Résultats sur données réelles](https://sialors.ayinamaerik.workers.dev/ia#terrain)

## 1. La décision, composant par composant

| Composant | Vérification | Décision proposée |
|---|---|---|
| Compilateur écrit en SiAlors | Trois générations identiques sur chaque système. Un changement de grammaire persiste sur deux générations. | Valider SIA2 pour les essais et les distributions contrôlées. |
| Compilateur de référence écrit en Go | Plus rapide sur les 9 compilations mesurées. Moins d’octets alloués sur chacune. | Le garder pour l’édition, le débogage, les essais rapides et les comparaisons. |
| Machine d’exécution commune | Sur les 6 lots après compilation, moins de 2 % d’écart entre les médianes. | Conserver les contrôles de types, droits et budgets dans la machine. Une réécriture demanderait une validation distincte. |
| Boucles de calcul | Sur deux calculs autonomes comparés à du Go natif, SiAlors prend 20,05 et 40,31 fois plus de temps. | Cibler le coût des appels, des objets temporaires et des boucles avant de remplacer les primitives Go. |
| Intelligence interne | Les erreurs automatiques baissent sur des SMS anglais. Les prévisions de ventes conservent une forte incertitude. | Garder la décision finale sous contrôle déterministe et humain. Aucun modèle tiers intégré. |

## 2. Comparaison interne

Médianes en millisecondes sur le Mac M3, macOS 26.6.2, Go 1.27.5, un processeur logique pour la machine. La colonne de gauche utilise le compilateur existant ou, pour les deux dernières lignes, une fonction native en Go. La colonne de droite utilise le compilateur écrit en SiAlors. Le rapport divise le temps SiAlors par le temps Go. Un nombre plus petit est préférable.

| Étape | Épreuve | Go (ms) | SiAlors (ms) | SiAlors ÷ Go |
|---|---|---:|---:|---:|
| Compilation | Colisage | 0,0092 | 0,3350 | 36,544 × |
| Compilation | Classement des messages | 0,0101 | 0,3679 | 36,481 × |
| Compilation | Relais de deux agents | 0,0136 | 0,5763 | 42,365 × |
| Compilation | Remises sur prix | 0,0209 | 0,2233 | 10,664 × |
| Compilation | Détection d’écarts | 0,0223 | 0,2603 | 11,688 × |
| Compilation | Prévision sur 12 périodes | 0,0257 | 0,3354 | 13,036 × |
| Compilation | Boutique | 0,0820 | 1,2365 | 15,075 × |
| Compilation | Service d’achats | 0,3021 | 5,1257 | 16,967 × |
| Compilation | Compilateur lui-même | 1,9187 | 24,5297 | 12,785 × |
| Exécution × 10 000 | Colisage | 0,4028 | 0,4033 | 1,001 × |
| Exécution × 10 000 | Classement des messages | 2,0838 | 2,0821 | 0,999 × |
| Exécution × 10 000 | Relais de deux agents | 1,4303 | 1,4318 | 1,001 × |
| Exécution × 10 000 | Remises sur prix | 0,1858 | 0,1849 | 0,995 × |
| Exécution × 10 000 | Détection d’écarts | 2,8473 | 2,8338 | 0,995 × |
| Exécution × 10 000 | Prévision sur 12 périodes | 5,3629 | 5,4471 | 1,016 × |
| Calcul distinct × 10 000 | Choix de l’emballage | 0,0853 | 1,7103 | 20,048 × |
| Calcul distinct × 10 000 | Médiane de 12 ventes | 0,3786 | 15,2616 | 40,312 × |

Les neuf compilations partent des sources en mémoire. La traduction, la résolution des modules, les contrôles et les optimisations sont compris dans la mesure. Le chargement initial du compilateur, l’écriture, la signature locale et le démarrage du processus sont exclus. Pour les six exécutions, les deux programmes sont déjà compilés. La machine d’exécution est la même. Les deux dernières lignes comparent des codes applicatifs écrits séparément avec leurs bibliothèques respectives. La médiane de douze ventes est un calcul plus simple que la prévision complète qui évalue aussi l’incertitude.

Cinq échauffements, puis 40 paires par cas en inversant l’ordre à chaque paire. Le ramasse-miettes est appelé avant chaque participant et hors chronomètre. Au total, 1 360 mesures. L’empreinte des résultats vérifiés figure dans les mesures brutes. Les octets alloués par appel diffèrent de la mémoire résidente du processus. Une seule machine physique a servi au chronométrage. Un petit écart de médiane ne démontre pas de supériorité durable.

[17 lignes, durées, allocations et empreintes](https://sialors.ayinamaerik.workers.dev/autonomie.json). L’archive contient le protocole dans `banc/autonomie` et les relevés dans `docs/mesures/autonomie.json`.

### Face à des applications écrites en Go

| Charge distincte | Résultat |
|---|---|
| 16 comparaisons de règles, 10 000 dossiers par lot | Le moteur spécialisé SiAlors, implémenté en Go, termine devant les programmes Go dédiés dans 12 cas avec un cœur et dans 13 avec quatre. Ces comptes décrivent des médianes. |
| Quatre langages, campagne historique | Les changements et les 320 000 décisions ont été contrôlés dans le même ordre. Le CSV est en mémoire. SiAlors peut travailler à quatre, les trois témoins historiques sont séquentiels. Le duel à ressources égales est séparé. |
| Offre, anomalie, prévision stable, rythme | Go termine devant sur les quatre boucles. Sur 10 000 prévisions stables, 6,14 ms pour SiAlors et 2,05 ms pour Go. Les quatre langages produisent la même sortie contrôlée. |
| Serveur d’écho, 100 connexions | Médiane des quatre débits, environ 84 203 demandes/s pour SiAlors et 138 531 pour Go. |
| File durable, 100 connexions | Environ 33 567 dépôts/s pour SiAlors, 14 611 pour le témoin Go simple et 41 904 pour Go par lots. Le reçu indique un dépôt. Le traitement peut se terminer ensuite. |

[Mesures à ressources égales](https://sialors.ayinamaerik.workers.dev/duel.json) · [Quatre langages](https://sialors.ayinamaerik.workers.dev/comparatif.json) · [Calculs d’intelligence](https://sialors.ayinamaerik.workers.dev/intelligence.json) · [Services](https://sialors.ayinamaerik.workers.dev/services.json).

## 3. Portée de l’autonomie

Le compilateur de 855 lignes, `compilateur/independant.sialors`, transforme le texte en instructions symboliques SIA2. Il traite notamment fonctions, modules, collections, permissions, services, calculs IA, règles et workflows. L’ancienne version 1.0.0 a produit la première image. La distribution embarque cette image. Le nouveau compilateur fonctionne sans installation de Go, de Node, de Python et sans appel réseau. Sur macOS, l’assemblage d’un exécutable appelle encore le programme système `/usr/bin/codesign`. La machine et ses pilotes, le contrôle des types, l’édition de liens, les primitives, la spécialisation des règles et les appels au système restent en Go. Reconstruire ce socle depuis ses sources exige encore une chaîne Go et, pour SQLite, un compilateur C.

| Épreuve d’autonomie | Résultat |
|---|---|
| Reconstruction | C0, C1 et C2 sont identiques octet par octet sur le Mac. Même propriété au sein de chacun des deux invités Linux, avec des exécutables propres à leur architecture. |
| Changement du langage | Seule la copie modifiée reconnaît `montrer`. C3 et C4 sont identiques et différents de C2. Le programme produit affiche 33 après suppression du fichier source. Le mot expérimental reste dans le test. |
| Indépendance | Contrôle des symboles de la machine sans les points d’entrée du lecteur de sources historique. Exécution sans chemin vers les outils de développement. |
| Compatibilité | 24 fichiers de programmes, services et mesures, 51 fichiers de décisions et workflows. Comparaison des contrats, des tests, des lots associés quand présents et des sorties locales sans droits. En complément, 101 résultats JSON identiques à la 1.0.0 sur le terminal de référence. |
| Services | Tests de réservation, rôles et accords, refus de droits manquants, reprise après interruption, 10 000 messages uniques retrouvés. Essais des deux chemins et tests concurrents avec SQLite et PostgreSQL 16.16 en socket Unix privé. |
| Passage de version | Installation interrompue, transfert d’un dossier en attente, refus des dossiers modifiés ou validés, reprise unique et restauration depuis 0.9.0 et 1.0.0. |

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

## 4. Intelligence interne et données publiques réelles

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
