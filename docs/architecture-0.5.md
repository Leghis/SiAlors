# SiAlors 0.5 · décisions avant développement

## Ce que doit pouvoir vérifier l’équipe

Une équipe compare une politique sur le même lot plusieurs fois. Un responsable examine un export, puis le nombre de lignes change. L’accord doit cesser de valoir. L’équipe doit aussi pouvoir écrire un test qui attend un refus métier, et raisonner sur une date sans dépendre de la machine qui exécute le programme.

Le point de départ est le tag `v0.4.0`. Le profil natif place la lecture CSV, la conversion des valeurs et le choix de branche parmi les principaux coûts. Compiler la règle de support fait 26 allocations. Une comparaison à chaud en fait 211, notamment pour détacher les identifiants du CSV. L’évaluation isolée a légèrement ralenti lors de la dernière campagne.

## Contrats et limites retenus

1. **Décisions reproductibles.** Ajouter le type scalaire `date`. Les dix caractères AAAA-MM-JJ représentent un jour civil grégorien de 0001 à 9999. Valider les années bissextiles. Le type accepte l’ordre, l’égalité, les intervalles et les ensembles. Une constante dans un contexte de date se note entre guillemets. Ne lire aucune horloge dans le moteur, interdire toute arithmétique implicite entre dates et nombres.
2. **Refus testables.** Une ligne `alors erreur CODE` appartient à un exemple. Exiger le code d’une précondition déclarée. Seule une erreur métier portant ce code exact valide cet exemple. Les erreurs de compilation, les données invalides, les budgets et les défaillances de calcul restent des échecs. Préserver la sortie des exemples historiques.
3. **Accord lié à la demande.** Séparer la politique de l’hôte dans `hote/`. L’hôte décide qui est autorisé à approuver et quelle règle est de confiance. Un accord opaque, local au processus, porte sur une identité déjà vérifiée, une révision externe du document, l’empreinte des sources, le droit et les entrées exactes. Un seul droit sur une branche réellement atteinte. Durée positive plafonnée à quinze minutes, révocation explicite, comparaison et consommation atomiques même si la poignée est copiée. Toute tentative consomme l’accord. Aucun effet externe, aucune persistance ni identité collectée par le site. Vérifier le cas d’un dossier modifié, le mauvais sujet, la mauvaise version, la concurrence et l’expiration.
4. **Coût du premier passage.** Réduire les agrandissements de tableaux à la compilation, les allocations d’identifiants du bilan et les conversions répétées. Les formes non reconnues par un lecteur accéléré suivent le traitement général. Conserver la vérification des doublons et des limites, les guillemets CSV, les budgets de travail et le refus atomique d’un lot invalide. Ni cache global de données ni code non sûr.
5. **Réutilisation explicite.** Proposer aux applications Go un lot typé immuable de champs scalaires déjà validés. Conserver l’ordre des champs et des choix, exiger le même schéma pour chaque politique. Rejouer les préconditions et les décisions à chaque passage avec les capacités de la règle courante. Plafonner à 100 000 dossiers, 400 000 valeurs et 8 Mio de CSV. Distinguer le temps de préparation du temps de réutilisation. Conserver le mode direct pour les listes. Ne jamais employer un lot préparé à la place du CSV dans les comparatifs entre langages.

## Preuves attendues avant livraison

Conserver les cinq scénarios historiques. Ajouter les échéances, le contrôle d’un export et les défauts de fabrication. Chaque jeu de 10 000 lignes alimente quatre implémentations indépendantes, dont SiAlors. Comparer chaque décision avant et après, identifiants, propositions et lignes inclus, sur les jeux complets. Tester séparément les mauvais formats et les bornes. Mesurer en alternance les deux versions sur dix séries, conserver aussi les régressions. Contrôler la concordance entre lecture directe et préparation, les tests concurrents, les entrées générées, les tests en WebAssembly et le programme extrait de l’archive.

## Parcours public

Garder la navigation existante. Rendre l’accord manipulable dans la page Sécurité, avec un dossier fictif et le véritable adaptateur Go du navigateur. Montrer l’état du document avant l’action, permettre la révocation puis la reprise, sans saisie d’identité réelle. Relier le guide, la formation et les cas au même programme. Vérifier la progression existante, le clavier, les petits écrans et les deux thèmes. Ne publier que les fichiers statiques contrôlés.
