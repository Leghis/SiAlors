# 1.0.1-rc.3 · Premier passage, entrées variables et traduction

## Critères avant les changements

Sur le Mac de développement, reconstruction depuis 428c131 et nouvelles mesures de la RC2. Le premier lot variable demande 545 µs pour les colis et 941 µs pour les médianes. Les suivants prennent 20 et 23 µs. La série cyclique prend 3,68 ms, la consommation croissante 4,85 ms. La reconstruction en mémoire du compilateur demande 4,01 ms contre 1,21 ms pour le lecteur historique sur la même source. Dans le profil des allocations de la traduction du compilateur et des achats, environ 31 % du volume vient de la liaison et 30 % de la création d’objets. La boucle d’instructions de la machine domine le travail propre au compilateur.

1. Préparer moins de points. Deux séries qui diffèrent d’un décalage uniforme ont le même ordre, les mêmes distances à la médiane et les mêmes écarts. Chercher les opérations qui permettent de démontrer cette propriété par propagation de coefficients entiers. Pour les fonctions purement entières, éviter de simuler toute la machine pour chaque cellule. Mesurer le premier passage sans déplacer sa préparation dans le coût de traduction.
2. Traiter les valeurs qui changent à chaque entrée. Une référence variable reste calculable si les relations entre valeurs sont prouvées. Conserver le chemin général en cas de relation inconnue. Ajouter des lots mélangés en mémoire, de nouvelles situations en quatre langages et des tests sur des entrées réellement différentes. Mesurer le calcul et distinguer la lecture des données.
3. Réduire les allocations temporaires, les appels courts et la répétition des contrôles internes du compilateur. Garder sa grammaire en SiAlors. Aucun détour par le lecteur Go. Mesurer les compilations complètes de sources neuves et les retouches d’un document séparément.

## Conditions de validité

Aucune hypothèse sur les noms de fichiers, le nom d’une fonction ou son origine. Les transformations se fondent sur les seules instructions typées. Écarter effets externes, accès hôte, appels indirects, boucles non bornées et opérations non prouvées. Préserver les coûts logiques, les limites de sortie, la précision entière, l’annulation, la trace et les diagnostics. En cas d’incertitude, exécuter les instructions ordinaires. Ne retenir aucune donnée d’hôte entre les lots. Conserver les témoins Go direct, avec table et compact, les six scénarios de calcul et les seize cas CSV. Rejouer les versions sur la même machine, présenter aussi les reculs et contrôler le site et la distribution.

## Mise en œuvre retenue

Le programme utilisateur garde la même syntaxe. Le compilateur écrit en SiAlors choisit les règles de priorité et les mots. La primitive de texte `textes.initialeDans` teste la première lettre. Les constantes contenant des groupes de mots sont indexées dans le compilateur avec une vérification du texte courant avant consultation. Une suite courte « constante, comparaison, saut » peut être exécutée ensemble quand le budget le permet. Les branches observées ou annulables gardent leur parcours détaillé.

La liaison réserve les données de boucle uniquement pour les parcours. Le compilateur peut garder un espace de travail inactif, au plus 32 pages et une pile de capacité 8 192. Un seul appel peut retirer ce tampon à la fois. Il est remis à zéro avant sa restitution. Les appels simultanés disposent de leurs propres données. Les fonctions parallèles et les effets écartent cette réutilisation.

### Premier lot

- Dans `programme/scalaire.go`, les petites fonctions sur des entiers ou booléens, sans saut arrière, utilisent des registres numériques. Chaque étape reste contrôlée. Les opérations intermédiaires ont des entrées bornées sur 32 bits et sont effectuées sur 64 bits. Une division non exacte ou un intermédiaire trop grand renvoie au chemin général.
- Dans `programme/projections.go`, chaque terme est de la forme `a × x + b`. Une multiplication ne peut avoir qu’un facteur variable. Pour diviser, le diviseur doit être constant et la pente divisible. Les comparaisons gardent leur signe sur toute la tranche. Le tri conserve l’ordre des termes ayant la même pente. L’égalité des écarts permet de réutiliser une médiane et certains calculs d’anomalies. Un indicateur dépendant d’un seuil tronqué reste exclu. Chaque projection conserve le coût du calcul d’origine.
- Dans `programme/domaine.go`, la représentation courte d’un entier comprend sa longueur et l’écart au coût minimal. Les lots et les textes des entrées ne sont jamais mémorisés. L’affichage reste ordonné, y compris pour les lots de taille impaire. La table publiée est immuable et limitée à 4 096 cellules et 64 Kio. La première exécution paie la construction. Recommencer dans un nouveau processus requiert une nouvelle préparation.

### Fichiers et valeurs irrégulières

La fonction `fichiers.entiers("mesures.txt")` est réservée au programme principal. Elle exige la permission littérale correspondante et l’accord de l’hôte. Un fichier UTF-8 vide donne une liste vide. Les lignes utilisent un entier décimal signé de 64 bits, un signe facultatif et au plus 20 caractères. Les fins de ligne LF et CRLF sont acceptées. Un zéro initial ne change pas la base. Une ligne vide dans un fichier non vide, un espace, une fraction, une valeur hors plage, plus de 100 000 lignes ou plus de 8 Mio entraînent un refus. L’erreur indique la ligne sans recopier sa valeur. Le convertisseur court couvre jusqu’à 18 chiffres positifs. Les bornes et les signes restent traités par le convertisseur standard.

Le calcul sur les valeurs lues peut établir des tranches disjointes. Chaque point de changement d’une comparaison est isolé en arithmétique entière. Pour une alerte, les deux bords de la plage normale sont considérés. Le plan est refusé au-delà de 64 tranches ou 160 tentatives. Une valeur négative ou dépassant l’intervalle prouvé provoque le retour au calcul normal. L’entrée en mémoire est toujours relue en entier. Les tests de liaisons vérifient le résultat sur les deux traducteurs. Les coûts sont comparés sur une image identique avec et sans le plan, car un argument de permission occupe un registre supplémentaire dans SIA2.
