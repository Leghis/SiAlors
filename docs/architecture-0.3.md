# SiAlors 0.3 · conception avant implémentation

## Cas de référence et objectifs

Un atelier de réparation reçoit les montants de plusieurs interventions. Une équipe veut isoler les montants positifs, ajouter un coût par intervention, les additionner puis comparer le total au plafond du dossier. Un deuxième programme doit pouvoir employer les mêmes calculs. La démonstration, le terminal et la bibliothèque Go doivent rendre les mêmes décisions.

La référence locale est le tag v0.2.0 du dépôt. Sur cinq séries de 500 ms, le Mac M3 compare les deux règles du support en 0,856 ms pour 10 000 dossiers. Le profil fait ressortir le lecteur CSV, la validation et la sélection des décisions. Viser une baisse sur ce lot et sur le lot cité, conserver zéro allocation pour l’évaluation simple à chaud et mesurer à part un programme qui utilise les quatre nouveautés. Vérifier aussi la compilation et les cas variés. Une mesure sur cette machine ne garantit aucun débit ailleurs.

## Contrat retenu

1. **Fonctions pures.** Une fonction déclare ses paramètres et son résultat. Son corps est une expression. Elle ne voit que ses arguments, les fonctions précédentes et les modules qu’elle importe. Chaque argument est évalué une fois. La récursion et les appels en avant sont interdits.
2. **Calculs exacts.** Vérifier le type à la compilation et les bornes à chaque opération. Les entiers sont signés sur 64 bits. Les décimaux conservent six positions fixes. Les produits et quotients décimaux utilisent un intermédiaire non signé sur deux mots avant contrôle du signe. Toute division par zéro, perte de précision, durée négative ou valeur hors domaine est une erreur. Les parenthèses, la priorité des opérateurs et le court-circuit des booléens doivent être explicites.
3. **Collections.** Des listes homogènes immuables de 32 éléments au plus, fournies par un dossier ou écrites en constantes. Les opérations de filtrage et de transformation prennent une fonction nommée à un paramètre. Les agrégations, la recherche et l’accès vérifient les types et les bornes. Le format de liste doit fonctionner dans les exemples, le terminal et le CSV.
4. **Modules.** Un module regroupe des fonctions sous un nom. Les références sont qualifiées après une déclaration `utiliser`. Résoudre les imports avant la règle, rejeter les cycles et les collisions. Le moteur reçoit les sources dans un registre en mémoire. Seule l’application peut fournir des fichiers supplémentaires, explicitement avec `--module` dans le terminal. Le navigateur utilise des modules inclus dans le texte, sans requête pour résoudre un import.

## Architecture

Une seule grammaire d’expressions typées, utilisée pour les variables, les conditions et les corps de fonctions. Le compilateur résout les noms en positions, lie les fonctions et prépare les opérations. Les comparaisons simples conservent une forme spécialisée qui lit directement les champs. Un programme compilé est immuable. Chaque appel possède sa pile et son espace temporaire. Les références aux dossiers sont supprimées avant réutilisation de cet espace. Les résultats de la première règle ne doivent jamais modifier les entrées de la seconde.

Les opérations supplémentaires ont un coût statique majoré, y compris les appels transitifs et les 32 applications potentielles par transformation. Rejeter les graphes trop coûteux sans dérouler ni exécuter les appels pendant la compilation. Limiter le travail total des lots pour éviter qu’un gros fichier multiplie une expression chère. Les limites de la 0.2 restent applicables. Le budget de 64 Kio inclut toutes les sources. Plafonds prévus de 16 modules, 64 fonctions, 8 paramètres, 16 appels imbriqués et 8 192 unités de travail par règle et par dossier.

Aucun accès système depuis le langage. Les erreurs de calcul indiquent leur origine dans le programme et l’enregistrement du lot sans recopier les valeurs sensibles. Une erreur de calcul interrompt la simulation ou la comparaison entière, même sur la dernière ligne. Le mode JSON Lines attend la fin de la validation. Un exemple intégré en erreur est signalé comme un échec.

## Vérifications de sortie

- Comparer les sorties JSON de la 0.2 et de la 0.3 sur le corpus historique et sur les lots de 10 000 lignes.
- Vérifier les calculs contre une référence rationnelle indépendante, les limites signées, les expressions ignorées par court-circuit et les erreurs tardives.
- Tester projets multifichiers et assemblés, isolation des portées, cycles, coûts exponentiels, quotas, tableaux vides et appels concurrents.
- Exécuter les tests natifs et WebAssembly, analyser les dépendances et publier les résultats reproductibles avec les limites de la mesure.

## Résultats de la mise en œuvre

Le compilateur emploie un analyseur par précédence. Les noms de champs sont convertis en indices. Les appels possèdent une pile de 16 emplacements, et les autres expressions conservent une évaluation spécialisée quand elles ne peuvent pas échouer. Le compilateur partage temporairement le stockage de ses jetons entre les lignes. Les petites compilations réutilisent des tampons vidés avant restitution.

Les valeurs de liste sont immuables une fois remplies. Un espace temporaire par appel conserve les résultats du dossier en cours. La comparaison partage les seules entrées dont les deux schémas sont identiques. Si deux programmes utilisent la même liste, le filtrage du premier ne modifie pas l’entrée du second. Les pointeurs vers les données sont retirés avant la remise en réserve. Ce contrôle ne garantit aucun effacement physique du processus.

Un identifiant écrit sous forme canonique de 0 à 99 999 occupe un bit dans un index de 12 504 octets par lot. Toutes les autres chaînes conservent leur identité dans une table de hachage. Les deux index sont disjoints. Les champs CSV simples et les champs cités sans guillemets doublés peuvent référencer la source le temps de l’appel. Si le fichier contient des guillemets doublés, la bibliothèque standard traite les valeurs après vérification des limites.

Les programmes de la 0.2 restent compatibles sur le corpus. Les nouveaux plafonds de travail peuvent conduire à fractionner des lots exceptionnellement complexes. Pour les résultats, les mesures sur les différents jeux et leurs limites, voir [le bilan de validation](validation.md).
