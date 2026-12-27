# SiAlors 2.0.0-dev.8 · Bilan de la tâche 5 du 26 décembre 2026

## Le reçu existe. La réponse se perd.

Atlas a enregistré une demande. La connexion tombe avant la réponse. Orion retrouve le reçu. Le client peut alors vérifier séparément si le destinataire a reçu le message.

- **10 000** reçus sur 10 000 retrouvés à l’identique à chaque passage
- **245,1 ms** pour relire le reçu avec sialors, Orion démarré à froid
- **1 seul effet** pour deux envois au récepteur qui reconnaît la clé

Le profil partagé de la dev.8 fonctionne sur deux hôtes privés et une base PostgreSQL. Le site propose de le découvrir avec une station météo. La charge du banc reprend un même lot de demandes de retour fictives.

Six séries et deux répétitions permettent de contrôler la reprise. Les deux machines virtuelles dépendent du même ordinateur et de la même base. Une panne de la base empêche un nouveau dépôt. Un destinataire tiers conserve ses propres règles de confirmation.

## Une seule écriture pour le Col.

Au relevé du jour, le pluviomètre indique 6,25 mm. La station attribue le code S17 et conserve sa clé de dépôt avec la mesure avant de contacter Atlas.

```json
{"code":"S17","station":"Col","pluie":6.25}
```

```sialors
action enregistrer(x : Releve) : Recu requiert observation
  route POST "/releves" en transaction
  vérifier recevable(x)
  soit recu = Recu(x.code, identifiant(), x.station, x.pluie)
  vérifier releves.creer(recu)
  vérifier bulletins.envoyer(recu)
  retourner recu
fin
```

### Si la file est pleine

L’action demande d’écrire une mesure et d’ajouter un bulletin dans la même transaction. Si la seconde écriture échoue, la première est annulée. La station peut réessayer avec sa clé initiale.

### Si seule la réponse manque

La clé, le titulaire et la route permettent de retrouver le dépôt. Les valeurs décodées doivent être identiques. Avec la même clé et une autre mesure, le service renvoie un conflit HTTP 409. La référence opaque du reçu ouvre le suivi du bulletin.

Un jour sec vaut zéro. Un millionième s’écrit 0.000001. Le client Node.js 24 écrit le nombre sans exposant, puis lit les chiffres du reçu pour vérifier la mesure en millionièmes entiers.

Sources · projets/services/relais · principal.sialors, client.mjs et README.md.

## Ce qu’Orion récupère.

Le banc intercepte la réponse chiffrée d’Atlas. La base a déjà enregistré le reçu. Le récepteur a inscrit l’effet. Atlas s’arrête et sa réponse ne parvient jamais au client.

| Après le dépôt | Hôte | Génération | Événement |
|---|---|---|---|
| 13 ms | Atlas | 1 | réservation |
| 14 ms | Atlas | 1 | envoi |
| 1 528 ms | Orion | 2 | reprise |
| 1 532 ms | Orion | 2 | envoi |
| 1 555 ms | Orion | 2 | livré |

La première horloge est celle de PostgreSQL. Le bail dure 15 secondes par défaut. Le banc le réduit à 1 500 ms. Après son expiration, Orion réserve le travail avec une nouvelle génération. L’identifiant du dépôt et la clé distante restent stables.

### Ce que le client a attendu

| Série | Orion prêt | Reçu retrouvé | Livraison observée |
|---|---|---|---|
| sialors | 234,7 ms | 245,1 ms | 1 555,9 ms |
| siac | 252,3 ms | 263,2 ms | 1 559,7 ms |
| Courtes | 233,6 ms | 247,8 ms | 1 568,2 ms |

Ce second chronomètre démarre à la commande d’arrêt d’Atlas. Il inclut le démarrage à froid d’Orion. Chaque ligne correspond à une panne. « Courtes » emploie sialors avec fermeture des connexions par le destinataire.

Sources · relais-v2.json · campagne, confirmation et contrôle avec alternance.

## Retirer un accès en cours.

Un compte possède un accord et un message reste en attente. L’exploitant retire le compte pendant que ses deux connexions HTTPS sont encore ouvertes.

| Essai | Résultat observé |
|---|---|
| Relire le reçu sur Atlas ou Orion | 403 sur chaque hôte |
| Demander le suivi sur les deux connexions | 403 sur chaque hôte |
| Lancer l’action sur les deux hôtes | 403 sur chaque hôte |
| Utiliser l’accord après restitution du rôle | 409, accord périmé |
| Débloquer la file après le retrait | Envoi ancien suspendu |
| Utiliser un nouvel accord avec deux clés | Un succès, un conflit |

### La révision des droits

La nouvelle liste des comptes change la révision, même si son contenu revient à l’état initial. Le programme conserve version_droits() avec l’accord. À l’exécution, il contrôle la révision, le rôle avec habilite et le fait que l’accord n’a pas encore servi.

Le lecteur autorisé peut retrouver un ancien reçu. Ce reçu décrit une opération déjà faite. La révision empêche un nouveau départ. Une livraison engagée avant le retrait peut encore aboutir.

### Ce que voit un autre titulaire

Les deux titulaires réemploient les mêmes codes et clés. Un suivi emprunté et un suivi inexistant donnent la même réponse 404. Deux rôles PostgreSQL distincts identifient les machines. L’exploitant dispose d’un troisième rôle.

Sources · banc/relais/service/principal.sialors · horsSerie.droits et contrôles croisés.

## Une réponse arrive trop tard.

Deux requêtes simultanées présentent les mêmes données et la même clé à deux hôtes. Les références HTTP diffèrent. Les octets des reçus concordent.

| Après le dépôt | Hôte | Génération | Événement |
|---|---|---|---|
| 6 ms | Atlas | 1 | réservation |
| 7 ms | Atlas | 1 | envoi |
| 1 522 ms | Orion | 2 | reprise |
| 1 524 ms | Orion | 2 | envoi |
| 1 527 ms | Orion | 2 | livré |
| 1 536 ms | Atlas | 1 | périmé |

Le destinataire retient la première réponse. L’autre hôte termine la deuxième tentative. La réponse initiale arrive ensuite. Le service conserve la date de fin validée et libère une seule place.

### Comment le service tranche

Une contrainte unique départage les dépôts concurrents. Les consommateurs réservent les messages disponibles sans attendre une ligne déjà verrouillée. Au départ et à la validation, l’heure de la base, le rôle de l’hôte et la génération courante déterminent si le travail reste valide.

L’essai SQL vérifie aussi l’instant exact où le bail expire, le refus d’un deuxième départ, la file pleine et deux messages sur une seule demande. Un incident bloque le rang suivant du même groupe. L’autre titulaire avance.

Sources · services/relais_file.go · services/relais_test.go · reponseTardive.

## Quand la preuve manque.

Le récepteur sans déduplication peut compter deux fois un envoi répété. Après une coupure, une réponse incomplète ou un simple 202, l’exploitant doit vérifier le registre distant.

```sh
siac administrer station etat --base BASE_PRIVEE
siac administrer station incidents --base BASE_PRIVEE
```

Le premier relevé donne les volumes, l’âge du plus ancien message, les baux expirés et le P99. Le second indique le suivi, le rang, la génération et la clé distante. Le dernier numéro de la page permet de continuer après 100 éléments.

| Preuve | Décision | Conséquence |
|---|---|---|
| Réception établie | confirmer | Clôture sans renvoi |
| Absence établie | reprendre | Nouvel essai avec droits valides |
| Absence et abandon | classer | Clôture sans renvoi |
| Doute persistant | Attendre | Groupe bloqué, place réservée |

### Avant de reprendre ou de classer

Établir que le premier envoi ne peut plus aboutir. Remplacer SUIVI, RANG et GENERATION par les valeurs de l’incident. Dans la commande ci-dessous, le destinataire a prouvé la réception.

```sh
siac administrer station confirmer SUIVI RANG GENERATION recu \
  --base BASE_PRIVEE
```

Une décision rejouée sur une génération périmée est refusée. Le service vérifie l’état de la file. La véracité de la preuve distante reste sous la responsabilité de l’exploitant.

Sources · services/relais_suivi.go · horsSerie.panneSansDeduplication et etatBloque.

## Le reçu précède la livraison.

Huit clients alternent entre les deux hôtes après chaque réponse. Ils changent d’hôte 9 990 fois pendant les 9 998 dépôts chronométrés. Les deux demandes soumises aux pannes ont été traitées avant ce lot.

### Dépôts en millisecondes, livraison en secondes

| Série | Dépôts/s | P50 en ms | P99 en ms | Livraisons/s | P99 en s |
|---|---|---|---|---|---|
| sialors | 561,03 | 11,99 | 42,21 | 474,04 | 5,829 |
| siac | 408,70 | 15,81 | 71,56 | 345,59 | 8,162 |
| Courtes | 180,22 | 43,30 | 141,08 | 139,25 | 16,887 |

Le P99 de dépôt est le temps au bout duquel le client a obtenu au moins 99 % des réponses du lot. Le P99 de livraison inclut l’attente du message et les pannes sur les 10 000 dépôts. Les deux mesures ne portent pas sur les mêmes opérations.

### Répartition du travail

| Série | Dépôts Atlas | Dépôts Orion | Livrés Atlas | Livrés Orion |
|---|---|---|---|---|
| sialors | 5 000 | 5 000 | 4 946 | 5 054 |
| siac | 5 000 | 5 000 | 4 993 | 5 007 |
| Courtes | 5 000 | 5 000 | 5 014 | 4 986 |

Les 10 002 tentatives produisent 10 000 effets. Le contrôle vérifie l’ordre des 514 groupes, chaque ligne privée, chaque conflit et chaque suivi.

La base est interrogée toutes les 150 ms jusqu’à ce que la file soit vide. Les trois séries utilisent TLS 1.3 mutuel.

Sources · relais-v2.json · charge, controles et profil. Courtes désigne les connexions courtes.

## Garder le même hôte.

Quatre clients déposent sur Atlas et quatre sur Orion. Chacun conserve sa machine pendant la charge. Comme dans l’essai précédent, l’autre machine restitue les 10 000 reçus à l’octet près.

| Série | Dépôts/s | P50 en ms | P99 en ms | Livraisons/s | P99 en s |
|---|---|---|---|---|---|
| sialors | 505,75 | 13,29 | 48,92 | 430,45 | 6,511 |
| siac | 181,67 | 27,91 | 253,36 | 157,82 | 20,507 |
| Courtes | 181,49 | 42,76 | 145,82 | 138,67 | 18,987 |

Les deux premières colonnes de temps décrivent le dépôt. La dernière mesure la livraison. Les essais sont successifs. Le même ordinateur assure la virtualisation, PostgreSQL, les clients et le registre SQLite du destinataire.

### Ce que coûte une connexion

La série Courtes utilise le même exécutable que sialors. Le récepteur ferme chaque connexion après sa réponse. Dans les deux profils, la réutilisation est associée à davantage de livraisons par seconde. Un destinataire incapable de dédupliquer conserve une connexion courte.

Le banc a d’abord essayé des connexions courtes, puis persistantes. Le P99 du dépôt a alors augmenté sur un essai, malgré une baisse du P99 de livraison. Les réservations ont ensuite été regroupées pour réduire les échanges SQL. Les neuf relevés de mise au point restent consultables.

### Répéter siac en ordre inverse

Hôte fixe · P99 de dépôt 253,36 puis 47,36 ms. Débit 181,7 puis 538,9 dépôts/s.

Alternance · P99 de dépôt 71,56 puis 40,48 ms. Débit 408,7 puis 636,4 dépôts/s.

Le pic initial ne s’est pas reproduit. Deux essais de siac ne suffisent pas à classer les lecteurs. La charge du Mac varie. Cette expérience ne couvre ni deux centres de données, ni une bascule du serveur PostgreSQL, ni la fiabilité d’un prestataire réel.

Sources · dev.8-fixe, dev.8-repetition et dev.8-pilote/README.md.

## Faites tomber la liaison.

Le parcours de formation fait d’abord calculer la décision au lecteur, puis montre ce que devient le bulletin. Les trois règles s’exécutent dans la page avec le moteur WebAssembly de cette édition.

| Exercice | Changement à essayer | Point à observer |
|---|---|---|
| 43 · Dépôt | Une clé connue, un autre contenu | Le conflit protège la première mesure |
| 44 · Bail | Passer de 1 499 à 1 500 ms | La réservation expire à l’égalité |
| 45 · Envoi | Corriger le chemin /bulletins | La destination apparaît dans les droits |

### Deux issues pour le même message

Dans la formation, choisir le projet du relevé à deux hôtes. Déposer sur Atlas, interrompre la réponse et lire sur Orion. Désactiver ensuite la reconnaissance des doublons. Examiner les deux issues selon le registre de l’observatoire.

L’éditeur ouvre la ligne retenue, propose les noms dès la première lettre et garde les modifications pendant le passage d’un fichier à l’autre. Chaque règle peut être modifiée et téléchargée. Le quatrième fichier vérifie le service complet. « Relire les étapes » propose un suivi JSON du scénario, séparé des brouillons.

### Passer au terminal

```sh
siac creer station relais
siac tester station
siac permissions station
```

Le dessin simule le réseau. L’exercice autonome Relais.html fonctionne sans connexion. Les essais privés utilisent le service réel et le client de la station avec cinq relevés fictifs.

Sources · Formation · 45 étapes de programmation et 24 leçons de règles. Projet relais.

## Trois décisions, sans réseau.

Les programmes examinent les mêmes 10 000 entrées par règle. Le contrôle compare le résultat et la ligne retenue sur chaque dossier hors du chronomètre, y compris les décisions de conserver l’état.

### Temps médian par lot en millisecondes

| Règle | SiAlors | Go | JavaScript | Python |
|---|---|---|---|---|
| Dépôt A | 0,433 | 0,078 | 0,168 | 1,365 |
| Dépôt B | 0,425 | 0,066 | 0,168 | 1,376 |
| Réservation A | 0,519 | 0,074 | 0,120 | 1,429 |
| Réservation B | 0,511 | 0,066 | 0,118 | 1,410 |
| Livraison A | 0,537 | 0,089 | 0,163 | 1,394 |
| Livraison B | 0,538 | 0,080 | 0,161 | 1,369 |

### Conserver est aussi une réponse

| Règle | Conserver | Autres décisions | P99 SiAlors A | P99 SiAlors B |
|---|---|---|---|---|
| Dépôt | 1 250 | 8 750 | 0,854 ms | 0,784 ms |
| Réservation | 4 284 | 5 716 | 1,282 ms | 0,994 ms |
| Livraison | 7 496 | 2 504 | 1,329 ms | 1,278 ms |

Chaque campagne varie l’ordre de passage huit fois. Trois passages d’échauffement précèdent quinze mesures par ordre, soit 120 temps par langage et par règle. Les entrées, les accès à la base et le réseau restent en dehors du calcul.

Nombre de médianes les plus courtes sur les six lots · SiAlors 0, Go 6, JavaScript 0, Python 0. Un autre type de programme peut donner un autre classement.

Sources · decisions-relais-v2.json · deux campagnes. Protocole dans banc/relais/decisions.py.

## Où le délai se dégrade.

Le profil SQLite conserve un processus unique. Nous rejouons la dev.7 et la dev.8 sur le même poste. Le tableau conserve les résultats défavorables et le contrôle C.

| Profil | Dev.7/s | Dev.8/s | Écart | P99 dev.7 | P99 dev.8 |
|---|---|---|---|---|---|
| Continu A | 122 831 | 121 482 | -1,10 % | 1,773 ms | 1,852 ms |
| Continu B | 113 992 | 117 373 | +2,97 % | 1,821 ms | 1,869 ms |
| Continu C | 122 283 | 116 816 | -4,47 % | 1,737 ms | 1,780 ms |
| Rafales A | 92 923 | 87 754 | -5,56 % | 1,916 ms | 3,884 ms |
| Rafales B | 87 743 | 86 882 | -0,98 % | 2,078 ms | 2,725 ms |
| Rafales C | 100 362 | 100 964 | +0,60 % | 1,594 ms | 1,458 ms |

Chaque débit est la médiane de 24 passages en continu ou de 12 passages en rafales. Le délai est la médiane des P99 des mêmes passages. La dispersion des rafales reste importante.

### Le constat en continu

Le P99 de la dev.8 augmente par rapport à la dev.7 dans les trois séries. Le débit baisse deux fois et remonte dans la seconde campagne. En rafales, le délai augmente lors des deux premières séries et baisse lors du contrôle.

### Comparaison au témoin Go

Continu · écart de débit de SiAlors par rapport à Go dans l’ordre A, B et C · -3,85 %, -0,66 %, -6,69 %.

Rafales · écart de débit de SiAlors par rapport à Go dans l’ordre A, B et C · +15,33 %, -10,13 %, -1,10 %.

Le témoin Go conserve la clé et le message. SiAlors écrit aussi l’état et le reçu. Les essais ne permettent pas d’attribuer tout l’écart au langage.

Sources · continu-v2.json et rafales-v2.json · campagne, confirmation et contrôle.

## Restaurer et vérifier.

Sur une copie de la dev.7, deux titulaires possèdent chacun un dossier. Après migration, 56 écritures ajoutent ou modifient des données. Les deux lecteurs contrôlent les lignes du service avant et après retour de schéma.

### Seize reprises jusqu’à la première lecture HTTP

| Pilote | Outil | Essai en ms | Restauration en ms | Retour en ms |
|---|---|---|---|---|
| SQLite | sialors | 8,946 à 12,590 | 17,297 à 24,300 | 11,395 à 16,700 |
| SQLite | siac | 8,375 à 12,318 | 17,144 à 34,477 | 10,955 à 20,675 |
| PostgreSQL | sialors | 13,929 à 28,081 | 43,647 à 314,926 | 16,996 à 47,213 |
| PostgreSQL | siac | 13,097 à 43,052 | 42,893 à 59,383 | 16,201 à 28,120 |

Les quatre passages par couple vont de la restauration à la première réponse contrôlée. Les copies retrouvent 28 dossiers, 28 avis, 28 événements et 60 reçus. Les colonnes retirées restent séparées au retour. Ces essais concernent les bases du projet Échéances. Le mode partagé exige sa propre base neuve.

### Huit relectures SQLite sous Linux

La copie est également relue hors réseau en mémoire sur ARM64 et x86-64. Les délais vont de 111,194 à 273,400 ms. Ils excluent le démarrage de l’invité et le transport HTTP.

### Lire après le 18 000e résultat

| Page de 50 | Sans index A | Avec index A | Sans index B | Avec index B |
|---|---|---|---|---|
| SQLite | 1,492 | 0,218 | 1,702 | 0,274 |
| PostgreSQL | 2,114 | 0,312 | 2,210 | 0,312 |

Médianes en ms sur 60 lectures de 48 000 lignes. Le contrôle compare l’ordre des clés, les dates, les valeurs absentes et le montant au millionième.

Sources · requetes, restauration et reprise-linux · deux campagnes et deux contrôles.

## Seize situations différentes.

Une même entrée passe par deux versions d’une règle. Le résultat inclut aussi les dossiers dont la décision reste identique. Chaque cellule indique le temps médian en millisecondes pour un lot de 10 000 dossiers.

| Lot | SiAlors | Go | JavaScript | Python |
|---|---|---|---|---|
| Support · accusés automatiques | 0,109 | 0,374 | 2,744 | 4,196 |
| Support · quatre réponses | 0,115 | 0,445 | 2,898 | 4,520 |
| Stock après commande | 0,128 | 0,467 | 2,686 | 4,056 |
| Brouillons et pièces jointes | 0,106 | 0,389 | 2,143 | 3,684 |
| Cadences de production | 0,134 | 0,466 | 2,636 | 4,059 |
| Échéances de contrats | 0,134 | 0,526 | 3,306 | 4,320 |
| Exports à relire | 0,127 | 0,422 | 2,760 | 3,875 |
| Contrôle de fabrication | 0,130 | 0,455 | 2,989 | 4,436 |
| Durée des prêts | 0,175 | 1,413 | 13,399 | 4,577 |
| Calendrier de maintenance | 0,254 | 1,796 | 13,587 | 8,520 |
| Commandes de matériel | 0,130 | 0,465 | 2,970 | 3,839 |
| Classement local de messages | 0,548 | 2,277 | 4,707 | 11,144 |
| Agent de réclamation | 0,517 | 2,331 | 5,043 | 11,070 |
| Préparation des cartons | 0,126 | 0,460 | 2,975 | 4,895 |
| Messages tous distincts | 0,806 | 3,713 | 5,051 | 15,389 |
| Relais entre deux agents | 0,590 | 4,450 | 6,833 | 20,862 |

Le témoin spécialisé à quatre processeurs logiques donne une autre comparaison. SiAlors précède Go sur 15 des 16 médianes de cet essai. Les nombres du tableau proviennent du protocole à quatre langages.

Sources · comparatif-v2.json et duel-v2.json · scripts/mesurer-v2.sh.

## Quand le P99 augmente.

Chaque série ordonne 1 200 durées par situation. Le tableau indique le P99 en microsecondes, soit le rang 1 188. Une valeur élevée signale davantage d’attente sur les fichiers les plus lents.

| Fichier | Dev.7 A | Dev.8 A | Dev.7 B | Dev.8 B |
|---|---|---|---|---|
| Capteurs | 113,2 | 125,6 | 129,4 | 140,7 |
| Commandes | 238,0 | 243,8 | 247,7 | 241,3 |
| Froid | 96,0 | 92,5 | 93,6 | 97,7 |
| Expéditions | 256,0 | 260,0 | 255,9 | 267,6 |
| Retards | 186,0 | 189,3 | 151,5 | 149,9 |
| Énergie | 279,1 | 292,7 | 294,7 | 277,2 |
| Attente | 118,5 | 130,4 | 179,4 | 162,9 |
| Stock | 297,5 | 285,1 | 434,2 | 343,8 |
| Équipes | 136,6 | 144,3 | 176,2 | 177,9 |
| Report | 189,6 | 186,5 | 212,5 | 213,7 |
| Cartons | 179,0 | 177,0 | 175,6 | 181,1 |
| Thermostat | 155,4 | 173,1 | 213,7 | 203,2 |
| Palettes | 160,3 | 161,8 | 209,8 | 271,1 |
| Garantie | 171,8 | 174,1 | 169,6 | 166,3 |
| Franchise | 130,7 | 127,6 | 131,3 | 129,5 |
| Alerte | 107,3 | 91,0 | 79,0 | 76,8 |
| Tarifs | 125,6 | 123,1 | 213,8 | 122,0 |
| Plafond | 194,7 | 180,8 | 195,0 | 177,5 |

Le P99 augmente dans les deux séries pour 4 des 18 situations. Les cas concernés sont Capteurs, Expéditions, Équipes, Palettes. La dispersion des temps empêche de conclure à partir d’une médiane isolée.

Sources · latences-v2.json · données identiques sur les deux éditions, deux campagnes.

## Du tri au diagnostic.

Quatre lots de 10 000 colis éprouvent les destinations absentes, un afflux sur une ville et les tarifs. Les deux campagnes conservent les mêmes entrées et le même résultat attendu.

### Tri des colis, médianes en millisecondes

| Lot | Dev.7 A | Dev.8 A | Go A | Dev.7 B | Dev.8 B | Go B |
|---|---|---|---|---|---|---|
| Équilibré | 4,623 | 4,500 | 1,665 | 4,763 | 4,678 | 1,806 |
| Cinq absences | 5,583 | 3,718 | 1,639 | 4,643 | 4,243 | 1,962 |
| Pointe | 3,446 | 3,622 | 1,851 | 3,989 | 3,928 | 1,922 |
| Tarifs | 12,938 | 13,311 | 6,241 | 12,383 | 12,700 | 6,030 |

Les valeurs incluent le traitement du lot en mémoire. Une destination inconnue est une réponse à contrôler. Le nombre de résultats seuls ne permettrait pas de déceler une inversion entre deux colis.

### Éditeur siac, médianes en microsecondes

| Projet | Erreur dev.7 | Erreur dev.8 | Correction dev.7 | Correction dev.8 |
|---|---|---|---|---|
| tri A | 81,2 | 82,2 | 29,1 | 28,2 |
| relais A | 95,0 | 97,1 | 35,0 | 36,1 |
| colisage A | 78,0 | 74,7 | 30,9 | 31,5 |
| tri B | 80,5 | 78,8 | 29,9 | 28,8 |
| relais B | 94,6 | 95,1 | 36,9 | 36,8 |
| colisage B | 69,3 | 67,3 | 28,9 | 29,1 |

Le premier diagnostic du relais entre agents est plus lent dans les deux séries. Le test mesure la réponse à une modification et sa correction. Le calcul du rang des suggestions dans l’éditeur web suit un autre chemin.

Les essais du site vérifient notamment la complétion dès la première lettre, les noms visibles, l’insertion, l’annulation et le rétablissement. Les actions de service ne proposent l’envoi dans une file que dans le contexte d’écriture prévu.

Sources · destinations-v2.json, editeurs-v2.json · deux campagnes et tests des éditeurs.

## Combien de décisions restent à vérifier ?

Le corpus historique des modèles intégrés est rejoué sans modifier leur entraînement. Les deux lots comportent chacun 100 messages fictifs. Le profil prudent et le profil équilibré n’ont pas le même taux de relecture.

| Lot | Profil | Justes | Graves | Autres erreurs | À relire |
|---|---|---|---|---|---|
| Contrôle | prudent | 6 | 0 | 0 | 94 |
| Contrôle | équilibré | 19 | 0 | 0 | 81 |
| Confirmation | prudent | 6 | 0 | 0 | 94 |
| Confirmation | équilibré | 22 | 3 | 0 | 75 |

Sur le second lot, trois erreurs graves subsistent dans le profil équilibré. Le profil prudent ne fait aucune erreur sur ce lot, mais demande de relire 94 messages. Ces résultats ne préjugent pas du comportement sur d’autres textes.

### Six mille séries chronologiques

| Famille | À relire | Conservées | Erreur moyenne | Dernier point |
|---|---|---|---|---|
| Hausse | 0 | 1000 | 1,49 | 4,47 |
| Stationnaire | 0 | 1000 | 3,58 | 4,43 |
| Pointes isolées | 447 | 553 | 36,68 | 36,31 |
| Cycle | 0 | 1000 | 0,91 | 20,94 |
| Rupture | 443 | 557 | 1,81 | 2,26 |
| Baisse | 0 | 1000 | 2,85 | 5,10 |

Le calcul de l’erreur porte uniquement sur les séries sans alerte. La dernière colonne utilise le dernier relevé sur les mêmes séries. Les données synthétiques et la sélection des cas limitent la portée du résultat.

Sur le corpus distinct de l’historique des prévisions, le dernier point fait mieux en cas de rupture. Conserver l’abstention et la relecture lorsque la situation change.

Sources · classement, vigilance et previsions · les clés Dev6 identifient le protocole conservé.

## Repartir d’une copie.

La dev.8 a d’abord refusé la migration d’un dossier encore en attente dans la dev.7. La liste des versions reconnues s’arrêtait à la dev.6. La correction a été testée sur les 17 éditions de départ.

| Contrôle | Résultat |
|---|---|
| Versions antérieures | 17 installations, interruption, migration et retour |
| Ancien corpus | 123 résultats JSON identiques, 161 lignes simulées |
| Galerie | 24 programmes et 24 variantes sur la version actuelle |
| Représentations compilées | 89 programmes et 68 règles comparés |
| Deux lecteurs | 45 exercices, 45 variantes et 4 contre-exemples |
| Contrats | 5 contrats OpenAPI, dont la station sur deux hôtes |
| Linux ARM64 et x86-64 | Trois générations identiques par architecture |

Les versions antérieures à certaines fonctions n’exécutent pas toute la galerie. Chaque refus attendu a été vérifié, de 15 programmes communs avec la 0.9.0 à 24 avec la dev.7.

### Incidents et limites

Un démarrage x86-64 a échoué dans le noyau virtuel, avant l’exécution de SiAlors. Deux reprises isolées puis la qualification étendue à la station ont abouti. L’essai ne remplace pas une validation sur du matériel x86-64 indépendant.

L’audit des dépendances et les essais avec détection de concurrence complètent les tests de panne. L’absence de témoin privé dans les trois journaux contrôlés par série ne garantit pas la configuration d’autres outils de journalisation.

Les 36 cibles de test aléatoire cumulent 11 007 969 exécutions. Aucun jeu fini ne démontre une absence générale de défaut.

Sources · scripts/migration.py, compatibilite.py, qualification_linux.py et inventaire-v2.py.

## Retrouver la même édition.

Le numéro du pied de page mène au journal, puis à l’atelier de la station. La référence en texte, la formation, les exemples et les relevés sont consultables indépendamment de l’éditeur.

- **455** fichiers publics vérifiés
- **191** documents en GET et HEAD
- **13** éditeurs testés dès la première lettre

Worker SiAlors · publication 47 à 100 %. La preuve du dépôt contient l’identifiant de version et le détail des contrôles sur le domaine public.

Un lecteur web externe a refusé cinq adresses du domaine. La copie de la référence sur GitHub et le manuel hors connexion offrent deux autres accès.

### Pour lire ou refaire l’expérience

| Accès | Trajet |
|---|---|
| Site | Formation → projets → un relevé, deux hôtes |
| Intégration | projets/services/relais/README.md |
| Exécution privée | banc/relais/qualifier.sh et son guide |
| Mesures | Comparer → performances → service sur deux hôtes |
| Texte direct | /langage.txt, /llms.txt et /llms.json |
| Sans connexion | Editeur.html et les six ateliers de l’archive |

Les exécutables de l’archive privée Mac portent une signature locale, sans notarisation. Il reste à valider la reprise sur deux machines physiques et à observer le parcours avec des personnes en formation.

### Décision

Cette édition permet un essai privé avec un récepteur de test. Prévoir la panne de la base et une procédure de rapprochement avant de confier au service une opération extérieure irréversible.

Sources · docs/publication-site-2.0-dev.8.md · docs/mesures/distribution-v2.json.

[Atelier](https://sialors.ayinamaerik.workers.dev/formation?projet=relais) · [Cours](https://sialors.ayinamaerik.workers.dev/formation#etape-43) · [Résultats](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#relais) · [Service et client](../projets/services/relais/README.md) · [Architecture](architecture-2.0-dev.8.md) · [Banc à deux hôtes](../banc/relais/README.md) · [Campagnes](../banc/README.md) · [Relevés](mesures/) · [Essais intermédiaires](mesures/dev.8-pilote/README.md) · [Publication](publication-site-2.0-dev.8.md) · [Inventaire](mesures/distribution-v2.json)
