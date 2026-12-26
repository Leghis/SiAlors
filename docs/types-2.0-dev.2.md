# Dev.2 · Fonctions et structures paramétrées

## Décisions de conception du 23 décembre 2026

Une boutique décrit chaque colis par un numéro et une masse. Un opérateur veut la liste des numéros, le poids total et le détail par numéro. La première édition impose à `series.appliquer` une entrée et une sortie de même type. La nouvelle version doit permettre de passer d’une liste de colis à une liste de textes et à une somme de masses, avec un diagnostic avant d’exécuter une conversion impossible.

- Conserver les appels de la dev.1 et les fonctions à un paramètre de type `[T]`. Déclarer plusieurs paramètres localement avec `[A, B]`. Les déduire de tous les arguments, y compris les fonctions reçues et les collections imbriquées. Refuser un type absent ou contradictoire, même dans une fonction inutilisée. Les types des données métier restent distincts même si leurs champs ont les mêmes noms.
- Donner la même syntaxe aux structures. `structure Paire[A, B]` définit une famille. `Paire(texte, entier)` est un type. `Paire("A17", 4)` construit une valeur. En cas de champs nommés, évaluer les expressions dans l’ordre écrit, puis lier les emplacements dans l’ordre de la déclaration. Garder la syntaxe des annotations locales existantes.
- Une lettre majuscule de A à Z désigne un paramètre local déclaré. Limiter à huit paramètres. La contrainte `K: clé` accepte les entiers et le texte, seuls types de clés de la machine. Une lettre libre ne confère aucune opération numérique ni aucun droit. Ne pas interpréter un nom transmis par un client comme un type.
- Les deux grammaires restent indépendantes. SIA2 conserve le cadre historique des fonctions et ajoute un cadre facultatif pour les structures paramétrées. Le validateur relit les contraintes, les noms, l’arité et la visibilité, y compris sur une image importée. Séparer la définition du type de sa représentation concrète. Évaluer les types à la compilation, garder un corps vérifié commun et ne produire aucun code à partir de chaînes reçues à l’exécution.
- Borner la profondeur et la taille des types, les développements des champs et la quantité de travail de liaison. Conserver les plafonds d’exécution, les permissions et les budgets d’allocation. Un schéma externe doit rester concret. Ne pas exposer un nom interne de spécialisation dans un contrat d’API.
- Mesurer la préparation initiale et le régime établi séparément. L’emballage coûte 146,54 µs au premier lot dans la dev.1 contre 28,79 µs pour Go optimisé. Rechercher une réduction de ce coût dans la machine vérifiée, sans préchauffer artificiellement le banc. Toute optimisation doit conserver les résultats, les refus, la position des erreurs et les compteurs logiques de la voie ordinaire.

## Critères de vérification

Tester des appels imbriqués, la permutation des lettres, les types homonymes de modules distincts, les fonctions reçues en argument, les entrées vides, le mélange interdit de clés et les limites de compilation. Comparer les lecteurs de texte, les images SIA2, l’éditeur et l’atelier WebAssembly. Exécuter les transformations de listes dans quatre langages sur les mêmes entrées. Conserver le corpus de la dev.1 et ses résultats séparément. Répéter sur une extraction du paquet. Maintenir le site public sur la RC8 durant cette étape.

## Résolution des types

Le nom d’une structure inclut son module. Chaque lettre appartient à la signature qui la déclare. La substitution est simultanée. Pour `inverser[X, Y](p : Paire(X, Y)) : Paire(Y, X)` appliqué à `Paire(texte, entier)`, le résultat vaut `Paire(entier, texte)`. Réutiliser les mêmes lettres dans la fonction appelante ne confond pas les deux portées. Une structure ordinaire appelée `A` conserve son identité hors de la fonction.

Les signatures utilisent les cadres `Hfonction` et `Hs`. Une fonction simple garde son indicateur historique. La liste ordonnée des paramètres et des contraintes utilise un cadre délimité. Le lieur des images SIA2 vérifie séparément la taille, les caractères admis, les doublons, les types non déductibles et les clés. Les types internes sont résolus avant toute opération. Aucun registre d’exécution n’est nécessaire pour transporter un paramètre de type.

Un champ peut représenter une suite vide ou un groupe vide de nœuds. Une déclaration en cours est visible pour elle-même sous un conteneur qui peut être vide. Pour éviter une expansion sans fin, les lettres doivent rester identiques et dans le même ordre. Une branche ne peut pas remplacer `Noeud(T)` par `Noeud(liste(T))`. Le lieur réserve l’identité complète avant de développer les champs. Les schémas récursifs restent exclus du contrat JSON et les valeurs qui traversent l’hôte sont bornées à 32 niveaux.

## Mesurer les trois coûts

1. Le programme d’emballage compare deux entiers issus de cycles. Chaque bit d’un groupe représente un chemin d’exécution. Un calcul non démontrable, une division impossible ou des indices impropres désactivent la voie spécialisée. Le registre de coût de chaque chemin conserve aussi les courts-circuits. Les tables sont limitées à 4 096 cases et ne dépendent pas d’un dossier client.
2. Une transformation d’entiers dont le résultat est immédiatement affiché peut éviter une liste. La machine vérifie les instructions du parcours, leur ordre et les registres. Elle prouve la formule sur chaque intervalle avant d’emprunter cette voie. Tout accès externe est effectué une fois. Toute donnée hors du domaine optimisé reprend la voie complète à partir de la chaîne déjà lue. Les budgets réduits, les observateurs et les contextes annulables conservent le parcours général.
3. Le projet `banc/v2/quais.sialors` conserve les objets, le dictionnaire et les groupes. Ce scénario représente le coût d’une application plus générale. La variante `banc/v2/quais-direct.sialors` additionne les masses et range les numéros en une seule boucle. Les huit totaux et les dix mille résultats individuels sont vérifiés en dehors de la mesure. Les données synthétiques garantissent que chaque quai est utilisé. Les deux écritures sont testées pour le refus d’un numéro répété et l’épuisement du budget avant le dernier résultat.

L’instruction `ajouter x à groupes[cle]` crée une liste si la clé est encore absente. Elle modifie la liste en place tant qu’elle n’a pas été partagée. La copie d’un dictionnaire et la mise de côté d’une liste imposent une copie au prochain changement. Le test de 50 000 ajouts à une seule clé protège contre le retour des copies systématiques.

Le détail des résultats figure dans le [bilan](bilan-2.0-dev.2.md).

## Affichage des nombres entiers

Le profil de l’application des quais a mis en évidence une conversion en chaîne allouée par ligne. La machine écrit désormais les chiffres, le signe éventuel et le saut de ligne dans un tampon local de 21 octets. Le contrôle de taille précède l’écriture dans la réponse. La limite de 1 Mio est inclusive. Les essais couvrent la valeur minimale de l’entier signé de 64 bits à cette frontière, ainsi que le refus d’une sortie dépassant la limite d’un octet, avec les deux lecteurs.

Un essai séparé de regroupement des allocations de petits objets a réduit le nombre de créations, mais augmenté le total des octets réservés sans gain de temps régulier. Cette seconde modification a été écartée. Les résultats de l’édition utilisent uniquement le nouveau formatage des entiers.
