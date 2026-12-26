# 2.0.0-dev.6 · Réduire les erreurs que l’IA laisse passer

## Avant modification, le 26 décembre 2026

La tâche 3 de la [feuille de route](feuille-de-route.md) porte sur les avis des modèles locaux et leur utilisation par un agent. Point de départ vérifié, branche `main` à `b1a0d48`, distribution de la [dev.5](bilan-2.0-dev.5.md) et moteur de la dev.3 reconstruit séparément. L’expérience d’entraînement parallèle reste indépendante. Les migrations de données du chantier 4 sont en dehors de ce périmètre.

### Démonstration attendue

La boutique reçoit d’habitude une centaine de demandes de retour par jour. À 200, il faut savoir si le comptage est correct. Un seul relevé n’indique pas si la charge va durer. Afficher le dernier point, la médiane, la prévision retenue, les indices de changement et ce qui doit être vérifié avant une décision. Faire ensuite varier le message, le second avis, sa date et les droits. Une réclamation qui mêle livraison et facture doit s’arrêter avant le calcul de l’outil typé.

### Diagnostic et limites du départ

Les [3 000 séries de la dev.3](mesures/dev.3/previsions-v2.json) et celles de la dev.5 donnent les mêmes résultats. Sur 500 ruptures, 423 réclament une relecture. Parmi les 77 autres, l’erreur absolue moyenne atteint 93,065 unités au lieu de 2,169 avec le dernier point. Le changement n’a qu’un ou deux points dans 76 cas. Les cycles ont déjà une erreur de 0,820, les pointes isolées 34,924 avec 255 relectures. Les 679 alertes sur 3 000 séries constituent un autre repère. Le délai sur les fichiers de retards et les rafales SQLite reste à surveiller.

Le score de classement est une marge. Les exclusions, les mots propres à deux sujets incompatibles, le refus métier et une relecture déjà demandée ont priorité. Le [contrôle linguistique historique](classement.md) ne mesure pas la capacité à rejeter une question étrangère au service. Les [agents](workflows.md) appellent des fonctions locales pures, avec vérification de type. Le droit de proposer une action et sa mise en œuvre par l’hôte sont distincts. Un avis ne vaut jamais autorisation.

### Contrat de qualification

1. Préserver les 9 à 23 périodes de 1 à 90 observations, la limite de 4 096 valeurs entre 0 et un milliard, la séparation chronologique de l’ajustement et des témoins. Détecter tôt une variation atypique, comparer au dernier point et à la médiane, signaler la première observation douteuse et exiger des indices cohérents pour changer de niveau. Conserver la prudence en cas de recul insuffisant.
2. Rejouer les six profils historiques avec les deux lecteurs. Figer ensuite algorithme, réglages et protocole avant de tirer une nouvelle graine. Objectif sur le lot inédit de ruptures, réduire d’au moins 50 % l’erreur moyenne sans alerte à taux de relecture au plus égal à celui de la dev.3 sur ce même lot. Vérifier aussi le taux global. Publier effectifs, erreurs sur toutes les cibles et sur celles sans alerte, cas communs, premier et deuxième relevés, cycles et fausses alertes. Le futur reste absent des entrées. Un échec doit rester visible.
3. Conserver le classifieur intégré et ses limites. Compléter les contrôles historiques avec des phrases fictives réservées au test, dont des demandes hors sujet, rares ou ambiguës. Séparer erreurs de destination, erreurs graves, relectures, temps et charge humaine par classe. Comparer les politiques sur les mêmes messages et tracer les contre-exemples.
4. Conserver la révision des faits, les versions des avis, du moteur et de la politique. Vérifier la concordance, l’expiration, les droits courants et la révocation avant l’outil et avant de rendre la proposition. Tester l’absence d’effet, la concurrence et la non-réutilisation. Ne publier ni demande privée, ni identifiant de personne, ni jeton. Conserver l’autonomie du moteur et de WebAssembly.
5. Séparer temps de calcul, décision de confier à une personne et temps humain. Comparer SiAlors, Go, Python et JavaScript avec les mêmes entrées, dossiers inchangés compris, hors des chronomètres. Garder les relevés antérieurs, les deux campagnes de contrôle et les régressions. La charge humaine se compte en dossiers. Un temps simulé ne constitue pas une mesure humaine.
6. Conserver l’accueil, les trois liens de navigation, les identifiants du cours et le grand S. Relier l’exercice à l’IA, aux agents, aux avis, à la sécurité, au comparateur et au journal. Fournir les textes des assistants sur le site et GitHub. Vérifier la version, les liens anciens, les erreurs, le clavier, les deux thèmes, les mouvements réduits et les archives. Déployer uniquement le manifeste du site et ses règles sur le Worker existant. Vérifier les octets, le journal et l’atelier publics, puis la seule branche publique `main` et le démarrage depuis un clone anonyme.

### Réglages retenus avant le tirage de contrôle

Les essais de développement ont utilisé uniquement les séries déjà publiées. Le premier réglage détectait des ruptures après deux points mais laissait cinq écarts importants derrière un cycle et confondait certains pics répétés avec un niveau provisoire. Le second contrôle la même phase du cycle précédent et recherche des pointes antérieures du même côté. Les seuils et les entrées sont figés dans [le protocole](../banc/vigilance/protocole.py).

- Comparer un groupe de 1 à 8 valeurs à la médiane des 9 à 12 observations précédentes. Rayon de départ au moins égal à quatre, au dixième de la médiane et à six fois l’écart absolu médian. L’étendue du groupe ne dépasse ni le critère de cohérence choisi, maximum de six et d’un huitième de sa valeur minimale, ni les plafonds du moteur.
- Le premier écart demande une vérification, sans prolonger automatiquement une pointe. Deux puis trois observations demandent confirmation. À partir de quatre observations cohérentes, prendre la moyenne arrondie du nouveau niveau. Préserver la relecture des séries trop courtes et des très petits volumes à grands écarts. Garder la plus grande erreur historique dans la fourchette même quand le niveau a changé.
- Le lot inédit reprend 1 000 séries par profil. Le générateur tire la graine une seule fois après fixation des paramètres. Le cas supplémentaire oppose 1 000 paires de préfixes identiques, avec doublement durable ou pointe d’une journée. Une alerte sur la pointe compte comme fausse alerte de rupture. Les deux cibles possibles sont publiées. L’indicateur principal ne dépend pas de ces paires.
- Les deux agents de la [réclamation](../projets/intelligence/reclamation/) utilisent les mêmes neuf phrases, dont une pour la classe rare. Le modèle enrichi et le classique ont un seuil de 60. Trois paires incompatibles et quatre expressions exclues restent bloquantes. Une erreur grave correspond à une orientation sur une demande qui devait être suspendue, ou à une erreur impliquant la classe rare. Aucune phrase du contrôle ne sera utilisée pour modifier les réglages. Une concordance ne constitue pas un visa.

Le site et le bilan doivent donner l’erreur sur l’ensemble, sur les cas non signalés de chaque édition et sur ceux que la dev.3 laissait passer. L’écart entre ces populations fait partie du résultat.

### Contrôle complémentaire du tri

Le premier lot de 100 demandes contient 24 livraisons, 20 factures, 8 incidents rares et quatre groupes de 12 demandes à suspendre. Le modèle enrichi seul laisse passer trois questions hors sujet. La concordance de deux modèles les arrête, avec 94 relectures. L’expression « cours de batterie » montre pourquoi un mot unique ne suffit pas à connaître l’intention.

Pour l’essai complémentaire, conserver le modèle enrichi, le seuil de 60 et les mêmes exclusions et incompatibilités. Le [second modèle équilibré](../projets/intelligence/reclamation/equilibre.sialors) compte quatre exemples et douze occurrences par classe. Un mot isolé employé une seule fois dans une catégorie obtient une marge classique insuffisante. Le lot déjà lu donne 81 relectures et devient un jeu de développement pour cette variante. Évaluer les deux configurations sur 100 autres demandes de même répartition, sans modification après lecture. Signaler les erreurs graves et comparer le nombre de relectures. Le visa reste obligatoire dans les deux configurations.

## Après vérification

### Du point isolé au planning

La voie historique `ia.tendance` garde sa signature. Le nouveau type `ia.Diagnostic` de `ia.surveiller` apporte aussi le dernier point, la médiane, la suite observée, la version de politique et la cause de la relecture. Le [programme des retours](../projets/intelligence/retours/principal.sialors) et la [règle de vigilance](../projets/controles/vigilance.sialors) permettent de modifier le calcul et la décision séparément. L’atelier vérifie l’accord de la règle et du diagnostic. Le test aléatoire du moteur conserve notamment le cas d’un volume impair. Le pire écart récent reste visible dans la fourchette après un changement de niveau.

Sur les 1 000 ruptures du [lot réservé](mesures/vigilance-v2.json), le taux de relecture passe de 86,1 à 44,3 %. L’erreur moyenne des ruptures sans alerte passe de 79,799 à 1,811. Une seule rupture appartient aux deux groupes sans alerte. Sur les 139 dossiers qui passaient auparavant, l’erreur baisse de 41,2 % et 138 sont maintenant signalés. La baisse de 97,73 % est celle des deux groupes propres à chaque version. Elle ne décrit pas l’amélioration d’une prévision individuelle. Toutes ruptures confondues, le dernier point demeure meilleur. Une première rupture est particulièrement mal estimée et doit être relue.

Sur les 6 000 nouvelles séries, les alertes passent de 1 307 à 890. Une pointe isolée supplémentaire demande une vérification et l’erreur moyenne des cycles reste à 0,910. Les 1 000 paires supplémentaires montrent le coût du premier doute. Si le même historique précède deux futurs différents, la relecture demandée sur la rupture est aussi demandée sur la pointe qui disparaît.

### Jusqu’où laisser avancer l’agent ?

Les deux avis proviennent d’implémentations locales qui partagent des exemples. Un accord ne constitue pas deux confirmations indépendantes. Le [second réglage](../projets/intelligence/reclamation/equilibre.sialors) n’avait pas commis d’erreur grave sur le premier lot. Les trois erreurs graves C062, C067 et C074 du second lot justifient de conserver le réglage prudent dans la démonstration. Ses six destinations recevables sur cent coïncident avec celles du classifieur classique seul. Les 94 relectures et les six visas éventuels doivent apparaître dans le budget humain. Aucun temps humain n’a été relevé.

La [fonction typée de confrontation](../projets/intelligence/validation/principal.sialors) vérifie l’avis, sa référence, les versions et la date. Le [pilote](../conduite/supervision.go) exécute séparément la politique de l’hôte. Il retire les capacités pour la première lecture et suspend la délégation avant ses arguments. Un accord valide ne confère aucune permission. Le reçu inclut la date, les deux versions, le seuil et la politique. Le registre lie en plus la révision, les données, l’auteur et les sources. Le relecteur doit être distinct, encore habilité à la reprise et dans le délai. Le changement d’un module invalide la reprise. Les droits et l’échéance sont revérifiés avant de publier le résultat.

Le registre autorise une seule consommation. Plusieurs appels concurrents peuvent calculer une fonction locale pure avant que le premier résultat soit enregistré. Aucun appel externe n’est fait par cet outil. L’application doit réserver et dédupliquer séparément ses effets externes. Le terminal simule les rôles. Le navigateur conserve le registre en mémoire et peut avancer son horloge d’exercice de cinq minutes.

### Vérifications conservées

- [Décisions et délais par classe](mesures/classement-v2.json), [seconde campagne](mesures/dev.6-confirmation/classement-v2.json), [quatre langages](mesures/vigilance-temps-v2.json) et [confirmation](mesures/dev.6-confirmation/vigilance-temps-v2.json).
- [Bilan et régressions](bilan-2.0-dev.6.md), [publication](publication-site-2.0-dev.6.md) et [inventaire](mesures/distribution-v2.json). Les protocoles des éditions précédentes et les contrôles des reçus demeurent accessibles.
