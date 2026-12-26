# SiAlors 1.0.0 · De la prévision à l’accord humain

**Édition technique du 22 décembre 2026 · Mac avec puce Apple**
[Essayer les achats](https://sialors.ayinamaerik.workers.dev/decision) · [Compiler un programme](https://sialors.ayinamaerik.workers.dev/compilateur) · [Suivre la formation](https://sialors.ayinamaerik.workers.dev/formation) · [Explorer les mesures](https://sialors.ayinamaerik.workers.dev/performances)

## Le premier essai prend deux minutes

Une boutique prévoit de vendre 20 lampes. Elle en a 12. Le fournisseur le moins cher livre en neuf jours, alors que la boutique a besoin des lampes en sept jours. Il est écarté. L’autre peut livrer en trois jours à 200 € par lampe.

| Situation | Quantité à acheter | Total | Conséquence |
|---|---:|---:|---|
| Pas de réserve | 20 − 12 = 8 | 1 600 € | Un responsable valide |
| Cinq lampes de réserve | 20 + 5 − 12 = 13 | 2 600 € | Un second accord est requis |
| Les deux offres arrivent trop tard | Aucune offre retenue | Aucun engagement | Revoir les fournisseurs |
| Vingt lampes en stock, aucune réserve | 0 | 0 € | La demande s’arrête |

Dans [le simulateur](https://sialors.ayinamaerik.workers.dev/decision#calcul), changez la réserve puis le délai. Le navigateur exécute les fonctions de calcul du vrai service SiAlors. Dans la distribution Mac, ouvrez **Essayer les achats.command**. Le terminal affiche les accès temporaires des trois comptes. Léa soumet, Tom approuve, Inès contrôle, puis Léa confirme en local. Aucun paiement ni ordre à un fournisseur extérieur.

## Pourquoi le choisir

SiAlors est particulièrement utile lorsqu’une décision doit pouvoir être relue ensemble par l’équipe métier et les développeurs. Une personne peut contester le seuil de 2 500 €, comparer deux versions sur des dossiers passés, comprendre l’effet du changement et faire inscrire le cas limite dans les tests. Le même langage décrit la condition, la réponse, l’écran, les rôles et la transaction.

| Besoin | Apport concret | Limite à prendre en compte |
|---|---|---|
| Outil interne et API | Un fichier SiAlors peut décrire le formulaire, l’action et l’écriture en base | La bibliothèque d’interfaces est encore réduite. JavaScript convient mieux à une interface très personnalisée |
| Traitement de lots | Les règles relisent les mêmes données et indiquent la ligne qui explique le résultat | Go conserve l’avantage sur plusieurs boucles générales et certains scénarios |
| Classement privé | L’apprentissage et la prédiction s’exécutent localement sur vos exemples. Un seuil laisse les cas douteux à une personne | Prévoir un contrôle sur les données de son activité. Python dispose de davantage de bibliothèques spécialisées |
| Engagement soumis à accord | Un prix, une identité, un droit ou une révision modifiés peuvent empêcher l’action | Le service d’exemple se limite à un fournisseur retenu, un historique embarqué et un événement local |

**Recommandation** — Commencer par un pilote interne en lecture seule, puis comparer les propositions aux décisions réelles. L’édition technique est disponible. La qualification pour un service critique reste ouverte.

## Chantier 5 · Intelligence locale

### Classement des messages

Un programme écrit en SiAlors lit deux fichiers, construit un modèle versionné puis évalue de nouvelles phrases. Le langage prend en charge jusqu’à 64 catégories. Le test de 60 intentions a été rejoué dans le langage sur six langues, avec un modèle par langue. L’apprentissage utilise 11 514 exemples par langue. Les 2 974 messages de test de chaque langue donnent 17 844 évaluations.

| Langue | Correctes | Erreurs | À relire |
|---|---:|---:|---:|
| Français | 2 205 | 163 | 606 |
| Anglais | 2 275 | 156 | 543 |
| Espagnol | 2 183 | 165 | 626 |
| Swahili | 2 211 | 172 | 591 |
| Arabe | 2 001 | 217 | 756 |
| Hindi | 2 146 | 149 | 679 |

Les résultats utilisent `ia.apprendre` et un seuil de 60 sur 100. En français, 2 205 des 2 368 orientations automatiques sont correctes, soit **93,1 % des dossiers orientés**. Sur les 2 974 demandes reçues, 74,1 % sont correctement orientées, 5,5 % sont mal orientées et 20,4 % partent en relecture. La distinction empêche de masquer les abstentions. Au seuil 0, le moteur commet 452 erreurs et renvoie quatre demandes à une personne. Au seuil 80, ces nombres deviennent 82 et 940.

Le seuil n’est pas une probabilité. La grille de 72 réglages a été choisie sur les 2 033 phrases de développement françaises. Le critère fictif récompense chaque bonne réponse d’un point et compte cinq points de pénalité par erreur. Les paramètres d’origine restent premiers. La variante `ia.renforcer` combine trois ordres d’entraînement. Dans le jeu français de test au seuil 60, elle trouve six bonnes réponses supplémentaires, avec cinq erreurs de moins. Ce résultat n’a pas servi à changer le choix fait sur la validation. Son temps complet mesuré passe d’environ 297 à 745 ms, apprentissage et lancement compris.

Le raccourci de reconnaissance des phrases connues n’apporte aucun gain en validation. Je l’ai laissé hors du moteur. Le classifieur intégré conserve l’autonomie de l’application. Les essais ont utilisé le processeur du Mac, sans Colab, sans poids externes et sans service d’inférence. Le système traite des tâches délimitées de classement et de calcul. Il ne génère pas de texte libre.

**Endurance** — Un million d’appels en 5,96 s sur un cœur, soit environ 168 000 classements par seconde. Les lots de 1 000 prennent 5,31 ms en médiane et 9,47 ms au 95ᵉ percentile. L’apprentissage préalable prend 269 ms. Le test répète les 2 974 messages français. Aucun résultat n’a varié entre répétitions. Ce test de stabilité ne mesure pas la généralisation à un million de messages inconnus.

Les données proviennent de [MASSIVE 1.0, Amazon Science](https://huggingface.co/datasets/AmazonScience/massive). Cette partition de test a déjà servi aux versions antérieures du projet. Les agrégats sont publiés, les phrases du corpus sont exclues de la distribution. [Explorer les seuils](https://sialors.ayinamaerik.workers.dev/ia#intentions) ou consulter [les résultats par catégorie](https://sialors.ayinamaerik.workers.dev/intentions-test.json).

### Prévision à sept jours et détection d’écarts

Le moteur compare six méthodes sur les périodes passées. Il réserve des observations pour estimer l’erreur et la fourchette. Chaque prévision a été évaluée sur les sept jours suivants, sans les incorporer à son historique. Il y a 250 séries par famille, chacune évaluée à 60 dates successives. Chaque ligne ci-dessous couvre donc 15 000 semaines synthétiques. L’écart est l’erreur absolue moyenne en articles sur le total de la semaine.

| Série | SiAlors | Répéter la dernière semaine | Semaines dans la fourchette |
|---|---:|---:|---:|
| Ventes stables | 6,53 | 7,70 | 13 784 |
| Tendance | 7,61 | 9,60 | 13 723 |
| Changement de niveau | 9,69 | 9,98 | 13 751 |
| Semaines alternées | 7,82 | 76,88 | 13 695 |

Au total, 54 953 valeurs sur 60 000 tombent dans la fourchette, soit 91,6 %. Les résultats sont très sensibles à l’alternance. Le gain est faible lors d’une rupture de niveau. Une fourchette passée ne garantit pas les ventes futures. Pour les délais de livraison, `ia.delai` ajuste une droite à une seule variable et signale l’extrapolation. Il reste à le confronter à des livraisons réelles.

Le détecteur simple a retrouvé 3 349 des 4 616 anomalies injectées, avec 455 fausses alertes. En présence d’alternance, il n’en reconnaissait que 249 sur 1 154. D’où l’ajout de `ia.rythme`, qui compare les jours de même phase dans un cycle connu. Sur **15 000 autres semaines simulées** avec un cycle de 14 jours et les mêmes 112 jours d’historique pour les deux méthodes, la détection passe de 303 à **1 227 incidents sur 1 236**. Le prix à payer est de 90 fausses alertes, contre zéro pour le contrôle simple. Ne retenir cette méthode que si la période est connue et vérifiée.

[Relevé chronologique](https://sialors.ayinamaerik.workers.dev/endurance.json) · [Contrôle cyclique](https://sialors.ayinamaerik.workers.dev/cycles.json) · [Principes de validation temporelle](https://otexts.com/fpp3/tscv.html)

## Chantier 6 · Un compilateur modifiable en SiAlors

Le fichier `compilateur/compilateur.sialors` contient le lecteur, l’analyse des expressions, les contrôles de types et de droits, des simplifications et la production d’instructions. Le compilateur fourni `bin/siac` sait traduire sa propre source. L’image initiale a été produite avec la 0.9, première base retenue pour cette reconstruction avec les boucles et les fonctions nécessaires.

Depuis un dossier extrait propre, choisissez des noms de sortie encore libres.

```sh
./bin/siac reconstruire compilateur/compilateur.sialors C1
./C1 reconstruire compilateur/compilateur.sialors C2
cmp ./bin/siac C1
cmp C1 C2
```

Sur le Mac de test, les trois exécutables sont identiques octet pour octet. L’essai de modification ajoute une fonction et personnalise le diagnostic d’une lecture refusée. Le nouveau compilateur affiche le nom de la permission et la ligne 3 au terminal et dans le protocole de l’éditeur. Il produit ensuite une autre génération identique à la sienne.

La reconstruction s’exécute avec un chemin de recherche sans kit de développement. Le conteneur Mac emploie la signature locale du système. La machine à pile, l’assemblage de l’exécutable, les pilotes et le moteur général restent en Go. Les services, les modèles et les modules complets passent encore par `bin/sialors`. L’utilisateur rédige ses applications en SiAlors. La reconstruction de ce premier noyau ne démontre pas que tout le langage est autonome.

## Performances face aux autres langages

Les tableaux concernent **24 scénarios** sur un Mac M3 arm64, avec Go 1.27.5, Node.js 22.20.0 et Python 3.14.6. Les comparaisons de durée et de débit ont des unités et des protocoles différents. Elles ne se combinent pas en un classement global.

### Seize scénarios de règles

Chaque lot contient 10 000 dossiers. On applique deux politiques et on compare les décisions. Les quatre implémentations historiques ont rendu les mêmes 320 000 décisions, dans le même ordre. Ce premier banc autorise un traitement parallèle dans SiAlors. Le second compare avec Go optimisé à budget égal sur les mêmes 16 situations. Chaque série contient 100 durées après échauffement.

| Ressources | Médianes plus basses que Go en 0.9 | En 1.0 |
|---|---:|---:|
| Un processeur logique | 12 sur 16 | 12 sur 16 |
| Quatre processeurs logiques | 9 sur 16 | 11 sur 16 |

À quatre processeurs, Go garde l’avantage sur le rendement, l’export, la qualité, les achats et le colisage. Les écarts modestes peuvent s’inverser selon la charge. Dans le contrôle séparé à dix mesures alternées par version, comparer 10 000 tickets passe de 0,127 à 0,126 ms. Sur 100 000 tickets, le temps augmente de 0,917 à 0,926 ms. [Comparer les médianes et les passages lents](https://sialors.ayinamaerik.workers.dev/performances#duel).

### Quatre programmes sur 10 000 valeurs

Médianes en microsecondes, hors lancement et compilation. Plus petit signifie plus rapide.

| Programme | SiAlors 0.9 | SiAlors 1.0 | Go | JavaScript | Python |
|---|---:|---:|---:|---:|---:|
| Somme | 5,125 | 0,167 | 2,792 | 4,750 | 110,021 |
| Somme de carrés | 5,000 | 0,167 | 2,750 | 7,292 | 233,146 |
| Inventaire de 97 références | 120,980 | 5,354 | 54,208 | 123,375 | 397,104 |
| Remises conditionnelles | 210,770 | 183,417 | 8,604 | 10,709 | 438,208 |

Les deux sommes sont remplacées par des formules vérifiées quand le domaine le permet. L’inventaire réutilise la périodicité. Les témoins historiques conservent leurs boucles. Ces gains dépendent de l’algorithme. Sur les remises, le temps médian baisse de 13 % mais le 95ᵉ percentile augmente de 219,54 à 242,17 µs. Go reste très nettement devant. [Résultats bruts](https://sialors.ayinamaerik.workers.dev/programmes.json).

### Deux nouveaux calculs sur 10 000 lignes

Médianes en millisecondes sur un processeur logique. La colonne initiale mesure la première implémentation de la 1.0 avant réutilisation des objets temporaires. Chaque sortie est vérifiée hors du chronomètre.

| Calcul | SiAlors initial | SiAlors optimisé | Go | JavaScript | Python |
|---|---:|---:|---:|---:|---:|
| Anomalies | 4,493 | 3,222 | 0,521 | 4,172 | 7,369 |
| Offres | 5,807 | 2,874 | 0,659 | 0,367 | 2,854 |

La baisse de temps est de 28 % et 50,5 % respectivement. Le temps des offres reste environ 4,4 fois celui de Go. [Voir les séries](https://sialors.ayinamaerik.workers.dev/intelligence.json).

### Deux scénarios réseau

Cent connexions locales, 10 000 messages de 64 octets et quatre passages alternés. Débit médian en réponses par seconde. Plus grand signifie plus rapide.

| Situation | SiAlors | Go | JavaScript | Python |
|---|---:|---:|---:|---:|
| Réponse directe | 204 394 | 175 820 | 134 154 | 112 905 |
| Écriture durable SQLite | 50 322 | 47 110 par lots | 21 802 | 20 559 |

Le témoin Go avec une écriture par demande atteint 21 975. Les témoins JavaScript et Python utilisent aussi un dépôt individuel. Le service SiAlors regroupe les écritures et traite une file en arrière-plan. La mesure s’arrête au reçu du dépôt. Les 95ᵉ percentiles médians de SiAlors valent 0,90 et 3,17 ms. Les maxima de mémoire observés en médiane sont de 18,70 et 23,88 Mio, contre 14,37 et 18,48 Mio pour Go. Le débit de dépôt de SiAlors baisse de **12,6 %** par rapport aux 57 554 de la campagne 0.9. Le matériel et la charge influencent ces résultats. [Consulter le protocole et les mesures](https://sialors.ayinamaerik.workers.dev/performances#reseau09).

## Sécurité, installation et continuité

- Les tests de concurrence, l’analyse statique et les contrôles d’accès ont réussi. Les scans des dépendances Go, du moteur WebAssembly, des deux exécutables et du site n’ont signalé aucune vulnérabilité connue au moment du contrôle. La revue indépendante reste nécessaire.
- La couverture des instructions mesurée par les tests Go atteint 95,4 % dans les calculs d’intelligence locale, 91,8 % dans le moteur de règles, 83,8 % dans la machine SIA1, 71,1 % dans les programmes et 54,9 % dans les services. Les essais externes de terminal et de navigateur sont distincts. Le test aléatoire du chargeur d’images a exécuté 1 257 562 entrées sans incident détecté.
- Deux comptes ont demandé le dernier article simultanément, sur SQLite et PostgreSQL 18.7. Une seule réservation et un seul événement ont été enregistrés. Après l’arrêt forcé de la messagerie, les 10 000 clés et leurs contenus ont été retrouvés sans doublon. Cette garantie concerne le registre local.
- Prix, stock, destinataire, délai, budget, nouvelle révision, rôle révoqué, dossier d’un autre compte, interruption et deuxième engagement ont été testés. Le serveur relit les faits dans la transaction. L’application doit encore authentifier les personnes réelles et protéger les secrets.
- Les 101 résultats JSON du corpus de compatibilité correspondent à la 0.9. Une activation interrompue a conservé le binaire antérieur. Un dossier en attente a été migré, explicitement validé puis repris une seule fois. Un visa préexistant est refusé. La restauration et le retour en 0.9 ont été testés sur copie SQLite.
- Le stockage SQLite n’est pas chiffré par l’application. Les comptes de démonstration et les serveurs locaux ne constituent pas une identité d’entreprise. Une distribution notariée, une seconde machine physique, des tests prolongés en charge réelle et un audit indépendant restent nécessaires avant de qualifier une exploitation critique.

## Site et apprentissage

Les [52 pages](https://sialors.ayinamaerik.workers.dev/) incluent la page d’erreur et les 32 cas métier. Chaque cas relie trois situations à la ligne qui a produit la décision. Les lecteurs et les éditeurs disposent d’une palette commune. Le guide commence par une [ligne à explorer mot par mot](https://sialors.ayinamaerik.workers.dev/guide). Les menus de choix se parcourent au clavier. Les réponses aux exercices sont alignées et les corrections expliquent le résultat.

Les 24 leçons de base sont suivies de 4 exercices sur les programmes, 4 sur les services, 4 sur les achats et 4 sur la compilation. Les tests Chrome ont vérifié les parcours, les changements de thème et les formats de 320 à 1 440 pixels. Les 227 fichiers servis sur Cloudflare ont été comparés aux empreintes de la construction locale après propagation. Les essais d’usage avec cinq débutants et les contrôles sur téléphones physiques restent à réaliser.

## Refaire les contrôles

Dans l’archive, commencer par `README.md`, `docs/installation.md` et `docs/langage.md`. Les sources du compilateur se trouvent dans `compilateur`, les applications dans `projets` et les relevés dans `docs/mesures`. Les développeurs peuvent exécuter `make verifier` puis suivre `docs/editions.md` et `banc/README.md` pour les comparatifs, le corpus, PostgreSQL et la migration. Le lancement des applications livrées ne nécessite pas d’installer Go, Python ou Node.js.
