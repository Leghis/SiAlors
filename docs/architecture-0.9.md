# SiAlors 0.9 · Services et applications

## Critères fixés avant le développement

La 0.8 garde 101 résultats de décision compatibles. Les boucles à branchement sont le point faible observé, avec 289 µs pour 10 000 remises contre 8,58 µs chez le témoin Go. La distribution locale peut déplacer un outil qui lit un CSV, mais ne sait pas réserver une unité entre deux clients. Les règles et les calculs purs doivent rester séparés des écritures. Le site doit permettre de comprendre l’échec aussi bien que le succès, sans envoyer les données de l’atelier à un serveur.

Les chantiers 3 et 4 du canevas sont livrés ensemble. Le serveur doit accepter les clients déclarés, borner leurs ressources et expliquer si un message est acquis, en attente, traité ou incertain. L’écran et l’API partagent strictement la même action. L’exemple de boutique ne doit imposer aucun fichier SQL, Go ou JavaScript à l’auteur.

## Choix de conception

- Conserver le lecteur de mots, les types et les fonctions de programme. Une déclaration `service` est un point d’entrée spécifique. Les déclarations `table`, `file`, `action` et `écran` sont vérifiées avant d’ouvrir un port. Une action est un bloc typé. Seules les actions en transaction peuvent modifier une table ou déposer un événement. Les fonctions ordinaires n’héritent jamais des droits du service.
- Chaque écoute et chaque destination sortante est nommée par le code et accordée au lancement. Les serveurs de cette édition sont locaux. Plafonds initiaux de 128 connexions, 64 Kio par message, 8 traitements simultanés par file, 100 000 messages en attente, 3 nouvelles tentatives par défaut, délais de lecture et d’écriture. Prévoir un arrêt sur annulation, une file saturée, des trames incomplètes et un traitement interrompu.
- La file et les lignes métier sont dans la même base. SQLite local en WAL et synchronisation complète, PostgreSQL optionnel. Requêtes paramétrées, identifiants contrôlés, transaction unique par commande et identifiant stable de nouvelle tentative. Ne confirmer un dépôt qu’après validation sur disque. Une clé déjà utilisée avec un autre contenu est un conflit. Un effet distant incertain ne doit être rejoué automatiquement que pour une destination qui déduplique.
- Séparer champs publics, rôle et propriétaire. Contrôler l’identité et le type au serveur, ne mettre aucun secret dans un écran, refuser la lecture des objets d’un autre client. Générer le contrat depuis les structures et les routes. Rendre l’état initial côté serveur puis rafraîchir les éléments utiles. Prévoir formulaires accessibles, thèmes et mouvements réduits.
- Conserver la voie de référence de la 0.8 et les vingt scénarios existants. Mesurer séparément communication sans file et accusé durable. Mesurer les réponses au 95e centile, le débit et la mémoire. Comparer les décisions sur les mêmes entrées dans quatre langages. Déclarer les différences entre les implémentations et garder les résultats négatifs.

## Preuves attendues

1. Écrire le client et le serveur en SiAlors, ouvrir cent connexions et rapprocher dix mille messages du journal après une interruption forcée. Aucun doublon enregistré, aucune perte de message confirmé. Vérifier déconnexion, pression, troncature, arrêt et erreur.
2. Faire réserver le même dernier article à deux comptes. Une seule réservation, une seule émission, relecture du résultat sur nouvelle tentative. Contrôler que les deux écrans voient le stock nul et qu’aucun compte ne découvre les commandes d’un autre. Restaurer dans un second dossier et relancer.
3. Tester le site dans les deux thèmes, sur téléphone et au clavier. Conserver les anciennes leçons et le S animé, raccorder les exercices de services aux programmes sources et aux mesures. Ne publier que le site statique et des données fictives.

Les choix de persistance s’appuient sur les [transactions SQLite WAL](https://www.sqlite.org/wal.html), le [mode de synchronisation](https://www.sqlite.org/pragma.html#pragma_synchronous), les [verrous PostgreSQL](https://www.postgresql.org/docs/current/explicit-locking.html) et les recommandations [OWASP sur les requêtes intersites](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
