# Publication de SiAlors 2.0.0-dev.9

Le [site de SiAlors](https://sialors.ayinamaerik.workers.dev/) sert l’édition 2.0.0-dev.9. La version 48 du Worker statique `sialors` a reçu 100 % du trafic le 27 décembre 2026 à 03 h 58 min 12 s UTC. À l’activation, le premier contrôle immédiat a relevé 14 écarts transitoires. La deuxième lecture complète a retrouvé les 478 fichiers attendus, puis une vérification séparée a conservé une copie des réponses. Les quatre pieds de page portent « Version d’essai 2.0.0-dev.9 ». Le [journal des versions](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) ouvre la bonne édition et son lien « Simuler un trajet » mène au programme qui produit le dessin.

## Refaire le trajet

1. Ouvrir [Simuler la conduite autonome](https://sialors.ayinamaerik.workers.dev/?programme=conduite#comprendre). Le programme décrit un circuit fictif, ses feux et ses travaux. Il ne reçoit aucun signal d’un véhicule. La voiture lue à l’écran suit la suite de positions calculée dans le navigateur.
2. Ouvrir les mesures. Au repère « Feu », la vitesse tombe à zéro. Revenir à la ligne `choix devient "Attendre le vert"`. À « Trafic », regarder où se trouve la voiture bleue et pourquoi le programme la laisse passer. Examiner le déport, les travaux, le retour à droite et l’arrivée. Le dessin peut s’agrandir et s’exporter.
3. Passer de `46` à `0` à la ligne 2, ou choisir « Feu déjà vert ». Le trajet passe de 170 à 117 positions, de 34 à 23,4 secondes simulées. La variante change aussi la rencontre avec la voiture bleue. La valeur `51` est hors du domaine autorisé. Le programme signale un refus. Les [51 scénarios](https://sialors.ayinamaerik.workers.dev/conduite-v2.json) contiennent les nombres de pas, les décisions et les empreintes des sorties.
4. Reprendre [le premier exercice](https://sialors.ayinamaerik.workers.dev/formation#etape-1), puis les [exercices 46 à 50](https://sialors.ayinamaerik.workers.dev/formation#etape-46) pour isoler les calculs du circuit. Dans les [exercices 51 à 54](https://sialors.ayinamaerik.workers.dev/formation#etape-51), séparer entrées et calcul, vérifier la précision, borner le travail et livrer un calcul testé. Les neuf exercices proposent le téléchargement du fichier SiAlors et du source C. Le navigateur n’exécute aucun compilateur C.
5. Comparer le [temps de construction et le temps de lancement](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#autonomie). Suivre les [commandes locales](calcul-natif.md) pour refaire le trajet ou essayer les limites du profil. Voir aussi la [revue des 25 exemples et du cours](relecture-2.0-dev.9.md).

## Contrôles du domaine

| Élément | Observation |
| --- | --- |
| Publication | 478 fichiers pour 28 920 522 octets avant transport. Les corps des réponses HTTP, leurs types et les en-têtes attendus concordent. Les 28 groupes d’en-têtes et 143 redirections ou réécritures correspondent aux règles du Worker. La page d’erreur est vérifiée séparément. |
| Mise à jour depuis le Worker 47 | 111 ressources changées et 23 nouvelles. Aucun retrait. Les 111 adresses modifiées et 18 liens avec paramètres écartent les anciennes empreintes. Les 129 requêtes répétées avec les nouvelles empreintes obtiennent une réponse 304. |
| Accueil | 25 programmes et leurs variantes sur ordinateur et téléphone. Lecture, pause, pas, navigation au clavier, mouvement réduit, erreurs, brouillons et export. Les 51 traces du circuit sont identiques aux sorties de référence, soit 6 999 positions. |
| Formation | Deux parcours, 54 étapes de programmation et 24 leçons de règles en 17 chapitres. Les 78 indices et corrigés concordent avec les fiches texte. Chaque ligne non vide des corrigés dispose d’une explication dans le moteur pédagogique, soit 442 lignes de programmes et 436 lignes de règles, exemples de test compris. Quinze rappels de prérequis, navigation sur petit écran, reprise et double téléchargement des neuf derniers programmes. L’efficacité de la progression pour une personne reste à observer. |
| Éditeurs | 141 contextes de suggestion. Essais d’insertion, d’annulation et de rétablissement dans 13 éditeurs en ligne. Le clavier, la première lettre et les fonctions du module ouvert font partie des contrôles. |
| Navigation | 42 recherches guidées. 72 parcours sur trois largeurs dans les deux thèmes. 2 475 contrôles de dimensions et 240 vues examinées avec axe-core. 329 destinations sur trois formats ont également été vérifiées dans la copie locale identique. Aucun défaut détecté sur ces vues. La vérification automatique ne remplace pas une évaluation d’usage. |
| Archives privées | Les 478 fichiers et les deux règles se retrouvent dans le site local. Chrome, Firefox et WebKit vérifient l’éditeur autonome, les six ateliers et le kit d’essai. L’album hors ligne contient 340 captures avec leurs liens d’export. Ces archives sont conservées par le propriétaire. |

## Accès pour les assistants

La [référence texte](https://sialors.ayinamaerik.workers.dev/langage.txt), le [sommaire](https://sialors.ayinamaerik.workers.dev/llms.txt), le [guide](https://sialors.ayinamaerik.workers.dev/llms-full.txt), l’[index JSON](https://sialors.ayinamaerik.workers.dev/llms.json) et la [formation](https://sialors.ayinamaerik.workers.dev/formation.txt) se lisent sans compte. Le contrôle en GET et HEAD porte sur 205 documents, 49 pages ou parcours, 13 anciens liens et 266 lectures avec des en-têtes de clients simulés. Chrome, Firefox et WebKit ont contrôlé le journal et les 39 mesures depuis le pied de page. Les trois navigateurs ont aussi lu chacun 16 textes sans JavaScript et les 205 documents depuis une autre origine.

Un lecteur web externe a refusé les cinq adresses du domaine workers.dev, ainsi que l’accueil et le fichier robots.txt. Il a pu ouvrir le dépôt et sa référence brute précédente. Ces observations ne permettent pas de connaître les règles internes de ce lecteur. Les contrôles HTTP et les essais dans les navigateurs ne garantissent ni l’accès par tous les fournisseurs ni l’indexation. En cas de refus, utiliser la copie GitHub de la même édition ou joindre le manuel texte local.

Les [fichiers du dépôt](../llms.txt) fournissent un deuxième accès. Pour relire cette version précise, ouvrir une copie de la révision qui la publie. Les identifiants de la révision et les liens bruts immuables sont conservés avec les preuves locales du propriétaire.

## Reproduction

Depuis la racine du dépôt, construire d’abord les deux lecteurs et le site. La vérification des anciens caches exige aussi la copie conservée du site précédent.

```sh
make all
cd site
export PUBLIC_URL=https://sialors.ayinamaerik.workers.dev
npm run test:publication
npm run test:lecture
npm run test:rendus
node tests/tactile.mjs
ANCIEN_SITE=/chemin/vers/dev.8/site/dist node tests/cache-version.mjs
npm run test:depot
```

## Identifiants de cette diffusion

| Objet | Valeur |
| --- | --- |
| Déploiement | `a459a5a4-3b1f-4468-a973-73243a3644f0` |
| Version du Worker | `69479cb7-ad4a-4798-bb4d-ce224b48a452` |
| Déploiement précédent | `30159572-7dbc-4cab-ade4-004e49a391a4` |
| Version précédente du Worker | `baa6d9a0-327e-46b6-a091-7ca2117a23d1` |
| Moteur compressé, SHA-256 | `3c25bce33dd09b909e7d84f07b2f111f928de695ae32376e7ec9e2e5571d8b80` |
| Moteur WebAssembly, SHA-256 | `37939b323b7b21c5c4c89de75627ee2d6c3eaab3c0009aef412a9ea127995030` |

L’[inventaire détaillé](mesures/distribution-v2.json) conserve les empreintes, les contrats, les mesures, les versions et les validations. Le déploiement ne contient que les ressources publiques et leurs règles. Aucun binaire de poste, relevé individuel, journal de travail, clé privée ou base de test n’y figure.
