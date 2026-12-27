# SiAlors

SiAlors est un langage de programmation en français, créé par passion pour les langages et leur fonctionnement. Pour le découvrir, choisissez un exemple qui vous intrigue, changez une ligne et observez son effet. Le typage est statique et la syntaxe se lit dans les exemples ci-dessous.

**Version d’essai 2.0.0-dev.9** · [Programmer dans le navigateur](https://sialors.ayinamaerik.workers.dev/#comprendre) · [Formation](https://sialors.ayinamaerik.workers.dev/formation) · [Référence](docs/langage.md) · [Journal](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) · [Documentation pour les assistants](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.txt?v=2.0.0-dev.9)

```sialors
fonction saluer(nom : texte) : texte
  retourner "Bonjour " + nom
fin

programme accueil
  afficher saluer("SiAlors")
fin

test "Un autre nom"
  vérifier saluer("Ada") = "Bonjour Ada"
fin
```

La fonction reçoit et renvoie du texte. La ligne 6 affiche « Bonjour SiAlors ». Le test appelle la même fonction avec un autre nom. [Ouvrir le fichier complet](projets/programmes/demarrage/principal.sialors).

## Explorer le langage

| Domaine | Notions et exemples à essayer |
| --- | --- |
| Simulation | [Conduite autonome sur un circuit fictif](https://sialors.ayinamaerik.workers.dev/?programme=conduite#comprendre) · [Lire le programme](exemples/panorama/conduite.sialors) |
| Algorithmes | [Une rosace en 160 points](https://sialors.ayinamaerik.workers.dev/?programme=rosace#comprendre) · [Parcours d’un graphe avec un cycle](projets/programmes/trajet/principal.sialors) |
| Données | [Séries de mesures](https://sialors.ayinamaerik.workers.dev/?programme=energie#comprendre) · [Structures, options et variantes](https://sialors.ayinamaerik.workers.dev/formation#etape-24) · [Dates et durées](projets/programmes/calendrier/principal.sialors) |
| Fichiers et modules | [Décoder du JSON](https://sialors.ayinamaerik.workers.dev/formation#etape-17) · [Lire un fichier](https://sialors.ayinamaerik.workers.dev/formation#etape-38) · [Bibliothèque de collections](programme/standard/series.sialors) |
| Réseau | [HTTP](exemples/panorama/signal.sialors) · [TCP, UDP et WebSocket](projets/services/echo/principal.sialors) · [Client réseau](projets/services/client/principal.sialors) |
| Stockage | [Tables privées, transactions, filtres et migrations sur SQLite et PostgreSQL](projets/services/echeances/README.md) · [Client Node.js](exemples/retours-web/README.md) |
| Services privés | [Transmettre un relevé météo sur deux hôtes](projets/services/relais/README.md) · [Essayer la reprise dans le navigateur](https://sialors.ayinamaerik.workers.dev/formation?projet=relais) · [Client Node.js](projets/services/relais/client.mjs) |
| Automatisation | [Calcul en parallèle](projets/services/parallele/principal.sialors) · [File de messages](projets/services/messagerie/principal.sialors) · [Étapes et reprise](https://sialors.ayinamaerik.workers.dev/formation?aide=automatisation) |
| IA locale | [Prévision de locations de vélos](https://sialors.ayinamaerik.workers.dev/?programme=velos#comprendre) · [Classer un texte](https://sialors.ayinamaerik.workers.dev/formation#etape-36) · [Agents et outils](https://sialors.ayinamaerik.workers.dev/formation?projet=agents) |
| Règles et tests | [Écrire une condition](https://sialors.ayinamaerik.workers.dev/formation#lecon-1) · [Simuler une règle](https://sialors.ayinamaerik.workers.dev/formation?projet=atelier) · [Comparer des versions](exemples/avis/README.md) |
| Outils | [Compilateur écrit en SiAlors](compilateur/independant.sialors) · [Commandes et intégration](https://sialors.ayinamaerik.workers.dev/formation?aide=technique) |

## Découvrir le langage dans le navigateur

Les [25 exemples interactifs](https://sialors.ayinamaerik.workers.dev/#comprendre) se modifient directement dans la page. [La formation](https://sialors.ayinamaerik.workers.dev/formation) propose 54 exercices de programmation et 24 exercices de règles. Les suggestions arrivent dès la première lettre. Ctrl + Espace affiche la liste à la demande. Appuyez sur Entrée pour insérer un modèle, Tab pour passer d’une valeur à l’autre et Échap pour fermer la liste.

Le navigateur utilise WebAssembly. Il exécute les programmes sans accès à la machine et vérifie les droits des autres projets. Ouvrir un port ou une base et accéder aux fichiers demandent le terminal et les autorisations correspondantes. Le classifieur et les prévisions intégrés fonctionnent localement, sans service d’inférence. [Comparer les scénarios, les limites et les erreurs](https://sialors.ayinamaerik.workers.dev/comparer).

### Quelques expériences à reproduire

| Programme | Une ligne à changer | Conséquence observable |
| --- | --- | --- |
| [Partir au vert](https://sialors.ayinamaerik.workers.dev/?programme=conduite#comprendre) | À la ligne 2, remplacer 46 par 0 | Le trajet passe de 34 à 23,4 secondes. La voiture bleue arrive à un autre moment. |
| [Faire émerger une île](https://sialors.ayinamaerik.workers.dev/?programme=relief#comprendre) | Passer la mer de 5 à 10 | 99 des 361 parcelles restent émergées, contre 251 au départ. |
| [Changer de métro](https://sialors.ayinamaerik.workers.dev/?programme=metro#comprendre) | Réduire les travaux de 12 à 2 minutes | Le meilleur itinéraire passe de 14 à 9 minutes. |
| [Dessiner un arbre](https://sialors.ayinamaerik.workers.dev/?programme=canopee#comprendre) | Passer de 8 à 6 étages | Il reste 63 branches sur les 255 initiales. |
| [Compresser du texte](https://sialors.ayinamaerik.workers.dev/?programme=archive#comprendre) | Garder une seule phrase | Le fichier compressé prend plus de place que le texte court. |
| [Tester une anomalie](https://sialors.ayinamaerik.workers.dev/?programme=sonar#comprendre) | Remplacer la mesure de 60 par 20 | L’alerte disparaît. Le calcul ne dit pas ce qui a causé l’écart. |
| [Examiner un mois](https://sialors.ayinamaerik.workers.dev/?programme=fevrier#comprendre) | Remplacer l’année 2028 par 2100 | Février perd un jour. 2100 est un multiple de 100, mais pas de 400. |

Retrouvez [les fichiers source de la galerie](exemples/panorama/) ou [sa description en texte](docs/llms/panorama.txt). Sur Mac, le lanceur `Essayer SiAlors.command` propose sept démonstrations. Pour les essais des éditions précédentes, utilisez `--historique`.

## Dans cette édition

[Le circuit](exemples/panorama/conduite.sialors) montre comment écrire une simulation. Toutes les 200 millisecondes simulées, SiAlors lit l’état du feu et la position d’une autre voiture, choisit une manœuvre et met à jour la vitesse. Sur la page d’accueil, posez le curseur sur « Trafic » puis cliquez sur « Voir la ligne ». Les courbes, la distance et le dessin sont calculés à partir de la sortie du programme. Les positions sont fictives. Il n’y a ni caméra, ni modèle de perception, ni commande de véhicule.

La commande [`natif`](docs/calcul-natif.md) construit une application sans machine Go embarquée pour un premier ensemble de calculs purs. Les programmes liés à des règles ou à des services, les modèles et les pilotes gardent SIA2. [L’extension pour Visual Studio Code](editeur/vscode/README.md) propose des complétions dès la première lettre, des diagnostics et un lancement local dans WebAssembly. Les [paquets d’essai pour Mac et Linux](docs/installation.md) restent privés. Le dépôt contient les sources, les instructions de construction et les relevés.

### Exemple de service à plusieurs hôtes

Une station a transmis un relevé. La connexion tombe avant la réponse. [Rejouez la scène](https://sialors.ayinamaerik.workers.dev/formation?projet=relais), puis, dans la règle Dépôt, cochez « Clé déjà connue », puis activez et désactivez « Même contenu ». Vous verrez pourquoi le service renvoie le reçu initial dans un cas et refuse la nouvelle mesure dans l’autre.

Le [modèle `relais`](projets/services/relais/) utilise deux hôtes privés, des identités distinctes et une base PostgreSQL commune. Il permet de suivre le dépôt jusqu’à la réponse de l’observatoire. Un récepteur incapable de reconnaître un doublon exige une vérification humaine après un envoi incertain. Le [banc](banc/relais/README.md) décrit les pannes provoquées et les limites du test sur deux machines virtuelles. SQLite et le service local conservent leur fonctionnement.

## Démarrer depuis les sources

Sur un poste de développement avec Git, Make, Go et un compilateur C pour SQLite, lancez les commandes suivantes. La [configuration testée](#reconstruire) utilise Go 1.27.5. La première construction peut télécharger les dépendances verrouillées dans `go.sum`.

```sh
git clone --branch main https://github.com/Leghis/SiAlors.git
cd SiAlors
make executable
./bin/siac version
./bin/siac creer mon-projet
./bin/siac tester mon-projet
./bin/siac executer mon-projet
./bin/sialors executer projets/programmes/trajet
./bin/siac executer projets/services/parallele
./bin/siac verifier projets/services/echo
```

Les trois programmes écrivent respectivement « Bonjour SiAlors », les booléens vrai et faux, puis 30. La dernière commande indique les adresses d’écoute demandées. Elle ne démarre aucun service.

Depuis la dev.7, `sialors creer nom` et `siac creer nom` créent un programme sans accès externe. Pour retrouver le projet de calcul sur fichier fourni auparavant, indiquez `sialors creer nom devis`. Rien ne change dans les dossiers existants.

| Pour aller plus loin | Ressources |
| --- | --- |
| Créer un programme | `demarrage`, `trajet`, `calendrier`, `parallele`, `devis` |
| Créer un client ou un service | `echo`, `client`, `messagerie`, `envois`, `achats`, `boutique`, `retours`, `echeances`, `relais` |
| Vérifier les résultats | [Bilan de l’édition](docs/bilan-2.0-dev.9.md) · [Comparatif reproductible](banc/README.md) · [Campagnes de mesures](docs/mesures) |
| Comprendre le moteur | [Architecture](ARCHITECTURE.md) · [Choix de la dev.9](docs/architecture-2.0-dev.9.md) · [Feuille de route](docs/feuille-de-route.md) |
| Utiliser l’archive Mac distribuée séparément | [Installation et vérifications](docs/installation.md) |

## Où commencer

Pour apprendre, suivez le premier exercice. Pour découvrir l’implémentation, lisez les sources du compilateur SIA2, puis [l’architecture](ARCHITECTURE.md). Le compilateur peut recompiler sa propre source. La machine d’exécution, les pilotes et une partie des vérifications sont écrits en Go. Le langage est encore en développement. Vérifiez les bibliothèques et les cibles de déploiement dont dépend votre projet.

### Documentation pour les assistants

Si un lecteur ne peut pas ouvrir le domaine du site, donnez-lui [le sommaire en texte brut sur GitHub](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.txt?v=2.0.0-dev.9). Il permet de retrouver les règles, les données fictives et les explications sans ouvrir une page interactive. Gardez le numéro de version dans les liens pour éviter de relire une copie en cache de l’édition précédente.

- [Référence complète](https://raw.githubusercontent.com/Leghis/SiAlors/main/langage.txt?v=2.0.0-dev.9) ou [chapitres de 12 Kio au plus](https://raw.githubusercontent.com/Leghis/SiAlors/main/docs/llms/chapitres.txt?v=2.0.0-dev.9).
- [Cours pas à pas en dix-sept chapitres](https://raw.githubusercontent.com/Leghis/SiAlors/main/docs/llms/formation.txt?v=2.0.0-dev.9) et [les 25 programmes de la galerie](https://raw.githubusercontent.com/Leghis/SiAlors/main/docs/llms/panorama.txt?v=2.0.0-dev.9).
- [Guide autonome et vingt-trois exemples](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms-full.txt?v=2.0.0-dev.9) et [sommaire JSON](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.json?v=2.0.0-dev.9) avec les lignes et les empreintes.
- [Les 40 situations expliquées](docs/llms/cas) dont [les tickets en attente](docs/llms/cas/support.txt) et [la revue des achats](docs/llms/cas/achats.txt). Chaque fiche relie trois décisions à leurs conditions et indique les deux commandes à essayer.
- [Index LLM](https://sialors.ayinamaerik.workers.dev/llms.txt), [référence par chapitres](https://sialors.ayinamaerik.workers.dev/llms/chapitres.txt), [guide autonome](https://sialors.ayinamaerik.workers.dev/llms-full.txt) et [sommaire JSON](https://sialors.ayinamaerik.workers.dev/llms.json). Dans la distribution, les mêmes ressources se trouvent dans `site/dist`. L’index indique toujours la version exacte des ateliers concernés.

## Écrire du code hors connexion

Après `make site`, lancez `cd site && node hors-ligne.mjs ../bin/editeur.html --editeur`. Ouvrez `bin/editeur.html` dans un navigateur récent. Le fichier réunit les 25 exemples, l’éditeur et le moteur WebAssembly. Essayez de modifier la hauteur de la mer dans [l’île](exemples/panorama/relief.sialors) ou la règle de [l’automate cellulaire](exemples/panorama/cellules.sialors). Les images représentent les nombres renvoyés par le programme.

Pour un projet, ouvrez `principal.sialors` avec ses modules. Chaque fichier reste en mémoire dans son onglet. L’autocomplétion tient compte des changements dans les modules. Utilisez Ctrl ou ⌘ + S pour télécharger une copie du fichier actif avant de fermer la page. Les limites de chargement sont de huit modules, 32 Kio par fichier et 256 Kio au total.

## Exercices et archive Mac

Une fois le site construit, `cd site && npm run archive` prépare un dossier portable. Lancez le site local pour retrouver les **78 activités de formation** avec leur plan. Vous pouvez aussi ouvrir directement `Editeur.html`, les six ateliers autonomes ou `Essai.html` dans un navigateur récent. Cette dernière page sert à comparer deux manières de résoudre le même exercice. Le [guide de l’essai facultatif](distribution/guide-essai.md) précise ce que contient le relevé local.

| À essayer | Archive du site | Archive complète pour Mac |
| --- | --- | --- |
| Construire un type et télécharger le tarif en JSON en six étapes | `Colis.html` | `Atelier.html` |
| Repérer l’effet d’un centime sur une règle | `Remboursement.html` | `Retours.html` |
| Comparer les résultats de deux versions du programme | `Avis.html` | `Avis.html` |
| Examiner une prévision et un avis du modèle | `Vigilance.html` | `Vigilance.html` |
| Simuler une coupure avant ou après validation | `Echeances.html` | `Echeances.html` |
| Retrouver un reçu sur un second hôte | `Relais.html` | `Relais.html` |

Dans l’archive Mac privée, `Comparatif.html` présente les mesures détaillées. Voir aussi les [décisions sur les types et les collections](docs/types-2.0-dev.2.md) et le [bilan de la dev.1](docs/bilan-2.0-dev.1.md).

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

Les programmes fournis dans le dossier [exemples](exemples/) utilisent des données fictives. Les [40 situations de la formation](https://sialors.ayinamaerik.workers.dev/formation?exemple=liste) proposent 120 essais. Pour reprendre un ancien projet, consultez les [parcours et exemples des séries 0.x et 1.0](docs/parcours-historiques.md).

## Construire une application de calcul

Depuis la racine du dépôt après `make executable`, avec des noms de sortie libres et un compilateur système Clang ou GCC compatible, comparez les deux constructions sur le même trajet.

```sh
./bin/siac compiler exemples/panorama/conduite.sialors bin/circuit-sia2
./bin/siac emettre-c exemples/panorama/conduite.sialors bin/circuit.c
./bin/siac natif exemples/panorama/conduite.sialors bin/circuit
./bin/circuit-sia2 > bin/trajet-sia2.txt
./bin/circuit > bin/trajet-natif.txt
cmp bin/trajet-sia2.txt bin/trajet-natif.txt
```

Pour tester l’extension sans registre externe, utilisez `make extension` et choisissez `bin/SiAlors.vsix` dans la commande d’installation depuis un fichier VSIX. La [formation](https://sialors.ayinamaerik.workers.dev/formation#etape-51) guide la construction pas à pas.

## Exemples de règles à simuler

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
./bin/siac executer exemples/panorama/metro.sialors
./bin/siac executer exemples/panorama/ciel.sialors
./bin/siac verifier exemples/panorama/signal.sialors
./bin/sialors verifier exemples/ia/regle.sialors
./bin/sialors simuler exemples/periode/regle.sialors exemples/periode/lot.csv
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
