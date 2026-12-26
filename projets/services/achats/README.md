# Des accords distincts pour une commande

La boutique fictive veut garder cinq lampes en réserve. Avec les offres de l’exercice, elle en commanderait treize pour 2 600 €. L’acheteur propose, le responsable examine et une troisième personne confirme à partir de 2 500 €.

## Retrouver le seuil

La règle [approbation.sialors](approbation.sialors) reçoit un entier en centimes. Elle propose « Deux accords » dès 250 000. Le [service](principal.sialors) vérifie aussi l’incertitude, le stock et la disponibilité. Une recommandation ne suffit pas à engager l’achat.

```sh
./bin/siac tester projets/services/achats
./bin/siac permissions projets/services/achats
python3 -B scripts/achats.py
python3 -B scripts/avis.py
```

Depuis le dépôt, construire les exécutables avec `make executable` avant ces essais. Les deux scripts travaillent sur des copies de démonstration. Le premier contrôle le circuit complet, dont la révocation et les reprises. Le second relit les décisions sous deux règles successives, vérifie le refus des anciens accords et compare le contenu de toutes les tables avant et après simulation.

## Simuler sans engager

Dans l’[atelier](https://sialors.ayinamaerik.workers.dev/formation?projet=avis&metier=achats), choisissez le dossier A1. Avec le [seuil proposé](../../../exemples/avis/controle.sialors) à 3 000 €, le motif devient « Un accord ». L’action reste `proposer`. Les numéros de branche et de ligne changent aussi.

Le service garde les faits et la politique de contrôle lors de la soumission protégée. Avec un service local déjà configuré, un reçu A1 et un compte d’analyse autorisé pour son titulaire, on peut demander le même rapprochement.

```sh
./bin/siac avis relire http://127.0.0.1:9085 approbation A1
./bin/siac --json avis simuler http://127.0.0.1:9085 approbation A1 exemples/avis/controle.sialors
```

Le [contrat OpenAPI](../../../docs/mesures/achats-openapi.json) décrit les requêtes et les réponses. La variable `SIALORS_JETON_AVIS` ne doit contenir qu’un jeton d’essai émis par l’hôte. L’empreinte d’engagement couvre la politique de contrôle. Une règle modifiée, un accord révoqué ou une autre révision des droits impose de reprendre la demande. La simulation ne réutilise aucune autorisation et n’ajoute pas de message à la file.
