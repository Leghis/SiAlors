# Mesures préparatoires

Ces relevés ont orienté le développement. Les chronométrages de compilation, des décisions, du stockage et des transformations ont précédé la correction des structures récursives. Toute la campagne a été rejouée après cette correction.

Le premier essai des quais a utilisé le binaire corrigé et cinq chemins sur 100 lots avec la graine 3719263. Le coût des collections a motivé un second programme en SiAlors. La comparaison finale des deux programmes utilise 120 nouveaux lots avec la graine 9243751 et six rotations. Les mesures finales sont dans le dossier parent.

Le sous-dossier `avant-affichage` isole la première campagne à six chemins. Elle précède une optimisation d’affichage des entiers. Le profil d’allocations des quais, mesuré à part, avait mis en évidence la création d’une chaîne par ligne. Pour éviter de mélanger les exécutables, la campagne chronométrée complète a ensuite été renouvelée avec le binaire distribué. Pour les allocations, comparer les deux fichiers `allocations-v2.json` à programme et travail logique identiques. Les essais sur une même machine partagée ne suffisent pas à attribuer toutes les différences de temps à cette modification.
