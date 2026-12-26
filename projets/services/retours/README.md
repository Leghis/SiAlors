# Suivre un retour sans déclencher de paiement

Une boutique distingue trois situations. Après 30 jours, le dossier est hors délai. Dans les 30 jours, un montant supérieur à 100 € demande une vérification. Les autres demandes suivent une revue simplifiée. Le dossier garde une trace de la décision. Il ne commande aucun remboursement bancaire.

## 1 · Commencer sans serveur

Dans le dossier de SiAlors extrait sur Mac, ouvrez un terminal.

```sh
./bin/siac executer projets/services/retours/essai.sialors
./bin/siac tester projets/services/retours
./bin/siac permissions projets/services/retours
```

Le premier appel affiche la proposition « Revue simplifiée » et la ligne 6. Le deuxième exécute trois exemples de règle et deux tests du service. Le troisième décrit les deux accès nécessaires au serveur. Le lecteur `sialors` peut exécuter ces mêmes commandes.

- [essai.sialors](essai.sialors) rassemble les champs `jours` et `montant`. Les noms permettent de les écrire dans l’ordre de votre choix.
- [garantie.sialors](garantie.sialors) décide du circuit à suivre. Les deux fichiers doivent être dans le même dossier. Les trois exemples précisent le comportement juste aux limites.
- [principal.sialors](principal.sialors) définit l’application. La fonction `examiner` peut être testée sans serveur. L’action `enregistrer` vérifie les données avant de l’appeler. Elle crée le dossier et son reçu dans la même transaction.

**Exercice.** Remplacez 100.00 par 100.01 dans `essai.sialors` et relancez le programme. Cherchez ensuite la différence entre `>` et `>=` dans le fichier de règle. Le test du dernier jour doit détecter le changement. Réparez le test en corrigeant la règle.

## 2 · Vérifier le service complet

Le script de qualification fonctionne avec Python 3. Il pilote les essais sans participer aux décisions métier. Il construit un exécutable à partir d’une copie privée, ferme ses sources, crée un identifiant temporaire, utilise un port de boucle locale disponible et efface ses données de test à la fin.

```sh
python3 -B scripts/retours.py
```

Ce test confirme que le verrou signale une règle modifiée. Il retire les sources de la copie, crée le dossier R1 à 100,000001 €, ajoute une note puis essaie un montant différent avec la même clé. Il relance le service avec un rôle plus limité et vérifie le refus avant de restaurer le rôle. Une nouvelle présentation de la demande retrouve le reçu initial. La consultation actuelle donne aussi la note ajoutée depuis.

## 3 · Comprendre les échanges

| Méthode | Adresse | Effet |
|---|---|---|
| POST | `/retours` | Enregistrer un objet comme `{"code":"R1","montant":100.01,"jours":30}` |
| GET | `/retours/R1` | Relire le dossier du titulaire connecté |
| PATCH | `/retours/R1` | Ajouter ou modifier une note avec `{"note":"Revoir la preuve"}` |
| GET | `/retours?apres=&limite=10` | Ouvrir la première page. Utiliser le dernier code pour continuer |
| GET | `/montants?minimum=20&maximum=80` | Chercher dans un intervalle inclusif |
| GET | `/total` | Compter les dossiers du titulaire |

Toutes ces adresses exigent le rôle `gestion`. L’identité du compte limite les données accessibles, même entre comptes de même rôle. Les écritures exigent une clé `Idempotency-Key`. Conservez la même clé pour la reprise de la même opération. Le compte, la méthode et la cible séparent les reçus. Un code fourni dans le chemin ne peut pas être redonné dans le corps.

Pour une exploitation durable, prévoir aussi l’identité des utilisateurs, la politique de conservation des justificatifs, les sauvegardes et une validation humaine distincte. Les 30 jours et les 100 € sont des paramètres d’apprentissage fictifs.
