# Architecture de SiAlors · 2.0.0-dev.9

[Périmètre des six chantiers](docs/architecture-2.0.md) · [Essai sur une application locale](projets/services/retours/README.md) · [Bilan](docs/bilan-2.0-dev.9.md)

## Deux modes de construction

La [dev.9](docs/architecture-2.0-dev.9.md) part des instructions typées après liaison. Le [générateur C](programme/cible_c.go) limite à la fois les types et les opérations. Il crée ses propres identifiants, encode les constantes et ajoute les routines de [calcul, comptage et restitution](programme/cible/socle.h). Dans le navigateur ou l’extension, le travail s’arrête au texte. Dans le terminal, la commande explicite de [construction native](cmd/sialors/cible_c.go) invoque le compilateur système dans un répertoire temporaire, sans option choisie par le projet. Le [contrat de la cible](docs/calcul-natif.md) précise les différences avec SIA2.

L’[installateur](cmd/installer/main.go) vérifie le manifeste fermé de l’édition puis relit chaque binaire lors de son installation. Un verrou local et un changement de lien par renommage isolent l’activation. Le [parcours d’essai](cmd/installer/essai.go) utilise une base jetable, une adresse de boucle locale et une copie distincte pour relire le reçu avec la version précédente. La signature locale ne protège pas contre le remplacement simultané de l’archive et de la clé de confiance.

## Du dépôt à la confirmation

La [dev.8](docs/architecture-2.0-dev.8.md) conserve les profils locaux. Le [service de la station](projets/services/relais/README.md) peut aussi partager une base PostgreSQL dédiée. La commande `administrer` travaille directement dans la base avec un rôle distinct. Les hôtes Atlas et Orion comparent l’empreinte du programme avant d’ouvrir leur écoute privée. Le [banc](banc/relais/README.md) démarre deux noyaux Linux et interrompt les liaisons.

| Étape | Décision et emplacement |
| --- | --- |
| Identité | [relais.go](services/relais.go) vérifie le profil, l’adresse et les certificats. [relais_droits.go](services/relais_droits.go) associe le compte à une révision dans la transaction. |
| Dépôt | [base.go](services/base.go) regroupe ligne métier, suivi, reçu et messages. La contrainte unique de la clé départage deux demandes simultanées. |
| Livraison | [relais_file.go](services/relais_file.go) réserve les messages par groupe. L’heure de la base, l’hôte et la génération protègent la fin du travail. Un départ est enregistré avant l’appel HTTPS. |
| Exploitation | [relais_suivi.go](services/relais_suivi.go) filtre les lectures par titulaire et rôle. L’exploitant mesure les blocages et rapproche les messages avec le destinataire. [Contrat](docs/mesures/relais-openapi.json). |

Une panne de la base empêche le dépôt. Une action extérieure déjà engagée peut aboutir après une révocation. L’application qui demande une autorisation métier doit enregistrer et vérifier sa révision. Les données privées et les clés du banc restent hors des publications.

## Du calendrier au retour arrière

La [dev.7](docs/architecture-2.0-dev.7.md) propage les jours civils et les secondes entières entre la règle, le programme, le contrat JSON et les deux pilotes. `moteur/temporel.go` centralise la lecture et les conversions. `programme/contrat_types.go` distingue la présence d’une clé PATCH d’une option contenant une valeur. `services/requetes.go` applique le titulaire, la paire date et code et les contrôles des relations déclarées. Seul un service autorisé ouvre la base.

Le [projet de retours](projets/services/echeances/README.md) illustre la transition. `services/plan.go` inventorie les tables existantes sans mettre en marche le service ni expirer les avis. `services/migration.go` réessaie les changements sur des tables temporaires, valide le lot et enregistre les mutations ultérieures dans la même transaction que la réponse. Un retour conserve les lignes récentes et une copie complète des champs enlevés. Les anciennes applications utilisent de nouveau leurs colonnes d’origine.

Sur le site, `site/vocabulaire.mjs` prépare les signatures des outils intégrés à partir des sources. `site/src/suggestions.mjs` tient compte du bloc, du type et des autres fichiers ouverts. `site/src/completion.mjs` gère le curseur et la liste. Cette aide locale ne charge aucun modèle. La validation du projet reste à la charge du compilateur.

## Des relevés au visa

La [dev.6](docs/architecture-2.0-dev.6.md) sépare trois opérations. `intelligence.Surveiller` produit un diagnostic sur les blocs terminés. `intelligence.Confronter` vérifie deux avis datés sous une politique explicite. `conduite.Pilote.Superviser` fait respecter le contrôle avant l’outil, garde les versions dans un registre privé et exige un visa distinct avant la reprise. La décision de relire reste mesurable indépendamment du calcul.

- [Programme de prévision](projets/intelligence/retours/principal.sialors) et [règle de relecture](projets/controles/vigilance.sialors). Une prévision ne change jamais le planning.
- [Avis datés](projets/intelligence/validation/principal.sialors) et [workflows locaux](projets/intelligence/reclamation/README.md). La consultation du reçu ne rejoue pas l’outil. L’avis seul ne confère aucun droit.
- L’atelier appelle les mêmes primitives dans un Worker WebAssembly isolé. Les données fictives et le registre restent en mémoire. Le profil de démonstration peut avancer son horloge de cinq minutes. Les hôtes natifs consultent leur propre horloge.

## De la décision au reçu

La [dev.5](docs/architecture-2.0-dev.5.md) sépare les rôles du calcul, de la conservation et de la lecture. `moteur` compare les décisions d’un lot préparé sans capacité. `programme` transmet les faits nécessaires et l’image de la règle uniquement sur l’appel explicite à `consigner` d’une action protégée. Le service enregistre dans la même transaction le dossier et son reçu.

`historique` relie en mémoire les instructions SIA2 archivées. Il ne reçoit ni connexion SQL, ni fonction d’effet, ni accord. La simulation exige la concordance du recalcul avec l’original. Le titulaire et l’échéance sont vérifiés avant toute analyse. Les clients [Go, Python et JavaScript](exemples/avis/README.md) consomment le rapport sans accès direct au stockage. Les témoins du [banc](banc/avis) implémentent les règles séparément.

## Du projet au contrat

La [dev.4](docs/architecture-2.0-dev.4.md) garde deux lecteurs distincts et partage les règles de liaison. Le service de langage associe les textes ouverts par dossier. Seul le pilote natif peut résoudre un fichier sur disque. Les diagnostics de la source portent un nom logique, une ligne et une colonne. Le service de langage adapte la colonne aux unités UTF-16.

`programme/composition_generique.go` déduit les signatures des fonctions reçues. `programme/contrat_types.go` et `programme/json_type.go` décrivent les mêmes unités et variantes que `services/http.go`. Les réponses historiques et les nouveaux contrats ont des schémas distincts. `programme/cles_texte.go` reconnaît des projections pures sur des listes de fiches. Le contrôleur vérifie aussi le corps de la boucle, dont le rejet des doublons.

## De la signature à l’exécution

La [dev.3](docs/architecture-2.0-dev.3.md) sépare les unités et les variantes dans `programme/variantes.go`. Un constructeur est vérifié avant d’être lié à une instruction. Le plan de `programme/choix_entiers.go` peut suivre un entier à travers les enveloppes, les branches et les retours de fonctions pures. Toute opération non reconnue garde son interprétation générale.

`programme/repartition.go` vérifie la totalité des instructions d’un regroupement, y compris les fonctions de bibliothèque. Pour 256 à 16 384 lignes admissibles et 2 à 64 groupes, la machine peut stocker la position des données au lieu de reconstruire les fiches. Le total par groupe est borné par la limite de lignes et le diviseur maximal de 1 000 000 000. Les numéros au-delà de 100 000 utilisent un index distinct qui compare la clé complète à chaque sonde. L’index temporaire est effacé avant réutilisation. Les erreurs déclenchent le chemin général avant publication. Les tests vérifient l’identité des sorties, des diagnostics, des lectures et des coûts logiques.

Le [contrat de la dev.2](docs/types-2.0-dev.2.md) couvre les fonctions et les structures paramétrées. `programme/types_parametres.go` résout les lettres et les clés, déduit la signature d’un appel et matérialise les champs d’une structure au besoin. `programme/standard/series.sialors` exprime les parcours de collection dans le langage. Les clients des API ne voient que les champs concrets. Le schéma OpenAPI attribue à chaque spécialisation un identifiant de composant utilisable comme référence.

`programme/classes.go` regroupe les chemins entiers pour préparer une table bornée. `programme/transformation.go` reconnaît un parcours pur d’entiers, directement consommé par une boucle d’affichage. Ce plan utilise le contrôle de droits existant. Une valeur hors limites de la voie rapide ou une instruction imprévue redonne la main à la voie générale. Les tests comparent l’intégralité des sorties, les opérations, la mémoire logique et les diagnostics.

## La règle dans une application

Les deux entrées d’analyse contrôlent les noms de champs. Les expressions sont évaluées dans l’ordre du texte. Seule la liste de registres à assembler est réordonnée. Les noms voyagent dans le cadre SIA2 de l’appel de structure. La génération native de la grammaire se fait en deux passes, la seconde calcule les profils avec les instructions de la première.

Le module local de règle passe par `programme/traduire.go` puis `programme/image.go`. Le lecteur historique compile la règle séparément et utilise les instructions SIA2 pour son identifiant commun. `programme/regles.go` résout une fois la correspondance des champs, `moteur/liaison.go` contrôle les valeurs au moment de l’appel. Aucune permission n’est héritée. La structure de décision est une information manipulable, jamais un justificatif d’identité ou une autorisation de paiement.

Les montants voyagent en décimaux JSON exacts et en millionièmes signés dans la base. `programme/contrat.go` contrôle la conversion avant l’appel. `services/http.go` distribue les paramètres d’adresse, de requête et de corps, `services/base.go` sépare les reçus par titulaire, cible et méthode, en conservant les anciennes clés POST. `intelligence/tendance.go` n’a aucun accès à ces ressources.

## Suivre un dossier

Le code source est un document UTF-8. Un programme produit des valeurs et peut demander des accès. Une règle produit une décision sans déclencher l’action externe. Un service ajoute les moyens de recevoir une requête, d’écrire et de répondre.

```mermaid
flowchart TD
  A["Fichiers .sialors et modules"] --> B["siac · compilateur en SiAlors"]
  A --> C["sialors · lecteur Go"]
  B --> D["SIA2 · instructions et cadres"]
  D --> J["Liaison et vérifications"]
  C --> K["Analyse et vérifications"]
  J --> M["moteur · règles et workflows"]
  K --> M
  J --> P["programme · registres et calculs"]
  K --> P
  M --> T["Décision, exemple, trace ou bilan CSV"]
  P --> L["Valeurs, tests et sorties"]
  P --> H["Hôte · capacités déclarées et accordées"]
  H --> S["services · réseau et transactions"]
  H --> F["Fichiers et arguments"]
  S --> DB["SQLite ou PostgreSQL"]
  W["Atelier · Worker WebAssembly"] --> B
  W --> I["Simulations sans accès hôte"]
```

Les flèches représentent le parcours logique. La machine distribuée provient d’une compilation Go. Le binaire `siac` peut reconstruire le compilateur sans installer Go sur le poste. Une compilation complète en mémoire s’achève après la liaison, le contrôle des types, le calcul des coûts et des droits. Construire une application ajoute le démarrage, l’emballage et sur Mac la signature locale.

## Où intervenir

| Si je change… | Sources à lire ensemble | Preuve attendue |
|---|---|---|
| L’alphabet ou une expression | `compilateur/independant.sialors`, `moteur/lecture.go`, `programme/expressions.go`, `programme/image_pile.go` | Deux compilateurs, refus identiques sur les erreurs critiques, réamorçage |
| Une instruction SIA2 | `programme/image.go`, `image_pile.go`, `image_service.go`, `moteur/image.go` | Images tronquées, dépassements et modules privés refusés |
| Le code généré | `programme/generation_test.go`, `compositions_test.go` et `natif.go` | `make traduction-native`, régénération identique, traduction interprétée de secours |
| Une règle et sa trace | `moteur/compiler.go`, `analyse.go`, `politique.go`, `trace.go` | Même décision, ligne, empreinte, capacité et coût |
| Le calcul par lots | `moteur/lot.go`, `colonnes.go`, `parallele.go`, `scalaire.go`, `fusions.go` | Séries ordonnées, doublons entre tranches et diagnostic tardif |
| Les boucles de programme | `programme/machine.go`, `domaine.go`, `projections.go`, `zones.go` | Rapport complet contre la voie générale, sortie, mémoire logique, budget et erreurs |
| Une primitive pure | `programme/bibliotheque.go`, `outils.go`, `operations.go` | Signature typée dans les deux lecteurs et test sur machine native et WebAssembly |
| Une structure JSON | `programme/json_type.go`, `effets.go`, `services/http.go` | Limites, inconnus, doublons, exactitude et contrat OpenAPI |
| Un droit | `programme/effets.go`, `parametres.go`, `cmd/sialors`, `services/reseau.go` | Vérification statique puis accord de l’hôte, simulation sans accès |
| Le stockage | `services/base.go`, `file.go`, `lot_local.go` | Transactions, conflits, reprise, manque de place et lecture après fermeture |
| Le classement et les prévisions | `classement`, `intelligence`, `moteur/ia.go`, `prudence.go` | Contradictions, relecture, jeux séparés et qualité hors chronomètre |
| L’approbation | `conduite`, `hote` et `passerelle` | Refus si l’identité, l’action, les données, le délai ou les droits ont changé |
| Un exercice | `site/src/bases.mjs`, `premiers.mjs`, `cmd/navigateur` | `node tests/bases.mjs` dans `site`, clavier, mobile, résultats et réinitialisation |
| Une publication | `scripts`, `banc`, `site/build.mjs`, `site/manifeste.mjs` | [Protocole](docs/editions.md), distribution extraite à neuf, comparaison des octets servis |

Les noms courts d’une même cellule désignent des fichiers du premier répertoire de la cellule. Les deux lecteurs partagent des vérifications et la machine. Un succès des deux ne démontre donc pas à lui seul l’exactitude d’un programme. Ajouter un résultat attendu indépendant et des tests négatifs.

## Frontières de confiance

1. **Instructions.** Les instructions chargées depuis un fichier ou du JSON sont des entrées externes. Les plans courts générés localement conservent une preuve interne liée à la chaîne immuable exacte. Aucun champ de sérialisation ne la transporte. Toute modification repasse par le décodeur général ou le lecteur de cadres indépendants. Les coûts logiques du compilateur restent ceux de l’image SiAlors vérifiée.
2. **Données.** Un nom de type JSON doit être un littéral résolu et autorisé. Les valeurs HTTP sont encodées séparément du nom d’hôte, du chemin et des noms de paramètres. Ni les noms de champs reçus ni les messages des services ne deviennent des instructions. Le programme sélectionne explicitement les données à exposer.
3. **Effets.** Les fonctions pures ne peuvent pas ouvrir un fichier ou une connexion. La commande `permissions` affiche le besoin avant exécution. Le terminal vérifie les accords à chaque lancement. Le navigateur ne fournit aucun accès réel au système. L’hôte reste responsable de ses identités, secrets, chemins, sauvegardes et mises à jour.
4. **Écriture.** Pour une tâche locale éligible, le résultat est calculé sans effet externe. La transaction vérifie la capacité, insère ou contrôle un doublon et valide avant le reçu. Une perte de connexion peut masquer un succès. Rejouer à clé et corps identiques. Une autre demande sous la même clé crée un conflit. Les files avec ordre, appel distant ou incident suivent le circuit complet. Un destinataire externe doit lui-même gérer les doublons.
5. **Déploiement.** Le site public sert des fichiers statiques et un moteur WebAssembly. Aucun binaire privé de distribution, secret, journal client ou donnée d’entraînement non publique n’est inclus.

## Se repérer dans les preuves

Voir [la grammaire du premier parcours](docs/grammaire-2.0.0-dev.9.ebnf), [la référence](docs/langage.md), [les arbitrages](docs/decisions-rapports-rc8.md), [la conception de la RC8](docs/architecture-1.0.1-rc.8.md) et [la qualification](docs/qualification.md). Le passage à une syntaxe ou un format incompatible demande une proposition qui décrit le problème, la migration, les refus, le coût et les tests de parité.
