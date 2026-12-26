# Trois rapports, une feuille de route pour SiAlors

**Décision du 22 décembre 2026.** Livrer une huitième candidate de la 1.0.1. Continuer avec les deux compilateurs. Les trois rapports portent sur la RC7. Les fonctions testées dans le navigateur, les observations documentaires et les hypothèses ont été distinguées. Leur diffusion intégrale ne fait pas partie du site public.

La priorité retenue est de pouvoir apprendre, transformer des données réelles et diagnostiquer les refus sans contourner les droits. La recommandation de suspendre les mesures est écartée. Les nouveaux cas ont précisément révélé un coût du langage dans une boucle ordinaire. Le choix d’un numéro majeur dépendra des incompatibilités nécessaires et du chemin de migration.

**Lecture.** « Testé » désigne un comportement effectivement exercé sur le périmètre indiqué. « Partiel » identifie ce qui a été vérifié et ce qui reste ouvert. « Différé » signifie que la fonction ne fait pas partie du contrat de cette livraison. Aucun de ces statuts ne constitue une qualification en production.

## 1. Progressivité de la documentation

| Constat du premier rapport | Décision RC8 | Vérification ou limite |
|---|---|---|
| 1.1 · Démarrage centré sur les règles | Testé. [Commencer de zéro](https://sialors.ayinamaerik.workers.dev/debuter) part de trois lignes. Les 18 étapes couvrent valeurs, conditions, boucles, fonctions, tests, collections, structures et échange JSON. | Le premier bouton de l'accueil mène à ce parcours. La formation historique garde ses 24 identifiants et ses acquis. |
| 1.2 · Deux écritures | Testé. Le guide traite le même trajet en programme et en règle. Il compare choix, validation, positions et tests. | Le programme affiche une valeur. La règle produit une proposition ou conserve l’existant. |
| 1.3 · Écrire sans modèle | Testé. Quatre travaux sur page blanche. Un exercice supplémentaire fait écrire un bloc `exemple`. | Les quatre programmes sont rejoués avec d’autres valeurs. Le bloc doit distinguer une heure exacte de 59 minutes et détecter le passage de `>` à `>=`. |
| 1.4 · Installation | Testé sur Mac Apple Silicon. [Plateformes, premier fichier et terminal](https://sialors.ayinamaerik.workers.dev/installer). | Distribution privée. Deux invités Linux ont vérifié le noyau. Ni installateur Windows ni homologation de services Linux. |
| 2.1 et 2.2 · Guide et notions manquantes | Partiel. Les bases précèdent les règles. Les boucles, le choix multiple, les options et les dictionnaires disposent d’exercices accessibles directement. Le service `/etat` a été lancé en local. | Les anciens articles spécialisés restent accessibles par version. |
| 2.3 · Leçons | Consignes révisées pour le booléen, le signe `$`, la somme, le module, `essayer`, la proposition, `soit` et l’agent. Une fonction est abordée seule dans le nouveau parcours avant les modules. | Les identifiants historiques ne sont pas renumérotés. Le grand exemple d’agent reste à découper en plusieurs exercices autonomes. |
| 2.4 · Référence | Réorganisation du fichier texte, contrat des fonctions, exemple réel et encodage explicite. Deux méthodes sur une route sont maintenant possibles. | Le mécanisme `initial` des tables reste restreint aux littéraux admis par les deux lecteurs. Ne pas y présumer une expression signée arbitraire. |
| 3 · Confort | Partiel. L’atelier ouvre « Bonjour », propose une page blanche, retire les indications du panier en mode libre et reconnaît un service valide. | Le glossaire est réparti dans le guide. Il manque une recherche unifiée. Aucune durée de cours annoncée sans observation. |

L’évaluation automatisée confirme que les solutions et les contre-exemples s’exécutent. Elle ne prouve ni la maîtrise des concepts ni l’absence d’obstacles pour un débutant. Prochaine expérience proposée avec trois nouveaux apprenants, sans aide. Observer l’installation, le premier programme, le diagnostic d’une division et un exercice à partir de zéro. Recueillir avec leur accord les temps, erreurs et abandons, sans conserver leur code.

## 2. Obstacles à un projet complet

| Point du deuxième rapport | État | Choix technique et critère restant |
|---|---|---|
| A1 · Appeler une règle depuis une action | Différé en priorité | Lier un module de règles explicitement à la compilation et exposer une décision typée avec ligne, proposition et empreinte. Interdire le chargement de texte arbitraire en cours de transaction. Tester une autorisation révoquée avant d’enregistrer un remboursement. |
| A2 · Données | Partiel | Réponses HTTP imbriquées, listes, décimaux, options et schémas JSON testés. Les colonnes SQL, dates et paramètres d’entrée des actions gardent leurs contrats antérieurs. Exiger migration réversible et essais SQLite et PostgreSQL avant extension. |
| A3 · HTTP | Partiel | GET et POST sur le même chemin, méthode non prévue refusée, les deux verbes dans OpenAPI. Les routes dynamiques et autres verbes attendent des règles d’ambiguïté, de sélection des droits et de rejeu. |
| A4 · Comptes et écritures publiques | Écarté pour cette candidate | Préserver l’authentification des écritures. Prévoir un fournisseur d’identité, la révocation, le cloisonnement entre clients et les tests de limites avant toute inscription publique. |
| A5 · Appels sortants | Partiel | Paramètres encodés uniquement dans des emplacements déclarés. Adresse et accord complets. Aucune redirection ni transmission de jeton par cet appel. Échec récupérable. Garder les effets distants en dehors des transactions. |
| A6 · JSON | Testé dans un périmètre typé | Lecture stricte ou projection explicite, écriture, options, validation des champs ignorés et refus de valeurs inexactes. Pas de graphe cyclique, de nombre à exposant dans une donnée numérique typée ni de type universel dynamique. |
| A7 et A8 · Recherche et écrans | Différé | Commencer par tri stable, limite et pagination sur une clé déclarée. Puis brancher la recherche d’un écran à cette requête. Ne jamais exposer une colonne privée via un filtre. |
| A9 · Hébergement | Partiel | Site et exercices accessibles. Le serveur applicatif conserve son écoute locale. La mise en ligne d’une application métier exige une identité, un frontal, des sauvegardes, une procédure d’incident et des essais en charge séparés. |
| B1 et B3 · Socle commun et division | Partiel | `minimum`, `maximum`, `quotient` et explication du refus de division inexacte. Les conventions d’indexation restent compatibles. Une migration silencieuse de 1 vers 0 changerait des résultats sans avertissement. |
| B2 · Champs nommés | Différé | Introduire une construction nommée dans les deux grammaires et une copie avec validation des champs. Vérifier l’unicité, les omissions, les types et les effets des expressions. |
| B4 · Bibliothèque | Partiel | `textes.remplacer`, `textes.decimal`, agrégats et gestion explicite des erreurs. Les constantes partagées, la sortie de boucle et les écritures de fichiers supplémentaires restent ouvertes. |
| B5 · Diagnostics | Partiel | Erreur JSON contextualisée sans recopier le contenu reçu, division expliquée, message littéral de vérification, distinction entre service valide et exécution indisponible. Les colonnes de position du code compilé et les erreurs multiples restent à améliorer. |
| C et D · Vocabulaire et droits | Partiel | `permissions` permet l’inspection sans lancement. Le guide précise les différents sens de vérifier. Conserver la séparation entre déclaration et autorisation réelle. |
| E à H · Projets témoins | Partiel | La météo se lance depuis le terminal, sans intermédiaire Python. Les deux variantes d’exécution ont obtenu le même résultat pour une ville de test. Le point d’entrée web dynamique, le remboursement avec règle et la boutique publique restent ouverts. |

## 3. Registre du cahier directeur

Les numéros reprennent les domaines du troisième document. Chaque ligne indique le niveau effectivement atteint ou le premier critère à franchir.

| Domaines | Décision et prochaine preuve |
|---|---|
| 0–1 · Méthode et priorités | Conserver le socle RC7, tester chaque ajout et publier les pertes. Critère commun dans [la conception](architecture-1.0.1-rc.8.md). |
| 2 · Architecture | [Carte des dépendances et points de modification](../ARCHITECTURE.md). Une relecture externe reste à organiser. |
| 3–4 · Spécification et syntaxe | EBNF pédagogique versionnée, tests natifs et navigateur, messages d’assertion. Le document EBNF ne couvre pas les règles ni les services. Exiger une suite des syntaxes acceptées et refusées avant de changer la grammaire. |
| 5 · Unicode | Encodage UTF-8, caractères de contrôle, accents latins, paires Unicode et substitutions invalides vérifiés. Les noms restent exacts. Préparer une détection de collisions avant normalisation NFC. Conserver les textes, données et clés de permission à l’identique. |
| 6–8 · Types, JSON, HTTP | Voie typée, réponses hiérarchiques et paramètres bornés. Deux API utilisées par le projet météo. Étendre les champs d’entrée, les codes et les types temporels après parité des deux lecteurs. |
| 9–11 · API, refus et fonctions | Contrat par méthode et chemin, résultats récupérables et outils de base. Mesurer la qualité des diagnostics auprès de débutants avant extension. |
| 12–13 · Modules et données | Conserver les verrous de projet et les requêtes paramétrées. Différer registre public, dépendances transitives et migrations destructrices jusqu’à preuve de réversibilité. |
| 14–15 · Concurrence et reprise | Accélération des calculs purs, contrôles de collisions et transactions, saturation de pages SQLite, interruption et rejeu. Aucun engagement d’effet externe unique. Mesurer les pannes physiques et les files ordonnées sur plusieurs machines. |
| 16–18 · Compilation et comparaison | Autocompilation, parité de la machine, mesures brutes, trois budgets processeur, quatre langages et deux nouveaux flux. Pas de nouveau générateur natif indépendant de Go. Les indicateurs de mémoire logique et de mémoire résidente restent distincts. |
| 19–21 · Installation, éditeur et atelier | Page d’installation, vérification des droits, programme libre, exercices, coloration et exécution locale. Conserver le serveur de langage existant. Extension VS Code, débogage graphique et atelier multifichier général à qualifier. |
| 22–24 · Studio, interfaces et intégrations | Différer un nouvel environnement complet. Valider d’abord les commandes, l’éditeur existant, le JSON et les contrats HTTP. Une interface stable par langage demande sa propre suite de compatibilité. |
| 25–26 · IA et agents | Garder la classification locale, l’abstention et le contrôle humain. Aucun modèle supplémentaire, aucune transmission d’un jeu privé. Distinguer amélioration du temps de tri et amélioration de précision. |
| 27 · Sécurité | Contrôle préalable, droits bornés, refus d’une écriture anonyme, vérification des dépendances. [Périmètre de revue indépendante](revue-independante.md). |
| 28–29 · Tests et distribution | Validation locale automatisée, huit cibles de génération aléatoire, essais de migration, archive vérifiée, reconstruction native et virtuelle. Ne pas confondre cette exécution avec un service d’intégration continue distant. |
| 30–32 · Documentation, IA et formation | Cours progressif, exemples dans les deux lecteurs, grammaire partielle, pages de référence et liens pour les assistants. Rechercher les erreurs récurrentes avant de publier des outils de correction automatique. |
| 33–34 · Exploitation et projets témoins | Mesures de file, programmes météo, service local, réservation et deux nouveaux calculs. Suite proposée avec corrélation des événements d’une commande sans enregistrer le corps ni le secret. |
| 35–37 · Plateformes et gouvernance | Français comme syntaxe commune. Priorité à la portabilité du noyau et à un protocole d’extension. Licence publique et ouverture du dépôt restent des décisions du propriétaire. |
| 38–41 · Phases et critères | Garder les phases A à G comme repères. La RC8 avance sur A et B. Les autres domaines sont inégalement couverts. Les critères d’adoption réels et d’audit restent ouverts. |

## Proposition pour la suite, à valider séparément

1. **Une règle dans une application.** Une demande de remboursement doit être décidée, expliquée et conservée dans la même transaction. Une règle n’obtient aucun droit de plus que l’action autorisée.
2. **Des données qui gardent leur sens.** Champs nommés, identifiants, dates, options et décimaux persistants. Comparer les mêmes dossiers avant et après une migration interrompue, puis restaurée.
3. **Un service complet.** Recherche, routes paramétrées, statuts, pagination et effets sortants en file. Tester un doublon, une révocation, un délai excessif et une reprise avant ouverture à plusieurs utilisateurs.
4. **Une éventuelle 2.0.** Documenter les incompatibilités, fournir une commande de diagnostic et un mode de migration réversible. Soumettre ensuite une décision de version. Les résultats de vitesse seuls ne justifient pas une rupture.
