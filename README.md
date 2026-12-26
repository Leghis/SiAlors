# SiAlors 2.0.0-dev.4

**Version d’essai 2.0.0-dev.4.** Ouvrez un projet avec ses modules, modifiez un type et retrouvez l’appel à corriger dans l’éditeur ou le terminal. Le même projet s’exécute dans l’atelier web. La dev.4 permet aussi de passer des fonctions génériques en argument et de vérifier l’unité d’un prix jusqu’au document JSON.

[Résultats de l’aperçu](docs/bilan-2.0-dev.4.md) · [Projet d’expédition](projets/programmes/expedition/principal.sialors) · [Service de retours](projets/services/retours/README.md) · [Installation privée](docs/installation.md) · [Référence](docs/langage.md) · [Architecture](ARCHITECTURE.md)

[Exemple à deux fichiers](projets/programmes/offres/README.md) · [Service d’envoi](projets/services/envois/README.md) · [Réponse JSON](docs/mesures/offres.json) · [Contrat OpenAPI](docs/mesures/envois-openapi.json)

## Découvrir le langage dans le navigateur

[Accueil](https://sialors.ayinamaerik.workers.dev/) explique une règle avec douze places, [Formation](https://sialors.ayinamaerik.workers.dev/formation) propose un premier programme à modifier et [Comparer](https://sialors.ayinamaerik.workers.dev/comparer) montre la même tâche en SiAlors et dans quatorze autres langages. Essayez aussi [l’atelier des colis](https://sialors.ayinamaerik.workers.dev/formation?projet=types) pour voir la différence entre un poids et un prix.

Le [journal des versions](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) décrit la dev.4 en ligne. Ouvrez [l’exercice à deux fichiers](https://sialors.ayinamaerik.workers.dev/formation?projet=types&etape=6) ou le [guide pour assistants](https://sialors.ayinamaerik.workers.dev/llms.txt). Pour une copie locale, lancez `make site`, puis `cd site && npm start`. Ouvrez l’adresse affichée. [Préparer le site et la copie hors ligne](docs/site.md) · [Choix de la refonte](docs/refonte-site.md) · [Vérifications du site publié](docs/publication-site-2.0-dev.4.md).

## Où commencer

Pour un développeur qui rejoint le projet, les premiers usages conseillés sont les outils en ligne de commande, les simulations de politiques métier, la préparation de données, les prototypes d’API locales, les files et les évaluations supervisées. Commencez sur des données fictives. Pour une application existante, comparez la sortie en parallèle sans écrire vers les clients. La machine utilise encore du Go en interne. Les données distribuées, la reprise multi-hôte et le déploiement public critique demandent encore une qualification séparée.

- [Premier exercice d’affranchissement](projets/programmes/affranchissement/README.md) et [architecture de la dev.4](docs/architecture-2.0-dev.4.md).
- [Index LLM](https://sialors.ayinamaerik.workers.dev/llms.txt), [référence par chapitres](https://sialors.ayinamaerik.workers.dev/llms/chapitres.txt), [guide autonome](https://sialors.ayinamaerik.workers.dev/llms-full.txt) et [sommaire JSON](https://sialors.ayinamaerik.workers.dev/llms.json). Dans la distribution, les mêmes ressources se trouvent dans `site/dist`. L’index indique toujours la version exacte des ateliers concernés.

## Essayer en trois minutes

Le fichier `Atelier.html` fourni avec la distribution contient les six exercices du cours et la machine WebAssembly. Ouvrez-le localement dans un navigateur récent. Convertissez une masse en texte et observez pourquoi l’addition s’arrête. À la sixième étape, corrigez une confusion entre grammes et centimes dans le module, puis téléchargez le prix en JSON. `Retours.html` conserve le premier atelier sur la règle de retour et `Comparatif.html` les mesures détaillées. [Décisions sur les types et les collections](docs/types-2.0-dev.2.md) · [Bilan de la dev.1](docs/bilan-2.0-dev.1.md).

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
- **Décider.** `garantie.decider(achat)` appelle une règle liée à la compilation et en conserve la ligne et l’empreinte. La règle ne donne aucun droit de paiement.
- **Enregistrer.** Les tables prennent des décimaux et des valeurs facultatives. Les API permettent une adresse par référence et les méthodes GET, POST, PUT, PATCH et DELETE. Toute écriture exige un rôle, une transaction et une clé de reprise.
- **Prévoir.** `ia.tendance` estime une prochaine période. `ia.arbitrer` permet d’organiser une relecture. La précision dépend de l’historique, y compris quand la charge change brusquement.

Gardez les deux chaînes pour les pilotes et le débogage. L’exécutable `siac` se reconstruit sans installer Go. La machine de base et les pilotes utilisent encore Go. Les tests de l’aperçu et les résultats de la RC8 sont séparés. Le site public et les liens publics des chapitres historiques restent ceux de l’édition précédente.

## Historique de la série 1.0

[Qualification publiée de la RC8](docs/qualification.md) · [Arbitrages des trois rapports](docs/decisions-rapports-rc8.md)

## De la prévision à une décision supervisée

[Simuler un achat](https://sialors.ayinamaerik.workers.dev/decision) · [Modifier le compilateur](https://sialors.ayinamaerik.workers.dev/compilateur) · [Architecture de la 1.0](docs/architecture-1.0.md) · [Mettre à jour et restaurer](docs/installation.md)

Une boutique prévoit 20 ventes et compte 12 lampes. Elle en commande 8, ou 13 si elle garde une réserve de 5. Les offres doivent arriver sous sept jours. Le prix passe de 1 600 € à 2 600 €. Un deuxième accord est demandé à partir de 2 500 €. Changez la réserve et observez les accords. Le code se trouve dans [le service d’achat](projets/services/achats/principal.sialors).

Sur Mac avec puce Apple, ouvrez **Essayer les achats.command** dans le dossier extrait. Le terminal affiche trois accès privés temporaires. Les comptes séparés servent à reproduire une revue en équipe sur la même machine. L’événement reste local. La fermeture par Ctrl + C supprime uniquement les données temporaires de la démonstration. Pour explorer les calculs sans serveur, utilisez les commandes suivantes.

```sh
./bin/sialors executer projets/intelligence/prevision
./bin/sialors tester projets/intelligence/approvisionnement
./bin/sialors executer projets/intelligence/approvisionnement
./bin/sialors executer projets/intelligence/intentions --lire apprentissage.csv --lire controle.csv
./bin/sialors executer projets/programmes/devis_trie --lire commandes.csv
```

`bin/sialors` propose le débogage, le serveur, les simulations et l’éditeur. `bin/siac` exécute le [compilateur SIA2 écrit en SiAlors](compilateur/independant.sialors). Il compile des programmes, des services, des décisions et des workflows, ainsi que son propre code. La machine et les pilotes fournis avec les exécutables utilisent Go. Le kit de développement Go est requis pour rebâtir cette machine depuis zéro. Les deux chemins sont préservés pour la comparaison.

```sh
./bin/siac reconstruire compilateur/independant.sialors C1
./C1 reconstruire compilateur/independant.sialors C2
cmp C1 C2
```

Une comparaison silencieuse signifie que les exécutables sont identiques. Les applications Mac portent une signature locale. La qualification de sécurité indépendante et la diffusion signée par un éditeur restent ouvertes.

## Essayer une boutique en deux minutes

[Simulation sans installation](https://sialors.ayinamaerik.workers.dev/services) · [Code complet](projets/services/boutique/principal.sialors) · [Architecture](docs/architecture-0.9.md) · [Mesures](https://sialors.ayinamaerik.workers.dev/performances#reseau09)

Sur un Mac avec puce Apple, ouvrez **Essayer la boutique.command** depuis le dossier extrait. Quand le terminal annonce que le service est prêt, ouvrez [la boutique locale](http://127.0.0.1:9080). Saisissez la clé privée affichée par le terminal. Réservez une unité de A. Le prix est calculé par le serveur et la lampe s’affiche comme épuisée. Réessayez. L’historique doit montrer une seule commande. Ctrl + C arrête le serveur et supprime la base de démonstration.

Pour créer un projet persistant dans un dossier neuf, utilisez les commandes suivantes dans votre terminal privé. La commande de création copie le projet. La dernière démarre le serveur. Ne partagez jamais la clé.

```sh
./bin/sialors creer magasin boutique
cle=$(./bin/sialors cle)
export SIALORS_COMPTES=$(printf '[{"nom":"lea","role":"vente","jeton":"%s"}]' "$cle")
printf '%s\n' "$cle"
./bin/sialors lancer magasin --ecouter http://127.0.0.1:9080 --base boutique.db
```

Arrêtez avec Ctrl + C puis exécutez `unset cle SIALORS_COMPTES`. Relisez la file avec `./bin/sialors messages magasin expeditions --base boutique.db`. Pour l’écho TCP, les octets UDP, les 100 connexions, PostgreSQL ou la restauration, commencez au chapitre **Services et applications** de la [référence](docs/langage.md). Tous les services écoutent sur 127.0.0.1. Utilisez uniquement des données fictives pendant vos essais.

| Modèle à passer après le nom du projet dans `sialors creer` | Résultat |
|---|---|
| `boutique` | Catalogue, réservation, historique privé et graphique |
| `messagerie` et `client` | Une file persistante et un programme pour déposer 10 000 messages |
| `echo` | Réponse TCP en texte, UDP en octets et WebSocket |
| `parallele` | Quatre carrés calculés avec deux tâches, pour une somme de 30 |

## Premier calcul en trois minutes

Sur un Mac avec puce Apple, ouvrez **Essayer SiAlors.command** pour voir le calcul d’un panier, la lecture d’un fichier et les démonstrations de décision. Pour créer votre propre projet, ouvrez un terminal à la racine du dossier extrait. Le binaire fourni et les exemples suffisent.

```sh
./bin/sialors executer projets/programmes/panier
./bin/sialors creer boutique
./bin/sialors verifier boutique
./bin/sialors tester boutique
./bin/sialors executer boutique --lire commandes.csv
```

Le premier programme affiche `3000,00 EUR`. Le dernier lit les deux lignes de `boutique/commandes.csv` et affiche `24,00 EUR`. Remplacez le dernier 4 par 2, puis relancez la dernière commande. Le résultat attendu devient `15,00 EUR`. Sans `--lire commandes.csv`, la lecture est refusée.

### Observer et distribuer

```sh
./bin/sialors deboguer boutique --ligne 6 --pause --lire commandes.csv
./bin/sialors profiler boutique --lire commandes.csv
./bin/sialors construire boutique boutique/devis
(cd boutique && ./devis --lire commandes.csv)
```

Au point d’arrêt, appuyez sur Entrée pour avancer ou tapez `c` pour continuer. La construction refuse de remplacer une sortie existante. Pour livrer une mise à jour, choisissez un autre nom comme `boutique/devis-v2`. Conservez l’ancienne version pour revenir en arrière.

Le destinataire reçoit `devis` et le CSV. Il peut lancer le programme depuis leur dossier sans installer Go, Node, Python ou SiAlors. Le fichier produit regroupe les instructions SIA2 et la machine. Le texte source du projet reste chez l’auteur. Les littéraux restent lisibles dans un binaire. Conservez toute clé en dehors du programme.

### Modifier une bibliothèque

`tarif.sialors` contient la structure des lignes et la fonction `total`. Toute modification du module ou des droits change le verrou du projet généré. Lisez les différences affichées par `./bin/sialors verifier boutique`. Si elles sont voulues, exécutez `./bin/sialors verrouiller boutique`, puis testez de nouveau. Sur un projet sans verrou, cette même commande crée un premier relevé.

Pour transmettre une bibliothèque, lancez `./bin/sialors publier boutique/tarif.sialors 1.0.0 tarif.paquet`. Dans un second projet, déclarez `utiliser tarif` en tête de `principal.sialors`, puis lancez `./bin/sialors ajouter second tarif.paquet`. La commande vérifie le contenu et la compatibilité avec le code avant de l’installer. Elle ne remplace pas un fichier local qui n’est pas géré comme paquet. L’empreinte détecte une altération accidentelle. Vérifiez séparément la provenance de vos dépendances.

### Travailler dans un éditeur

Configurez le client LSP de votre éditeur avec la commande `sialors editeur`, le transport standard et l’extension `.sialors`. Ouvrez le programme principal et les modules voisins. Les programmes prennent en charge les diagnostics, le survol des noms, les définitions, les références et le renommage des variables, les suggestions et l’indentation. Les règles conservent leur vérificateur. `sialors formater fichier.sialors` affiche le texte réindenté sans réécrire le fichier. Pour les commandes, utilisez `sialors doc`.

### S’entraîner

| Fichier ou dossier à donner à `./bin/sialors executer` | Travail proposé |
|---|---|
| `projets/programmes/panier` | Passer de 500 lignes à 250 pour obtenir 1 500 €. |
| `projets/programmes/tri` | Ajouter un troisième prix à 315 centimes et constater le nouveau compteur. |
| `projets/programmes/trajet` | Rendre D accessible en ajoutant un lien au graphe. |
| `banc/programmes/remises.sialors` | Changer la remise et vérifier le nombre d’achats concernés. |

Les règles et les programmes ont des points d’entrée distincts. Un programme accepte les boucles et les droits locaux. Les règles restent pures et leur coût est borné à la compilation. Retrouvez les limites dans [l’architecture](docs/architecture-0.8.md). Les instructions de construction en Go plus bas s’adressent aux personnes qui développent le moteur lui-même.

## Essayer les décisions de la 0.7.1

```sh
./bin/sialors tester exemples/support/apres.sialors
./bin/sialors evaluer exemples/support/apres.sialors réponse=automatique "attente=2 h"
./bin/sialors comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
```

Avec le seuil de deux heures, les dossiers 43 et 44 deviennent prioritaires. Le 45 l’était déjà, le 46 a reçu une réponse humaine et le 47 reste à vérifier. Dans l’atelier, remplacez `>=` par `>` et exécutez la règle. L’exemple « 2 h » signale l’erreur.

## Découvrir la 0.7.1

[Mesurer à ressources égales](https://sialors.ayinamaerik.workers.dev/performances#duel) · [Essayer une faute de frappe](https://sialors.ayinamaerik.workers.dev/ia#enrichi) · [Tester les seuils sur six langues](https://sialors.ayinamaerik.workers.dev/ia#langues) · [Bilan](docs/validation-0.7.1.md)

Un utilisateur écrit « imprimnte ». Une règle habituelle peut manquer ce mot. Le bloc `modèle demande enrichi` apprend également avec des fragments de mots. Le modèle est construit localement à partir des exemples choisis. Les anciennes règles conservent la méthode classique.

```sh
./bin/sialors tester projets/assistance/tri.sialors
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=imprimnte"
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=Imprimante et wifi"
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=Mon écran est cassé"
```

Le premier message va aux impressions. Le deuxième est à relire. Le troisième illustre une erreur, le texte concerne un écran et le programme propose les accès. [Comprendre les méthodes et leurs limites](docs/classement.md).

Le terminal peut traiter les grands CSV en parallèle sur quatre tâches au maximum. La comparaison de deux règles conserve l’ordre des réponses et les contrôles d’identité des lignes. Pour reproduire les essais de performance, utiliser `make comparer` et `make duel`. Les essais linguistiques sur des données externes sont séparés. La distribution fonctionne hors ligne.

## Reprendre la 0.7

[Essayer un agent](https://sialors.ayinamaerik.workers.dev/agents#essai) · [Trier une réclamation](https://sialors.ayinamaerik.workers.dev/ia#essai-ia) · [Suivre les vingt-quatre leçons](https://sialors.ayinamaerik.workers.dev/formation) · [Voir les mesures](docs/validation.md)

Une boutique traite les livraisons sous 48 heures et les paiements sous 24 heures. Un agent classe la demande et choisit le calcul à appliquer. Le workflow compare ensuite le délai au temps écoulé. Un message ambigu interrompt le calcul. Même quand le sujet est certain, ouvrir un dossier sensible exige un accord.

```sh
./bin/sialors --trace evaluer exemples/recours/regle.sialors "message=colis en retard" heures=30
./bin/sialors --trace evaluer exemples/recours/regle.sialors "message=montant du paiement" heures=30
./bin/sialors --trace evaluer projets/tri/boutique.sialors "message=Je conteste le paiement et la livraison du colis"
```

Dans le premier cas, il reste 18 heures. Dans le deuxième, l’échéance est dépassée de 6 heures et le droit manque. Dans le troisième, la règle métier repère deux sujets incompatibles et demande une relecture.

| Votre besoin | Commencer ici |
| --- | --- |
| Traiter une réclamation et reprendre après interruption | [Pilote d’accord, de refus et de reprise](docs/workflows.md) |
| Faire collaborer deux agents | [Orientation et urgence d’un incident](exemples/relais/regle.sialors) |
| Calculer les cartons et les palettes sans IA | [Workflow de préparation](exemples/colisage/regle.sialors) |
| Adapter le tri aux mots d’un métier | [IA native, mesures et limites](docs/modeles.md) |
| Comprendre les limites du langage | [Architecture de la 0.7](docs/architecture-0.7.md) |

L’IA est intégrée au moteur. Elle apprend sur les phrases du programme, sans poids supplémentaires, sans clé et sans accès à Internet. Le pilote est expérimental. Les identités de démonstration viennent de l’environnement. Une application réelle doit les vérifier et protéger son registre. Aucun outil ne peut exécuter une commande système.

## Reprendre la 0.6

[Classer un message](https://sialors.ayinamaerik.workers.dev/ia#essai-ia) · [Construire une commande](https://sialors.ayinamaerik.workers.dev/projet-achats) · [Comparer seize scénarios](https://sialors.ayinamaerik.workers.dev/performances#comparatif) · [Journal et feuille de route](https://sialors.ayinamaerik.workers.dev/changelog#feuille)

Dans une boutique, un message de livraison doit rejoindre la bonne équipe. Quand les mots sont ambigus, il faut le relire. En 0.6, le modèle qui classe la phrase et la règle qui traite le résultat figurent dans le même fichier. L’apprentissage utilise les phrases fournies par l’auteur du programme.

```sh
./bin/sialors --trace evaluer exemples/tri/regle.sialors "message=Mon colis est en retard" urgent=faux
./bin/sialors --trace evaluer exemples/tri/regle.sialors "message=colis facture" urgent=vrai
./bin/sialors --module projets/achats/tarif.sialors tester projets/achats/commande.sialors
```

Le premier calcul propose la logistique avec un score de 86. Le deuxième demande une vérification. La troisième commande teste la limite d’une commande de matériel. L’application garde la responsabilité des droits et de toute action.

| Besoin | Ce que propose la 0.6 | Où commencer |
| --- | --- | --- |
| Classer du texte hors ligne | Modèle local entraîné à la compilation, catégorie, score et abstention | [Programme de tri](exemples/tri/regle.sialors) et [essai sur 24 messages](docs/mesures/ia.json) |
| Automatiser des décisions | CSV ou JSON Lines, service HTTP local authentifié, dépôt par événement et relais HTTP facultatif | [Guide d’intégration et commandes](docs/integration.md) |
| Vérifier deux accords | Validation de deux relecteurs, révision, expiration, révocation et consommation unique | [Hôte Go](hote/double.go) |
| Calculer des délais | Écart signé entre deux dates et ajout de jours | [Location](exemples/location) et [entretien](exemples/entretien) |
| Réutiliser une formule | Module de prix partagé avec la règle de commande | [Projet achats](projets/achats) |
| Comparer deux versions | Temps, mémoire allouée, gains et ralentissements | [Bilan et protocole](docs/validation.md) |

La 0.6 complète les objectifs d’intégration prévus en 0.5. Elle est expérimentale. Le modèle est un classifieur de texte par exemples. Il ne génère pas de texte. Consulter [l’architecture de la 0.6](docs/architecture-0.6.md) et [la suite des versions](docs/feuille-de-route.md).

Pour migrer, renommer les éventuelles fonctions personnalisées appelées `classer`, `score_ia`, `ajouter_jours` ou `jours_entre`. Les entrées historiques et les anciens exemples fournis sont vérifiés. L’activation d’une sortie réseau nécessite une configuration explicite de l’hôte.

## Reprendre la 0.5

[Votre première règle](https://sialors.ayinamaerik.workers.dev/formation) · [Exercice de priorité](https://sialors.ayinamaerik.workers.dev/priorite) · [Guide des nouveautés](https://sialors.ayinamaerik.workers.dev/guide#version-05) · [Comparer seize cas](https://sialors.ayinamaerik.workers.dev/performances#comparatif)

Essayez la dernière journée du trimestre, puis un décompte impossible.

```sh
./bin/sialors evaluer exemples/echeance/regle.sialors expiration=2027-03-31 renouvele=faux
./bin/sialors tester exemples/qualite/regle.sialors
./bin/sialors --trace evaluer exemples/qualite/regle.sialors controlees=15 defauts=1
./bin/sialors --json evaluer exemples/export/regle.sialors masque=vrai lignes=120
```

| Besoin | Possibilité de la 0.5 |
| --- | --- |
| Fermer une période au bon moment | Une entrée `date` vérifie le calendrier et permet d’inclure la date limite. |
| Attendre un refus | `alors erreur COMPTAGE` réussit uniquement si la bonne précondition refuse le dossier. |
| Limiter un accord | Un accord de l’application Go porte sur une seule personne, une révision, des données exactes, une règle et une capacité. [Essayez les deux versions du fichier](https://sialors.ayinamaerik.workers.dev/securite#accord). |
| Rejouer le même CSV | `p.Preparer(csv)` valide et conserve un lot scalaire. `lot.Comparer(avant, apres)` applique deux règles compatibles. |
| Limiter les allocations | Les comparaisons simples utilisent des conditions spécialisées et les identifiants affichés sont regroupés en mémoire. |

Dans une application, le [paquet hote](hote/accord.go) complète le moteur. Le [programme de démonstration](hote/exemple_test.go) s’exécute avec `go test ./hote -run ExampleApprouver -v`. L’hôte valide l’identité et les droits avant d’émettre un accord. La commande `--autoriser` simule séparément un droit de règle. Aucun avis ne déclenche d’action réelle.

Migration depuis la 0.4, une structure personnalisée nommée `date` doit être renommée. Les programmes historiques fournis restent utilisables. Consultez les [décisions de la 0.5](docs/architecture-0.5.md) et le [bilan](docs/validation.md) pour les coûts et les limites.

## Reprendre la 0.4

[Essayer la diffusion d’un message](https://sialors.ayinamaerik.workers.dev/atelier?cas=diffusion) · [Vingt-quatre leçons interactives](https://sialors.ayinamaerik.workers.dev/formation) · [Guide de la 0.4](https://sialors.ayinamaerik.workers.dev/guide#version-04) · [Journal des versions](https://sialors.ayinamaerik.workers.dev/changelog)

Une pièce jointe est destinée à un client. La règle décrit le message avec deux champs obligatoires et vérifie le nombre de fichiers. Testez le même dossier avec puis sans la capacité `diffusion_externe`.

```sh
./bin/sialors --trace --autoriser diffusion_externe evaluer exemples/diffusion/regle.sialors message.externe=vrai message.fichiers=1
./bin/sialors --trace evaluer exemples/diffusion/regle.sialors message.externe=vrai message.fichiers=1
./bin/sialors --trace evaluer exemples/rendement/regle.sialors lot.pieces=44 lot.heures=0
./bin/sialors --json evaluer exemples/reserve/regle.sialors article.stock=12 article.quantite=8
```

| Axe | Ce que vous pouvez observer |
| --- | --- |
| Capacités | Dans le premier essai, le moteur propose une relecture externe. Dans le deuxième, il répond « vérifier ». La règle n’envoie jamais de message. |
| Structures | `message.externe` et `message.fichiers` appartiennent au même type. Le CSV et les exemples utilisent ces deux noms. |
| Erreurs | `essayer` traite localement la division impossible si le temps est nul. Avec une quantité de zéro dans le dernier essai, `exiger` arrête l’évaluation avec le code `METIER.QUANTITE`. |
| Traçabilité | `--trace` explique les étapes. Pour enregistrer une évaluation, passez `--journal` et le chemin d’un répertoire privé existant. Le [guide de référence](docs/langage.md) détaille la portée des traces. |
| Compilation et mémoire | Le décodage des listes et la lecture des CSV sont optimisés. Les [mesures](docs/validation.md) incluent les opérations qui ont ralenti et le coût mémoire. |

Le nom de fonction `essayer` est maintenant réservé. Renommez une fonction personnelle de ce nom avant de migrer. La capacité fournie par le terminal ou le navigateur sert à la simulation. Une application réelle doit assurer elle-même l’authentification, l’autorisation et le contrôle de la règle utilisée.

## Reprendre le projet de la 0.3

[Ouvrir le devis dans l’atelier](https://sialors.ayinamaerik.workers.dev/atelier?cas=reparation) ou lire [le guide pas à pas](https://sialors.ayinamaerik.workers.dev/guide#version-03).

Deux interventions coûtent 20 € et 30 €. Une troisième, à zéro, est sous garantie. Le réparateur ajoute 2,50 € de frais à chaque ligne payante. Le module `atelier` filtre la liste, transforme les montants et calcule le total exact de 55 €. Le devis demande un accord au-dessus du plafond. Le suivi le demande dès que le plafond est atteint.

```sh
./bin/sialors --module projets/reparation/atelier.sialors tester projets/reparation/devis.sialors
./bin/sialors --module projets/reparation/atelier.sialors comparer projets/reparation/devis.sialors projets/reparation/suivi.sialors projets/reparation/lot.csv
```

Seul D1, au plafond exact de 55 €, change de circuit. D2 dépasse déjà son plafond de 54,99 €. D3 est vide et nécessite un contrôle. Pour distribuer le programme en un fichier autonome, utiliser [la version assemblée](exemples/reparation/regle.sialors). Le navigateur accepte cette même version.

Une fonction est pure, typée et non récursive. Les listes contiennent au plus 32 éléments. Une erreur arithmétique sans repli explicite interrompt le lot entier. Les imports utilisent seulement les sources fournies. Consulter [les décisions d’architecture](docs/architecture-0.3.md) et [la grammaire](docs/langage.md) pour les limites détaillées.

## Reprendre les exercices de la 0.2

Dans [la réservation de salle](https://sialors.ayinamaerik.workers.dev/atelier?cas=reservation), remplacez `13,12` par `13,14` dans le CSV. La condition `invités > $capacité` utilise la capacité de chaque salle. La même règle peut donc traiter un bâtiment entier. Dans [les devis](https://sialors.ayinamaerik.workers.dev/atelier?cas=devis), comparez `14.99` et `15.00`. Dans [l’assistant](https://sialors.ayinamaerik.workers.dev/atelier?cas=assistant), une modification et une suppression réclament toutes deux un accord.

```sh
./bin/sialors evaluer exemples/reservation/regle.sialors invités=13 capacité=12
./bin/sialors evaluer exemples/devis/regle.sialors remise=14.99 sur_mesure=faux
./bin/sialors --jsonl comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
```

L’export JSON Lines écrit une ligne par décision modifiée une fois le lot validé. Les fichiers de réservation fournis ont une nouvelle colonne `capacité`. La règle de devis utilise maintenant le type `décimal`. Les programmes de la 0.1 restent utilisables. Les identifiants avec des contrôles en bordure et les champs CSV multilignes sont refusés.

## Trente-deux cas, du premier essai au projet d’entreprise

La [bibliothèque](https://sialors.ayinamaerik.workers.dev/cas-usage) présente 32 situations avec 96 exemples intégrés. Chaque fiche permet trois essais en langage courant et donne accès au programme, au CSV et à l’atelier. Le choix clair ou sombre est conservé dans le navigateur. Six exemples guidés restent accessibles sur l’accueil. Le cas du service client a aussi sa propre page détaillée.

## Six domaines de départ

| Dossier | Question | Données nécessaires |
| --- | --- | --- |
| [Support](exemples/support) | Qui passe en priorité après un changement de délai ? | Origine de la réponse et temps écoulé |
| [Agents IA](exemples/ia) | Qui relit le brouillon ? | Inventaire des pièces jointes et nombre de fichiers |
| [Données](exemples/donnees) | Quelles fiches méritent une vérification ? | Correspondances de nom et d’e-mail calculées en amont |
| [Commerce](exemples/boutique) | Quelle équipe reçoit le dossier de retour ? | État du dossier et canal de vente |
| [DevOps](exemples/devops) | Qui doit relire la livraison ? | Cible et indicateur du vendredi fournis par le système hôte |
| [Apprentissage](exemples/apprendre) | Que vaut une durée de 60 minutes ? | Durée avec son unité |


Les versions précédentes ont ajouté treize extensions aux six cas de départ. Elles couvrent le [suivi de livraison](exemples/livraison), le [stock](exemples/stock), les [devis](exemples/devis), la [maintenance](exemples/intervention), les [synthèses d’IA](exemples/synthese), la [validation éditoriale](exemples/publication), les [actions d’un assistant](exemples/assistant), l’[import de catalogue](exemples/import), les [incidents logiciels](exemples/incidents), l’[assistance multilingue](exemples/langue), la [formation](exemples/formation), les [réservations](exemples/reservation) et le [devis de réparation](exemples/reparation).

La 0.4 ajoute trois cas au [comparatif public](https://sialors.ayinamaerik.workers.dev/performances#comparatif). Le [stock après commande](exemples/reserve) utilise des données structurées, la [diffusion](exemples/diffusion) protège une proposition et le [rendement](exemples/rendement) prévoit les calculs impossibles.

La 0.5 ajoute les [contrats à renouveler](exemples/echeance), la [relecture d’un export](exemples/export) et un [contrôle qualité](exemples/qualite). Le dernier programme vérifie aussi qu’un refus attendu porte le code exact.

La 0.6 ajoute les [prêts](exemples/location), les [contrôles périodiques](exemples/entretien), les [achats](exemples/achats) et le [classement des messages](exemples/tri).

La 0.7 ajoute les [réclamations](exemples/recours), le [colisage](exemples/colisage) et le [relais entre deux agents](exemples/relais).

Chaque dossier contient des règles et des données fictives. Ces programmes produisent des avis. Aucune opération n’est exécutée dans un outil tiers. Le cas de relecture d’une IA externe fonctionne sans clé. Le nouveau tri de texte utilise un modèle inclus dans la règle.

## Commandes

```sh
./bin/sialors aide
./bin/sialors verifier exemples/ia/regle.sialors
./bin/sialors simuler exemples/boutique/regle.sialors exemples/boutique/lot.csv
./bin/sialors --json simuler exemples/devops/regle.sialors exemples/devops/lot.csv
```

Une commande réussie renvoie 0. Un exemple non respecté renvoie 1 avec `tester`. Une erreur de syntaxe, de données ou d’utilisation renvoie 2. Avec `--json`, les résultats structurés vont sur la sortie standard. Exécutez `tester` avant de décider d’adopter une règle. La simulation reste possible si un exemple échoue afin de faciliter les corrections.

## Structure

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
make verifier
make mesure
make services
```

Pour servir le site déjà construit, lancez `cd site && node serveur.mjs`, puis ouvrez [le site local](http://127.0.0.1:4173). Le serveur n’écoute que sur l’interface locale. Arrêtez-le avec Ctrl+C.
