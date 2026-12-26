# 2.0.0-dev.5 · Expliquer ce que change une nouvelle règle

## Décision du 26 décembre 2026, avant modification

La dev.5 relie la décision conservée à la règle proposée, sans changer la règle en production. La [dev.4](publication-site-2.0-dev.4.md) est le point de départ, y compris les fichiers de la refonte. Son paquet privé vérifié et son [bilan](bilan-2.0-dev.4.md) servent de référence. La comparaison des avis de l’IA du troisième chantier reste en attente.

### Besoin, limites et démonstration

- Ouvrir un retour fictif de 100 € au trentième jour. Le reçu mentionne la revue simplifiée et la ligne 6. La simulation déplace ce dossier vers la vérification en ligne 5 avec le seuil inclusif. À 100,01 € et à J31, l’action reste la même. Aucun paiement.
- Dans la dev.4, le reçu de retour garde une empreinte des instructions. Les entrées du projet sont typées, mais le reçu seul ne restitue pas les instructions anciennes. Le journal de trace omet volontairement les faits. Le rapport CSV affiche 200 changements, son export étendu omet les décisions inchangées. Conserver ces interfaces.
- Réutiliser la préparation des lots et les zones de calcul bornées. La dev.4 traite plus vite les regroupements optimisés mais le coût du rapport, les petits fichiers et les délais SQLite exigent des mesures distinctes. Séparer vérification du résultat, calcul, rédaction du rapport et temps d’explication par une personne. Ne jamais présenter une durée automatisée comme une observation humaine.

### Contrat de la livraison

1. Conserver, sur demande explicite d’une action protégée, le reçu et la preuve dans la transaction de l’application. Lier le dossier, le moteur, les types, les instructions et modules, les seuls faits nécessaires, la branche, la ligne et le motif. Distinguer l’accès au reçu de l’analyse. Borner la durée et rendre tout manque explicite.
2. Relire un reçu, recalculer l’original puis essayer une règle candidate dans une machine sans autorisations. Les différences d’action, de motif, de branche et de ligne doivent rester identifiables, même lorsqu’elles coïncident. Une simulation ne peut modifier les tables, les files ou les accords.
3. Fournir un terminal en lecture seule, un rapport, des exemples Go, Python et JavaScript et une deuxième activité sur les demandes de support. Vérifier les accords distincts des achats, la révocation, la reprise et le refus d’une preuve altérée. Confronter 20 000 avis sur 10 000 dossiers à une attente indépendante et couvrir les petites séries.
4. Relier Formation, les ateliers, la recherche, Comparer, le guide, les documents des assistants, les références, la feuille de route et le journal. Garder les trois entrées, le S de l’accueil, les deux thèmes, les activités et leurs identifiants. Tester le clavier, le mouvement réduit, l’erreur, l’export, le hors-ligne et le domaine publié.
5. Ne diffuser que les fichiers publics synthétiques. Garder les données, journaux, jetons, références protégées et exécutables natifs sur le poste. Reproduire les preuves de qualification et le bilan avant de passer la main.

## Choix retenus

### Deux types de comparaison

`LotPrepare.Rapprocher` compare des règles scalaires sur un fichier préparé. Il réordonne les champs par nom lorsqu’il le faut et refuse une conversion implicite de domaine ou de choix. Les évaluations ne gardent aucune capacité de la vue fournie. Le budget s’applique aux deux politiques. L’API conserve l’ordre et la totalité des avis. `Comparer` garde son résumé historique, pour que les clients existants continuent de fonctionner. La catégorie principale retient le premier écart parmi action, motif, branche et ligne. Les quatre indicateurs restent aussi disponibles.

Un fichier comparé ne prouve pas que les décisions ont déjà été rendues en service. Pour cette seconde question, l’application doit avoir consigné les avis à l’origine. Les reçus antérieurs sans faits ou sans instructions ne deviennent pas rejouables par déduction.

### Décision pure et écriture explicite

L’effet `consigner` est réservé aux actions d’écriture protégées. La fonction métier construit une structure typée pour la règle. La machine transmet la référence, le résultat, le programme lié, l’image SIA2 et les seules entrées déclarées. Les dépendances transitives du module sont liées à l’image de la règle. La règle ne reçoit aucune connexion et n’écrit jamais elle-même. Le compilateur autonome utilise le lecteur SiAlors. Le terminal historique fournit explicitement sa fonction de lecture. Le contrôle des symboles vérifie que cette dernière ne se retrouve pas dans la machine SIA2.

Dans la base, `sa_avis` distingue service, titulaire, nom de règle et référence. `sa_politiques` partage les instructions identiques au sein d’un service. Une collision de référence, une autre image sous la même empreinte ou un échec de l’action annule la transaction. Le reçu décrit la provenance. Le service ne renvoie ni base, ni image, ni faits bruts, ni accord. Les empreintes détectent les incohérences de conservation dans un stockage de confiance. Elles ne chiffrent pas les données. L’hôte protège le stockage et les sauvegardes.

Le délai par défaut couvre 90 jours en UTC, avec refus dès l’échéance et purge à l’ouverture ou à la nouvelle consignation. La durée s’applique aux preuves et aux instructions sans référence. Elle n’efface pas les pièces de l’application, les archives de sauvegarde ou les résultats d’idempotence. Le rôle d’analyse permet d’inférer des valeurs par essais successifs. Il doit rester réservé aux comptes habilités à connaître les faits du titulaire fixé par l’hôte.

### Lecture sans effet

Les quatre [routes](mesures/retours-openapi.json) ne disposent pas de fonction d’effet. La relecture vérifie l’existence du reçu, le titulaire et la validité sans exécuter la règle. L’analyse vérifie également les instructions, les faits, le moteur et la concordance du recalcul. Un manque, une divergence ou une incompatibilité de schéma empêche de conclure. Un remplacement des fichiers du projet ne réécrit pas le passé. Le lecteur en mémoire est borné à une requête. Les pages n’ont pas d’instantané commun en présence d’écritures concurrentes.

Le terminal refuse les origines hors boucle locale, les redirections, les paramètres inattendus, les résultats incohérents et les pages en double au sein d’une réponse. Un rapport utile mais incomplet se distingue d’un refus d’accès. Le service publie les schémas OpenAPI pour les retours et les achats. Les clients ne prennent aucune décision à la place de l’hôte.

### Limites vérifiées

- Les [retours](../projets/services/retours/README.md) sont enregistrés avec leur garantie d’origine. Les [achats](../projets/services/achats/README.md) lient l’empreinte d’engagement à leur règle d’approbation. La simulation peut changer un motif sans changer l’action. Les accords antérieurs ne permettent pas d’engager le dossier après changement de règle, de droit ou de révision.
- Les tests couvrent la transaction annulée, la reprise, l’historique relu sans source après redémarrage, le cloisonnement par titulaire, la disparition des faits, l’altération d’une pièce, l’échéance et la révocation. Les 100 pages de la campagne SQLite ont le même résultat que l’attente indépendante sur le fichier initial. Le service PostgreSQL est contrôlé sur une base jetable distincte.
- Les trois activités web utilisent une archive fictive en mémoire. Aucun rôle ni jeton de service dans le site. La règle proposée peut également être modifiée sur place. Quand on passe le seuil inclusif à 101 €, seuls R2 et R5 changent. L’éditeur écarte la simulation précédente à la première frappe et permet une correction sans perdre le reçu. L’exercice facultatif mesure localement la durée d’explication. Aucun temps humain n’a été communiqué pour cette édition.
- Les exports de mesures, l’accès des assistants et les vérifications sont détaillés dans le [bilan](bilan-2.0-dev.5.md), la [publication du site](publication-site-2.0-dev.5.md) et le [protocole de comparaison](../banc/README.md). Les résultats synthétiques ne garantissent pas les délais d’une installation réelle.
