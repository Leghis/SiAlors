# SiAlors 0.4 · décisions avant développement

## Question principale

Avant de suivre une recommandation, une équipe doit pouvoir identifier les données requises, la règle appliquée, les autorisations effectives et la raison de la décision. Le programme reste sans accès extérieur. La commande et l’atelier sont les seuls adaptateurs. La référence de compatibilité est le tag v0.3.0.

## Cinq engagements

| Axe | Décision de conception | Vérification |
| --- | --- | --- |
| Capacités | Une proposition peut déclarer `requiert`. Le programme hôte accorde des noms explicitement. En l’absence du droit, la première branche retenue rend `vérifier`. Aucun passage à une autre branche. Accorder un droit construit une copie du plan, révocable sans modifier la règle partagée. | Refus par défaut, nom inconnu, doublon, révocation, partage concurrent et comparaison avant/après |
| Structures | Types nommés de champs obligatoires, avec réutilisation et imbrication bornée. Résolution à la compilation en chemins comme `commande.stock`. Même représentation pour les exemples, la carte Go et les colonnes CSV. | Champs absents, doublons, types erronés, structure trop profonde, expansion au-delà de 32 entrées |
| Erreurs | `exiger` pose une précondition métier avec code et message. `essayer` permet un repli typé et paresseux uniquement sur les erreurs arithmétiques. Les données invalides, autorisations, limites et erreurs de syntaxe restent hors de ce mécanisme. | Pas d’export partiel, branche ignorée, échec du repli et code lisible par machine |
| Traçabilité | Explication facultative avec version, empreinte des sources, lignes et résultat des tests effectués, sans données brutes du dossier. Historique court et volatil dans le navigateur. Écriture locale explicite dans un dossier choisi par l’utilisateur. | Aucun enregistrement implicite, aucune valeur ou proposition dans le journal, historique borné à l’écran. Une empreinte identifie la source, elle ne certifie pas l’auteur |
| Performances | Le profil 0.3 des devis montre que le décodage et la validation des listes prennent une part importante du temps. Éviter les lectures multiples sans assouplir les contrôles. Préparer les schémas et autorisations avant la boucle. Aucune construction de trace dans les mesures ordinaires. | Mesurer les deux versions sur la même machine, conserver les résultats défavorables, les allocations, les jeux cités et textuels, et les devis avec fonctions |

Les structures sont déclarées avant la règle. Elles sont destinées aux entrées. Les listes, les préconditions et les champs sont comptés dans le budget du dossier. Les modules ne peuvent accorder de capacité. Les droits concernent la proposition protégée, jamais une action réelle. L’hôte doit garder le contrôle de la politique et de l’authentification. Une règle non approuvée ne doit pas être utilisée pour autoriser une opération système.

## Comparatifs à maintenir

Conserver les exercices historiques de support et ajouter à chaque version des familles de dossiers inédites. Pour cette édition, tester les stocks structurés, le contrôle d’une proposition d’IA et les cadences de production avec division exacte. Utiliser les mêmes faits, deux politiques et des réponses de référence pour Go, JavaScript, Python et SiAlors. Vérifier hors chronomètre chaque avis avant et après, y compris les dossiers qui ne changent pas. Les temps mesurent les implémentations et le format choisis. Publier les données brutes, les médianes et les limites du protocole.

## Parcours et design

Conserver le S, les filets orange et les couleurs du dossier initial. Le point orange suit une donnée jusqu’à une décision. Réduire les entrées de navigation, regrouper les pages par intention, rapprocher chaque titre d’une preuve visuelle et redonner un rôle au pied de page. Les choix clair et sombre se répondent par une transition interrompable, supprimée si le navigateur réduit les mouvements.

Réviser l’accueil, la bibliothèque, les pages IA et automatisation, la sécurité, les mesures, le guide, l’atelier et la référence. Ajouter une page Pourquoi, une formation progressive avec exercices vérifiés et un journal des versions. Le catalogue des cas et la version du moteur pilotent les compteurs et les contrôles de construction. Vérifier chaque page au clavier, sur téléphone simulé et grand écran, et les interactions dans les deux thèmes.
