# Continuité du projet SiAlors

La demande du propriétaire est de faire évoluer le moteur, les comparatifs et le site à chaque édition. Avant toute ligne de code, analyser le besoin, les profils de la version précédente, les limites de sécurité et les parcours du site. Conserver les décisions dans la documentation du projet.

## À chaque version

- Préserver le corpus historique et ajouter de nouveaux cas concrets. Les décliner en SiAlors, Go, Python et JavaScript. Mesurer sur les mêmes entrées et comparer chaque décision hors chronomètre, y compris les lignes qui ne changent pas. Conserver les relevés reproductibles et signaler les régressions.
- Mettre à jour le numéro du moteur, le paquet du site, le journal des versions et la référence. Vérifier les exemples sur le moteur natif et dans WebAssembly.
- Relire l’accueil, Pourquoi, les cas d’usage, l’IA, les agents, l’automatisation, la sécurité, les performances, le guide, la formation, l’atelier, la référence technique et le changelog. Réviser les parcours et exercices qui dépendent des changements. Conserver le thème clair et sombre, les composants SiAlors et une navigation concise.
- Regarder les écrans rendus de 320 px au bureau dans les deux thèmes. Tester le clavier, les mouvements réduits et les principaux retours d’erreur. Vérifier les exports et l’archive hors ligne. Après chaque tâche, sauf indication contraire du propriétaire, mettre à jour et déployer le site complet sur le Worker SiAlors existant avant le bilan. Publier uniquement le manifeste public de `site/dist` et ses règles. Vérifier le domaine public avec `PUBLIC_URL=https://sialors.ayinamaerik.workers.dev npm run test:publication` depuis `site`, y compris le trajet du pied de page au journal, les ateliers, le moteur et les documents des assistants. Conserver la preuve de publication. Les distributions privées restent locales.
- Utiliser uniquement des données fictives dans les exemples. Aucun dossier de journal, jeton, source privée ou renseignement personnel ne doit rejoindre les fichiers publics.

Consulter `docs/editions.md` pour le protocole de publication, `site/DESIGN.md` pour les choix visuels et `banc/README.md` pour le comparatif.

## Priorité éditoriale

À chaque évolution du langage, reprendre l’ensemble des exemples, leurs illustrations, la documentation, la référence, l’aide des éditeurs et toute la formation, y compris les éditions hors ligne et les textes pour assistants. Pour chaque notion, vérifier ce que la version change, ce qui manque, ce qui mérite d’être conservé, corrigé, déplacé, remplacé ou retiré. Revoir aussi les anciennes pages et les exemples déjà publiés. Justifier les décisions et les limites dans le bilan de l’édition. Préserver les parcours historiques et les liens partagés lorsque le contenu courant est réorganisé.

Rejouer chaque exemple, sa variante et ses erreurs utiles sur les moteurs concernés. Vérifier que la représentation lit effectivement la sortie du programme et explique l’effet de la ligne modifiée, y compris au clavier, en mouvement réduit et sur téléphone. Sur l’accueil, privilégier la qualité et la diversité des 25 exemples, avec la conduite simulée en première position. Avant d’ajouter un exemple, examiner d’abord ceux qui peuvent être améliorés. Distinguer explicitement les simulations des systèmes réels.

Relire la formation comme un parcours complet. Classer les notions par thème et par difficulté, expliciter les prérequis, expliquer chaque règle avant de l’utiliser, associer une explication à un exemple modifiable et à un exercice vérifiable. Confronter le sommaire, la recherche, les liens, les corrections, les simulations et les exports à la version en cours. Préserver la progression des visiteurs. Identifier honnêtement les notions couvertes par la seule référence, les exercices manquants et les essais humains encore à réaliser.

Conserver le grand S animé à droite du premier écran, avec sa branche et son point orange. Respecter les préférences de mouvement réduit. L’accueil doit expliquer simplement ce qu’est le langage, ses destinataires, la raison de le choisir, ses limites, les cas concrets et son intégration à un système existant. Les exercices détaillés disposent de leur propre parcours. Relier chaque exemple à une situation compréhensible, à la ligne exécutée et à sa conséquence. Choisir des illustrations utiles au sujet, y compris des images générées lorsque la scène est plus parlante. Garder les légendes et les valeurs de référence en texte vérifiable. Étoffer progressivement la formation depuis la découverte sans prérequis jusqu’aux exercices et projets d’intégration avancés.

## Jalons confirmés par le propriétaire

Consulter [la feuille de route](docs/feuille-de-route.md) avant de fixer le périmètre. La 0.6 termine l’automatisation, l’API et les connecteurs de la 0.5 et introduit l’IA native. Reprendre ensuite les objectifs dans l’ordre convenu. La 0.7 porte sur les agents IA et les workflows, la 0.8 sur les outils développeurs et l’environnement de développement, la 0.9 sur la stabilisation, l’optimisation et les audits, la 1.0 sur la première version stable destinée aux entreprises. Distinguer les objectifs, les fonctions livrées, leurs preuves et leurs limites. Les améliorations du site et des performances accompagnent chaque jalon.

## IA native

Le propriétaire a retenu le classifieur intégré. Conserver le moteur et la distribution autonomes, sans dépendance à des modèles externes, sans installateur de poids ni appel à un service d’inférence. Préserver les contrôles des sujets contradictoires et des exclusions. Publier les erreurs et les relectures avec les temps. La proximité avec Go s’évalue par scénario, avec les mêmes contrôles et les mêmes dossiers.
