# Agents et workflows · mode d’emploi

Le [dossier de réclamation](../exemples/recours/regle.sialors) de la boutique contient deux méthodes de calcul. La personne qui écrit le programme choisit les outils possibles. Un modèle local classe le message. L’agent sélectionne la fonction associée au sujet. Le résultat devient une donnée de l’étape suivante. Un workflow peut aussi ne faire appel à aucun agent, comme dans [la préparation des cartons](../exemples/colisage/regle.sialors).

## Comparer une règle ou reprendre un engagement

Pour vérifier ce qu’une règle changerait, partez des [reçus](langage.md#relire-recalculer-et-simuler). Le service autorise la consultation pour un titulaire donné. Une relecture restitue la décision, le recalcul vérifie la règle enregistrée et la simulation essaie une proposition. Les essais portent sur les faits conservés, avec leur date d’expiration. Aucune de ces opérations ne reprend un workflow.

Dans les [achats](../projets/services/achats/README.md), une commande de 2 600 € passerait de deux accords à un seul si le seuil montait à 3 000 €. Le résultat explique le changement de circuit. Il ne vaut pas autorisation de commande. Quand la règle change, le service vérifie à nouveau la politique, les rôles et la révision. On peut contrôler l’exemple avec `python3 -B scripts/achats.py` et `python3 -B scripts/avis.py` après construction des exécutables.

Le parcours ci-dessous décrit le mécanisme d’approbation des workflows. Le fichier privé de reprise garde son rôle propre. La commande `avis comparer` accepte des règles scalaires sur CSV et ne lit aucun fichier d’approbation.

## Première expérience

Depuis la racine du projet, tester deux messages avec la même durée.

```sh
./bin/sialors --trace evaluer exemples/recours/regle.sialors "message=colis en retard" heures=30
./bin/sialors --trace evaluer exemples/recours/regle.sialors "message=montant du paiement" heures=30
./bin/sialors --trace evaluer exemples/recours/regle.sialors "message=colis facture" heures=30
```

| Message | Étape et calcul | Résultat |
| --- | --- | --- |
| Colis en retard | `suivi` retire 48 heures. L’écart vaut −18 | Conserver à la ligne 21 |
| Montant du paiement | `comptes` retire 24 heures. L’écart vaut 6 | Vérifier à la ligne 20, le droit manque |
| Colis et facture | Le modèle ne peut pas départager les deux catégories | Vérifier à la ligne 18, aucun outil appelé |

Sur le dernier dossier, la permission `escalade` ne suffit jamais. La question reste le sujet du message. Si une branche utilise `requiert` après un classement réussi, le pilote peut ouvrir une demande de validation.

## Valider puis reprendre dans deux processus

La commande de démonstration reçoit une identité fictive et une capacité via l’environnement. Une personne qui contrôle cet environnement contrôle donc la simulation. Pour une application réelle, les identités et les droits doivent provenir du système de confiance. Ne pas transmettre de données privées sur la ligne de commande.

```sh
export SIALORS_CLE_FLUX="$(python3 -c 'import secrets; print(secrets.token_urlsafe(40))')"
export SIALORS_RELECTEUR=lea SIALORS_CAPACITE=escalade
rep="$(mktemp -d)"
traiter_reclamation() {
  ./bin/sialors --json workflow "$1" exemples/recours/regle.sialors \
    "$rep" D01 A camille "message=montant du paiement" heures=30
}
traiter_reclamation lancer
traiter_reclamation valider
traiter_reclamation reprendre
traiter_reclamation etat
unset SIALORS_CLE_FLUX SIALORS_RELECTEUR SIALORS_CAPACITE
```

Chaque commande démarre un nouveau processus. Le répertoire, la clé, l’identifiant, la révision, l’auteur et les entrées restent les mêmes. Utiliser une clé aléatoire réservée à ce registre. Les valeurs utilisées pour l’auteur, le relecteur, la révision et l’identifiant sont des identifiants opaques composés de 1 à 64 lettres ASCII, chiffres, tirets et soulignés.

| Opération | Quand l’utiliser | Conséquence |
| --- | --- | --- |
| `lancer` | Identifiant neuf | Dossier en attente d’accord, à relire ou terminé selon la décision |
| `etat` | Dossier connu avec les mêmes données | Affiche la décision et la trace, sans création |
| `valider` | Proposition protégée, avant expiration | Un autre acteur habilité valide l’exacte révision |
| `refuser` | Avant toute validation | Refus définitif pour cet identifiant |
| `revoquer` | Après validation et avant utilisation | La personne ayant validé retire son accord |
| `reprendre` | Après validation | Les calculs sont rejoués et l’habilitation contrôlée à nouveau. Une seule reprise peut créer le résultat protégé |

La fenêtre de validation et de reprise dure 15 minutes à partir du lancement. Un accord pour A ne s’applique pas à B. Pour traiter une nouvelle révision, utiliser un nouvel identifiant et invalider l’ancienne demande dans le système hôte. Ne jamais réutiliser une clé d’événement pour un autre client.

## Intégrer le pilote en Go

Importer `sialors/conduite` et `sialors/moteur`. Compiler un programme approuvé et ouvrir un `os.Root` sur un dossier privé. L’instance accepte des appels concurrents. Le rappel d’habilitation doit être sûr en concurrence. La fonction reçoit une identité canonique déjà authentifiée et le nom du droit, jamais les champs du message. Le demandeur, les faits et l’identité du valideur doivent être issus de l’hôte.

```go
pilote, err := conduite.Ouvrir(programme, repertoire, cle, verifierDroit)
if err != nil {
    return err
}
bilan, err := pilote.Traiter("reprendre", dossier, "")
if err != nil {
    return err
}
if bilan.Nouveau {
    // La proposition vient d’être enregistrée dans le registre local.
    afficher(bilan.ID, bilan.Avis)
}
```

`Nouveau` n’est vrai que pendant l’appel qui crée la réponse protégée. Après un arrêt, consulter `etat`. La vue chargée dans le pilote est sans droits, même si le programme d’origine en avait. Les exemples intégrés doivent réussir. Les identifiants sont encodés avant de servir de noms de fichiers. Les reçus sont liés par une authentification HMAC avec SHA-256 de la bibliothèque standard. La preuve inclut le programme et ses modules, la version de SiAlors, l’auteur, la révision, l’identifiant et les faits. Les données brutes ne figurent pas dans le reçu. Les fichiers contiennent des métadonnées, l’identité opaque du valideur et éventuellement un libellé métier.

Le système de fichiers doit accepter les liens physiques. Une création sans écrasement arbitre l’approbation contre le refus et la reprise contre la révocation. Le dossier de l’hôte doit rester privé. Les reçus sont authentifiés, sans chiffrement. Les suppressions, restaurations d’anciens instantanés, la compromission de la clé et une panne matérielle restent à traiter dans le système d’exploitation. Ne pas faire de l’identifiant d’un dossier une preuve d’identité. Aucun envoi n’est effectué par ce pilote. La déduplication d’un service externe relève du destinataire et du protocole d’intégration.

## Exercices de contrôle

- Modifier `heures=30` en `heures=31` après l’accord. La reprise doit refuser la nouvelle demande.
- Lancer le [workflow d’assistance](../exemples/relais/regle.sialors) avec le texte « logiciel application panne totale » et une attente de 12 heures. Le diagnostic choisit 24 heures. Le second agent réduit le délai à 12. Retirer « totale » et observer l’arrêt du deuxième agent.
- Exécuter `python3 scripts/workflow.py` pour les redémarrages et les modifications de clé, de version et de droits. Exécuter `go test -race ./conduite` pour les validations simultanées.
