# SiAlors 0.8 · deux chantiers validés

## Avant le développement

L’exécutable 0.7.1 et les seize jeux forment les témoins. Le lecteur CSV et le découpage de texte pèsent dans les profils de la 0.7. Les optimisations de lots n’aident pas une boucle écrite par l’auteur. Une fonction existante est une expression, une liste de règle s’arrête à 32 éléments et les règles sont sans effet externe. Étendre leur coût sans limite compromettrait les décisions et les workflows. Conserver ce chemin et ses erreurs, partager le découpage, les nombres exacts et la syntaxe avec un mode programme distinct. Aucun fichier Go ou JavaScript à écrire par l’utilisateur.

## Grammaire cible

    fichier = utiliser* (structure | fonction)* programme test*
    bibliothèque = module nom ... (structure | fonction)* fin
    fonction = fonction nom [types] ( paramètres typés ) : type ( = expression | bloc fin )
    programme = programme nom (requiert droit cible)* bloc fin
    bloc = (soit | variable | devient | ajouter | si ... alors ... sinon ... fin
          | pour chaque ... dans ... fin | tant que ... fin | retourner | afficher | vérifier)*
    test = test "nom" bloc fin

Un nom est unique dans sa portée et ses parents. Les paramètres et les valeurs définies par soit restent fixes. Une variable peut recevoir une nouvelle valeur du même type. Une collection ne doit pas pouvoir modifier une valeur déjà partagée. Types simples, structures, listes, ensembles, dictionnaires, options et fonctions. Contrôler les signatures, les retours, les accès et les deux branches avant exécution. Signaler la ligne d’origine. Les expressions pures ne disposent d’aucun droit. Réserver les interactions à l’entrée du programme, avec double accord du code et du lanceur. Distinguer une absence d’une valeur zéro.

## Réalisation et plafonds proposés

Abaisser les instructions vers des registres typés et sauts résolus. Réutiliser les emplacements de travail dans les boucles. Exécuter le même calcul sur ordinateur et dans le Worker WebAssembly. Conserver une voie de référence sans spécialisation pour contrôler les résultats optimisés. Limites cumulées par exécution, non réinitialisées lors d’un appel. Prévoir 256 Kio de sources, 64 appels, 10 millions d’opérations par défaut, 100 000 éléments par collection, 8 Mio par fichier, 1 Mio de sortie et un budget d’allocation logique de 64 Mio. Aucun appel réseau, lancement de code arbitraire ou installation automatique. La lecture d’un nom local nécessite une autorisation exacte et un fichier régulier dans le dossier. Les imports n’accordent aucun droit.

La fabrication locale embarque l’interpréteur compilé, le projet et ses modules contrôlés dans un exécutable pour la machine courante. La signature locale de macOS sert au lancement. Elle ne constitue pas une certification de provenance. Aucune dépendance externe de développement pour l’auteur, aucune traduction en Go. L’autocompilation est prévue au chantier 6.

## Preuves attendues

- Comparer les anciennes sorties par décision. Calculer 500 × 2 × 300 centimes dans l’atelier et en local. Vérifier récursion, parcours cyclique, tri, index, entrées absentes, erreurs arithmétiques, chemin interdit, module modifié et dépassement de budget.
- Créer, vérifier, tester, construire et exécuter un devis dans un dossier isolé, sans chaîne Go, Node ou Python dans le chemin des commandes. Déboguer les valeurs. Rechercher et renommer une définition avec le protocole de l’éditeur.
- Rejouer les seize scénarios et ajouter une campagne distincte de programmes avec résultats contrôlés dans quatre langages. Mesurer la voie de référence et celle optimisée sur le même travail. Ne pas confondre une exécution en mémoire et un démarrage.
- L’accueil doit présenter le programme autonome en gardant le S. Relier guide, cours progressif, programme modifiable et résultats. Garder les anciennes leçons et les parcours d’accord et d’agents. Vérifier clavier, couleurs, écrans étroits, erreurs et absence de lecture disque dans le navigateur.

## Choix réalisés

Le paquet `programme` traduit les expressions en instructions pour registres typés. Le programme de référence utilise les mêmes vérifications et les mêmes opérations exactes sans la passe de spécialisation. Les fonctions de calcul n’ont pas accès à l’hôte. Les règles, agents et workflows de décision continuent d’utiliser le chemin déterministe de `moteur`. Une fonction multiligne de programme ne peut pas encore être importée dans une règle.

Les collections ordonnées utilisent la copie lors de la première modification après partage. Un parcours direct de `intervalle` peut produire les éléments sans matérialiser la liste. Les réductions numériques et les mises à jour simples d’un compteur par clé sont reconnues par la forme des instructions. Les autres corps de boucle sur entiers et booléens sont admissibles à un jeu d’instructions compact si tous les sauts internes avancent et que le corps ne contient ni appel ni effet. Le débogage conserve le détail ligne par ligne. Le budget d’opérations est vérifié avant la spécialisation ou débité selon les branches réellement parcourues. Un budget trop court impose le chemin général.

Le constructeur embarque le projet JSON et son empreinte dans une zone du lanceur pour la machine courante. Il reconstruit les instructions au lancement. Aucun octet de code d’un autre langage n’est généré à partir de l’application. Le lanceur est toujours développé en Go. Le premier format ne protège pas la confidentialité du code source. La signature macOS est locale. La vérification d’intégrité ne prouve pas l’identité de l’auteur.

Les modules importés peuvent exposer des fonctions et des structures. Les primitives de calcul, d’accès au système et de traitement des flux sont fournies par le moteur. Les modules génériques `series` et `calculs` sont fournis en SiAlors dans le terminal et le navigateur. Le serveur de langage travaille sur les documents ouverts en mémoire et ne lit pas de fichier désigné par une URI reçue de l’éditeur.

## Décisions de périmètre

- Mac Apple Silicon est la cible de livraison vérifiée. Le test sans chaîne de développement utilise un chemin de commandes vide et un autre répertoire sur le même Mac. Vérifier Windows, Linux et un second ordinateur avant de les déclarer pris en charge.
- Les paquets sont des fichiers locaux versionnés, transmis sans registre public. Le verrou fige les sources importées et les droits. Le projet créé par `creer` est verrouillé automatiquement. Sur un fichier libre, lancez `verrouiller` pour créer le premier verrou.
- Les droits ne constituent pas une isolation fournie par le système d’exploitation. Les entrées doivent provenir d’un dossier de confiance et d’un système de fichiers local. Les quotas logiques ne plafonnent pas la mémoire résidente du processus. Les lectures et écritures autorisées sont réelles. Les identités, les actions métier et les validations de workflow restent dans le pilote de la 0.7.
- Un format JSON de textes, des opérations sur les dates UTC, des lectures bornées et des fichiers gzip couvrent les premiers besoins. Les flux sans limite, le réseau généraliste, les files durables, les écrans applicatifs et les bases sont hors du premier lot.
