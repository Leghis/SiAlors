# SiAlors pour Visual Studio Code

Ouvrez un fichier `.sialors` dans VS Code. Tapez `p`, choisissez **programme** et passez d’un champ à l’autre avec Tab. Dans un programme, tapez `a` pour trouver **afficher**. Après `utiliser temps`, saisissez `temps.` pour explorer les fonctions du module. Ctrl + Espace rouvre les suggestions si vous avez désactivé leur apparition automatique dans VS Code.

L’extension utilise le même moteur de suggestions que le site. Les propositions tiennent compte des noms déclarés, des modules et des paramètres de la fonction en cours. Un fichier en cours de saisie peut être incomplet. Le diagnostic affiché par le moteur après une pause fait foi.

## Depuis la palette de commandes

- **SiAlors · Vérifier les accès et la syntaxe** affiche les droits demandés par le programme ou le service.
- **SiAlors · Tester et exécuter dans WebAssembly** lance les tests et les programmes sans accès système. Une règle seule peut vérifier ses exemples intégrés. Pour un service, le terminal reste nécessaire.
- **SiAlors · Ouvrir le source C du calcul** crée un document C en mémoire. Enregistrez-le sous `calcul.c` dans un dossier neuf. Avec Clang ou GCC sur un poste compatible, exécutez `cc -std=c11 -O2 calcul.c -o calcul` et `./calcul --json`. Une opération incompatible est signalée avec une explication.

## Fichiers et accès

Pour un projet, ouvrez le fichier principal et ses modules dans le même dossier. Revenez au fichier principal. Seuls les documents ouverts sont transmis au moteur local. Un module seul ne constitue pas une application. Les applications avec droits et la supervision des règles demandent les commandes SiAlors du terminal.

La saisie et les commandes utilisent le moteur fourni dans l’extension. Aucun accès distant, aucun serveur de langage à installer, aucune commande du terminal lancée à votre place. Le mode restreint conserve la saisie et la vérification manuelle des programmes. Réservez l’exécution aux projets que vous connaissez. L’extension borne la taille des documents et interrompt un calcul qui excède douze secondes.

## Installation et mise à jour

Dans la vue Extensions, ouvrez le menu **…**, choisissez **Installer à partir du VSIX** et sélectionnez le fichier fourni après avoir contrôlé son empreinte et sa provenance. Redémarrez l’hôte d’extensions si VS Code le demande. La distribution privée inclut une extension locale sans signature de place de marché. Si une politique du poste refuse ce fichier, utilisez plutôt l’éditeur HTML autonome et consultez le responsable du poste.

Pour retirer l’extension, ouvrez sa fiche et choisissez **Désinstaller**. Une installation de test peut utiliser des répertoires séparés pour le profil et les extensions. Les fichiers de travail et les exécutables SiAlors restent indépendants.

## Construire à partir du dépôt

Depuis la racine, lancez `make extension` avec les outils de construction du projet. Le paquet local inclut le moteur WebAssembly, la licence Go, la grammaire de coloration et le vocabulaire produit depuis le moteur. Aucun jeton de publication n’est nécessaire.
