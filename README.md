# SiAlors

SiAlors est un langage de programmation en français. On y écrit des règles métier, des programmes et des services locaux. Chaque règle peut être accompagnée d’exemples exécutables. Quand une condition change, on peut retrouver les dossiers concernés, la décision prise et la ligne qui l’explique.

**Version d’essai 2.0.0-dev.6** · [Essayer dans le navigateur](https://sialors.ayinamaerik.workers.dev/formation?projet=vigilance) · [Apprendre](https://sialors.ayinamaerik.workers.dev/formation) · [Comparer](https://sialors.ayinamaerik.workers.dev/comparer) · [Référence](docs/langage.md) · [Journal des versions](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) · [Documentation pour les assistants](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.txt?v=2.0.0-dev.6)

## Les retours ont doublé. Que prévoir pour demain ?

Une boutique passe de 100 à 200 demandes. Une pointe isolée et un changement durable commencent de la même façon. Le [programme des retours](projets/intelligence/retours/principal.sialors) compare le dernier relevé, la médiane et la prévision. Son premier diagnostic demande de vérifier le comptage. Deux jours à 200 et 202 donnent une prévision provisoire de 201. Au quatrième jour, l’estimation peut être retenue.

Pour [une réclamation](projets/intelligence/reclamation/README.md), deux classements locaux peuvent suspendre un agent avant le calcul de l’outil. Un score élevé ne lève aucune exclusion. Même si les modèles s’accordent, il faut un visa distinct et le droit au moment de la reprise.

Sur 1 000 ruptures fictives, la dev.6 laisse passer 557 prévisions sans alerte avec une erreur moyenne de 1,81 unité, contre 139 à 79,80 pour la dev.3. Les groupes sont différents. Sur toutes les ruptures, le dernier point reste plus précis. Le tri prudent laisse 94 messages sur 100 à relire. [Voir les erreurs, les contre-exemples et les délais](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#vigilance).

## Un retour de 100 € au dernier jour

```sialors
règle garantie
  entrée montant : décimal
  entrée jours : entier
  si jours > 30 alors proposer "Hors délai"
  si montant > 100.00 alors vérifier
  sinon proposer "Revue simplifiée"
fin
```

La boutique envisage de remplacer `>` par `>=` à la ligne 5. La [règle initiale](exemples/avis/regle.sialors) et la [proposition](exemples/avis/inclusive.sialors) ont chacune leurs tests. Sur les [cinq retours fictifs](exemples/avis/retours.csv), un seul change de circuit.

| Dossier | Règle initiale | Proposition |
| --- | --- | --- |
| R1 · 100 € à J30 | Revue simplifiée, ligne 6 | Vérifier, ligne 5 |
| R2 · 100,01 € à J30 | Vérifier, ligne 5 | Vérifier, ligne 5 |
| R3 · 100 € à J31 | Hors délai, ligne 4 | Hors délai, ligne 4 |

Pour conserver une décision, l’application lie le reçu aux types, aux faits nécessaires, à la version du moteur, à la règle et à ses modules. Un compte autorisé peut vérifier le calcul d’origine et essayer une autre règle sans modifier le dossier, la file ni les accords. Cette fonctionnalité reste expérimentale. Utilisez des données fictives.

## Démarrer depuis les sources

Sur un poste de développement avec Git, Make, Go et un compilateur C pour SQLite, lancez les commandes suivantes. La [configuration testée](#reconstruire) utilise Go 1.27.5. La première construction peut télécharger les dépendances verrouillées dans `go.sum`.

```sh
git clone --branch main https://github.com/Leghis/SiAlors.git
cd SiAlors
make executable
./bin/siac version
./bin/siac executer projets/intelligence/retours
./bin/sialors executer projets/intelligence/validation
./bin/siac supervision aide
./bin/siac avis comparer exemples/avis/regle.sialors exemples/avis/inclusive.sialors exemples/avis/retours.csv
./bin/sialors --jsonl avis comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
```

On obtient cinq paires pour les retours, puis six pour le support. Le second exemple montre quels tickets passeraient en priorité si le délai tombait de quatre à deux heures. Les [clients Go, Python et JavaScript](exemples/avis/README.md) lisent les mêmes résultats. La [commande de consultation](docs/langage.md#relire-recalculer-et-simuler) exige une autorisation du service concerné.

| Pour aller plus loin | Ressources |
| --- | --- |
| Contrôler les avis | [Prévision](projets/intelligence/retours/principal.sialors) · [Deux avis datés](projets/intelligence/validation/principal.sialors) · [Agent et visa](projets/intelligence/reclamation/README.md) |
| Intégrer une règle | [Service de retours](projets/services/retours/README.md) · [Achats et accords distincts](projets/services/achats/README.md) |
| Travailler sur plusieurs fichiers | [Calcul d’un tarif](projets/programmes/offres/README.md) · [Envois](projets/services/envois/README.md) |
| Vérifier les résultats | [Bilan de l’édition](docs/bilan-2.0-dev.6.md) · [Comparatif reproductible](banc/README.md) · [Campagnes de mesures](docs/mesures) |
| Comprendre le moteur | [Architecture](ARCHITECTURE.md) · [Choix de la dev.6](docs/architecture-2.0-dev.6.md) · [Feuille de route](docs/feuille-de-route.md) |
| Utiliser l’archive Mac distribuée séparément | [Installation et vérifications](docs/installation.md) |

Le moteur inclut son classifieur local. Aucune clé d’API, aucun poids à installer et aucun service d’inférence ne sont nécessaires. Une décision automatique peut demander une relecture. Les déploiements critiques, l’audit indépendant et les autres plateformes restent à qualifier.

## Découvrir le langage dans le navigateur

[Accueil](https://sialors.ayinamaerik.workers.dev/) explique une règle avec douze places, [Formation](https://sialors.ayinamaerik.workers.dev/formation) propose un premier programme à modifier et [Comparer](https://sialors.ayinamaerik.workers.dev/comparer) montre la même tâche en SiAlors et dans quatorze autres langages. Essayez aussi [l’atelier des colis](https://sialors.ayinamaerik.workers.dev/formation?projet=types) pour voir la différence entre un poids et un prix.

Le [journal des versions](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) décrit la dev.6 en ligne. Ouvrez [l’exercice à deux fichiers](https://sialors.ayinamaerik.workers.dev/formation?projet=types&etape=6) ou le [guide pour assistants](https://sialors.ayinamaerik.workers.dev/llms.txt). Pour une copie locale, lancez `make site`, puis `cd site && npm start`. Ouvrez l’adresse affichée. [Préparer le site et la copie hors ligne](docs/site.md) · [Choix de la refonte](docs/refonte-site.md) · [Vérifications du site publié](docs/publication-site-2.0-dev.5.md).

## Où commencer

Pour un développeur qui rejoint le projet, les premiers usages conseillés sont les outils en ligne de commande, les simulations de politiques métier, la préparation de données, les prototypes d’API locales, les files et les évaluations supervisées. Commencez sur des données fictives. Pour une application existante, comparez la sortie en parallèle sans écrire vers les clients. La machine utilise encore du Go en interne. Les données distribuées, la reprise multi-hôte et le déploiement public critique demandent encore une qualification séparée.

- [Premier exercice d’affranchissement](projets/programmes/affranchissement/README.md) et [architecture de la dev.4](docs/architecture-2.0-dev.4.md).

### Documentation pour les assistants

Si un lecteur ne peut pas ouvrir le domaine du site, donnez-lui [le sommaire en texte brut sur GitHub](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.txt?v=2.0.0-dev.6). Il permet de retrouver les règles, les données fictives et les explications sans ouvrir une page interactive. Gardez le numéro de version dans les liens pour éviter de relire une copie en cache de l’édition précédente.

- [Référence complète](https://raw.githubusercontent.com/Leghis/SiAlors/main/langage.txt?v=2.0.0-dev.6) ou [douze chapitres de 12 Kio au plus](https://raw.githubusercontent.com/Leghis/SiAlors/main/docs/llms/chapitres.txt?v=2.0.0-dev.6).
- [Guide autonome et quinze exemples](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms-full.txt?v=2.0.0-dev.6) et [sommaire JSON](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.json?v=2.0.0-dev.6) avec les lignes et les empreintes.
- [Les 34 situations expliquées](docs/llms/cas) dont [les tickets en attente](docs/llms/cas/support.txt) et [la revue des achats](docs/llms/cas/achats.txt). Chaque fiche relie trois décisions à leurs conditions et indique les deux commandes à essayer.
- [Index LLM](https://sialors.ayinamaerik.workers.dev/llms.txt), [référence par chapitres](https://sialors.ayinamaerik.workers.dev/llms/chapitres.txt), [guide autonome](https://sialors.ayinamaerik.workers.dev/llms-full.txt) et [sommaire JSON](https://sialors.ayinamaerik.workers.dev/llms.json). Dans la distribution, les mêmes ressources se trouvent dans `site/dist`. L’index indique toujours la version exacte des ateliers concernés.

## Exercices et archive Mac

Une fois le site construit, `cd site && npm run archive` prépare une archive pour navigateur avec quatre ateliers utilisables hors connexion. L’archive Mac privée contient `Avis.html` pour relire et simuler les décisions. Son fichier `Atelier.html` contient les six exercices du cours et la machine WebAssembly. Ouvrez-le localement dans un navigateur récent. Convertissez une masse en texte et observez pourquoi l’addition s’arrête. À la sixième étape, corrigez une confusion entre grammes et centimes dans le module, puis téléchargez le prix en JSON. `Retours.html` conserve le premier atelier sur la règle de retour et `Comparatif.html` les mesures détaillées. [Décisions sur les types et les collections](docs/types-2.0-dev.2.md) · [Bilan de la dev.1](docs/bilan-2.0-dev.1.md).

Depuis le dossier extrait sur un Mac avec puce Apple, les commandes suivantes n’ouvrent aucun accès réseau. Pour comparer les deux lecteurs, remplacez `siac` par `sialors`.

```sh
./bin/siac tester projets/programmes/offres
./bin/siac executer projets/programmes/offres
./bin/siac tester projets/services/envois
./bin/siac tester projets/programmes/affranchissement
./bin/siac executer projets/programmes/affranchissement
./bin/siac executer projets/programmes/expedition
./bin/siac tester projets/programmes/expedition
./bin/siac executer projets/services/retours/essai.sialors
./bin/siac tester projets/services/retours
./bin/siac permissions projets/services/retours
./bin/siac executer projets/intelligence/suivi
```

- **Transmettre.** `json.encoderType` conserve le nom de l’unité et `json.decoderType` vérifie le document. Pour les clients existants, `json.encoder` garde la représentation historique des unités.
- **Transformer.** `series.appliquer(colis, numero)` rend une liste de textes. `series.indexer` refuse les doublons et `series.regrouper` conserve les éléments de même clé. `series.reduire` permet de calculer un total.
- **Écrire.** `Faits(montant: 100.00, jours: 30)` contrôle les champs par leur nom. Les anciennes constructions positionnelles restent acceptées.
- **Décider.** `garantie.decider(achat)` applique une règle liée à la compilation. Dans une action protégée, `garantie.consigner(faits, reference)` conserve la décision et les preuves nécessaires pour la recalculer. La règle ne donne aucun droit de paiement.
- **Enregistrer.** Les tables prennent des décimaux et des valeurs facultatives. Les API permettent une adresse par référence et les méthodes GET, POST, PUT, PATCH et DELETE. Toute écriture exige un rôle, une transaction et une clé de reprise.
- **Prévoir.** `ia.tendance` estime une prochaine période. `ia.arbitrer` permet d’organiser une relecture. La précision dépend de l’historique, y compris quand la charge change brusquement.

Les programmes fournis dans le dossier [exemples](exemples/) utilisent des données fictives. Les [34 situations de la formation](https://sialors.ayinamaerik.workers.dev/formation?exemple=liste) proposent 96 essais. Pour reprendre un ancien projet, consultez les [parcours et exemples des séries 0.x et 1.0](docs/parcours-historiques.md).

## Six exemples de départ

| Dossier | Question | Données nécessaires |
| --- | --- | --- |
| [Support](exemples/support) | Qui passe en priorité après un changement de délai ? | Origine de la réponse et temps écoulé |
| [Agents IA](exemples/ia) | Qui relit le brouillon ? | Inventaire des pièces jointes et nombre de fichiers |
| [Données](exemples/donnees) | Quelles fiches méritent une vérification ? | Correspondances de nom et d’e-mail calculées en amont |
| [Commerce](exemples/boutique) | Quelle équipe reçoit le dossier de retour ? | État du dossier et canal de vente |
| [DevOps](exemples/devops) | Qui doit relire la livraison ? | Cible et indicateur du vendredi fournis par le système hôte |
| [Apprentissage](exemples/apprendre) | Que vaut une durée de 60 minutes ? | Durée avec son unité |

## Commandes

```sh
./bin/sialors aide
./bin/sialors verifier exemples/ia/regle.sialors
./bin/sialors simuler exemples/boutique/regle.sialors exemples/boutique/lot.csv
./bin/sialors --json simuler exemples/devops/regle.sialors exemples/devops/lot.csv
```

Une commande réussie renvoie 0. Un exemple non respecté renvoie 1 avec `tester`. Une consultation `avis` renvoie aussi 1 si une preuve manque ou si le recalcul diverge. Une erreur de syntaxe, de données ou d’utilisation renvoie 2. Avec `--json`, les résultats structurés vont sur la sortie standard. Exécutez `tester` avant de décider d’adopter une règle. La simulation reste possible si un exemple échoue afin de faciliter les corrections.

## Structure

- `historique/` relit les reçus, rejoue la règle d’origine et simule une proposition sans accès à la base. L’hôte contrôle les droits et la conservation.
- `programme/` contient le compilateur des programmes et services. `services/` héberge le réseau, les transactions, les files et le rendu. Les exemples SiAlors sont dans `projets/services/`.
- [Référence de syntaxe](docs/langage.md) et [architecture](docs/architecture.md). Voir aussi les [choix de la 0.2](docs/architecture-0.2.md), [ceux de la 0.3](docs/architecture-0.3.md) et [les cinq axes de la 0.4](docs/architecture-0.4.md).
- [Qualité, mesures et limites](docs/validation.md) et [suite proposée](docs/feuille-de-route.md).
- [Projet de réparation](projets/reparation), [contrôles des versions 0.4 à 0.7](projets/controles), [comparatif reproductible](banc/README.md) et [préparation des prochaines éditions](docs/editions.md).
- `moteur/` regroupe l’analyse, les vérifications, les décisions et le traitement CSV.
- `cmd/` contient les deux adaptateurs, terminal et navigateur.
- `site/` contient le site, ses tests, les polices et leurs licences. [Exploitation du site](docs/site.md).
- `creation/` contient les sources de la scène 3D. Les images finales et la vidéo sont dans `site/public/`.
- `conception/` conserve les documents d’origine. La première proposition évoquait Python. Le moteur livré utilise Go pour partager le même code entre l’exécutable et le navigateur.

## Reconstruire

Le projet a été testé avec Go 1.27.5, Node 24.19.0, Python 3.14.6, Chrome, Firefox et WebKit. Pour reconstruire le moteur, activez CGO et installez un compilateur C. Les versions des pilotes SQLite et PostgreSQL et de la bibliothèque WebSocket sont fixées par `go.mod` et `go.sum`. Leurs [licences](docs/licences) accompagnent le binaire. Les modèles fonctionnent avec ce binaire sans installer ces outils. PostgreSQL est optionnel et s’administre à part. Les dépendances du site sont verrouillées dans le fichier package-lock.json.

```sh
make executable
make test
make site
make qualifier
make verifier-v2
```

Les contrôles du site utilisent Chrome et ceux des services ouvrent des ports de boucle locale. Pour vérifier uniquement le changement de règle après `make executable`, lancez `python3 -B scripts/avis.py` puis `python3 -B scripts/avis_lot.py`. Le second conserve et relit 10 000 dossiers fictifs dans une base temporaire. Le [protocole de comparaison](banc/README.md) décrit les campagnes de performance séparées.

Pour servir le site déjà construit, lancez `cd site && node serveur.mjs`, puis ouvrez [le site local](http://127.0.0.1:4173). Le serveur n’écoute que sur l’interface locale. Arrêtez-le avec Ctrl+C.
