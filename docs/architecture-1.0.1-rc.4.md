# 1.0.1-rc.4 · Traduction, latences hautes et dépôts durables

## Protocole fixé avant les changements

La référence est la révision d7fed13 (RC3), rejouée sur le même Mac. Sa reconstruction en mémoire prend environ 2,36 ms, contre 1,31 ms avec le lecteur Go. Dans un profil de compilation, la liaison représente 38 % des allocations et la boucle de la machine 21 %. Les fichiers numériques de 10 000 lignes montrent un P95 plus élevé que le témoin Go optimisé. Le débit de la file SQLite varie entre passages et le témoin Go par lots enregistre un corps et une clé sans traitement ultérieur. La comparaison doit documenter ces différences.

- Réduire le travail de traduction et les copies d’objets. Conserver la grammaire en SiAlors, la possibilité de modifier le compilateur, les erreurs, la liaison, les budgets et la vérification des autorisations. Les traductions complètes repartent de leur fichier. Mesurer à part l’édition interactive.
- Viser le P95 et le P99. Pour les colonnes d’entiers parcourues une seule fois, étudier une représentation compacte réservée à la boucle. Borner le travail et la mémoire. Ne jamais publier de sortie partielle en cas d’erreur tardive. Conserver les anciens essais et ajouter des entrées différentes, des valeurs aux limites et des formes de distribution distinctes. Répéter la comparaison avec la RC3 et Go.
- SQLite doit conserver WAL et la synchronisation FULL, les clés uniques, le contrôle du contenu, la capacité et les reprises. Un lot accepté est confirmé seulement après validation de sa transaction. Tester le regroupement d’écritures et les index des seuls travaux utiles. Pour les transformations locales de texte dont le coût est strictement borné et sans effet, étudier la validation du résultat dans la même transaction que le dépôt. Préserver la voie asynchrone pour les autres traitements. Aucune livraison externe anticipée. Contrôler la reprise avec un arrêt forcé, les conflits de clés et la compatibilité avec les anciens journaux.
- Aucun réglage du système, des seuils d’IA ou des garanties de stockage pour améliorer un score. Comparer les témoins avec et sans préparation, les temps médians et les passages difficiles, et distinguer l’arrêt d’un processus d’une panne physique. Réviser les documents et le site en fonction des données effectivement recueillies.

## Décisions retenues

### Analyse de la source

`analyserLigne` reçoit en SiAlors le texte, le bloc en cours, la profondeur et le mode de lecture. Elle retourne le code, le prochain bloc et la profondeur suivante. Le numéro de ligne, le droit d’accès au fichier et l’écriture de la sortie restent dans le programme. Le mécanisme d’édition vérifie la signature et les instructions de toutes les dépendances avant de pouvoir mémoriser un résultat. Les variantes de compilateur qui ne fournissent pas ce contrat suivent l’ancien chemin.

Les lignes d’un document ouvert sont bornées à 4 096 entrées dans la mémoire de traduction. Pour réutiliser un calcul, tous ses arguments, la hauteur de pile et la taille des registres numériques doivent coïncider. La mémoire et les opérations logiques sont débitées à nouveau. Toute entrée dont les coûts ne tiennent plus dans le budget est rejouée pas à pas. Le décodeur réutilise seulement les mots d’une ligne strictement identique et revérifie l’ordre des numéros. La liaison reste complète et repasse sur les droits. Les chaînes copiées ne retiennent pas une ancienne version entière du fichier. Le verrou et les tampons sont propres au document. `Oublier` libère ces références.

Une traduction complète ne conserve aucun texte d’une traduction précédente. Un petit cache de prédicats booléens ne s’applique qu’à des fonctions scalaires dont les instructions ont été vérifiées, sans appel, boucle ou effet. La clé comprend le texte complet et la fonction. Le débogueur et les tâches annulables restent sur le chemin détaillé. Les positions pour la navigation du lecteur historique restent disponibles.

### Boucles sur fichier

La machine vérifie la provenance de la liste avant d’utiliser une colonne temporaire. Il faut un appel direct à `fichiers.entiers`, un seul parcours admissible et aucune variable qui conserve la liste. Entre 512 et 16 384 lignes, un tampon d’entiers remplace les valeurs génériques. Il est effacé lors de sa restitution, y compris en cas d’erreur. Le comptage mémoire reste celui de la liste ordinaire. Toute entrée hors du domaine prouvé rétablit la liste et l’exécution ordinaire. Unicode, signe, dépassement de capacité, permission et taille restent vérifiés.

Si le dernier changement de tranche est inférieur à 4 096, une table d’indices permet de trouver la formule applicable. Pour les valeurs au-delà du dernier seuil, seule la sélection de la formule est plafonnée. La formule reçoit toujours l’entier original. La sortie des grands nombres utilise une table de quatre chiffres, vérifiée contre le formatage entier de référence. Un changement de largeur, une valeur négative et un dépassement de capacité figurent dans les tests. Les programmes restent écrits dans la syntaxe ordinaire de SiAlors.

### Écriture atomique et reprise

L’ouverture de SQLite vérifie le mode WAL et le niveau FULL. Les index internes historiques connus sont remplacés, dans la transaction d’ouverture, par des index partiels réservés aux travaux qui restent à traiter. Les journaux terminés demeurent consultables. PostgreSQL garde ses index et ses transactions ordinaires.

Le serveur authentifie et contrôle la trame avant mise en file. Le traitement immédiat est limité à un lot homogène de 128 éléments au maximum, un texte de 2 048 octets au plus par message, 1 Mio au total pour les corps et résultats, sans ordre de groupe ni cible externe. La fonction doit être reconnue comme locale, avec un seul paramètre texte, un résultat texte ou booléen, au plus 32 instructions, trois concaténations et une transformation de casse. Les boucles, autres appels et effets sont exclus. Les calculs ont lieu avant la transaction, sans action externe. Un traitement refusé ou non admissible passe par la file asynchrone. Le même calcul pur peut être refait lors d’un rejeu, sans seconde insertion.

Le contrôle de capacité précède les insertions groupées. Si la capacité restante ne suffit pas pour tout le lot, le chemin ordinaire arbitre dans l’ordre des dépôts. Les requêtes préparées lient leurs paramètres. Une clé déjà présente ne met jamais à jour le contenu. Un conflit déclenche la relecture de la valeur existante. Le serveur attend la validation de la transaction pour toutes les réponses. Lors d’une coupure entre validation et réception, le client rejoue la même clé et le même contenu. Pour une livraison externe, le reçu confirme le dépôt local.

### Expériences écartées et limites

Une branche de reconnaissance anticipée des arguments simples a alourdi la grammaire sans améliorer le temps médian. Un essai combinant tampon TCP supplémentaire et paramètre SQL commun a aussi ralenti le service. Aucun de ces deux essais ne fait partie du moteur livré. Les relevés intermédiaires sur disque sont conservés dans `mesures/essai-tampon-rc4.json`. Les essais de débit et de latence ne justifient pas une promesse de délai maximal. Consulter [les mesures et les limites](qualification.md).
