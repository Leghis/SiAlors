# Comparer une décision avant et après

À 100 € et J30, la règle initiale propose une revue simplifiée. En incluant le seuil, le service vérifierait le dossier. Seul R1 change. Le fichier comprend aussi un centime de plus, un retour tardif et deux valeurs à un millionième du seuil. Les exemples sont fictifs.

## Essayer sans installer

Dans l’[atelier des reçus](https://sialors.ayinamaerik.workers.dev/formation?projet=avis), choisissez « Simuler la règle ». R1 passe de la ligne 6 à la ligne 5. Puis choisissez « Ajouter un cas avant le dernier choix ». La revue de R1 se trouve désormais en ligne 7, sur la branche 4. Elle garde son motif et son action.

Pour essayer une autre limite, sélectionnez « Écrire ma règle ». Remplacez `100.00` par `101.00`, puis simulez. Cette fois, R2 et R5 perdent leur contrôle supplémentaire. R1 garde sa revue simplifiée. Téléchargez le JSON, puis relisez le reçu d’origine. La simulation n’a déclenché aucun paiement.

## Depuis la racine du dépôt

```sh
make executable
./bin/siac avis comparer exemples/avis/regle.sialors exemples/avis/inclusive.sialors exemples/avis/retours.csv
./bin/sialors --json avis comparer exemples/avis/regle.sialors exemples/avis/inclusive.sialors exemples/avis/retours.csv
```

Le premier appel affiche les cinq paires et leurs lignes. Le second livre les types, les empreintes et les totaux en JSON. `--jsonl` avant `avis` émet seulement les paires, une par ligne. Les deux lecteurs acceptent les trois formats. Les commandes ne changent aucune règle.

## Trois clients

[Go](go/main.go), [Python](client.py) et [JavaScript](client.mjs) lancent `./bin/siac` et lisent le même contrat. Chaque client restitue toutes les paires en JSONL. Une erreur de commande ou une preuve incomplète interrompt la lecture.

```sh
go run ./exemples/avis/go
python3 -B exemples/avis/client.py
node exemples/avis/client.mjs
```

Pour essayer une autre activité, passez à chacun la commande `comparer`, les deux chemins de règle et le CSV. Ces six tickets n’exigent aucune modification du moteur.

```sh
go run ./exemples/avis/go comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
python3 -B exemples/avis/client.py comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
node exemples/avis/client.mjs comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
```

Les tickets 43 et 44 deviendraient prioritaires. Le 45 l’était déjà. Le 46 a déjà reçu une réponse humaine. Les quatre indicateurs `ecarts` peuvent se cumuler. `nature` n’en retient qu’un pour le décompte.

## Avec un service de retours

Le [service local des retours](../../projets/services/retours/README.md) doit connaître R1. Le secret d’analyse est fourni au processus dans `SIALORS_JETON_AVIS`. Ne l’enregistrez ni dans un fichier d’exemple ni dans les arguments. Les trois clients acceptent le même appel.

```sh
python3 -B exemples/avis/client.py simuler http://127.0.0.1:9086 garantie R1 exemples/avis/inclusive.sialors
```

Le dossier [modules](modules) contient une seconde proposition avec un barème distinct. Les deux fichiers du dossier restent ensemble. La candidate [controle.sialors](controle.sialors) vise une autre activité, les [achats](../../projets/services/achats/README.md).

## Reproduire les preuves

```sh
python3 -B scripts/avis.py
python3 -B scripts/avis_lot.py
```

Le premier script contrôle les clients et les services sur des données jetables avec des comptes générés pour l’essai. Le second enregistre puis relit 10 000 retours après arrêt du processus et compare chaque avis avec une attente indépendante. Ces tests locaux ouvrent des ports sur la boucle locale et suppriment leurs bases temporaires.

Voir la [référence](../../docs/langage.md#reçus-et-changements-de-règle--dev5) pour le contrat du terminal et le [banc](../../banc/README.md) pour les implémentations de mesure. Les témoins de performance n’appellent pas le terminal SiAlors pour calculer les décisions Go, Python et JavaScript.
