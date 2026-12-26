# 2.0.0-dev.7 · Faire évoluer les données sans perdre l’historique

## Avant modification, le 26 décembre 2026

La tâche 4 du plan 2.0 et la demande d’autocomplétion partent de [la dev.6](bilan-2.0-dev.6.md), révision `78fa391` de `main`. L’exercice doit suivre une échéance de retour depuis le code en français jusqu’à la base, y compris si la migration est interrompue. Les tests concernent exclusivement des bases privées et jetables et des dossiers fictifs. Le travail expérimental sur les modèles est indépendant.

### Constats

- Le moteur des règles contrôle déjà l’année bissextile, l’ordinal et les durées. `ContratScalaire` remplace les types temporels par du texte. Les programmes et les deux pilotes ne peuvent donc pas imposer la bonne unité de bout en bout. Les décimaux ont six chiffres de précision. Conserver ce contrat.
- La pagination par clé et la recherche entre deux nombres ne se combinent pas. Une recherche par période doit rester ordonnée quand deux échéances coïncident et quand les deux titulaires ont les mêmes codes. La session PostgreSQL unique et le verrou SQLite protègent les opérations du service.
- L’ouverture actuelle initialise la base, peut migrer son schéma, reprendre les files et expirer des preuves. Elle est inadaptée à un aperçu. Restaurer la copie réalisée avant la migration perdrait la suite du travail. Le plan, son essai et le rapprochement doivent fonctionner sans exécuter le service.
- Sur les deux campagnes précédentes, le P99 avait augmenté dans 5 des 18 scénarios. Le débit SQLite en rafales avait baissé de 3,2 % puis 2,2 %. La mesure doit isoler le coût des requêtes, les pages profondes, le démarrage sur copie et le chemin des services sans migration.
- Le premier programme, les exercices, l’atelier des règles, les projets et les éditeurs à plusieurs fichiers n’ont pas tous le même composant. La coloration, les repères, la position de saisie et les commandes du clavier sont à préserver. Le serveur de langage du terminal fournit une liste générale. L’éditeur web doit exploiter la portée, les fichiers visibles et le type connu, y compris si une ligne est encore incomplète.

### Contrat de qualification arrêté avant les changements

1. Représenter les jours civils de 0001 à 9999 sans fuseau et les durées non négatives en secondes entières. Refuser les ambiguïtés, les arrondis et les mélanges de types. Contrôler les deux lecteurs, la machine web, les conversions, les entrées HTTP et les valeurs stockées. Distinguer une demande de modification absente, un effacement et le zéro.
2. Combiner date et montant, borner les pages de 1 à 200, ordonner par date puis clé et lier toutes les valeurs. N’accepter que les relations privées déclarées et les structures de sortie vérifiées. Comparer les deux pilotes, les dates égales, les ordres inverses, les ajouts entre deux pages et le même code chez deux titulaires.
3. Obtenir un plan sans ouvrir le service. Essayer sur une copie et refuser toute dérive. Appliquer et revenir par transaction, conserver les données tardives et comparer les historiques. Interrompre à plusieurs étapes, y compris juste après validation. Vérifier l’autre version et restaurer dans un environnement isolé. Refuser une suppression, une conversion irréversible ou un changement de visibilité sans chemin de conservation.
4. Conserver les relevés historiques. Chronométrer deux campagnes avec et sans index, la page profonde, le retour en service et les témoins SiAlors, Go, Python et JavaScript sur les mêmes entrées. Examiner chaque sortie hors chronomètre. Publier les écarts et les limites de la mesure.
5. Proposer au curseur des noms accessibles, des champs, des appels et des blocs réellement utilisables. Permettre un appel manuel et une fermeture sans modification. Ne jamais consulter de service distant, de contenu privé, d’autres onglets ou de corrigé. Préserver le clavier, les méthodes de saisie, le tactile, les accents, les deux thèmes, les exports et la version hors connexion.
6. Relire les parcours du site, les documents directs pour assistants, le journal et le pied de page. Vérifier l’archive et les projets. Déployer uniquement le manifeste statique et ses règles sur le Worker existant. Comparer les octets publics et la reconstruction anonyme de l’unique branche `main`. L’exploitation à grande échelle de la tâche 5 reste à part.

## Décisions après essais

### Temps, montants et options

Le moteur vérifie les limites du calendrier grégorien avant d’émettre une date. `temps.lireDate` et `temps.lireDuree` rendent des options plutôt qu’une valeur par défaut ambiguë. `temps.secondes`, `temps.ajouterJours` et `temps.joursEntre` rendent les conversions explicites. Les anciennes représentations de `temps.date` et `temps.jour` restent disponibles. La machine d’exécution et les contrats de service utilisent les mêmes domaines. Le terminal et le navigateur vérifient aussi le montant au millionième dans le JSON de [calendrier](../projets/programmes/calendrier/principal.sialors).

Sur un corps de modification partielle, une option absente garde cette information jusqu’à l’action. `fourni` devient faux. Une valeur explicitement nulle reste fournie mais `valide` vaut faux. Un zéro fourni est valide. Cette distinction ne peut pas être déduite d’un simple NULL après écriture. Le contrat accepte une clé facultative ou nulle. Les contraintes du métier, dont le refus d’un changement vide dans le projet de démonstration, restent dans le programme.

### Parcours des lignes

La règle du curseur est stricte, la période et le montant sont inclusifs. Le code UTF-8 complète le jour dans les deux sens de tri. L’index commence par le titulaire. La première série a montré un parcours SQLite de 1,071 puis 1,076 ms après 18 000 lignes. La borne de période est désormais resserrée au jour du curseur avant la comparaison du couple. Les mêmes 50 lignes sont rendues en 0,216 puis 0,218 ms. Le [pilote](mesures/dev.7-pilote) reste disponible. Un contrôle Python construit la page depuis les dates et les millionièmes de départ pour vérifier les empreintes dans les quatre séries.

Une jointure doit être décrite dans la déclaration de la table privée, pointer vers une autre clé privée et rendre une paire de structures connues. Les champs, les types, les droits et la relation sont vérifiés avant l’exécution. Le pilote lie les valeurs et impose le titulaire. Le service n’accepte aucune requête SQL libre. Une page n’immobilise aucune ligne pour l’appel suivant. Une écriture qui déplace un résultat peut modifier les pages futures.

### Migration et ressources de l’opérateur

Seul le [chemin explicite](../projets/services/echeances/README.md) crée un lot journalisé. L’ouverture ordinaire conserve la compatibilité des anciennes extensions scalaires. Un ajout temporel sur une table existante exige un plan. Après validation du lot, le service ne peut ouvrir qu’un schéma conforme. La voie réversible se limite à des extensions en fin de table avec des colonnes optionnelles. Le contenu est traité en flux pour les empreintes, mais une copie et la sauvegarde des colonnes nécessitent de l’espace supplémentaire. Il faut prévoir une période sans service. Une réorganisation destructive ou un second lot simultané est refusé.

Chaque création ou modification de ligne liée au lot, y compris une suppression, est journalisée avec sa requête dans la transaction du reçu. Une modification conserve l’état antérieur. Le compteur des mutations et le lien vers les réponses détectent un manque avant le retour. La consultation locale rend des pages de 50 mutations au plus. Le contrôle de la copie complète précède le retrait d’une colonne. La projection vers le schéma initial s’effectue sur les lignes actuelles. Un retour de schéma ne rejoue pas les paiements et n’annule aucun effet externe.

Une copie issue de `VACUUM INTO` peut être en mode DELETE. Les opérations hors service acceptent ce journal transactionnel avec synchronisation FULL. L’API SQLite exige WAL et FULL. Sur PostgreSQL, l’ouverture exige le verrou de session. Après une déconnexion, une nouvelle session peut attendre sa libération pendant 50 ms au maximum entre les tentatives. Une connexion perdue exige la réouverture du service. Les essais PostgreSQL 16.16 ont employé un socket Unix privé, sans réplication ni réseau distant.

Les contrôles portent sur les mutations passées par l’application. Les écritures manuelles hors service sont hors périmètre. L’accès direct à la base est un accès d’administration. Le résultat détaillé de `relire` et les copies privées demandent le même niveau de protection que les lignes originales. Une politique distincte doit couvrir le journal et les archives. Les règles d’expiration des avis continuent à s’appliquer. Il reste à éprouver la procédure avec un opérateur humain et une infrastructure indépendante.

### Autocomplétion

Le catalogue est extrait au moment de construire le site. L’analyse est locale et tolère une instruction incomplète. Une proposition vise une plage précise en unités UTF-16. L’éditeur n’applique l’insertion que si le texte et le curseur n’ont pas changé. Il peut suggérer des champs nommés, les paramètres de la fonction en cours, les membres accessibles d’un module et la signature d’un argument. Les blocs conservent l’indentation et leurs valeurs sont traversées avec Tab et Maj + Tab. Aucun accès automatique à d’autres documents, à des solutions masquées ou au réseau.

Les suggestions apparaissent dès la première lettre et après un point. Pour une lettre seule, les noms doivent commencer par la lettre saisie. Un appel peut faire apparaître la seule signature, sans capturer Entrée. Auto permet de conserver uniquement l’appel explicite. L’option est mémorisée sur cet appareil si le navigateur le permet. La liste ignore les chaînes et les commentaires, respecte la composition, s’adapte au clavier tactile et ne modifie ni les données CSV ni les réponses du moteur. Il s’agit d’une analyse de préfixe limitée, sans garantie complète d’inférence, de renommage ou de validité syntaxique. Le moteur reste nécessaire pour exécuter les tests.

### Apprendre et continuer sur son poste

L’entrée de l’[accueil](https://sialors.ayinamaerik.workers.dev/#comprendre) invite à essayer le langage. Sa galerie regroupe 24 fichiers source, deux entrées vérifiées par fichier, six familles et trois niveaux. Les calculs déterminent les illustrations de la page. Les services HTTP et UDP rendent leurs permissions, sans lancer de serveur. Un SVG proposé au téléchargement est créé par le site à partir des valeurs rendues. La galerie ne confère aucune capacité graphique ou système au programme. Les consignes et les résultats restent lisibles en texte. L’[historique éditorial](refonte-site.md) distingue les parcours actuels des précédents.

Les 42 exercices de programmation et les 24 leçons de règles conservent une progression locale. Les explications en texte suivent les sources du cours. Le terminal propose maintenant un projet de démarrage sans accès externe. Le modèle `devis` reste disponible explicitement. Sur Mac, le premier parcours de `Essayer SiAlors.command` propose six essais sans connexion. L’argument `--historique` conserve les démonstrations des autres éditions.

Dans les éditeurs, saisir une première lettre filtre les candidats par préfixe. La déduction s’appuie entre autres sur les types locaux, les champs d’une structure, la position dans un appel et les modules ouverts. Quand le protocole est déclaré, l’aide en tient compte sans ajouter de permission. Pour un bloc inséré, Tab peut reporter un nom dans les occurrences prévues par le modèle, sans réécrire d’autres identifiants du projet.

Le même éditeur et le moteur peuvent être réunis en un HTML local, `Editeur.html`. Charger un fichier ou sélectionner ensemble `principal.sialors` et ses modules ne fait partir aucune requête. Le navigateur conserve plusieurs brouillons le temps de l’ouverture. Vérifier et exécuter sont deux commandes distinctes. Une modification invalide le résultat affiché. L’exécution se fait dans un Worker que l’on peut arrêter. L’import est limité à huit modules, 32 Kio par fichier et 256 Kio au total. Seule une action explicite télécharge une copie du fichier actif. L’enregistrement automatique, un accès permanent au disque et une application native installable restent hors périmètre.

### Compatibilité mesurée

Pour chaque exécutable historique, `python3 -B scripts/compatibilite.py chemin/vers/sialors --galerie` compare d’abord les 123 réponses JSON sur les règles et les 161 lignes en simulation. Les 16 anciennes versions de 0.9.0 à 2.0.0-dev.6 gardent ces réponses. Une seconde vérification compare les fichiers de la galerie que les deux versions reconnaissent, sans ouvrir de service. Chaque refus attendu doit nommer la fonctionnalité manquante.

| Version de départ | Programmes communs sur 24 | Dépendances plus récentes |
| --- | ---: | --- |
| 0.9.0 | 15 | Module IA, quotient entier, conversion JSON, dates civiles typées |
| 1.0.0 et RC1 à RC7 | 17 | Quotient entier, conversion JSON, dates civiles typées |
| RC8 et dev.1 à dev.6 | 23 | Conversion en date civile pour `fevrier.sialors` |
| dev.7 | 24 | Aucune dans ce corpus |

Ces chiffres concernent les exemples de l’édition actuelle. L’acceptation d’un programme isolé ne garantit pas la lecture d’un schéma de base de données par une ancienne version. Le retour de schéma doit être terminé et vérifié avant la remise en service d’un ancien lecteur.
