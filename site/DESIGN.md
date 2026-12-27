# SiAlors · trois entrées pour le lecteur

## Découvrir, pratiquer, comparer

L’accueil s’ouvre sur « Programmez en français ». Le texte propose de choisir un exemple, de modifier une ligne et d’observer le résultat. Une liste de spécialités dans cette phrase faisait passer des exemples pour des limites du langage. Le grand S animé conserve sa branche et son point orange à droite. L’origine du projet et la passion de ses auteurs sont expliquées dans la section du projet. La formation et le comparateur restent accessibles sans ouvrir un menu.

Le premier écran d’essai associe le texte source à sa représentation. Quatre raccourcis ouvrent la géométrie, les données, l’IA locale et le réseau. Le bouton « Les 24 exemples » donne accès aux six familles et aux trois niveaux. L’URL mémorise le nom du programme. Une vignette est un aperçu du résultat de référence, calculé pendant la construction. Une fois le code modifié, l’ancien résultat disparaît. Seule la réponse du moteur dans le navigateur permet de le redessiner. Une sortie d’une autre forme reste lisible en texte. Dans la rubrique « Que peut-on programmer ? », chaque entrée mène à l’essai ou à la documentation du domaine.

Sur téléphone, deux gestes permettent de passer du code au résultat et de revenir au curseur. La commande « Modifier la ligne » sélectionne précisément la valeur ou l’opérateur à remplacer. Une animation de calcul démarre sur demande. Le dessin est agrandissable et téléchargeable en SVG. Garder en texte la consigne, les unités, les chiffres et la sortie. Le clavier et l’option de mouvement réduit doivent donner accès au même résultat. La fermeture des dialogues rend le focus à leur bouton.

Le premier caractère significatif déclenche des propositions utiles au point de saisie. Le clavier ou le toucher les ouvrent aussi sur demande. La préférence Auto, les touches d’annulation et la navigation dans un bloc sont communes à tous les éditeurs de code, y compris dans les fichiers autonomes. Les diagnostics du moteur font autorité. La galerie, le cours et l’atelier libre doivent se comprendre séparément.

L’étude 19 du corpus de conception a guidé la correspondance entre ligne et réponse, la 49 le partage entre plan et activité, la 54 les actions dans un espace étroit. Dans [A Tour of Go](https://go.dev/tour/welcome/1), la proximité entre l’essai et sa commande facilite les premiers pas. [Rust by Example](https://doc.rust-lang.org/rust-by-example/) et le [tutoriel Python](https://docs.python.org/fr/3/tutorial/controlflow.html) ont servi à examiner la progression d’un exemple vers sa généralisation. Les deux colonnes du [TypeScript Playground](https://www.typescriptlang.org/play/) ont servi à étudier la lecture simultanée de deux écritures. Ici la comparaison porte sur le même cas chiffré, accompagné de sa réponse dans chaque colonne.

## Composants et conventions

- Conserver trois liens visibles, même à 320 px. Le premier lien de tabulation mène au contenu. Les points d’entrée spécialisés passent par la loupe, les liens de contexte ou le pied de page. La recherche reste locale et fonctionne aussi avec la touche `/` hors des champs. Le plan affiche un chapitre à la fois et se replie sur les petits écrans. La sélection des exemples, des mesures et des sujets reprend le composant SiAlors de choix au clavier.
- Utiliser DM Sans pour la lecture et les consignes, Newsreader italique comme accent ponctuel, IBM Plex Mono pour le code et les repères. Le contenu tient sur 78 rem au maximum. La formation garde l’éditeur près du résultat. Une seule colonne accueille les deux programmes à petite largeur. Les lignes se replient sans perdre leur numéro.
- Les textes principaux ont un contraste calculé de 12,22 pour 1 en clair (`#10382f` sur `#faf9f3`) et 17,07 pour 1 en sombre (`#faf8ef` sur `#061913`). Le texte secondaire atteint respectivement 6,36 et 11,03 pour 1. L’orange du tracé est décoratif. Pour le texte sur papier, employer `--rust`. Sur la ligne active vert foncé, employer `--tendre` (`#ffbc97`). Un libellé ou un symbole accompagne les changements d’état.
- Le S se trace une seule fois, avec 14 traits sur grand écran et 7 sur téléphone. La préférence de mouvement réduit donne immédiatement la forme terminée, désactive les transitions et conserve l’affiche de la vidéo. La lecture manuelle, la pause et l’arrêt hors champ restent disponibles.
- `site.css` et les feuilles qu’elle importe portent le cadre commun. Les exercices avancés reçoivent leurs styles uniquement à l’ouverture. Conserver le nom de conteneur `root` pour que les tableaux des ateliers utilisent les mêmes seuils que les pages principales. Vérifier les deux thèmes, le clavier, le grossissement du texte et l’orientation paysage avec le clavier affiché.

Voir [les choix et les tests de compréhension](../docs/refonte-site.md) et [la procédure de contrôle](../docs/site.md).

---

# Historique des choix visuels

Les notes d’édition ci-dessous décrivent les parcours à leur date de conception. Les règles du début de ce fichier s’appliquent à la refonte actuelle.

## Première édition pédagogique

L’ouverture reprend la proposition du PDF. Le grand S à quatorze traits fait face à la question « Programmez en français. ». La branche orange et le point apparaissent à l’issue du tracé. À petite taille, sept traits donnent un meilleur contraste. La police DM Sans aux titres et IBM Plex Mono pour le code reprennent celles du dossier d’origine. Les premières actions donnent accès à l’essai sans code et au catalogue.

La préférence de couleur est explicite, sur le site entier. Par défaut la page est sur papier #F8F6ED et l’encre est #10382F. En mode sombre, l’encre est #F5F3E8 sur fond #071A15. Les tableaux associent une flèche et un changement de fond pour signaler une différence. Le lecteur peut passer de la situation initiale à une fiche, puis à l’atelier, sans perdre le thème choisi.

Les six domaines illustrés utilisent le même langage de formes. La scène animée est maintenant dans la rubrique sur le projet. Elle se met en pause hors champ. Le mode de mouvement réduit laisse l’affiche fixe et évite le tracé animé du S.

## Historique des visuels
Le branchement du S prend la forme d’un ruban de vingt et une lames de béryl et de métal. Une sphère mandarine en suit la courbe. Trois études de la même matière évoquent les entrées, la sélection et le résultat. Les rendus 3D sont produits avec Blender Cycles, les images WebP avec Sharp. La vidéo ne charge que si la scène est visible et le mouvement autorisé.

L’exploration est passée par trois compositions. La première, claire avec une mascotte imprimante, a été écartée après la revue. Une seconde piste de métal plus opaque réduisait la lisibilité des courbes. Les lames torsadées sur fond profond ont été retenues pour la continuité du S. Les références de travail sont les études 09, 37 et 45 du corpus de conception, notamment pour la séparation du texte et de l’objet et le cadrage sur mobile.

## 0.4 · suivre le point

L’audit a révélé que les pages techniques ouvraient toutes sur une longue colonne de texte. Le visiteur devait défiler avant de voir le mécanisme. Préserver la couverture en S et composer les ouvertures intérieures en deux parties. Un point orange relié à deux pistes vertes signale le chemin choisi. Les titres en DM et les petits repères en Plex distinguent explication et exécution. Les chiffres sont alignés par unité et les schémas gardent leurs libellés en HTML.

Références du corpus du designer, études 49 et 50 pour la séparation entre chapitres et exercice, étude 47 pour l’alignement des résultats d’un catalogue. Tester le retour à la leçon depuis un exercice et la lecture du dernier chiffre sur mobile. Le risque est de multiplier les barres de navigation. Une seule barre globale et un sommaire local doivent suffire. Les références [A Tour of Go](https://go.dev/tour/welcome/1), [Rust by Example](https://doc.rust-lang.org/rust-by-example/) et [Linear Changelog](https://linear.app/changelog) ont servi à étudier les parcours d’apprentissage et la navigation chronologique.

Reprendre les couleurs et polices locales. Choisir le repère mobile d’un schéma plutôt qu’une grande illustration décorative répétée. Animations courtes de 160 à 500 ms pour les changements d’état et les mouvements du point. Prévoir la réduction du mouvement, l’interruption et le clavier. Les éléments longs reviennent à la ligne. La formation montre sa progression indépendamment du menu global.

## 0.5 · un accord, une version

Le cas de la 0.4 montrait deux résultats de capacité sans permettre de changer la pièce approuvée. Garder cet essai court puis montrer un bordereau d’export en deux temps. La feuille, son numéro de révision et la piste orange rappellent au lecteur ce qu’il a approuvé. Une ligne d’état distingue en toutes lettres l’attente, l’accord, la révocation, l’utilisation et le refus. Le téléphone place les commandes directement sous les faits et autorise le retour à la première étape. Pas de formulaire d’identité.

Les études 55 et 59 du corpus UX séparent la consultation et l’acte explicite. L’étude 57 relie une édition à son résultat par un accent commun. Garder les deux révisions lisibles même après un refus. Les exemples [Check answers](https://design-system.service.gov.uk/patterns/check-answers/) et [Task list](https://design-system.service.gov.uk/components/task-list/) ont orienté le résumé modifiable et les statuts. Vérifier au clavier le parcours approuver, modifier, tenter, recommencer. Les mêmes composants guident le visiteur de l’accueil au cas et à l’exercice. Conserver les deux polices, les surfaces papier et encre, le contraste du thème sombre et les préférences de mouvement.

## 0.5 · faire comprendre avant de faire manipuler

La relecture de l’accueil montre que modifier quatre délais prend le premier rôle et oblige à deviner le rapport avec le langage. Le tableau ne montre pas la condition en train de changer. Le schéma à deux branches revient à l’identique sur plusieurs domaines. L’exercice de formation suppose déjà que le lecteur connaît le mot « entrée ». Les tests de la 0.4 lient ces choix à l’accueil et devront suivre les déplacements des contenus.

Conserver le grand S animé original à droite du texte d’ouverture, sur mobile comme sur ordinateur. Le propriétaire a expressément retenu cette animation. La scène de tri de documents illustre le rôle du logiciel dans la section « Qui fait quoi ? ». Le premier écran doit nommer le langage et son utilité. Pour comprendre la syntaxe sans connaître les opérateurs, un même exemple superpose le français, la condition et la réponse calculée pour une salle de douze places. Les décisions sont générées par le compilateur. Montrer à qui sert un fichier partagé, comment il complète un tableur ou une application Python et comment il passe d’un CSV à l’application. Les domaines ouvrent vers les dossiers détaillés. Conserver la sculpture animée près de la feuille de route et les tableaux chiffrés près de leurs sources.

L’atelier guidé sur le service client rejoint une page autonome avec explication des branches, changement de la ligne de code, dossier à inspecter et accès au programme complet. Relier cette page depuis les cas, Pourquoi et la formation. Protéger les anciens liens. Les images de la lettre et du train s’accompagnent de faits lisibles en texte. Les contrôles précis restent accessibles au clavier. La formation doit proposer une première prédiction sans syntaxe, expliquer les mots un par un, guider chaque essai et proposer des applications autonomes. La progression enregistrée reste compatible.

À chaque édition, vérifier que le premier écran nomme toujours le langage, qu’un novice peut expliquer un exemple, que les illustrations aident à le comprendre et que la page Formation s’enrichit. Un nouveau dessin doit apporter une information liée au sujet de la page.


Les cinq scènes originales ont été générées avec ImageGen puis déclinées en deux tailles WebP pour le site. Elles servent à reconnaître des objets concrets. Le train et son horloge introduisent la durée, la pièce jointe dépasse d’une enveloppe, un engrenage défectueux invite à compter, deux machines partagent un même programme, la trieuse répartit des dossiers. Les chemins d’exécution exacts, les chiffres, les états interactifs et le S animé restent des composants du site.

## 0.6 · du premier exemple au projet en deux fichiers

La formation de la 0.5 explique une expression isolée. Il manque un espace où réunir la formule, la règle et la preuve qu’elles fonctionnent ensemble. Le projet de commande doit offrir un bon de commande lisible, le choix entre deux fichiers nommés, des résultats en langage courant et un accès progressif aux indices. Sur téléphone, le sélecteur de fichier et les résultats doivent se suivre sans masquer le code. Conserver le grand S animé et les deux palettes.

Les études 49, 55 et 57 du corpus UX guident le passage du cours à la pratique, la visibilité des rôles et la relation entre fichier et résultat. Le risque est d’afficher tous les réglages à la fois. Garder une seule zone de saisie visible et faire revenir le focus au fichier choisi. Comparer le parcours avec celui d’un [exercice Exercism](https://exercism.org/tracks/go/exercises/lasagna) et des [ressources pour apprendre Rust](https://rust-lang.org/learn/). Les consignes doivent être compréhensibles avant même d’ouvrir le code.

## 0.7 · du message au résultat

Le problème de l’ancien parcours est la rupture entre la classification de texte et la simulation d’un droit sur un autre exemple. Suivre un seul dossier depuis le texte jusqu’à l’accord. Une vue en diagramme libre disperse le texte sur téléphone. Retenir un fil de suivi numéroté, avec une ligne par étape et des embranchements courts sur le point de décision. Les études 16, 60 et 44 du corpus UX inspirent l’alignement des états, la proximité entre action et indication d’étape et le fil qui relie les étapes comme sur un billet de voyage. Conserver les formes et les couleurs du S existant. Contraster la proposition et son statut, exprimer chaque résultat par des mots. Le mouvement suit la progression et disparaît en mode réduit.

La [vue des exécutions GitHub](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-the-visualization-graph) inspire le suivi des dépendances, la [validation humaine de n8n](https://docs.n8n.io/advanced-ai/human-in-the-loop-tools/) l’affichage de la demande avant tout accord, et les [détails de Step Functions](https://docs.aws.amazon.com/step-functions/latest/dg/concepts-view-execution-details.html) la séparation entre résumé et preuve. Éviter d’imiter leurs tableaux de bord. L’exercice central consiste à faire varier le sujet à âge égal, observer une suspension, puis voir ce qui se passe si la révision change. Prévoir les états en attente, refusé, expiré, terminé, déjà produit et erreur récupérable. Mettre les contrôles avant le fil sur mobile. Le parcours part de l’accueil, passe par Agents et workflows, mène au guide et aux nouvelles leçons puis revient à l’atelier.

## 0.7.1 · Lire les essais

La page Performance commence par la comparaison à budget CPU égal. Le premier sélecteur choisit la règle, les deux suivants pilotent le plafond de processeurs et le percentile. Les barres montrent des durées, les valeurs et la conclusion restent textuelles. La comparaison historique vient ensuite et garde ses anciens liens.

Le support informatique montre deux résultats pour une même saisie et expose une erreur reproductible. L’évaluation multilingue est séparée de cet essai et présente le coût d’une relecture sur les 17 844 cas. Le parcours d’apprentissage ajoute quatre positions sans renuméroter les précédentes. Les deux thèmes, la navigation au clavier, les petits écrans et la réduction du mouvement restent couverts.

## 0.8 · Du calcul à la fiche de résultat

L’atelier des règles commence par un sélecteur et deux éditeurs. Pour un premier programme, le débutant doit distinguer ce qu’il écrit de ce que le moteur répond. La proposition retient un seul fichier sur fond encre, avec à droite un ticket de résultat sur papier détachable. Un bandeau de tâches permet de passer du résultat immédiat aux quatre exercices. Le mode mobile place la commande entre l’éditeur et le résultat, replie les explications et propose un accès à la ligne signalée. Garder le point orange pour la commande et l’état courant. Rotation du ticket écartée pour préserver la lisibilité des erreurs. Les réponses changent en 180 ms ou instantanément si les mouvements sont réduits.

Les études 49 et 54 du corpus du designer distinguent la reprise du cours et le choix des chapitres. L’étude 25 met la valeur examinée au premier plan. Comparer un parcours guidé à une édition libre en changeant une quantité puis en provoquant une erreur. [Rust by Example](https://doc.rust-lang.org/rust-by-example/) inspire la proximité de l’explication et de l’essai, [A Tour of Go](https://go.dev/tour/welcome/1) l’exécution sur place et la [fiche de vérification GOV.UK](https://design-system.service.gov.uk/patterns/check-answers/) la possibilité de revenir au champ à corriger. Le texte partagé entre téléphone et ordinateur utilise les couleurs et polices du site. L’illustration est le résultat de l’exécution.

## 0.9 · De la réservation à l’expédition

Le visiteur doit pouvoir dire ce que deviennent les deux demandes et le stock, même en cas de panne. Le nouvel atelier prend la forme d’un bon de réservation. Une photo générée pour le projet montre la lampe en chêne et son colis. Son prix en texte se détache sous l’image sur petit écran. Les numéros orange distinguent les deux réponses. Le ticket présente les trois compteurs calculés. L’écran étroit remplace la grille par un seul parcours et conserve les libellés entiers. Préférer trois choix nommés à un diagramme animé sans légende. La transition du ticket dure 200 ms et disparaît si les mouvements sont réduits.

L’étude 36 du corpus de design inspire l’alignement du registre, la 49 la leçon séparée de la navigation et la 25 la valeur à expliquer. Le [panneau de confirmation GOV.UK](https://design-system.service.gov.uk/components/panel/) inspire la distinction entre preuve et commande. Le [groupe de choix WAI](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) guide les interactions clavier. Le parcours doit permettre de simuler le dernier article, inverser l’ordre, observer l’annulation puis expliquer la reprise. Les libellés du service natif restent lisibles dans chaque ligne sur mobile. La nouvelle page sépare la démonstration en mémoire de la mesure des processus locaux.

## 1.0 · Lire, manipuler, expliquer

- Le grand S animé et la branche orange restent à droite en couverture. Les compositions éditoriales s’appuient sur des ouvertures en deux colonnes, des chiffres composés comme un reçu et des illustrations d’objets réels. L’aiguillage du guide devient un exemple manipulable. La bifurcation de Pourquoi, le tapis d’Automatisation et le graphique de prévision de la page IA sont des illustrations originales générées pour ces pages. Les chiffres de preuve figurent dans le texte.
- Le lecteur commun utilise Plex Mono et une gouttière indépendante du texte copié. Orange pour les mots du langage, bleu pour les types, jaune pour les chaînes, lilas pour les nombres et menthe pour les appels. Le vert sombre est maintenu sous les deux thèmes. Les exemples interactifs associent à la couleur une ligne numérotée et une explication. Pour les longs textes en cours de saisie, le champ repasse au texte brut au-delà de 24 000 caractères.
- Les contrôles de choix gardent leur valeur de formulaire et utilisent une liste visuelle propre au site. Le clavier peut parcourir, valider ou annuler. Sur téléphone, les questions et les réponses s’empilent dans l’ordre de lecture. Le libellé et la valeur des tableaux restent associés.
- Les maquettes de référence ont inspiré les ouvertures typographiques, la mise en page des exemples et le rythme des intertitres. Le comportement clavier s’appuie sur [l’exemple du W3C](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/). Comparer les contrastes dans les deux thèmes au [critère de contraste minimal](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Aucun audit d’accessibilité complet n’est revendiqué.

## 1.0.1 · Lire une mesure avant de choisir

Dans le duel interne, la première sélection sépare la traduction, l’exécution et le calcul écrit dans chaque langage. Les boutons utilisent les états et les couleurs de la boutique. Sur téléphone, chaque nom de cas précède les trois valeurs sur une ligne dédiée. Dans la page IA, afficher côte à côte les messages justes, les fausses alertes, les oublis et les relectures. Conserver un seuil ajusté sur un lot séparé et une explication en langage courant. Les observations individuelles restent privées.

## RC6 · Deux chronomètres

Un même bouton de projet pilote deux graphiques alignés. La traduction du fichier en mémoire se lit en microsecondes et la commande entière en millisecondes. Les graphiques ont des échelles indépendantes. Une phrase donne les deux temps en millisecondes pour éviter de comparer la longueur des barres entre graphiques. L’orange identifie la candidate actuelle, le texte de chaque ligne porte aussi son numéro. Sur mobile les barres et leur valeur utilisent toute la largeur disponible. La lecture au clavier couvre le choix du projet et l’ouverture du tableau de variantes. Dans le guide, le calcul de stock et le niveau d’alerte commencent par une prédiction et se terminent par la vérification des deux valeurs voisines du seuil.

## RC7 · De la première demande au retour au calme

Une file reçoit 1, 8, 32 puis 100 clients actifs avant de retomber à 8 et à 1. Les six repères du graphique reprennent exactement ce rythme. L’accent rouille signale la phase choisie et l’encre indique la durée. Les études 28 et 30 du corpus associent une tendance et un relevé. L’étude 49 conserve un seul chapitre actif. Un clic sur une colonne ou un appui sur Entrée donne les durées pour les trois serveurs sur une même échelle. Afficher les durées en texte et le nom de la phase pour éviter de confondre les deux passages à huit clients. Sur téléphone, conserver le sens du temps de gauche à droite avec six zones tactiles. Le détail se place sous la sélection. Réutiliser les transitions courtes et les deux palettes. Vérifier le retour au premier passage au clavier. [Description de graphiques accessibles](https://www.w3.org/WAI/tutorials/images/complex/).

## RC8 · Le cahier du débutant

Objectif du premier écran de cours, pouvoir lire et lancer son premier programme. Le titre annonce le résultat, le texte explique la ligne, puis le cadre de code et le résultat sont réunis à proximité de la commande. Les étapes deviennent une liste consultable sur téléphone. Le cahier distingue l’énoncé, l’essai personnel et la correction. Les exercices libres ouvrent un éditeur vide. Réserver le grand S animé à l’accueil et laisser le cours tranquille quand on écrit.

Les études de mise en page 49 (Conceptzilla), 54 et 25 (Shakuro) ont servi à examiner la hiérarchie, l’espace et le contraste. [A Tour of Go](https://go.dev/tour/welcome/1) et [Learn Rust](https://rust-lang.org/learn/) ont servi à comparer la place de l’exécution et les entrées par niveau. Dans SiAlors, le novice peut essayer directement, tandis que la référence et l’installation gardent leur propre parcours. Le vert, la branche orange, la typographie et les composants existants sont conservés.

## 2.0 · Un centime de plus

L’objet central est le reçu du retour. La règle est à gauche, le reçu à droite. La ligne active porte un filet orange et le bouton du reçu ramène le curseur à cette ligne. Sur téléphone, le reçu suit immédiatement le choix du cas. Les lignes s’enroulent et la gouttière reprend la hauteur réelle de chaque ligne. Le thème sombre conserve l’encre de l’éditeur. Les valeurs sont imprimées avec Plex Mono et les explications avec DM Sans.

- L’étude 19, la ligne et sa fiche, suggère de conserver une correspondance entre décision et code. Vérifier en changeant de fichier puis en revenant à la ligne. L’étude 21, l’aperçu continu, invite à maintenir l’explication à proximité sans masquer les dernières lignes. Avec l’étude 25, la quantité devient le premier objet de choix. Vérifier la différence entre 100 € et 100,01 € au clavier et à 320 pixels.
- [Go Playground](https://go.dev/play/) a servi à examiner la proximité de la commande avec le code, [TypeScript Playground](https://www.typescriptlang.org/play/) la séparation entre entrée et sortie et [le suivi postal](https://www.laposte.fr/outils/suivre-vos-envois) la relation entre un identifiant et une étape. Le résultat SiAlors provient de l’exécution locale. Le motif de barres du reçu est décoratif et ne code aucune donnée.
- Avant toute mise à jour, essayer un dossier valable, un exemple qui échoue, la reprise, le passage à une sortie libre et le refus d’un accès. Vérifier les deux téléchargements dans les lecteurs natifs et les thèmes à 320 et 1 360 pixels. Garder au moins 44 pixels de hauteur pour une commande.

## Dev.2 · Du colis à la liste

Quatre moments de préparation d’un envoi mènent du nombre au regroupement. Une fiche porte le type d’entrée, le type de sortie et le résultat exécuté. La même zone permet de lire le diagnostic et de rejoindre la ligne à corriger. Les études 19, 21 et 25 ont orienté le choix d’une fiche près de la ligne, d’un aperçu continu et d’une mesure accompagnée de son unité. Les exemples sont réels et la structure des champs sert d’illustration. L’atelier reprend la commande proche du code du [Go Playground](https://go.dev/play/), la lecture du résultat du [TypeScript Playground](https://www.typescriptlang.org/play/) et l’association entre référence et étape du [suivi postal](https://www.laposte.fr/outils/suivre-vos-envois).

Sur téléphone, le résultat et l’aide passent au-dessus de l’éditeur. À 320 pixels, vérifier les quatre étapes en deux colonnes après correction et le retour à la ligne des programmes. Une coche conserve la réussite tant que la page reste ouverte. Vérifier avec et sans mouvement, au clavier et au toucher, puis rejouer les deux ateliers hors ligne.

## Dev.3 · Du colis au tarif

La cinquième étape reprend le même éditeur. Un prix passé à une fonction de pesée provoque une erreur que la personne peut corriger puis vérifier. Le bouton final prend toute la dernière ligne sur petit écran. La lecture du résultat conserve quatre lignes distinctes et se place au-dessus du code sur téléphone. Les tableaux de performance séparent les grands identifiants, les numéros dispersés et la charge déséquilibrée. Les liens de données restent visibles sans ajouter de rubrique dans l’en-tête.

## Historique des avis · dev.5

L’exercice met face à face deux objets qui ne changent pas au même moment. À gauche, le reçu de la boutique garde sa décision et la ligne d’origine. À droite, une règle proposée peut être remplacée et simulée. Sur un petit écran, le reçu vient en premier. La référence de dossier apparaît à nouveau avec le résultat pour permettre la comparaison sans remonter. Le bord inférieur du reçu rappelle un ticket de caisse. Les chiffres restent du texte lisible et copiable.

L’accent abricot signale la ligne modifiée. Un fond teinté et un filet marquent la branche effectivement parcourue après simulation. Le texte de l’avis et les numéros donnent la même information sans les couleurs. Le choix « Écrire ma règle » ouvre l’éditeur SiAlors avec la règle proposée. La simulation ne touche jamais au reçu. À la première frappe le résultat précédent disparaît et son export se désactive. Les diagnostics de la règle et les preuves manquantes ont chacun un message adapté. Les commandes retours, support et achats utilisent `aria-pressed`. Le tableau montre aussi les réponses inchangées. À 320 px, chaque dossier reprend le nom de ses colonnes. Si une preuve manque, l’atelier garde l’avis d’origine et remplace le résultat par une explication. Une nouvelle règle retire la comparaison précédente avant le prochain essai.

Les exercices facultatifs ne modifient pas la progression des leçons du cours. Le temps du défi s’arrête à la première explication correcte, après une simulation réelle. Il est conservé uniquement dans la page. L’annulation et les réponses incomplètes sont testées. Ne pas utiliser les temps des scénarios Playwright pour décrire la compréhension des personnes.

## Dev.6 · La journée qui change le planning

Le dernier point orange du grand S se retrouve au bout du graphique de la boutique. Les demandes observées forment un trait plein. Une extension en pointillé distingue la prévision du prochain jour. La zone du lendemain est séparée et nommée. Chaque valeur reste disponible en texte et dans la liste des jours. Le lecteur peut changer un seul relevé puis en faire varier l’interprétation. Un premier écart, une pointe terminée et quatre journées de suite racontent trois histoires différentes.

Deux présentations ont été envisagées. Une rangée de chiffres ne permet pas de distinguer un événement ponctuel d’une série. La courbe et son carnet de décision restent donc côte à côte sur grand écran. Sur téléphone, le résultat suit directement les observations. Les études 19, 49 et 54 de la conception initiale servent à associer un choix à sa réponse, séparer l’activité de la navigation et garder les gestes essentiels au même endroit. Les deux activités partagent la même place et les repères typographiques de l’atelier des avis. La sélection, le texte et le numéro de ligne complètent la couleur.

La seconde activité conserve la lettre du client, les scores et la politique sélectionnée à proximité de la réponse. L’outil est nommé seulement si la délégation atteint son calcul. Une expiration et un retrait de droit peuvent se tester dans un registre fictif. Changer de message ou de politique démarre une autre simulation. Seul un résultat complet peut être exporté. Les chiffres sur les lots d’essai et les temps de calcul proviennent des mesures publiées. Aucun chronomètre du navigateur ne vaut un temps humain.

## Dev.7 · Écrire à côté du résultat

La commande « Compléter » est disponible à la souris et au toucher, y compris sur une page blanche. Dans l’éditeur libre, une aide permanente à droite aurait repoussé le résultat, déjà visible à côté du code. Le choix retenu est une liste temporaire alignée sur le mot en cours. Elle monte si la place manque en dessous et se resserre à la largeur utile quand le clavier apparaît sur téléphone. Un cadre fin rappelle la marge du cahier. La branche orange et le surlignage vert identifient la sélection, avec son nom, son type et une phrase ou une signature.

L’étude 19 associe la sélection à sa fiche. L’étude 49 garde la leçon visible pendant le geste. L’étude 54 rappelle la nécessité de cibles indépendantes sur écran tactile. Les [suggestions de Visual Studio Code](https://code.visualstudio.com/docs/editing/intellisense) donnent un repère pour l’appel clavier. Le [guide de navigation du W3C](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) sert de repère pour les flèches et la fermeture. L’éditeur reste une zone de texte native. La lecture active est annoncée sans déplacer le curseur.

Le jeu de suggestions utilise le fichier actif et les sources ouvertes dans le même exercice. Le bouton n’ouvre aucun corrigé. Une erreur de syntaxe pendant la frappe est normale. On doit toujours pouvoir continuer, fermer l’aide, annuler l’insertion ou lancer les tests. L’atelier des échéances reprend le même geste pour suivre une valeur avant et après modification.

### Registre de la dev.7

Le registre sert d’illustration et de preuve à chaque étape. Le même emplacement passe de la décision à la colonne de date pendant l’essai. Quand la colonne disparaît, ses valeurs sont conservées dans le relevé distinct. La frise marque la progression par son numéro, son texte et un filet orange. Une action à la fois. Sur petit écran, le registre suit l’explication et les quatre phases se lisent sur deux rangées.

Le filtre garde les cinq dossiers visibles. Le visiteur peut donc comprendre une exclusion, voir la ligne correspondante en texte et lire le motif. Changer un critère efface le résultat précédent. Les montants sont lus en millionièmes avant de demander au moteur de décider. Le calendrier modifiable conserve le même éditeur et le reçu des ateliers à deux fichiers. La barre Auto donne accès à la préférence sans masquer le code ni le résultat.

Le volet de suggestions reste en dehors du défilement du fichier. La signature d’un argument est distincte des propositions sélectionnables. Les miniatures du guide ne sont pas des captures d’un terminal distant. Les vues de la galerie proviennent du site déployé dans les deux thèmes.

## Un relevé, deux hôtes · dev.8

La [formation consacrée au relais](https://sialors.ayinamaerik.workers.dev/formation?projet=relais) part d’un pluviomètre. Le dessin relie la station, les deux hôtes, le registre commun et le destinataire. Une branche se coupe au même moment que la réponse. L’indication de la ligne, le nombre de dépôts et les tentatives restent en texte. Le grand S et la galerie de l’accueil gardent leur place. La simulation et le banc réel ont chacun un titre.

Les études 16, 49 et 60 du corpus de conception ont guidé l’alignement du reçu, le passage d’un chapitre à l’autre et la proximité du geste avec son explication. Un tableau seul ferait perdre le lieu de la coupure. Une carte seule confondrait le nombre de trajets et le nombre d’effets. Le test consiste à retrouver un seul dépôt lorsque deux tentatives apparaissent. Le principe de [lecture d’une chronologie réseau](https://developer.chrome.com/docs/devtools/network/reference) inspire aussi la liste des étapes dans le relevé. Les éléments graphiques sont dessinés pour cet atelier.

Sur téléphone, simplifier les traits secondaires et ramener le contrôle à côté de la conséquence. Le dessin s’adapte à la largeur disponible. Chaque exemple retrouve son code après un changement de fichier. Le choix du destinataire est modifiable au clavier. La couleur accompagne les états nommés. En mouvement réduit, le trajet apparaît directement.

L’album de relecture garde quatre états du projet sur chaque format d’écran. Cadrer ensemble les commandes, le plan, les compteurs et la ligne pour la panne sur Atlas, la reprise sur Orion et la livraison incertaine. Une quatrième vue relie le refus de la réponse tardive à la règle de réservation dans l’éditeur.
