# 2.0.0-dev.4 · Un projet dans tous les outils

## Décision du 26 décembre 2026, avant modification

Le propriétaire a validé uniquement la première tâche de la [feuille de route](feuille-de-route.md). Le point de départ est le moteur 006773c et la [refonte livrée](publication-site-2.0-dev.3.md). La préparation initiale devait conserver la refonte et la version publique dev.3 jusqu’à la décision de publication ci-dessous. La comparaison historique de décisions après changement de politique relève de la tâche 2.

## Besoin et critères

- Le terminal valide les 19 fichiers principaux de projets/. L’éditeur sialors en valide 19 et l’éditeur siac 17. Dans Devis et Retours, il annonce respectivement tarif et garantie absents, même ouverts. Viser 19 sur 19 sur les deux voies et dans les deux ordres. Modifier, fermer et rouvrir un module doit recalculer les diagnostics de ses utilisateurs. Résoudre uniquement les noms de fichiers ouverts du même dossier en mémoire. Une URI ne donne aucune permission. Conserver SIA2 sans le lecteur historique, y compris dans l’éditeur.
- Une erreur de poids à la place du prix doit désigner le fichier, la ligne et le symbole en cause dans le terminal, le navigateur et l’éditeur. Les colonnes du texte sont comptées en caractères et celles du protocole LSP en unités UTF-16. Le diagnostic doit aider à corriger la cause. Les positions de la source restent des indications, jamais une preuve de validité d’une image importée.
- Les fonctions génériques peuvent servir d’arguments lorsque la signature est entièrement déductible. Résoudre simultanément les types de l’appelant, de l’appelé et des fonctions reçues, sans confusion de leurs lettres. Refuser les contradictions, types infinis ou libres et contraintes non prouvées. Rester dans les limites actuelles de profondeur, d’octets et d’effort de liaison. Ni analyse de texte reçu à l’exécution ni droit implicite.
- Écrire une offre de transport et la relire sans confondre un prix et un poids. À la frontière typée, un objet à une seule propriété donne le nom de l’unité ou du cas. Un cas sans contenu porte null. Garder les documents historiques, leurs décimaux exacts et leur encodage. Accepter les structures imbriquées, listes et options dans les corps d’écriture, avec un contrat OpenAPI explicite. Le chemin reste distinct du corps. Préserver les quotas, les droits, le cloisonnement, les identités et les contrôles de reprise.
- L’accueil, la recherche et les trois entrées de la refonte restent stables. Relier le cours des colis au prix exporté, faire corriger un mauvais type et montrer l’effet d’une modification de module. Préserver les numéros de progression, le clavier, les deux thèmes, le S et les préférences de mouvement. Refaire les contrôles en ligne locale et sur une archive extraite.

## Profils et mesures prévus

La [dev.3](bilan-2.0-dev.3.md) devance le lecteur Go dans 6 puis 4 des 9 médianes de compilation, et alloue davantage sur les trois petites règles. La répartition accélérée reconnaît des clés entières et des groupes présents. Mesurer les opérations de compilation courte et le parcours général des clés textuelles avant optimisation. Préserver l’ordre, les lectures, les diagnostics, les doublons, les copies et les compteurs de calcul et mémoire. Comparer les délais de correction, le premier diagnostic, les médianes et les délais élevés. Mesurer de nouveaux cas fictifs à destinations absentes et identifiants textuels dans les quatre langages. Contrôler toutes les lignes hors mesure, y compris les décisions inchangées. Distinguer les variations d’un seul Mac et les gains reproductibles. Conserver les mesures précédentes, y compris les deux campagnes et les résultats défavorables.

Les essais de diffusion sont ceux du [protocole d’édition](editions.md). N’inclure dans le site que les fichiers du manifeste statique. Le périmètre initial couvrait les essais locaux, sans migration de données existantes ni intervention sur l’expérience d’entraînement séparée.

## Choix réalisés dans la dev.4

### Documents et diagnostics

Les deux pilotes de l’éditeur partagent le transport LSP et une table de 64 documents au plus. Chaque modification revalide les documents du dossier concerné, dans un ordre stable. Cela permet aussi de retirer un ancien diagnostic après fermeture. La compilation par `siac` reste indépendante du lecteur historique. L’URI sert à regrouper les textes ouverts. Le lecteur du terminal et la machine WebAssembly conservent chacun leurs propres limites d’accès. La vérification d’un service dans le navigateur ne le lance pas.

La localisation recherche le symbole dans la source de la version examinée, en évitant commentaires et chaînes. Dans certaines expressions répétées, la première occurrence plausible est indiquée. Un défaut d’image sans source peut ne pas avoir de colonne. Les indications de localisation n’autorisent aucune instruction. Les deux éditeurs partagent la synchronisation et les diagnostics. Le formatage et la navigation restent propres au pilote historique.

### Déduction et échange

La déduction travaille sur les paramètres et les résultats de chaque fonction reçue. Elle sépare les lettres par occurrence, refuse les cycles et contrôle les contraintes sur les types résolus. Elle facture le parcours et la reconstruction des types au budget de liaison. Elle ne cherche aucun candidat à l’exécution.

Le format explicite se demande avec `json.encoderType` et `json.decoderType`. Un cas unique désigne la branche. Le nom qualifié désigne l’unité. Les variantes et leurs charges conservent les noms. Les unités historiques hors variante gardent leur clé `valeur` dans les anciennes fonctions. Elles ne prouvent donc pas l’unité d’origine. Les actions à entrée composée ou facultative emploient les noms. Les routes antérieures à champs simples gardent leur format. La clé d’URL est réservée au chemin. Le lecteur contrôle aussi les doublons et les formes numériques avant toute transaction.

### Coût de l’édition et des lots

Les petites règles réutilisent leur plan uniquement si les conditions de validité restent réunies. Une mise à jour des imports repart des textes ouverts. Le calcul sur les clés textuelles reconnaît une projection de champ pure et des parcours de regroupement précis. Il conserve les compteurs logiques, les groupes vides et l’ordre des lignes. La lecture CSV générale prend le relais pour les formes non couvertes. Les modifications d’allocation dans le moteur de règles ne modifient aucune donnée d’apprentissage.

Les deux campagnes conservent séparément les mêmes requêtes, les mêmes séries de colis et tous les résultats. Le [bilan](bilan-2.0-dev.4.md) distingue la précision des diagnostics de leur délai, la compilation de l’exécution et les programmes spécialisés des lecteurs du langage. Les [mesures précédentes](mesures/dev.3/) sont archivées avec leur distribution.

## Complément demandé pendant la qualification

Le propriétaire a ensuite demandé de corriger l’accès public des modèles de langage à la référence. Le [correctif des documents de la dev.3](publication-site-2.0-dev.3.md) a été préparé séparément depuis la refonte. Les 11 liens cassés, l’encodage des réponses et la lecture sans JavaScript font désormais partie des tests. L’édition locale hérite des mêmes règles avec son propre guide, ses onze exemples, ses chapitres et son numéro de version.

Les ateliers autonomes alimentent directement la décompression depuis la mémoire. Un test en mode réseau coupé sous WebKit a mis en évidence un échec de lecture de Blob qui n’apparaissait pas sur la version servie par HTTP. Le retour à la ligne dans l’éditeur suit maintenant la largeur utile après grossissement des caractères. La couche colorée et les numéros partagent les mêmes hauteurs, y compris les fractions de pixel.

## Décision de publication du 26 décembre 2026

Le propriétaire a demandé la publication du site complet à chaque fin de tâche. La [mise en ligne de la dev.4](publication-site-2.0-dev.4.md) remplace la consigne initiale de conserver la dev.3 sur le domaine. Elle comprend le moteur WebAssembly, les deux ateliers, les comparatifs, la formation et les documents des assistants. Le paquet natif reste privé et aucun dossier de travail n’a migré.

Le premier élément du journal, le pied de page et la machine doivent annoncer la même édition. Une ancre d’archive sélectionne l’ancienne notice. Dès que le visiteur reprend le lien sans ancre, le sélecteur revient à la première édition. Le contrôle de publication rejoue ce parcours au clavier avant de calculer le prix dans l’atelier.
