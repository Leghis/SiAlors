# SiAlors 2.0.0-dev.3 · Décisions de conception

## Huit quais, puis d’autres regroupements

La dev.2 transforme très vite une liste numérique, mais le stockage d’une fiche par ligne, l’index, les listes par destination et la reconstruction des lignes coûtent bien plus cher que le calcul. Le dernier essai des huit quais donnait 10,799 ms avec fiches et 4,247 ms avec numéros, contre 0,619 ms en Go. Le profil indique 20 266 allocations dans le premier cas. L’objectif est de laisser écrire la version lisible. Les deux sources historiques restent identiques.

1. Analyser des instructions déjà typées. Reconnaître une décomposition en clé et quantité, un contrôle d’unicité, un groupement stable, une somme entière et une restitution par clé. Reconnaître les fonctions reçues par leur comportement. Les noms de l’application, des champs, du fichier et des variables ne constituent jamais une preuve.
2. Conserver le diviseur et le nombre de groupes comme paramètres du plan. Vérifier la relation entre la clé et la restitution avant de réutiliser les chiffres canoniques. Une clé unique autorise à remplacer la recherche par un emplacement de la ligne. Une répartition stable compacte doit éviter les créations d’objets temporaires.
3. N’exécuter un tel plan qu’après les contrôles habituels de droit et d’entrée. Exclure les observateurs, budgets particuliers et contextes annulables. Valider les totaux, le nombre de lignes et la taille de sortie avant publication. Rendre exactement les mêmes compteurs logiques. Si une hypothèse échoue, reprendre le programme ordinaire sur les mêmes octets, sans nouvelle lecture du fichier.
4. Conserver le Go optimisé de la dev.2 et ajouter un témoin Go qui exploite lui aussi les propriétés des données. Changer les constantes, les tailles, les entrées et l’ordre de passage. Contrôler les réponses ligne par ligne hors mesure et conserver les pertes.

## Écrire des contrats compréhensibles

Deux nombres ne sont pas interchangeables lorsque l’un représente des grammes et l’autre un identifiant. Définir une enveloppe nominale par `type Grammes = entier`, avec construction explicite et lecture par `.valeur`. Un choix fermé peut aussi porter des données différentes par branche. Utiliser des constructeurs et le `selon` existant. Vérifier l’exhaustivité et la portée des valeurs extraites. Empêcher l’ambiguïté des noms et la construction d’états impossibles. Réutiliser les types existants à l’intérieur des branches, en respectant les frontières de module et de service.

Étendre les contraintes des fonctions génériques aux comparaisons et aux sommes qui ont le même sens sur tous les types admissibles. Le compilateur en SiAlors produit des cadres typés délimités. Le lieur les contrôle indépendamment. Le lecteur historique demeure utile pour trouver les divergences. Aucun code utilisateur en Go, aucune nouvelle permission implicite.

## Régularité et qualification

Traiter séparément le temps d’une petite compilation, le premier lot et les passages suivants. Mesurer les allocations et les résultats lents. Réduire les opérations superflues sur les messages locaux sans diminuer la synchronisation de SQLite, la durabilité des transactions, la protection contre les doubles envois ni les contrôles de capacité. Un reçu ne précède jamais la validation.

Le site conserve son sommaire `llms.txt` et ses deux références texte. Les mettre au niveau de la grammaire, ajouter des exemples vérifiables et donner aux premiers utilisateurs une orientation explicite sur les usages et les limites. Garder la 2.0 en aperçu local pendant la qualification. Le parcours et les tests existants restent la référence de compatibilité.


### Complément après essai sur des identifiants de production fictifs

L’essai exploratoire qui décale les numéros de plusieurs millions a montré un retour au chemin général. Les mêmes colis prennent alors environ 10 ms. Ajouter un index exact pour les grandes clés positives. Le tableau des petites clés reste inchangé. Une case du second index conserve la clé entière. Borner les sondages à quatre puis passer dans un dictionnaire de débordement privé au lot. Aucun index partagé ne doit conserver d’identifiant après usage. Inclure les collisions, doublons tardifs et limites arithmétiques dans le contrôle de parité. Éprouver aussi un quai dominant et des clés dispersées, avec un témoin Go qui sait décaler sa fenêtre et vérifier les grandes clés.
