# Intégrer SiAlors 0.6 à une application

L’exemple est une boutique. Le même modèle local et la même règle orientent les demandes reçues par fichier et celles qui arrivent une à une. Le programme [tri](../exemples/tri/regle.sialors) et les [cinq messages](../exemples/tri/lot.csv) fonctionnent hors ligne. La [référence](langage.md) décrit la syntaxe, les coûts, les seuils et les limites.

## 1. Essayer sans déposer de réponse

Depuis la racine du dossier extrait, lancer la commande suivante avec le binaire Mac fourni ou après `make executable`.

```sh
./bin/sialors --json --trace evaluer exemples/tri/regle.sialors 'message=Mon colis est en retard' urgent=faux
./bin/sialors --json --trace evaluer exemples/tri/regle.sialors 'message=colis facture' urgent=vrai
```

Dans le premier cas, la livraison obtient 86 sur 100. La règle propose la logistique à la ligne 13. Dans le second, les catégories sont à égalité et la ligne 11 exige une vérification. La mention urgente ne permet pas de passer ce contrôle.

## 2. Traiter un lot

```sh
dossier="$(mktemp -d)"
./bin/sialors --json automatiser exemples/tri/regle.sialors projets/controles/messages.jsonl "$dossier"
./bin/sialors --json automatiser exemples/tri/regle.sialors exemples/tri/lot.csv "$dossier"
ls "$dossier"
```

On obtient huit fichiers privés. Dans chaque fichier, `id` identifie la demande, `version` le moteur, `regle` le nom du programme, `empreinte` ses sources et `decision` la réponse. Les noms sur disque encodent les identifiants en hexadécimal. Ne pas utiliser une adresse électronique ou un nom de personne comme identifiant. Le texte original ne figure pas dans l’enveloppe. Un libellé personnalisé de proposition peut cependant être sensible.

Chaque objet JSON Lines tient sur une ligne. Les valeurs sont des chaînes, y compris les nombres et les booléens. L’identifiant accepte de 1 à 64 caractères parmi `a-z`, `A-Z`, `0-9`, `_` et `-`. Un lot accepte 1 000 lignes de données et 8 Mio au maximum. Un objet JSON est limité à 64 Kio. Le moteur vérifie tous les exemples et les données avant le dépôt. Les écritures sont atomiques par décision, avec un fichier temporaire privé et un lien sans remplacement. Il faut un système de fichiers qui accepte les liens physiques. Un conflit disque en cours de lot peut laisser les premiers résultats en place. Le terminal précise le nombre déposé avant l’arrêt. Réconcilier les identifiants et rejouer les dossiers manquants.

## 3. Interroger le service local

Lancer les commandes suivantes dans la même fenêtre de terminal. Le dossier de cette démonstration est vide. La destination HTTP n’est pas configurée.

```sh
unset SIALORS_WEBHOOK SIALORS_WEBHOOK_JETON
export SIALORS_JETON="$(python3 -c 'import secrets; print(secrets.token_urlsafe(40))')"
export SIALORS_PORT=8787
dossier_api="$(mktemp -d)"
./bin/sialors servir exemples/tri/regle.sialors "$SIALORS_PORT" "$dossier_api" &
pid=$!
```

Lorsque le serveur affiche l’adresse de boucle locale, interroger le programme avec [le client Python](../projets/api/client.py) ou [le client Node.js](../projets/api/client.mjs).

```sh
python3 projets/api/client.py
node projets/api/client.mjs
```

Les deux doivent afficher une proposition « Logistique » à la ligne 13. Les clients utilisent seulement la bibliothèque standard de leur langage. Le service écoute sur 127.0.0.1. Tout appel exige un en-tête `Authorization` de type Bearer avec un secret de 32 à 256 caractères ASCII imprimables sans espace. Ne pas l’inclure dans une URL, une capture, un fichier de configuration partagé ou un dépôt Git. Le service ne doit pas être exposé sur Internet.

| Requête | Corps | Effet |
| --- | --- | --- |
| GET /v1/etat | Aucun | Nomme la règle et la version en mémoire |
| POST /v1/decider | Objet JSON des entrées | Répond par une décision |
| POST /v1/expliquer | Mêmes entrées | Ajoute la trace |
| POST /v1/simuler | Tableau CSV avec en-tête et identifiants | Renvoie un bilan avec au plus 200 détails |
| POST /v1/evenements | Objet JSON des entrées avec une clé id | Enregistre puis transmet si un relais est configuré |

Pour le CSV, transmettre `text/csv`. Pour le JSON, utiliser `application/json`. Ne pas encoder les booléens en booléens JSON. Le serveur refuse les champs répétés ou inattendus, les paramètres d’URL, les requêtes avec une origine de navigateur et les formats non autorisés. La règle chargée au démarrage est fixe. Le client ne peut pas transmettre du code, un chemin, une cible ou une permission. Il y a huit traitements simultanés au maximum.

```sh
printf 'Authorization: Bearer %s\n' "$SIALORS_JETON" |
  curl --noproxy '*' -fsS -H @- -H 'Content-Type: application/json' \
  -d '{"id":"commande-001","message":"colis en retard","urgent":"faux"}' \
  "http://127.0.0.1:$SIALORS_PORT/v1/evenements"
kill "$pid"
wait "$pid"
unset SIALORS_JETON SIALORS_PORT
```

## 4. Relayer une décision et traiter une interruption

La configuration est facultative. Aucun destinataire distant n’est fourni. Pour tester le circuit complet sur la machine, exécuter `python3 scripts/flux.py`. Le scénario utilise des adresses de boucle locale et des jetons aléatoires. Les deux processus sont arrêtés à la fin.

Un opérateur peut fixer `SIALORS_WEBHOOK` à une destination HTTPS de confiance avant le démarrage. Une adresse HTTP est réservée aux tests sur IP de boucle locale. Choisir les destinations d’un environnement de test et limiter les sorties réseau au niveau de l’hôte. Le relais n’utilise ni proxy implicite ni redirection. Configurer un secret de destinataire distinct avec `SIALORS_WEBHOOK_JETON`. Seul le dépôt HTTP déclenche ce relais automatiquement. Les lots restent sur disque. Pour une reprise manuelle, définir la destination dans l’environnement de la commande `./bin/sialors livrer dossier identifiant`.

| Résultat | Décision à prendre |
| --- | --- |
| 200 ou 201 | Lire la réponse. La création locale est terminée pour 201. Avec un relais actif, la livraison a renvoyé un succès HTTP. |
| 202 | Le dépôt existe. Vérifier l’état du destinataire, puis relancer la livraison à partir de la même clé. |
| 409 | Un identifiant existe déjà. Vérifier le dossier concerné. Ne pas fabriquer une nouvelle clé pour contourner ce refus. |
| 400, 403, 405, 413, 415 ou 422 | Corriger le contrat, la méthode, la taille ou les valeurs. |
| 401 | Vérifier le jeton dans l’environnement de l’application. |
| 429 ou 500 | Attendre la disponibilité du service ou vérifier le stockage avant une nouvelle tentative. |

Une coupure peut intervenir après la prise en compte par le destinataire. Le relais réutilise l’en-tête `Idempotency-Key` qui reprend l’identifiant. Le destinataire doit enregistrer cette clé et refuser une seconde exécution. Le répertoire est local et modifiable. Il faut réserver son accès au service, gérer l’espace disque et fixer une durée de conservation. La version 0.6 ne comporte ni ordonnanceur distribué ni file de reprise automatique.

## 5. Protéger une action sensible

L’API de démonstration ne reçoit aucun droit métier. Dans une application Go, `hote.OuvrirDouble` permet à deux personnes différentes de valider une même demande. Elles doivent être distinctes de son auteur. L’application authentifie les personnes et fournit la vérification des droits. `Valider` enregistre les deux accords et `Utiliser` contrôle la révision, les données, l’empreinte de la règle, la capacité, la durée et les deux habilitations. Toute proposition doit encore être vérifiée par l’application au moment d’agir. Voir les [tests de double validation](../hote/double_test.go).

## 6. Exécuter les contrôles

```sh
make executable
python3 scripts/evaluer_ia.py
python3 scripts/flux.py
go test -race ./passerelle ./hote ./cmd/sialors
```

Ces essais portent sur des données fictives et des processus locaux. Envisager une mise en production seulement après contrôle des accès, des identités, des journaux, de la reprise et des erreurs sur les données du métier.
