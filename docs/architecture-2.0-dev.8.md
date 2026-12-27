# 2.0.0-dev.8 · Retrouver un reçu après la perte d’un hôte

## Analyse avant modification du 26 décembre 2026

La cinquième tâche part de la [dev.7](bilan-2.0-dev.7.md) sur `main`, révision `6f5b004`. L’[exercice de lecture](publication-ia-boutique.md) déjà en ligne accompagne cette base. Le travail sur l’entraînement reste indépendant. Rejouer le scénario convenu avec des demandes de retour fictives. Pour le lecteur du site, partir aussi d’une observation scientifique à transmettre.

Le point critique se situe entre la validation PostgreSQL et le premier octet du reçu. Le client ignore si la demande a abouti. Le service dispose déjà d’une clé, d’un contenu, d’une réponse et d’une file durable. La session unique sérialise toute la base. Chaque ouverture reprend tous les messages actifs. Une deuxième session pourrait donc relancer un envoi en cours. De plus, le numéro de ligne suffit aujourd’hui pour terminer un message. Enfin, les rôles sont chargés au démarrage et leur empreinte peut revenir à sa valeur initiale.

Dans [les séries précédentes](mesures/dev.7/continu-v2.json), le débit continu SQLite a varié de −7,53 % puis de +0,01 % face à la dev.6, avec un contrôle à −0,58 %. En rafales, les variations atteignaient −0,19 % puis −9,10 %, avec un contrôle à +1,13 %. Le P99 augmentait dans quatre scénarios sur dix-huit dans les deux campagnes. Conserver les témoins, les contrôles et les séries défavorables. Séparer le coût de deux invités, des certificats, du réseau et de PostgreSQL des mesures SQLite. L’objectif est de retrouver chaque dépôt et de mesurer la reprise.

## Décisions à vérifier

1. Garder le poste local et le verrou exclusif existants. Réserver le mode partagé à une installation volontaire dans une base PostgreSQL dédiée. Séparer le rôle propriétaire des rôles de service et interdire la création implicite au redémarrage. Comparer moteur, programme, modules et destinations de chaque hôte. Exiger une écoute HTTPS précise, une adresse privée ou locale et un accord explicite. Vérifier les deux extrémités des connexions, y compris vers la base et le destinataire. Utiliser [les certificats clients de Go](https://pkg.go.dev/crypto/tls#ClientAuthType) et [la vérification du serveur PostgreSQL](https://www.postgresql.org/docs/16/libpq-ssl.html).
2. Contrôler les droits dans la transaction de la demande. Une nouvelle liste des comptes crée toujours une nouvelle révision. Le retrait d’un rôle doit prendre effet sur les deux hôtes, y compris sur une connexion déjà ouverte. Une relecture ne doit ni contourner ce contrôle ni réactiver un ancien accord. Distinguer une expédition déjà engagée, que le service ne peut rappeler, d’un nouvel envoi.
3. Sérialiser la même clé dans le périmètre du titulaire et de la route. Engager dans la même transaction la modification privée, le reçu et les messages. Associer un identifiant opaque indépendant des données au suivi. Vérifier le contenu même à la relecture. Distinguer les deux requêtes HTTP de l’unique dépôt.
4. Réserver les messages prêts avec [les verrous de ligne de PostgreSQL](https://www.postgresql.org/docs/16/sql-select.html#SQL-FOR-UPDATE-SHARE), en respectant l’ordre par titulaire et par groupe. Faire dépendre la validité de la réservation de [l’heure de la base](https://www.postgresql.org/docs/16/functions-datetime.html#FUNCTIONS-DATETIME-CURRENT) et d’un numéro de génération. Refuser une validation tardive, y compris ses effets sur le compteur de capacité. Ne conserver aucun verrou de ligne pendant le transport réseau.
5. Marquer la tentative avant la sortie. Si le destinataire reconnaît la clé, la conserver entre les hôtes et les essais. Sinon, une réponse perdue impose un rapprochement. L’exploitant vérifie le reçu distant avant de confirmer ou établit l’absence de l’effet avant de renvoyer. Montrer les durées, les blocages et les reprises sans afficher les corps, les titres d’accès ou les clés d’origine.
6. Vérifier deux hôtes identifiés, 10 000 demandes, les accès croisés, les conflits, une coupure entre validation et réponse, la perte du consommateur, le redémarrage et le retrait puis le rétablissement des droits. Comparer chaque reçu et les effets observés par le destinataire. Garder les secrets, magasins de données et journaux dans les répertoires privés jetables. Conserver uniquement des mesures synthétiques publiques.

## Parcours et limites à préserver

L’accueil conserve son grand S, les exemples éditables, la diversité des usages et le récit du projet. Le parcours de formation introduit le dépôt, la réservation, la reprise et la vérification distante dans cet ordre. La simulation doit rendre visibles la ligne exécutée et sa conséquence. Expliquer ce qui s’exécute dans WebAssembly et ce que requiert un vrai service. Relire les accès depuis les cas d’usage, les agents, la sécurité, l’automatisation, les performances, les ateliers, la référence et les documents pour assistants.

Une paire de machines virtuelles sur le même ordinateur partage encore le stockage, le réseau physique et l’alimentation. Une base PostgreSQL indisponible empêche la confirmation. La durée d’un bail ne garantit aucune borne de reprise en cas de panne durable. L’accord d’un récepteur de test ne prouve aucune garantie pour un système tiers. La qualification de la version stable reste une étape distincte.

## Réalisation et contrôles

### Profil d’exécution

Le modèle `relais` crée une [station de mesure](../projets/services/relais/README.md). La déclaration d’écoute reste locale. Le profil classique conserve SQLite à processus unique et le verrou de session PostgreSQL. Seul un lancement volontaire avec `--hote`, l’autorisation d’écoute, celle de la base et celle de la destination ouvre le profil partagé. L’option `--interface` permet une adresse IPv4 privée explicite. Le port reste celui du programme.

- [relais.go](../services/relais.go) exige une écoute HTTPS, des actions et des tables privées, une base dédiée et une liste restrictive de paramètres. Les connexions aux trois frontières (client, base, récepteur) utilisent TLS 1.3 mutuel. Les noms, adresses et usages des certificats sont contrôlés. L’URL de la base est construite sans mot de passe et sans substitution de destination par une variable PostgreSQL. Les redirections ne sont pas suivies.
- [relais_droits.go](../services/relais_droits.go) distingue le rôle d’administration des rôles de service. Le propriétaire initialise explicitement le schéma et autorise les hôtes. L’ouverture d’un service classique est refusée sur cette base. Une empreinte associe moteur, lecteur, source et modules. Elle évite de joindre par erreur deux programmes différents. Les rôles techniques de service restent des acteurs de confiance ayant accès aux données nécessaires au traitement. L’isolation des titulaires est assurée par la couche applicative.
- La transaction relit le compte et la révision sous verrou partagé. La commande `droits` change toujours la révision, y compris après rétablissement des mêmes rôles. Les jetons de comptes sont conservés sous forme d’empreintes. L’accord du [service d’essai](../banc/relais/service/principal.sialors) enregistre sa révision. L’action contrôle le rôle, la révision et la consommation de l’accord sous verrou de ligne. Le retrait interdit le prochain départ. Il ne rappelle pas une expédition déjà engagée.

Le profil n’ouvre pas les écrans, la consignation d’avis, les sessions HTTP temporaires ni les minuteries. L’administration nécessite un accès direct à la base. La procédure pour changer de version sur des données partagées existantes reste à qualifier. Une sauvegarde du serveur, son éventuelle réplication et la politique de conservation sont à la charge de l’exploitation.

### Dépôt et messages

Une contrainte unique sur la clé de reprise dans son périmètre départage les demandes concurrentes. Le premier appel crée la référence opaque puis écrit la ligne privée, le reçu et les messages dans une seule transaction. Le second, après validation, relit le résultat si le contenu décodé est identique. La même clé avec un autre contenu provoque un conflit. L’échec de l’action annule également le suivi. Une relecture d’un reçu existant exige les droits actuels.

[relais_file.go](../services/relais_file.go) réserve les messages prêts par lots, sous verrou de ligne avec `SKIP LOCKED`. La file vérifie l’ordre par titulaire et groupe. Un incident ou une incertitude retient sa place. Le bail est vérifié avec l’horloge de PostgreSQL après les attentes de verrou. Un envoi exige aussi la révision courante et une génération encore inutilisée pour le départ. Le départ et sa trace sont enregistrés avant l’appel. Aucune transaction n’attend la réponse HTTPS. La validation vérifie à nouveau le détenteur, la génération et l’échéance. Une réponse périmée laisse le compteur intact.

Le récepteur qui reconnaît durablement une clé peut revoir le même message. La clé distante comprend la référence et le rang du message. Le transport ne suit aucune redirection. Les réponses complètes 200, 201 et 204 dans la limite de 65 536 octets sont des confirmations de transport. Une réponse 202 ou une réponse incomplète ne prouve pas la livraison. Sans garantie de déduplication, une tentative qui a pu partir impose une vérification. Le moteur ne peut pas établir à la place de l’exploitant qu’un ancien appel ne produira plus d’effet.

[relais_suivi.go](../services/relais_suivi.go) expose une chronologie filtrée par rôle et titulaire. `etat` calcule les volumes, les baux expirés, les reprises, les blocages, l’âge du plus ancien élément et le P99 de livraison. `incidents` pagine par numéro. Une intervention exige le suivi, le rang et la génération observée. Les états, les preuves et les trois commandes sont dans la [référence](langage.md). Les sorties d’Atlas, d’Orion et de PostgreSQL sont contrôlées avec quinze témoins de confidentialité par série. Les mesures ne contiennent ni secrets, ni demandes brutes, ni journaux individuels.

### Ce qui a été mesuré

Le [banc](../banc/relais/README.md) utilise deux invités Linux ARM64 sur un Mac Apple M3 et PostgreSQL 16.16. Le receveur indépendant garde un registre SQLite synchronisé. Chaque série reprend les mêmes 10 000 demandes fictives, dont deux avec panne ou course provoquée. Le client relit chaque reçu depuis l’autre hôte. Les 10 000 conflits, 10 000 refus de suivi croisé, 514 groupes, 10 000 lignes locales et 10 000 effets de réception ont été vérifiés individuellement. Le récepteur a vu 10 002 tentatives. Le partage en 5 000 dépôts par hôte est une propriété de ces entrées.

| Série | Reçu retrouvé en ms | Dépôts/s | P99 du dépôt en ms | Livraisons/s | P99 de livraison en s |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Alternance, sialors](mesures/relais-v2.json) | 245,124 | 561,03 | 42,211 | 474,04 | 5,829 |
| [Alternance, siac](mesures/dev.8-confirmation/relais-v2.json) | 263,173 | 408,70 | 71,564 | 345,59 | 8,162 |
| [Alternance, connexions courtes](mesures/dev.8-controle/relais-v2.json) | 247,765 | 180,22 | 141,081 | 139,25 | 16,887 |
| [Hôte fixe, sialors](mesures/dev.8-fixe/relais-v2.json) | 255,324 | 505,75 | 48,918 | 430,45 | 6,511 |
| [Hôte fixe, siac](mesures/dev.8-fixe/dev.8-confirmation/relais-v2.json) | 274,606 | 181,67 | 253,364 | 157,82 | 20,507 |
| [Hôte fixe, connexions courtes](mesures/dev.8-fixe/dev.8-controle/relais-v2.json) | 230,959 | 181,49 | 145,817 | 138,67 | 18,987 |

Le temps de reprise part de la commande d’arrêt et inclut le démarrage à froid du second hôte. Chaque ligne correspond à une seule panne. La confirmation du récepteur arrive ici après le bail raccourci à 1 500 ms. Le débit et le P99 du dépôt utilisent les 9 998 autres demandes. Le délai de livraison couvre les 10 000 messages avec l’attente. Une coupure de PostgreSQL a donné des refus sur les deux machines. Les reçus ont été retrouvés après redémarrage.

Avec huit clients, parcourir les entrées par pas de huit laissait chaque client sur la même machine. Le banc définit désormais les deux profils et vérifie 9 990 changements d’hôte pendant la charge alternée, aucun pendant le contrôle fixe. L’horloge démarre avant de libérer la barrière commune. Les [neuf essais préparatoires](mesures/dev.8-pilote/README.md) détaillent ce changement de protocole, la réutilisation limitée des connexions et le regroupement des réservations.

Le P99 de 253,364 ms de siac a conduit à deux répétitions en ordre inverse avec le même moteur. Il passe à 47,358 ms à [hôte fixe](mesures/dev.8-repetition/fixe/relais-v2.json) et de 71,564 à 40,479 ms avec [alternance](mesures/dev.8-repetition/alternance/relais-v2.json). Les reprises, effets, conflits et contrôles d’accès concordent aussi sur ces deux passages. La dispersion et les ressources communes excluent un classement des lecteurs d’après ces seules durées.

Le [client de station](../projets/services/relais/client.mjs) vérifie aussi la mesure renvoyée au millionième près. Pour conserver les chiffres d’un nombre JSON, il lit le texte du nombre fourni par Node.js 24 et le convertit en entier pour la comparaison. Le [contrôle de précision](../banc/relais/client.mjs) accepte les zéros finaux et distingue deux valeurs voisines à la borne supérieure du type décimal. Il utilise un serveur local isolé des campagnes chronométrées.

### Continuité et limites

- Les [comparaisons](../banc/README.md) ajoutent trois lots de 10 000 décisions aux témoins historiques. Go, JavaScript, Python et SiAlors reçoivent les mêmes entrées. Chaque réponse est vérifiée hors chronomètre, y compris les lignes conservées.
- En continu sur SQLite, le débit varie de −1,10 %, +2,97 % puis −4,47 % face à la dev.7. Les trois P99 augmentent. En rafales, le débit varie de −5,56 %, −0,98 % puis +0,60 %. Le P99 baisse seulement dans le contrôle. Sur les fichiers, les P99 de quatre situations augmentent dans les deux séries. Voir les [tableaux du bilan](bilan-2.0-dev.8.md). Le remplacement du pilote ou une attribution causale demanderait d’autres mesures.
- Le transfert des dossiers en attente depuis la dev.7 nécessitait une nouvelle entrée dans la liste des éditions qualifiées. L’essai a d’abord refusé ce transfert. La correction a été vérifiée depuis 17 versions, en exigeant toujours un nouveau visa. Les avis supervisés restent liés à leur moteur et à leurs sources.
- La [formation](https://sialors.ayinamaerik.workers.dev/formation#etape-43) apporte trois étapes, un projet à quatre fichiers et un export de suivi limité à la simulation. Le navigateur exécute les règles et vérifie le service. Les mesures réseau viennent des deux machines. Les temps du site, des terminaux et du banc sont distingués.
