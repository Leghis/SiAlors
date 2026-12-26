# SiAlors 0.2 · décisions avant implémentation

La cible est de comparer les seuils de 4 h et de 2 h sur 10 000 dossiers en moins de 3 ms en médiane sur le Mac M3 de référence. La version 0.1.0 (70ac333), relancée cinq fois, donne 4,00 ms et 20 311 allocations par lot. Le profil du moteur fait ressortir la validation Unicode, la seconde conversion des entrées et les allocations du lecteur CSV et des identifiants. Le temps de calcul des branches a un poids plus faible.

## Contrat à préserver

1. Une seule bibliothèque Go pour le terminal et WebAssembly. La règle compilée demeure immuable et partageable. La première branche vraie décide. Chaque appel possède ses données et sa table des identifiants.
2. Toute entrée est validée avant décision, même si la règle ne la lit jamais. Les deux versions doivent accepter le dossier. Un dernier enregistrement invalide annule tout le bilan. Pas de résultat métier partiel.
3. Préserver les commandes, le JSON, les 200 détails par défaut et les limites de la 0.1. Les caractères de contrôle en bordure d’identifiant seront désormais rejetés avant suppression des espaces. Chaque ligne physique doit contenir un enregistrement complet. Ces restrictions évitent de masquer des caractères ou de réunir des lignes dans un même champ.
4. Aucun accès au réseau, aux commandes du système ou à l’horloge depuis une règle. Aucune génération de code hôte. Aucun cache persistant des dossiers. Le site reste un atelier de données fictives.

## Flux d’un lot

- **Lecture.** Borner les octets et vérifier l’UTF-8. Les lignes sans guillemets peuvent référencer directement la source le temps de l’appel. Pour les champs cités, conserver la bibliothèque standard avec des limites vérifiées en amont. Les deux chemins doivent appliquer les mêmes contrôles et reconnaître les fins de ligne usuelles.
- **Liaison.** Résoudre l’ordre des colonnes une fois. Partager le décodage seulement si les noms, positions, types et listes ordonnées de choix correspondent exactement. Sinon, chaque règle lit les données avec son propre schéma. Les variables locales sont recalculées pour chaque règle.
- **Évaluation.** Compter par numéro de branche dans un tableau borné. Regrouper ensuite les branches qui rendent le même avis. Comparer le sens des décisions, y compris le libellé des propositions, indépendamment du numéro de ligne.
- **Résultat.** Ne conserver dans le bilan que des copies des identifiants à afficher. L’export local explicite `--jsonl comparer` permet de récupérer tous les changements dans la limite de 100 000 dossiers. Le moteur termine les validations avant que la commande émette la première ligne. Une panne d’écriture doit être signalée.

## Nouvelles expressions

- `quantité > $stock` compare deux champs du même type. Le préfixe distingue un nom de champ d’un choix littéral existant. Les choix doivent partager le même ordre. Aucun mélange automatique de types.
- `remise entre 5 et 12.50` inclut les deux bornes constantes. Rejeter les bornes inversées. `canal dans (web, agence)` admet de 1 à 32 valeurs distinctes. Les deux mots sont reconnus en position d’opérateur pour garder les anciens noms utilisables.
- `décimal` représente un nombre signé au millionième sur 64 bits. Utiliser un point et jusqu’à six chiffres après la virgule. Rejeter les dépassements, exposants et précisions supplémentaires. Aucune conversion en virgule flottante ni aucun arrondi.

## Critères de sortie

| Risque | Vérification |
| --- | --- |
| Modifier les décisions historiques | Comparer le JSON des deux exécutables sur le corpus 0.1, y compris le lot de 10 000 lignes avec 4 960 changements |
| Accepter un champ invalide en accélérant la lecture | Tester les deux chemins CSV, les schémas différents, les contrôles Unicode, les doublons, les quotas et l’erreur sur la dernière ligne |
| Confondre des valeurs décimales | Vérifier les limites signées et comparer des entrées générées à une référence indépendante |
| Introduire des accès concurrents incorrects | Exécuter les tests en concurrence sous le détecteur de courses Go |
| Surévaluer les gains | Conserver les relevés bruts, les médianes et les allocations sur le même matériel et le même générateur. Distinguer moteur natif et atelier |
| Désynchroniser la distribution | Vérifier les programmes, le moteur WebAssembly, le terminal et le contenu de l’archive |

Les fonctions utilisateur, les connecteurs et les actions externes restent hors de cette étape. Une revue indépendante et des essais sur d’autres machines seront nécessaires avant un usage opérationnel.

## Décisions prises après les mesures

Le premier lecteur utilisait plusieurs découpages de chaîne par ligne. Le profil de la 0.2 a justifié un passage unique sur les octets pour le CSV sans guillemets. Un test différentiel compare les cellules au lecteur standard. Le parcours cité continue de s’appuyer sur celui-ci.

Pour les traitements répétés, au plus deux tables d’identifiants vides peuvent être conservées lorsque le lot est estimé entre 1 024 et 32 768 dossiers. Chaque table est retirée de la réserve avant usage. Toutes ses entrées sont supprimées à la fin, y compris en cas d’erreur. Cette réutilisation économise des allocations après le premier passage. Elle ne garantit aucun effacement physique de la mémoire du processus. Les appels concurrents n’attendent pas une table libre.
