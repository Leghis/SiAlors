# SiAlors 2.0 · Six chantiers validés

**Décision du 22 décembre 2026.** Développement sur `developpement/2.0` à partir de la [RC8](qualification.md) (`18730c8`). Les six chantiers définissent le périmètre de la 2.0. L'étape `2.0.0-dev.1` est un premier ensemble vérifiable, sans promotion en production. Aucune donnée existante ne doit être migrée en place pour l’essai.

## Le fil conducteur

Un employé vérifie une demande de remboursement fictive. Le formulaire transmet un montant et une référence. Une règle décide du circuit de revue. L’application conserve le résultat et la ligne qui l’explique. Le client peut récupérer le dossier après une coupure. Une prévision locale sert au suivi de la charge. Aucun appel à un prestataire de paiement. Un avis du modèle ne délivre aucun droit.

| Chantier approuvé | Premier incrément à éprouver | Critère de sortie du chantier complet |
|---|---|---|
| 1 · Langage généraliste | Champs nommés, diagnostics, compatibilité des constructions positionnelles. Garder l’ordre d’évaluation écrit et contrôler les champs à la liaison. | Noyau de types et collections spécifié. Fonctions et génériques composables. Mêmes exemples valides et invalides sur les deux lecteurs, le navigateur et l’éditeur. |
| 2 · Applications métier | Import direct d’une règle en module local, entrées typées, décision avec ligne et empreinte. L’action et son journal sont atomiques. | Rejouer une décision après changement de politique et révocation d’un rôle. Conserver ses motifs, tester la reprise et les accords distincts avec des équipes pilotes. |
| 3 · Données | Décimaux exacts, recherches typées et pages ordonnées par clé. Contrôler la migration additive puis la restauration sur copie. | Types temporels et optionnels, requêtes combinées, jointures encadrées, diagnostics et migrations réversibles sur SQLite et PostgreSQL. |
| 4 · Infrastructure | Routes paramétrées et méthodes transactionnelles explicites, clé de reprise, contrat et isolation du propriétaire. | Valider aussi les files distribuées, la concurrence et les communications chiffrées entre plusieurs hôtes, les pannes de partition et l’observabilité. |
| 5 · Intelligence native | Prévision locale robuste avec données chronologiques inédites, comparaison au dernier point et abstention. Une règle peut suspendre un traitement. | Mesurer classification, prévision, désaccord, erreurs, abstentions et coût sur corpus inédits et réels autorisés. Valider les agents supervisés et les cas contradictoires. |
| 6 · Autonomie et expérience développeur | Faire évoluer la grammaire en SiAlors, reconstruire le compilateur, livrer une application autonome sans sources au lancement et un atelier guidé. | Génération native indépendante du socle Go, outils de diagnostic et d’édition, distribution vérifiée sur plusieurs plateformes, formation observée avec de vrais apprenants. |

## Décisions d’architecture avant implémentation

- Commencer par le contrat commun des types. Dans SIA2, les noms de champs font partie du cadre de construction. Les arguments sont calculés une seule fois, dans l’ordre de lecture. La liaison établit la permutation des registres et rejette doublon, manque, mélange et type incorrect. Le chemin positionnel historique reste utilisable.
- Un fichier d’application importe un module de règle via `utiliser`. Le chargeur local et le verrou de dépendances existants limitent les lectures. La règle est liée avant la première transaction. Un appel ne peut pas obtenir une permission supplémentaire. Aucun code texte fourni à l’exécution. Les valeurs restent privées, le résultat est typé et sa provenance vérifiable.
- Les décimaux ont six chiffres fractionnaires au maximum. Éviter tout passage par un flottant. Ne changer ni les anciens types persistants ni leurs interprétations. Trier les pages sur la clé unique, borner la taille, filtrer par titulaire avant toute sélection.
- Ne reconnaître que des formes de route non ambiguës. Un paramètre vient d’un emplacement unique. Séparer les clés par méthode et emplacement et préserver les anciennes clés POST. Vérifier l’identité avant le rejeu. Aucune transaction en lecture ne peut écrire. Les écoutes restent locales.
- Les modèles sont embarqués et les calculs bornés. Conserver des témoins simples. Distinguer l’erreur de prévision, la vitesse et la décision métier.
- Conserver les chiffres de la RC8 sous leur numéro d’origine. Mesurer des scénarios nouveaux sur les quatre langages. Vérifier le premier lot et les délais élevés. Les régressions à un et deux processeurs et l’instabilité du stockage de la RC8 restent des sujets de qualification.

## Conditions de diffusion

Exemples positifs et négatifs, compilation et lecture d’images altérées, limites d’exécution, rejeu et refus, tests sur les deux chaînes, détection de courses, reconstruction sur trois générations et contrôle d’une extraction neuve. Documenter les résultats séparément de la feuille de route. Conserver le site public et la distribution RC8 tant que l’aperçu local n’est pas qualifié pour remplacer la version de référence.

Voir aussi [les trois analyses](decisions-rapports-rc8.md), [les dépendances](../ARCHITECTURE.md) et [le protocole d’édition](editions.md).
