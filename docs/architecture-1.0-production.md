# SiAlors 1.0 · Qualification avant la 1.1

## Critères arrêtés avant le développement

Point de départ local, étiquette v1.0.0 (175e57f). Le noyau SIA1 sait reconstruire un sous-ensemble de 695 lignes. Le constructeur général copie encore les sources dans l’exécutable puis les recompile. Le premier travail consiste à rendre la chaîne autonome pour les applications et les services. L’application finale doit tourner sans source, sans compilateur installé, sans liaison vers le projet et sans réseau implicite. L’étiquette de travail reste dans la série 1.0. Le numéro ne vaudra pas certification.

### Chaîne de confiance

1. Le compilateur écrit en SiAlors lit une source UTF-8. Il produit des instructions symboliques SIA2, avec opérandes, priorités, appels, contrôle de flux, déclarations et lignes d’origine. Les modules sont explicitement demandés et résolus sous la racine autorisée. Aucun accès libre pour le compilateur en cours d’exécution.
2. Une machine fournie avec la distribution vérifie les instructions et les relie aux registres, aux primitives, aux types et aux pilotes de l’hôte. Ce socle de confiance en Go reste distinct des sources du compilateur. Préserver les droits, les limites de travail, les contrôles d’effet, les écritures atomiques et le refus de remplacer une sortie. Une image altérée ou une référence inconnue doit échouer. Distinguer compilation, édition de liens et vérification du code à l’exécution.
3. Utiliser exceptionnellement l’exécutable 1.0.0 comme amorce. Reconstruire le compilateur C1 à partir de sa source en utilisant C0, puis C2 avec C1. Comparer les images et les exécutables. Modifier la grammaire ou le diagnostic et démontrer la propagation du changement. Refuser de déléguer silencieusement une compilation au lecteur de programmes historique. Conserver ce dernier comme témoin différentiel. Inventorier séparément le moteur déclaratif de règles et de workflows, l’éditeur et le navigateur.
4. Comparer les programmes, modules, fonctions d’ordre supérieur, collections, tests, calculs exacts, IA et services aux sorties historiques. Essais sans PATH de développement et sans sources d’origine, sur machine hôte et systèmes invités isolés si disponibles. Les pilotes SQLite et la signature locale macOS exigent des contrôles propres à leur plateforme.

### Sécurité et distribution

Un contrôle par l’auteur ne vaut pas revue indépendante. Produire l’inventaire des dépendances, un protocole de revue, les résultats des tests de concurrence et de refus, les empreintes, une procédure de signature facultative et un bilan ouvert. Ne pas transmettre de code à un tiers pour certification sans décision du propriétaire. Aucune identité Developer ID n’est disponible sur le Mac. Les tests sur machines virtuelles ne remplacent pas un déploiement physique sur un autre Mac. Références de préparation [NIST SSDF](https://csrc.nist.gov/pubs/sp/800/218/final) et [Apple](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution).

### Intelligence locale

Les contrôles déterministes ont priorité. Distinguer calcul, classification locale et éventuelle proposition neuronale. Un futur composant ne pourra ni obtenir un droit ni produire une action. En cas de désaccord, d’ambiguïté, de panne ou de réponse invalide, demander la relecture. Utiliser un contrat de données borné, versionné et testable avec un substitut local. Aucun modèle tiers intégré ni poids téléchargé. Le projet Colab parallèle reste séparé.

Évaluer deux sources de données réelles publiées par UCI. Le [commerce en ligne](https://archive.ics.uci.edu/dataset/352/online+retail) sert aux prévisions à sept jours. Choisir les références actives sur les 24 premières semaines complètes seulement. Conserver les achats de quantité et de prix positifs. Les quantités négatives et les annulations sont exclues. Comparer à la dernière semaine et à une moyenne des quatre dernières. Réserver les 12 dernières semaines complètes avant toute évaluation finale. Ne pas lire d’identifiants clients. Le [corpus SMS](https://archive.ics.uci.edu/dataset/228/sms+spam+collection) teste le classement local à deux classes. Dédupliquer les textes normalisés et séparer par empreinte des familles normalisées, 70 % apprentissage, 15 % développement et 15 % test. Sur le développement, minimiser un coût explicite de 10 pour un SMS ordinaire signalé, 3 pour un indésirable manqué et 1 pour une relecture. Départager les égalités par moins de fausses alertes puis moins d’abstentions. Évaluer sur test après le choix, publier aussi les régressions. Garder les observations, les identifiants et les textes bruts hors dépôt et hors site. Les démonstrations publiques restent fictives.

Les mesures de la 1.0.0 restent les références. Les scénarios additionnels comparent les mêmes sorties dans les quatre langages. Les performances ne remplacent ni la justesse ni la possibilité de refuser une décision.

### Choix figés avant l’ouverture du lot de test

Le développement a comparé les deux moteurs historiques et un nouveau classifieur qui tient aussi compte des longueurs de suites numériques, devises, proportions de majuscules et signes. Sur 781 SMS de développement, le coût le plus faible vaut 16 avec `ia.apprendreFormes` et les deux seuils à 70, grille de 0 à 90 par pas de 5 avec seuil sensible au moins égal au seuil ordinaire. Pour les ventes, les fenêtres de 1 à 24 semaines essayées en développement favorisent la médiane sur 12 semaines. `ia.prevoirStable` conserve cet horizon, avec 10 erreurs antérieures au maximum, sans ajustement ultérieur. Les prévisions dites incertaines restent dans la mesure. Tous les scores bruts de référence sont conservés.

Empreinte du réglage, des données de développement et des fonctions de calcul avant test, `3afaf343719a0d06548a896250056f958fe2558aabb40daac54940cf7ba78b2b`. Détails dans [les mesures de développement](mesures/terrain-dev.json).
