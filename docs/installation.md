# Installer SiAlors 2.0.0-dev.8 sur Mac avec puce Apple

Pour construire la version publique depuis les sources, consultez [le démarrage du projet](../README.md#démarrer-depuis-les-sources). La procédure ci-dessous concerne l’archive Mac privée de développement. Conservez votre distribution de référence. Travaillez dans un nouveau dossier et sur des données fictives. La reprise depuis la dev.7 a été vérifiée sur des projets de test. Cet essai ne modifie ni votre installation courante ni le site public.

Dans le dossier extrait, `Bilan.pdf` présente les essais et `Comparatif.html` en reprend les mesures dans une version adaptée au téléphone. Le guide autonome s’appelle `Guide-LLM.txt`. La pièce jointe `Documentation-LLM.txt` contient également la référence et la grammaire. Les fichiers distribués à côté de l’archive portent leur numéro de version.

Pour programmer hors ligne, ouvrez `Editeur.html` dans un navigateur récent. Essayez la galerie ou choisissez vos propres fichiers. Pour un projet, sélectionnez à la fois `principal.sialors` et ses modules. L’éditeur accepte huit modules au plus, 32 Kio par fichier et 256 Kio au total. Saisissez une lettre pour afficher des suggestions. Ctrl ou ⌘ + Entrée exécute le programme principal. Avant de fermer la page, utilisez Ctrl ou ⌘ + S pour télécharger chaque fichier modifié. Les brouillons restent uniquement en mémoire dans cette fenêtre.

Dans `Relais.html`, envoyez le relevé météo à Atlas, coupez la liaison puis demandez le reçu à Orion. Essayez aussi le parcours sans reconnaissance des doublons. Le fichier fonctionne sans réseau. Depuis le terminal, `./bin/siac creer station relais` puis `./bin/siac tester station` vérifient le [service complet](../projets/services/relais/README.md). Les certificats, les comptes et la base sont propres à chaque installation.

Ouvrez `Echeances.html` pour simuler un arrêt avant ou après validation, filtrer cinq dossiers et modifier le calcul d’un jour de retour. Dans les zones de code, le bouton Compléter et Ctrl + Espace ouvrent les propositions sans réseau. La simulation ne modifie aucune base.

Pour essayer les deux scénarios d’IA locale, ouvrez `Vigilance.html`, modifiez le dernier relevé ou retirez le droit après avoir donné le visa. Le registre en mémoire disparaît quand la page est fermée. Le fichier JSON exporté décrit une simulation.

Pour suivre le cours sans lancer d’exécutable, ouvrez `Atelier.html` dans un navigateur récent. Choisissez la sixième étape pour modifier le calcul du tarif et télécharger les deux fichiers et le JSON. `Retours.html` conserve l’exercice à deux fichiers. Ouvrez `Avis.html` pour revoir le dossier à 100 €, simuler un nouveau seuil et exporter le rapport. Les six ateliers embarquent le moteur WebAssembly et fonctionnent hors ligne.

## Créer un programme en français

Depuis la racine extraite, créez un répertoire neuf. Le programme ne demande aucun accès aux fichiers de données ou au réseau.

```sh
./bin/siac creer mon-projet
./bin/siac tester mon-projet
./bin/siac executer mon-projet
```

Vous devez lire « Bonjour SiAlors ». Ouvrez `mon-projet/principal.sialors` pour modifier le nom, puis relancez le programme. Les mêmes commandes fonctionnent avec `sialors`. Le modèle `devis` est désormais explicite. Les projets déjà créés conservent leurs fichiers.

## Premier essai

1. Vérifiez la provenance de la distribution avant de l’ouvrir. Réunissez l’archive, le bilan, le guide LLM et la documentation complète en texte, l’éditeur autonome, les six ateliers HTML, le comparatif HTML, l’archive du site et le fichier de contrôle dans le même dossier. Depuis ce dossier, exécutez `shasum -a 256 -c SiAlors-2.0.0-dev.8-SHA256.txt`. Toutes les lignes doivent indiquer `OK`. Une empreinte seule ne prouve pas l’identité de l’éditeur. Conservez une copie du fichier de contrôle obtenue par un canal de confiance.
2. Décompressez `SiAlors-2.0.0-dev.8-mac-arm64.zip` dans un dossier neuf. Vérifiez `./bin/sialors version` et `./bin/siac version` depuis le dossier extrait. Les deux outils annoncent la version 2.0.0-dev.8. Les binaires possèdent une signature locale macOS. L’archive n’a pas été notariée par Apple. Respectez les contrôles de votre appareil.
3. Lancez **Essayer SiAlors.command** pour tester les calculs sans serveur. **Essayer la boutique.command** et **Essayer les achats.command** créent chacun un service local de démonstration et des clés temporaires. Gardez le terminal privé. Ctrl + C arrête le service et efface ses données temporaires. Les deux démonstrations sont indépendantes.

Pour contrôler les empreintes internes après extraction, lancez `python3 -B scripts/inventaire-v2.py`. Cette vérification lit les exécutables, le moteur compressé, les relevés et les ressources du site. L’essai ordinaire, l’éditeur et les six ateliers ne demandent pas Python.

## Revenir à la dev.7 après l’essai

Pour le profil partagé, utiliser une base neuve et conserver l’installation locale d’origine. La dev.7 ne sait pas utiliser les réservations du profil partagé. Avant de le quitter, interrompre les nouveaux dépôts, consulter `administrer station etat` et `administrer station incidents` avec le rôle propriétaire, rapprocher chaque envoi incertain et arrêter les hôtes. Garder la base et les pièces de contrôle. Une remise en service du projet local ne transfère aucune de ces écritures. Il faut décider du traitement des opérations intervenues entre-temps avant de rouvrir les accès.

Pour un projet local avec changement de schéma, suivre la procédure ci-dessous sur une copie.

Fermez le service et gardez toutes les copies de la base dans un emplacement privé. S’il s’agit du [projet d’échéances](../projets/services/echeances/README.md), suivez sa procédure de rapprochement. Les commandes `siac migration suivi etat --base retours.db` et `siac migration suivi rapprocher LOT --base retours.db` demandent le projet cible. Remplacez `LOT` par l’identifiant du lot appliqué. Avant toute décision, contrôlez les avis, les reçus, les montants et les messages. Le détail de `relire` révèle des données privées.

Le retour de schéma avec la dev.8 conserve les mutations du service et les valeurs des colonnes retirées dans sa base. Reprenez ensuite seulement le projet initial et son exécutable dev.7. Un ancien binaire ne sait pas restituer les nouvelles colonnes. Sur un autre projet, vérifiez la compatibilité avant de remplacer une version. Restaurer un fichier de sauvegarde antérieur à l’essai ne transfère jamais à lui seul les nouvelles écritures. Un envoi externe peut déjà avoir eu lieu. Un avis expiré peut être purgé au redémarrage.

Pour rejouer les deux exercices sans base existante, exécutez `python3 -B scripts/migration.py /chemin/dev7/bin/sialors /chemin/dev7/bin/siac` puis `python3 -B scripts/echeances.py --ancienne /chemin/dev7`. L’exercice sur SQLite utilise uniquement des bases jetables et des clés d’essai temporaires.

## Installation facultative

L’archive s’utilise directement. Pour disposer d’un chemin constant vers la version active sur ce Mac, utilisez un répertoire privé distinct des projets et des données. Depuis le dossier de la distribution vérifiée, lancez les commandes suivantes.

```sh
./scripts/activer.sh "$PWD" ../outils-sialors
../outils-sialors/courant/sialors version
../outils-sialors/courant/siac version
```

Le script est prévu pour macOS et les distributions 0.9.0, 1.0.0, 1.0.1-rc.1, 1.0.1-rc.2, 1.0.1-rc.3, 1.0.1-rc.4, 1.0.1-rc.5, 1.0.1-rc.6, 1.0.1-rc.7, 1.0.1-rc.8, 2.0.0-dev.1, 2.0.0-dev.2, 2.0.0-dev.3, 2.0.0-dev.4, 2.0.0-dev.5, 2.0.0-dev.6, 2.0.0-dev.7 et 2.0.0-dev.8. Il copie uniquement les exécutables. Il vérifie que chaque copie est identique à sa source, vérifie la signature locale et lit les numéros de version. La bascule finale remplace un lien symbolique dans le même répertoire. Si l’opération s’arrête avant la bascule, le lien actif reste en place. Un répertoire incomplet peut rester dans `versions`. Vérifiez son contenu et la cible de `courant` avant toute suppression. Ne pointez jamais le script vers un emplacement partagé ou un dossier de données.

## Mettre à jour une boutique 0.9

- Suspendez les demandes et les consommateurs. Notez la version, les révisions des projets, les identifiants des derniers messages et les opérations externes déjà réalisées. Arrêtez les services. Conservez les sources, modules, verrous et journaux protégés avec les sauvegardes. Conservez les clés dans le dispositif de gestion des secrets de l’organisation.
- Faites une sauvegarde avec le moteur d’origine. Pour la boutique de démonstration standard dans `magasin`, créez la copie dans un dossier encore inutilisé. Pour un projet modifié, partez d’une copie de ses propres sources et verrous.

```sh
./bin/sialors messages magasin expeditions --base boutique.db
./bin/sialors creer secours boutique
./bin/sialors sauvegarder magasin secours/boutique.db --base boutique.db
```

- Préservez la sauvegarde intacte. Travaillez sur une seconde copie. Vérifiez les comptes et les rôles, puis démarrez cette copie en 1.0, sans accès à un système externe. Vérifiez les commandes visibles par leur propriétaire, les stocks, les reçus et l’unicité des événements. Réutilisez un identifiant de demande déjà traité et vérifiez que le reçu reste identique.
- Pour PostgreSQL, faites vérifier une sauvegarde et sa restauration selon les procédures du serveur. L’essai PostgreSQL de cette édition porte sur la concurrence et la propriété des données. L’exercice de restauration livré porte sur SQLite.

## Transférer un dossier protégé depuis la 0.9.0, la 1.0.0, la 1.0.1-rc.1, la 1.0.1-rc.2, la 1.0.1-rc.3, la 1.0.1-rc.4, la 1.0.1-rc.5, la 1.0.1-rc.6, la 1.0.1-rc.7, la 1.0.1-rc.8 ou les dev.1 à dev.7

Cette procédure concerne les workflows historiques. Les avis du nouveau parcours `supervision` sont liés au moteur et aux deux sources. Ils ne se transfèrent pas avec `migrer`. En cas de changement, ouvrir un autre dossier et demander de nouveaux avis.

Le changement de version invalide l’utilisation directe du reçu. Sur un dossier en attente, l’opération explicite `migrer` réserve la place du visa de la version d’origine, conserve l’heure initiale et lie la reprise à la version candidate. Un ancien binaire ne peut plus valider le même dossier après cette étape. Préservez le registre des reçus, ne mélangez pas deux copies actives.

Avec la clé initiale accessible à l’hôte, une identité de relecture distincte de l’auteur et le droit `escalade`, reprenez les arguments exacts du dossier. Les valeurs ci-dessous sont celles du test fictif de migration.

```sh
./bin/sialors workflow migrer exemples/recours/regle.sialors recus A1 v1 auteur "message=montant du paiement" heures=30
./bin/sialors workflow etat exemples/recours/regle.sialors recus A1 v1 auteur "message=montant du paiement" heures=30
```

Le dossier reste en attente. Une validation humaine explicite doit précéder `reprendre`. En cas de refus, de révocation, d’expiration ou de validation antérieure, le transfert automatique est refusé. Rapprochez les opérations réalisées avant de décider d’une éventuelle nouvelle demande.

## Retour de la 1.0 à la 0.9

Arrêtez la 1.0, conservez une copie des changements intervenus depuis la bascule et rapprochez les messages sortants. Depuis la distribution 1.0, passez le chemin du dossier extrait de la 0.9 et la même destination privée à `scripts/activer.sh`. Vérifiez `courant/sialors version` puis redémarrez avec la copie de la base et des sources adaptées à cette version. Les nouveaux dossiers de la 1.0 doivent rester isolés. Ne restaurez pas d’anciens reçus au-dessus de validations ou d’engagements plus récents. Le script ne réconcilie pas les effets externes et ne transfère aucune donnée.

Le contrôle `python3 -B scripts/migration.py /chemin/vers/sialors-0.9.0` réalise l’essai sur des données temporaires. Le [bilan](validation.md) précise les essais effectués et leurs limites.

## Contrôle de la distribution

Dans le dossier extrait, `./scripts/verification-mac.sh` vérifie la signature locale, deux reconstructions du compilateur, une lecture refusée puis autorisée, une règle d’achat, la comparaison de cinq retours et la construction de six services. La commande n’installe aucun programme et ne transfère aucun fichier. Conservez sa sortie pour le test sur une seconde machine. [Préparation d’une distribution signée](revue-independante.md).
