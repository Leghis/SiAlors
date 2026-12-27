# Feuille de route de SiAlors

## 2.0 · Périmètre validé

Le [bilan de la dev.9](bilan-2.0-dev.9.md) indique les essais et les limites. Le périmètre des [six chantiers de la 2.0](architecture-2.0.md) est validé. La qualification de stabilité reste ouverte. La première étape de développement associe les types et le langage généraliste, les applications métier, les données, l’infrastructure, l’intelligence native et l’autonomie des outils. La première preuve commune porte sur un dossier de remboursement fictif. La dernière référence de qualification reste la [RC8](qualification.md).

La [dev.1](bilan-2.0-dev.1.md) a relié une application et une règle. La [dev.2](types-2.0-dev.2.md) étend le premier chantier aux structures et fonctions à plusieurs types, aux clés contrôlées et à la transformation de listes. La [dev.3](architecture-2.0-dev.3.md) distingue les unités, impose la couverture des variantes et ajoute deux contraintes de calcul. Elle optimise aussi les regroupements vérifiés. Les [essais de la dev.3](bilan-2.0-dev.3.md) restent consultables.

### Tâche 1 · Un même projet dans les outils

La [dev.4](architecture-2.0-dev.4.md) relie les fichiers ouverts, localise les erreurs, déduit des signatures de fonctions génériques et préserve les variantes et les unités en JSON. Elle mesure les petites règles, les regroupements par clé textuelle, les groupes vides et le coût de l’échange JSON. Le site d’essai propose six exercices sur les types et 22 comparaisons chronométrées. Les 42 exercices du parcours principal conservent leurs identifiants.

La [dev.4 publiée](publication-site-2.0-dev.4.md) réunit le moteur WebAssembly, les ateliers, les comparatifs et l’accès direct aux documents des assistants. Le [journal](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) reprend les fonctions et les mesures de cette édition.

### Tâche 2 · Expliquer ce que change une nouvelle règle

La [dev.5](architecture-2.0-dev.5.md) associe la preuve à une écriture protégée. Le reçu indique la règle, le moteur, le schéma et le chemin suivi. On peut relire ce reçu, recalculer la décision historique et essayer une nouvelle règle sur les mêmes faits. Les contrôles portent sur l’expiration, les pièces manquantes, les droits, la révocation et l’absence d’effet lors de la simulation.

L’[atelier des avis](https://sialors.ayinamaerik.workers.dev/formation?projet=avis) met en regard les retours, les tickets et les achats. Le comparateur distingue le calcul des avis et l’écriture du rapport. Le [bilan](bilan-2.0-dev.5.md) et le [contrôle du site](publication-site-2.0-dev.5.md) précisent le périmètre vérifié. Aucun temps d’explication par une personne n’a été recueilli. La régularité du stockage et la qualification des autres chantiers restent ouvertes.

### Tâche 3 · Réduire les erreurs que l’IA laisse passer

La [dev.6](architecture-2.0-dev.6.md) explicite la prévision, le dernier relevé, la médiane et l’alerte. Le [lot réservé](mesures/vigilance-v2.json) sépare les six profils, les deux premiers jours et les dossiers sans alerte. L’objectif de baisse de 50 % est atteint sur les groupes sans alerte propres à chaque version. Sur un groupe fixe, la lecture est différente. Le dernier point reste préférable sur les ruptures confirmées.

Pour [les réclamations](../projets/intelligence/reclamation/README.md), la supervision conserve deux versions de modèles, la révision et la politique. La variante élargie commet trois erreurs graves sur les 100 messages de confirmation. Le [réglage prudent](https://sialors.ayinamaerik.workers.dev/formation?projet=vigilance) laisse 94 dossiers à relire. Aucun temps de travail humain n’a été relevé. [Mesures et limites](bilan-2.0-dev.6.md) · [Publication](publication-site-2.0-dev.6.md).

### Tâche 4 · Faire évoluer les données sans perdre l’historique

La [dev.7](architecture-2.0-dev.7.md) relie les jours civils, les durées, les décimaux et les champs facultatifs depuis les règles jusqu’au stockage. Le [projet de retours](../projets/services/echeances/README.md) montre les filtres, la pagination et une jointure privée. Les contrôles couvrent SQLite et PostgreSQL, les coupures, la reprise, le retour de schéma et la conservation des écritures ultérieures.

L’[atelier](https://sialors.ayinamaerik.workers.dev/formation?projet=echeances) sépare la simulation et les programmes exécutés localement. L’[accueil](https://sialors.ayinamaerik.workers.dev/#comprendre) ouvre 24 exemples éditables. La formation offre 42 étapes et 24 leçons de règles. Les éditeurs du site disposent d’une aide contextuelle dès la première lettre. L’éditeur autonome charge un projet dans un navigateur sans connexion. Une application de bureau installable reste une piste à explorer. Les [mesures](bilan-2.0-dev.7.md) et la [publication](publication-site-2.0-dev.7.md) distinguent les essais automatisés sur copies, les invités Linux sans réseau et les limites de la validation.

### Tâche 5 · Reprendre un service après la panne d’un hôte

La [dev.8](architecture-2.0-dev.8.md) ouvre un profil privé à deux hôtes autour de PostgreSQL. Le service retrouve ses reçus par titulaire, conserve l’ordre des messages et écarte les fins de traitement périmées. Le retrait des droits s’applique aux deux hôtes sans redémarrage. L’exploitant peut examiner une livraison incertaine et la rapprocher du registre distant.

Dans la dev.8, la [formation](https://sialors.ayinamaerik.workers.dev/formation#etape-43) comptait 45 étapes de programmation et 24 leçons de règles. Le [projet météo](../projets/services/relais/README.md) relie une simulation, le service complet et un client Node.js. Les [mesures](bilan-2.0-dev.8.md) et la [publication](publication-site-2.0-dev.8.md) distinguent les calculs, les essais du [banc privé](../banc/relais/README.md) et les limites de la machine commune. La panne de PostgreSQL bloque les deux hôtes. La reconnaissance des doublons dépend de la destination.

### Tâche 6 · Installer, compiler et revenir à l’édition précédente

La [dev.9](architecture-2.0-dev.9.md) introduit une [cible de calcul native](calcul-natif.md), des [paquets d’essai privés](installation.md) avec signature locale et repli dev.8, et une [extension pour Visual Studio Code](../editeur/vscode/README.md). La machine de départ et les services restent écrits en Go. Les calculs compatibles peuvent devenir des exécutables qui n’embarquent plus cette machine. Les [relevés](bilan-2.0-dev.9.md) distinguent les résultats sur un Mac et ses deux invités Linux de la qualification sur des postes physiques indépendants.

La [formation](https://sialors.ayinamaerik.workers.dev/formation) réunit 54 exercices de programmation et 24 leçons sur les règles en 17 chapitres. Le premier des 25 exemples est un [trajet fictif](https://sialors.ayinamaerik.workers.dev/?programme=conduite#comprendre). La [relecture du contenu](relecture-2.0-dev.9.md) est à renouveler lors de chaque évolution, y compris quand le nombre d’exemples ne change pas.

La phase avec des débutants et une équipe reste ouverte à des volontaires. Le propriétaire a choisi un [kit autonome](../distribution/guide-essai.md) sans sollicitation externe. L’adoption, la [revue indépendante](revue-independante.md), la signature de diffusion et la notarisation ne sont pas acquises. Cette étape ne déclenche aucun passage automatique en version stable.

## Historique des jalons

La 0.8 ouvre le canevas des six chantiers validés. Les jalons regroupent chacun deux chantiers. Les numéros historiques restent inchangés. La ligne 0.5 distingue les fonctions effectivement livrées avec cette édition et le complément disponible en 0.6.

| Version | Objectif principal | État et vérification |
| --- | --- | --- |
| 0.1 | Moteur de décision, syntaxe, tests et simulations | Disponible. [Support et six tickets](../exemples/support) |
| 0.2 | Enrichissement du langage et optimisation des performances | Disponible. Comparaisons, intervalles, décimaux, lots et [mesures](validation-0.7.1.md) |
| 0.3 | Fonctions, collections et modules | Disponible. [Réparation](../projets/reparation) et [achats](../projets/achats) |
| 0.4 | Permissions et architecture de sécurité | Disponible. Capacités, contrôles, traces et [double validation ajoutée en 0.6](../hote/double.go) |
| 0.5 | Automatisation, API et connecteurs | Complété en 0.6. Les accords et lots étaient présents. [Service HTTP, CSV, JSON Lines et relais](integration.md) sont maintenant testés ensemble |
| 0.6 | Intelligence artificielle native | Disponible pour le classement de textes. [Modèle local](../exemples/tri/regle.sialors) et [évaluation](mesures/ia.json) |
| 0.7 | Agents IA et workflows | Disponible. [Agents typés, étapes et reprise protégée](workflows.md) et [classement natif](modeles.md) |
| 0.7.1 | Deux défis avant la 0.8 | Disponible. [Calcul parallèle et classement enrichi](validation-0.7.1.md) |
| 0.8 | 1. Langage généraliste et compilation. 2. Bibliothèque et environnement | Disponible en version expérimentale. [Programmes, preuves et limites](architecture-0.8.md) |
| 0.9 | 3. Réseau, concurrence et files durables. 4. Écrans, API et données | Disponible en local, expérimental. [Messagerie, boutique et validations](validation-0.9.md). Audit indépendant à venir |
| 1.0 | 5. Prévisions, raisonnement et agents supervisés. 6. Compilateur en SiAlors | [Qualification de la 1.0.1-rc.8](qualification.md). Compilateur SIA2 autocompilable, machine en Go. Audit et essai en entreprise ouverts |

Les travaux transversaux restent les tests, la sécurité, la performance, la documentation, le site et la formation. Pour les chantiers 5 et 6, valider désormais des données inédites en entreprise, étendre le noyau aux services et reproduire la distribution sur d’autres machines. L’intégration réseau de la 0.9 reste locale pour les écoutes, avec des destinations sortantes déclarées. Les agents utilisent des fonctions locales bornées. Les actions réelles et l’identité des personnes restent sous le contrôle de l’hôte.


## Bilan de la huitième candidate

Le [bilan mesuré](qualification.md) distingue les compilations, les lots et l’enregistrement durable. Les objectifs de médiane des petites compilations et des trois lots visés à quatre processeurs sont atteints sur le Mac de développement. Deux P95 de compilation et le support automatique à quatre restent en retrait. L’avantage en débit sur une série d’écritures continues ne se reproduit pas systématiquement. Poursuivre les essais sur les rafales, les points de contrôle et plusieurs disques.

Le [registre des trois analyses](decisions-rapports-rc8.md) distingue les changements compatibles, les limites et les décisions qui nécessitent une migration. À l’ouverture de la 2.0, commencer par démontrer un remboursement décidé par une règle au sein d’une action, étendre le stockage typé avec retour arrière, puis vérifier un service intégrant recherche, pagination et effets différés. Leur état à la fin de la RC8 est conservé ici comme point de départ.

La première étape pour apprendre est [un programme en trois lignes](https://sialors.ayinamaerik.workers.dev/debuter). Faire ensuite observer le parcours sans assistance par des débutants et relever les étapes bloquantes avec leur accord.

## Avant toute mise en production

Faire participer cinq personnes au même exercice, avec le tableur puis avec SiAlors, en alternant l’ordre des outils. Leur demander de changer le seuil et de distinguer un accusé automatique d’une réponse humaine. Mesurer le temps et les erreurs. Le critère proposé est de voir au moins quatre personnes réussir en dix minutes sans aide, avec moins d’erreurs qu’au tableur, et deux personnes souhaiter réessayer. Les résultats restent à recueillir.

## Progression par domaine

| Domaine | Ce que fait la version 1.0 | Étape suivante et critère de sortie |
| --- | --- | --- |
| Support | Lit des exports et compare la priorité avant et après | Importer en lecture seule un export anonymisé et faire valider chaque différence par l’équipe |
| Agents IA | Sélectionne les outils typés, transmet les résultats et suspend les propositions protégées | Faire produire au service de test une révision de chaque brouillon et vérifier les modifications de pièces jointes et de destinataires |
| Données | Oriente les fiches selon deux indicateurs | Calculer les indicateurs sur un jeu de référence et mesurer les rapprochements incorrects |
| Commerce | Réserve le dernier article et prépare un événement par commande | Vérifier le canal et le stock sur une boutique de test, sans modifier une commande réelle |
| DevOps | Simule le circuit de relecture | Ajouter un rapport de contrôle dans un dépôt de test et bloquer toute publication automatique |
| Apprentissage | Explique une première consigne sans code, corrige vingt-quatre leçons, deux mini-projets et un projet en deux fichiers | Observer des débutants puis ajouter une intégration à une application hôte avec des vérifications progressives |

## Moteur et distribution

La 0.2 ajoute les comparaisons entre champs, les intervalles, les listes de constantes et les nombres décimaux exacts. Les diagnostics indiquent les incompatibilités de types. La commande locale peut exporter tous les changements en JSON Lines. Les contrôles de compatibilité et la méthode de mesure sont dans [le bilan](validation-0.7.1.md).

La 0.3 intègre les fonctions typées, les calculs exacts, les listes et les modules. [Le projet de réparation](../projets/reparation) les utilise ensemble. La 0.4 ajoute les [structures, capacités, erreurs métier et traces](architecture-0.4.md). La [0.5](architecture-0.5.md) vérifie les dates et les refus attendus. Elle propose un lot réutilisable et un accord local à usage unique dans une application Go. Avant de brancher un système réel, il reste à tester l’intégration avec un fournisseur d’identité, la gestion des révisions et des révocations, la conservation des données et l’autorisation de l’action finale. L’historique reste local et modifiable.

Maintenir les [scénarios historiques](../banc/README.md), en ajouter à chaque édition et mesurer d’autres machines. Suivre les coûts des comparaisons à identifiants numériques et le cas des cartons. Évaluer la robustesse du classement intégré sur des messages inédits représentatifs. Prévoir une revue indépendante et une distribution signée.

## Du premier exercice aux projets autonomes

Les vingt-quatre leçons de décision, les quatre exercices de programmes, les quatre exercices de services et les huit exercices de décision et de compilation permettent de découvrir les conditions, les calculs, les fonctions, les structures et les contrôles. Les deux mini-projets montrent comment lire une différence et corriger un fichier. Le projet d’achat peut démarrer depuis deux pages blanches. La 0.8 permet de partager une bibliothèque locale et de construire un exécutable sans exiger d’écrire du Go. Un parcours avancé devra aussi apprendre à mesurer, diagnostiquer une erreur et définir la frontière entre le programme et les droits de son application. Observer des débutants et des équipes techniques avant de présenter ce parcours comme une formation complète.

Le [dépôt public](https://github.com/Leghis/SiAlors) réunit les sources sur la branche `main`. Le [site](https://sialors.ayinamaerik.workers.dev/) utilise l’adresse Cloudflare du projet.
