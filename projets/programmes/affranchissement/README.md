# Votre premier essai de SiAlors 2.0.0-dev.3

Vous travaillez sur les expéditions d’une petite boutique. Les tarifs ci-dessous sont fictifs. L’objectif est de repérer une erreur de facturation avant de transmettre une commande. Aucun serveur, compte, droit de lecture ou modèle externe n’est nécessaire.

## 1. Lire le contrat

| Poids | Réponse attendue | Explication |
|---|---|---|
| 0 g | Pesée à vérifier | La balance n’a pas donné de poids exploitable. |
| 400 g | 290 centimes | Le premier tarif s’applique jusqu’à 500 g inclus. |
| 501 g | 490 centimes | Le deuxième tarif commence au gramme suivant. |
| 2 000 g | 490 centimes | La borne haute est incluse. |
| 2 001 g | Plus de 2 kg | Le colis doit passer par un autre transporteur. |

Ouvrez [le programme](principal.sialors). `offrir` reçoit un poids et fournit une réponse. `expliquer` rend cette réponse lisible. Le bloc `programme` examine les quatre pesées de démonstration. Les trois blocs `test` protègent les seuils.

## 2. Exécuter sans installer de langage supplémentaire

La cinquième étape d’`Atelier.html` permet de faire l’essai dans le navigateur, hors ligne. Avec le paquet pour Mac à puce Apple, ouvrez le terminal à la racine de SiAlors et lancez les commandes suivantes.

```sh
./bin/siac version
./bin/siac permissions projets/programmes/affranchissement
./bin/siac tester projets/programmes/affranchissement
./bin/siac executer projets/programmes/affranchissement
```

Le compilateur doit annoncer `2.0.0-dev.3`. Les trois tests passent. Voici la sortie de l’exécution.

```text
290 centimes
490 centimes
Plus de 2 kg
Pesée à vérifier
```

## 3. Essayer deux erreurs sur une copie

1. Dans la boucle, remplacez `offrir(Grammes(grammes))` par `offrir(Centimes(grammes))`. Vérifiez le fichier. Un prix ne peut pas servir de poids. Annulez la modification.
2. Supprimez les lignes `cas AVerifier() alors` et `retourner "Pesée à vérifier"`. Le compilateur signale que toutes les possibilités ne sont plus traitées. Rétablissez ces deux lignes.

Dans l’atelier, utilisez **Essayer une erreur**, puis corrigez le mot proposé. Dans le terminal, la commande `./bin/siac verifier chemin/vers/copie.sialors` vérifie la copie sans lancer le programme.

## 4. Modifier une règle sans perdre les garde-fous

Le premier tarif passe à 310 centimes. Changez d’abord le résultat attendu pour 500 g et lancez les tests. L’un d’eux doit échouer. Ajustez ensuite le prix dans `offrir` et relancez-les. Les résultats à 501 g et à 2 001 g doivent rester inchangés.

## 5. Aider à tester le langage

Remplacez `siac` par `sialors` pour comparer les deux lecteurs du même fichier. Pour un signalement utile, indiquez la version exacte, le système, un fichier minimal, la commande, la réponse attendue et celle que vous observez. Supprimez les données clients, chemins privés et secrets. Un projet pilote peut ensuite rejouer des colis anonymisés en parallèle du système existant, sans envoyer de commande ni facturer.

Autres pistes dans le paquet

- [Regrouper les colis par ville](../expedition/principal.sialors) pour travailler les collections.
- [Relier une règle de garantie à un service de retours](../../services/retours/README.md) pour étudier une application à plusieurs fichiers.
- [Prévoir une charge et demander une relecture](../../intelligence/suivi/principal.sialors) pour essayer l’intelligence locale.
- [Consulter les comparaisons et les limites](../../../docs/bilan-2.0-dev.3.md) pour choisir un prochain essai.
