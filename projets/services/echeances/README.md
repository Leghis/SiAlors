# Ajouter une échéance sans perdre les retours

La boutique émet une décision et un événement par retour. Deux titulaires peuvent utiliser le même code. Le projet `avant` ne connaît que le code, la commande, le montant, l’action, son motif, la ligne et l’empreinte de la règle. Le projet parent ajoute trois champs facultatifs, un filtre et une relation privée. Tous les exemples sont fictifs.

[Exercice interactif](https://sialors.ayinamaerik.workers.dev/formation?projet=echeances) · [Projet initial](avant/principal.sialors) · [Projet cible](principal.sialors) · [Règle commune](garantie.sialors) · [Contrat HTTP](../../../docs/mesures/echeances-openapi.json)

[Exemple complet d’intégration depuis un serveur Node.js](../../../exemples/retours-web/README.md) · [Comparer les quatre cas de la boutique](https://sialors.ayinamaerik.workers.dev/formation?projet=echeances#retour-boutique)

## Exercice automatique

Depuis la racine, `make executable` puis `python3 -B scripts/echeances.py` créent des dossiers temporaires privés. Deux titulaires fictifs enregistrent chacun 14 retours. Le test démarre le service initial, suit les 56 écritures tardives, restaure une sauvegarde dans un autre dossier puis revient au premier schéma. Il compare les valeurs et les historiques avant de supprimer les dossiers de test. Les deux versions du terminal sont contrôlées. Pour démarrer et terminer avec les exécutables de la dev.6, ajouter `--ancienne /chemin/vers/dev6`. Le chemin désigne un autre arbre préparé localement.

## Procédure sur une copie privée

1. Relever `siac version`, conserver les deux projets et leurs verrous. S’assurer que le support a la place pour la copie, le journal de transaction et la conservation des colonnes. Arrêter le service et les autres clients de la base. Ne pas transmettre ses journaux, sa configuration de comptes ou ses données à un atelier public.
2. Sur SQLite, utiliser le projet actuel avec `siac sauvegarder avant copie.db --base retours.db`. Ne pas copier un fichier ouvert en ignorant son journal. Pour PostgreSQL, prévoir une sauvegarde complète et une restauration vérifiée dans une base distincte, avec les outils du serveur.
3. Dans un répertoire de travail privé, créer `suivi` avec les fichiers `principal.sialors` et `garantie.sialors` de la version cible. Y placer la base d’essai comme `retours.db` avec des droits 0600. Vérifier les sources et leurs permissions. Pour PostgreSQL, utiliser `base postgres "PG"` dans les deux versions et `--base PG` à la place du nom de fichier. La variable d’environnement contient une connexion autorisée. Ne pas la copier dans les commandes ou le dépôt.

```sh
siac verifier suivi
siac verrouiller suivi
siac migration suivi plan --base retours.db
siac migration suivi essayer --base retours.db
```

Le plan ne lance ni l’API ni la consommation des événements. Il décrit les colonnes, les index, les nombres de lignes et les empreintes du schéma et des données. L’essai recopie les tables concernées dans des tables temporaires du même pilote. Il applique les changements sur ces copies et annule la transaction. Ce test demande un accès en écriture. Il ne remplace pas une sauvegarde. Le numéro `lot` désigne ce schéma et ce contenu précis.

4. Remplacer `LOT` par la valeur rendue par `essayer`. Un changement entre l’essai et l’application oblige à examiner puis refaire l’essai. L’application refait ces contrôles avant de valider en une transaction.

```sh
siac migration suivi appliquer LOT --base retours.db
siac migration suivi etat --base retours.db
```

En cas de coupure, consulter `etat`. Une transaction non validée est annulée par la base. Si le lot est appliqué, répéter la commande pour ce même lot renvoie `nouveau: false`. Un lot revenu ne peut pas être réactivé. Un nouvel essai lui succède. Une seule migration peut être active. Un ajout de champs facultatifs en fin de structure est réversible. Un renommage, une suppression, un déplacement, un changement de clé, de type ou de visibilité requièrent une autre procédure de conservation.

5. Rouvrir le service avec une configuration locale de comptes de test et les autorisations précises déclarées dans le projet. `POST /commandes` accepte `{"code":"C","article":"carnet"}`. `POST /retours` reçoit `{"code":"R01","commande":"C","montant":100.000001,"jours":1}`. Entre 100 et 100,000001 la décision passe de la revue simple à une vérification. Chaque écriture exige une clé d’idempotence. Un rejeu identique rapporte le même reçu. Une autre demande avec cette clé est un conflit.
6. `PATCH /retours/R01` avec `{"echeance":"2028-02-29","attente":"2 h","frais":0.000001}` propose une échéance et un délai. Le délai revient sous la forme `"7200 s"`. Puis `{"attente":null,"frais":0}` conserve l’échéance, efface l’attente et conserve de vrais frais nuls. Sur un objet JSON, `fourni` distingue l’absence de la clé. `valide` distingue l’option contenant une valeur. Après stockage, une colonne SQL ne mémorise que la valeur ou NULL. Le journal garde les états des lignes.
7. `GET /echeances?debut=2028-02-29&finPeriode=2028-03-31&minimum=10&maximum=100.000001&apresCode=&limite=20&inverse=false` sélectionne les deux bornes incluses. Une échéance absente est exclue. Transmettre ensuite à la fois `apresDate` et `apresCode` du dernier résultat. Le tri utilise le jour puis les octets UTF-8 du code. La page suivante se situe strictement après le couple dans le sens choisi. Une insertion en amont ne réapparaît pas. Un déplacement d’échéance peut faire réapparaître ou sauter une ligne. Repartir du début ou travailler sur une copie figée pour un export cohérent.
8. `GET /rapprochements?apres=&limite=20` renvoie les couples retour et commande du même titulaire. Déclarer la relation avec `index commande vers commandes avec Rapprochement` sur la table privée. La jointure interne exclut une cible manquante. Elle ne crée ni référence automatique ni suppression en cascade.

## Rapprocher, puis décider

Arrêter de nouveau le service. Garder aussi une copie de cet état récent. Contrôler le nombre de requêtes, les reçus, les événements et les montants avec les états attendus.

```sh
siac migration suivi rapprocher LOT --base retours.db
siac migration suivi relire LOT --base retours.db
```

`relire` livre au plus 50 mutations par page et indique éventuellement `suite`. Placer cette valeur après `LOT` pour continuer. La séquence est un curseur, les numéros peuvent avoir des trous. Une modification montre l’état avant et après. Une suppression rapporte la dernière ligne et laisse la suppression en vigueur. Chaque mutation renvoie à sa requête et à sa réponse. Le nombre de mutations peut dépasser le nombre de requêtes. Les lignes sans valeur dans les nouveaux champs ne sont pas comptées dans `aExaminer`. Un reçu ou une mutation manquants bloquent le rapprochement. Il s’agit de contrôles de cohérence locale. Une personne qui administre directement la base peut en altérer le contenu.

Si le responsable décide de revenir, lancer `siac migration suivi retour LOT --base retours.db` avec la version cible. Les colonnes ajoutées sont copiées avec leur ligne, leur code et leur titulaire dans une table privée de conservation. Le moteur vérifie cette copie avant de retirer les colonnes actives. Les lignes récentes, y compris les suppressions, restent prises en compte. La restauration d’une copie ancienne à leur place effacerait le travail récent. Relire le lot et vérifier les identifiants, les reçus, les montants et les événements. Remettre ensuite les sources et le verrou du premier projet puis rouvrir la même base.

Après retour, `actuel` d’un lot représente l’inventaire au moment de la conservation. Les écritures ultérieures de l’ancien service ne sont pas rattachées à ce lot. Les colonnes archivées ne sont pas réinjectées automatiquement. Un responsable choisit si elles doivent être reprises, corrigées ou écartées. Une sauvegarde ne révoque aucun envoi externe. Contrôler séparément les événements incertains avant toute répétition.

Le journal de migration, les réponses et les copies peuvent contenir des données personnelles. Limiter les droits d’accès et fixer une durée de conservation adaptée. Les avis ont leur propre échéance. La réouverture normale peut les expirer. Les copies, le journal de migration et les tables de conservation ne sont pas purgés par l’expiration des avis. Ni les mutations faites hors du service ni les modifications de schéma manuelles ne sont prises en charge.
