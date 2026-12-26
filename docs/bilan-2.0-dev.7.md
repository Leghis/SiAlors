# SiAlors 2.0.0-dev.7 · Bilan de la tâche 4 du 26 décembre 2026

## Après la coupure.

Une application ajoute une échéance, une durée et des frais. La connexion tombe juste après la validation. Comment reprendre sans perdre les écritures arrivées depuis la sauvegarde ?

- **56** écritures tardives retrouvées sur chaque copie
- **28** dossiers dont les compléments restent à examiner
- **12** éditeurs en ligne avec autocomplétion locale

SQLite et PostgreSQL restituent les décisions attendues. Deux machines virtuelles Linux relisent la copie SQLite. Le temps de travail d’une personne reste à mesurer.

## Deux comptes, un même code.

Deux boutiques ouvrent chacune un dossier R01. L’une ne doit jamais voir le carnet de l’autre. Le changement de schéma doit garder la décision prise pour chaque achat.

### Pourquoi vérifier le montant jusqu’au dernier chiffre ?

```sialors
règle garantie
  entrée montant : décimal
  entrée jours : entier
  si jours > 30 alors proposer "Hors délai"
  si montant > 100.00 alors vérifier
  sinon proposer "Revue simplifiée"
fin
```

| Montant | Jours | Ligne | Conséquence |
|---|---|---|---|
| 100,000000 | 30 | 6 | Le dossier suit la revue simplifiée. |
| 100,000001 | 1 | 5 | Une personne doit vérifier le retour. |
| 100,000001 | 31 | 4 | La première condition signale le retard. |

L’ordre des conditions compte. Arrondir avant de décider déplacerait le deuxième dossier vers la ligne 6. Le service conserve le montant exact, le motif, la ligne et l’empreinte de la règle.

### Reconstituer les comptes

Au départ, les deux comptes ont chacun une commande et un retour. La nouvelle version ajoute 26 retours, fixe une date sur les 28 et corrige deux durées. Cela fait 56 écritures après la migration et 60 reçus en comptant les quatre premières demandes.

L’essai rejoue les mêmes clés. Les deux titulaires retrouvent chacun 14 dossiers et leur propre article. Un second appel identique reprend le reçu d’origine sans ajouter de retour.

Relevés · projets/services/echeances, garantie.sialors et scripts/echeances.py. Tous les dossiers sont fictifs.

## Effacer ou laisser en place ?

Une date indique un jour civil. Une durée compte les secondes. Une clé absente dans la demande de modification a un sens différent d’un effacement ou d’une valeur égale à zéro.

### Calculer le jour civil trente jours après le 30 janvier 2028

```sialors
utiliser temps
programme limite
  soit achat = valeur(temps.lireDate("2028-01-30"))
  afficher temps.ajouterJours(achat, 30)
  afficher temps.secondes(valeur(temps.lireDuree("2 h")))
fin
```

Le terminal et le navigateur affichent 2028-02-29 et 7200. Le 29 février 2100 est refusé. Pour une saisie libre, appeler valide avant valeur. Une durée accepte un entier positif ou nul en s, min, h ou j.

### Si les frais actuels valent 0,000001

| Champ de PATCH | fourni | valide | Frais conservés en base |
|---|---|---|---|
| Clé omise | faux | faux | 0,000001 |
| "frais": null | vrai | faux | NULL |
| "frais": 0 | vrai | vrai | 0 |

Le projet demande au moins un changement par requête. Si la clé des frais est absente, la demande peut porter sur la seule échéance. Les frais négatifs ou supérieurs au montant sont refusés.

Le calendrier va de 0001 à 9999, sans fuseau. En base, un jour devient un entier AAAAMMJJ et un montant un entier de millionièmes. Après écriture, un NULL seul ne révèle plus l’intention de départ.

Relevés · projets/programmes/calendrier, contrat echeances-openapi.json et référence du langage.

## Garder la bonne page.

On recherche les dossiers du 29 février au 31 mars 2028, entre 10 et 100,000001 inclus. Le titulaire est imposé par le service. À date égale, le code départage les lignes.

| Cas | Jour | Montant | Sort du dossier |
|---|---|---|---|
| R01 | 29 février | 10,000000 | Les deux bornes basses sont incluses. |
| R02 | 29 février | 100,000002 | Le montant est trop élevé. |
| R03 | 31 mars | 100,000001 | Les deux bornes hautes sont incluses. |
| R04 | 1er avril | 50,000000 | La date dépasse la période. |
| R05 | Non fixé | 50,000000 | Sans échéance, le filtre l’écarte. |

### Demander la suite

La première page ne donne aucun jour de reprise et laisse le code vide. Pour la suivante, envoyer le jour et le code du dernier résultat ensemble. Le curseur les exclut, dans les deux sens de tri. La limite va de 1 à 200.

Un ajout derrière le curseur pourra apparaître. Un ajout avant lui reste en amont. Si une échéance change entre les lectures, une ligne peut être sautée ou apparaître deux fois. Utiliser une copie figée pour un export exhaustif.

### Retrouver la commande du même titulaire

```sialors
index commande vers commandes avec Rapprochement
```

La déclaration relie deux tables privées. Le moteur vérifie la clé et les deux structures, puis lie les valeurs. Une cible absente est exclue. La jointure n’accorde aucun droit d’écriture et ne supprime aucune ligne en cascade.

Relevés · services/requetes.go, programme/effets.go et les actions filtrer et rapprocher du projet.

## Essayer avant de valider.

Arrêtez le service et les autres clients. Gardez une sauvegarde vérifiée dans un lieu privé. Préparez une copie et le projet cible verrouillé sous le nom suivi.

```sh
siac migration suivi plan --base retours.db
siac migration suivi essayer --base retours.db
siac migration suivi appliquer LOT --base retours.db
siac migration suivi etat --base retours.db
```

| Étape | Ce que l’opérateur vérifie |
|---|---|
| plan | Relire les tables, les index, les quantités et les empreintes. Le service reste arrêté. |
| essayer | Le pilote transforme une copie temporaire puis annule la transaction. Relever l’identifiant rendu. |
| appliquer | Remplacer LOT par cet identifiant. Une divergence exige un nouvel essai et une nouvelle décision. |
| etat | Après une déconnexion, vérifier si la transaction a été validée. Répéter le même lot appliqué ne le double pas. |

### Ce qui reste exclu

L’exercice ajoute trois champs facultatifs en fin de table. Une suppression, un renommage, un déplacement, un changement de clé, de visibilité ou de type appellent une procédure spécifique. Un seul lot peut être actif.

Prévoir la place pour la copie, les journaux et la conservation. Sur PostgreSQL, substituer le nom de la variable de connexion au chemin, conserver les droits dans l’environnement et tester la restauration dans une base distincte.

Relevés · services/plan.go, services/migration.go et procédure détaillée dans projets/services/echeances/README.md.

## Ne pas deviner l’état de la base.

Treize interruptions contrôlées et quatre arrêts brutaux de processus éprouvent le passage au nouveau schéma et le retour sur chaque pilote.

| Dernière opération | État attendu | Suite possible |
|---|---|---|
| Ajout en cours | Initial | Refaire l’essai après contrôle de la copie. |
| Validation terminée | Appliqué | Relire le lot et les reçus. Éviter un second ajout. |
| Retrait en cours | Appliqué | Vérifier les écritures tardives avant de revenir. |
| Retour validé | Revenu | Relire les champs archivés. Rouvrir l’ancien projet. |

```sh
siac migration suivi rapprocher LOT --base retours.db
siac migration suivi relire LOT --base retours.db
siac migration suivi retour LOT --base retours.db
```

Avant le retour, garder aussi la sauvegarde récente. Relire donne au plus 50 mutations. Passer la valeur de suite après LOT pour continuer. Une modification garde les deux états. Une suppression conserve la dernière ligne dans le journal.

Le compteur et le lien au reçu bloquent le retour si une mutation ou sa réponse manque. La base garde les compléments dans une table privée vérifiée. Le premier schéma retrouve les lignes actuelles, y compris l’effet des suppressions.

Les écritures manuelles hors service échappent à ce contrôle. Limiter l’accès aux copies et aux journaux, décider de leur durée de conservation et contrôler les livraisons externes avant toute répétition.

Relevés · services/migration_test.go et scripts/echeances.py. Arrêt de processus, sans simulation de panne physique.

## Jusqu’à la première réponse HTTP.

Les deux exécutables de la dev.6 ouvrent chacun leur base. La dev.7 migre, ajoute les écritures et sauvegarde. Sur une autre copie, la dev.7 reprend, revient au premier schéma et laisse la dev.6 relire les données.

| Base | Outil | Essai | Ajout | Copie | Reprise | Retour |
|---|---|---|---|---|---|---|
| SQLite · A | sialors | 8,938 | 9,667 | 10,755 | 17,851 | 11,880 |
| SQLite · A | siac | 9,339 | 10,352 | 10,215 | 20,051 | 12,214 |
| PostgreSQL · A | sialors | 14,372 | 21,224 | 39,539 | 48,983 | 19,155 |
| PostgreSQL · A | siac | 15,418 | 18,940 | 34,281 | 77,680 | 28,821 |
| SQLite · B | sialors | 14,438 | 10,454 | 11,321 | 21,047 | 21,110 |
| SQLite · B | siac | 9,413 | 10,823 | 19,680 | 45,161 | 49,263 |
| PostgreSQL · B | sialors | 42,993 | 18,815 | 55,265 | 47,552 | 22,124 |
| PostgreSQL · B | siac | 14,812 | 18,893 | 32,115 | 79,344 | 38,509 |

Chaque valeur en millisecondes correspond à un passage. A et B désignent les deux campagnes. La copie mesure la fabrication de la sauvegarde. La reprise commence à sa restauration et se termine à la première lecture HTTP vérifiée, après le contrôle du lot et le démarrage.

### Les quatre observations de chaque pilote

Les temps observés vont sur SQLite de 17,851 à 45,161 ms et sur PostgreSQL de 47,552 à 79,344 ms. L’essai utilise une copie SQLite locale et une restauration PostgreSQL par pg_restore, dans une base vide du même serveur.

La vérification des 28 dossiers, des 28 avis, des 28 événements et du journal complet suit la première réponse. Le temps pour détecter la panne, décider, transférer la sauvegarde ou obtenir les accès reste hors mesure.

Pendant les tests du site, deux séries de contrôle ont donné 21,585 à 62,150 ms sur SQLite et 55,624 à 84,185 ms sur PostgreSQL.

Relevés · restauration-v2.json, sa confirmation et dev.7-controle/reprises-v2.json. Un seul Mac, connexion locale.

## Changer de système et relire.

Une copie SQLite de 225 280 octets produite sur Mac est transférée à deux machines virtuelles Linux sans réseau. Le programme de reprise reçoit aussi l’inventaire attendu et les deux versions du projet.

| Linux | Reprise ms | Retours | Avis | Événements | Reçus | Écritures |
|---|---|---|---|---|---|---|
| arm64 · A | 132,215 | 28 | 28 | 28 | 60 | 56 |
| amd64 · A | 147,080 | 28 | 28 | 28 | 60 | 56 |
| arm64 · B | 128,674 | 28 | 28 | 28 | 60 | 56 |
| amd64 · B | 192,315 | 28 | 28 | 28 | 60 | 56 |

### Ce que mesure l’invité

Le chronomètre part à la copie du fichier en mémoire dans l’invité, inclut le contrôle des empreintes et l’ouverture du service, puis s’arrête après la première action vérifiée en appel direct. Le démarrage de la machine et le transfert sont exclus.

Le programme vérifie ensuite tous les retours des deux titulaires, relit le journal sur deux pages de 50 et 6 mutations et revient au premier schéma. Il compare de nouveau le journal et relit les 28 retours avec le projet initial.

### Ce qui demande une décision

Les 28 dossiers ont une échéance que le premier schéma ne sait pas afficher. Le responsable examine les compléments conservés, puis décide lesquels réutiliser ou corriger. Aucune réinjection ne se fait automatiquement.

Il s’agit de machines virtuelles sur le même hôte. L’essai ne mesure ni l’intervention d’une personne ni une reprise sur un deuxième site physique. PostgreSQL a été restauré sur le Mac.

Pendant les tests du site, les quatre autres redémarrages ont pris 175,944 à 355,242 ms. Le contrôle du contenu reste identique.

Relevés · reprise-linux-v2.json, sa confirmation, dev.7-controle/reprises-v2.json et scripts/reprise_linux.go.

## Quand la mer monte.

Dans la galerie, choisissez « Faire émerger une île ». À la ligne 2, changez le niveau de la mer de 5 à 10. Combien de parcelles restent au-dessus de l’eau ?

```sialors
soit mer = 5
afficher quotient(240, 12 + a) + quotient(120, 8 + b) + roche - mer
```

La ligne 8 donne une hauteur relative pour chacune des 361 parcelles. La carte vue de dessus colore en bleu les valeurs négatives ou nulles. Le nombre de parcelles émergées passe de 251 à 99. La galerie utilise les mêmes nombres pour dessiner le relief en perspective.

### Trois autres expériences parmi les 24 programmes

| Exemple | Changer | Observer |
|---|---|---|
| Métro | 12 minutes deviennent 2 | Le meilleur trajet passe de 14 à 9 minutes. |
| Arbre | 8 étages deviennent 6 | Le nombre de branches passe de 255 à 63. |
| Sonar | 60 devient 20 | L’anomalie signalée disparaît. |

Le parcours de formation réunit 42 exercices de programmation et 24 leçons sur les règles. Pour le réseau, le navigateur vérifie les permissions demandées. Seul le terminal peut ouvrir le port.

Relevés · exemples/panorama, site/verifier-panorama.mjs et site/tests/panorama.mjs.

## Écrire avec les noms du projet.

Dans l’éditeur du calendrier, tapez un point après temps. Le module importé propose ses opérations. Dans la fonction echeance, tapez r. pour retrouver les champs de Retour.

```sialors
fonction echeance(r : Retour) : date
  retourner temps.ajouterJours(r.achat, 30)
fin
```

Après la virgule, l’aide attend un entier. Elle privilégie les noms du fichier et les membres des modules ouverts. Les opérations réseau suggérées tiennent compte du protocole déclaré et ne donnent aucun droit.

| Geste | Effet attendu |
|---|---|
| Une lettre ou un point | Proposer des noms compatibles avec l’emplacement. |
| Compléter ou Ctrl + Espace | Demander les suggestions, même si Auto est coupé. |
| Flèches, puis Entrée ou Tab | Sélectionner et insérer. Un toucher permet aussi de choisir. |
| Tab et Maj + Tab | Parcourir les champs et reporter les noms liés. |
| Échap | Fermer l’aide sans modifier le texte. |
| Annuler, puis rétablir | Retrouver le mot initial, puis le remplacement. |

L’aide reste locale. Les 119 cas vérifient notamment les accents, les portées, les signatures, les commentaires et les chaînes. Les 12 éditeurs ont été essayés sur 15 parcours avec trois moteurs de navigateur.

L’analyse du texte saisi est partielle. Vérifiez ensuite le programme entier avec le moteur. Pour travailler sans réseau, ouvrez Editeur.html avec le fichier principal et ses modules. Ctrl ou ⌘ + S télécharge une copie du fichier actif.

Relevés · site/src/suggestions.mjs, site/src/completion.mjs, site/tests/suggestions.mjs et completion.mjs.

## Trois essais à refaire soi-même.

Ouvrez Formation, puis le projet sur les échéances. Le parcours commence par une coupure simulée. Les deux exercices suivants exécutent du vrai SiAlors dans le navigateur.

### 1. Choisir quand le service perd sa réponse

Essayez le changement sur copie. Interrompez avant la validation, consultez l’état et reprenez. Refaites le parcours avec une coupure juste après la validation. Le second passage retrouve le changement déjà appliqué.

### 2. Modifier le dernier chiffre

| Retour | Situation | Décision initiale |
|---|---|---|
| P1 | 29 février · 10 | Retenu au premier jour. |
| P2 | 31 mars · 100,000002 | Écarté ligne 7, au-dessus du plafond. |
| P3 | 1er mars · 12,50 | Écarté ligne 5, autre titulaire. |
| P4 | 1er avril · 40 | Écarté ligne 6, après la période. |
| P5 | 31 mars · 100,000001 | Retenu au plafond inclus. |

Portez le maximum à 100,000002. Le nombre de retours retenus passe de deux à trois. Sélectionnez P2 pour retrouver la ligne exécutée et son effet.

### 3. Changer le programme

Dans la fonction echeance, remplacez 30 par 31, puis exécutez. La date passe du 29 février au 1er mars. Effacez le nom du champ après r. et réinsérez achat depuis les propositions.

La simulation n’ouvre aucune base. L’archive permet de refaire l’exercice sans connexion. L’export reste sur l’appareil.

Relevés · formation?projet=echeances, projets/controles/periode.csv et projets/programmes/calendrier.

## Le prix des trois règles.

Pour chaque situation, les quatre programmes reçoivent les mêmes 10 000 lignes en mémoire. Nous contrôlons l’action, la proposition et le numéro de ligne de chaque réponse après la mesure.

| Lot | SiAlors | Go | JavaScript | Python | P95 SiAlors |
|---|---|---|---|---|---|
| Délai · A | 1,828 | 0,471 | 1,281 | 5,042 | 2,333 |
| Période · A | 0,761 | 0,081 | 0,137 | 1,565 | 1,153 |
| Écriture · A | 0,598 | 0,102 | 0,159 | 1,434 | 1,036 |
| Délai · B | 1,827 | 0,475 | 1,277 | 5,086 | 2,338 |
| Période · B | 0,740 | 0,073 | 0,133 | 1,518 | 1,077 |
| Écriture · B | 0,571 | 0,077 | 0,152 | 1,390 | 0,948 |

Médianes en millisecondes par lot et 95ᵉ centile de SiAlors. Chaque campagne fait varier huit fois l’ordre de passage. Trois tours de chauffe puis quinze mesures par ordre donnent 120 durées. Les lectures de fichiers, le réseau et SQL sont exclus.

Dans chacun de ces six essais, Go direct est le plus rapide, suivi de JavaScript, de SiAlors puis de Python. Le coût du calcul du délai est le plus élevé des trois règles pour SiAlors.

### Quelles réponses conserver ?

| Cas | Conserver | Proposer | Vérifier |
|---|---|---|---|
| Délai | 3 355 | 5 537 | 1 108 |
| Période | 6 773 | 3 227 | 0 |
| Écriture | 4 079 | 1 016 | 4 905 |

Le rapprochement lit un reçu, un événement, deux montants et la présence d’un complément. Il vérifie une règle isolée. La restauration et la relecture du journal sont mesurées séparément.

Relevés · donnees-v2.json et sa confirmation. Mac arm64, Go 1.27.5, Node 24.19.0 et Python 3.14.6.

## Aller au-delà du 18 000ᵉ résultat.

Sur 48 000 retours, deux titulaires ont chacun 24 000 lignes, dont 20 308 admissibles. Les deux bases rendent les mêmes pages de 50 lignes. Les valeurs sont des millisecondes par page.

| Base | Index | Début | 18 000 | Inverse | OFFSET | P95 à 18 000 |
|---|---|---|---|---|---|---|
| SQLite A | sans | 2,097 | 1,464 | 1,498 | 11,379 | 1,515 |
| SQLite A | avec | 0,207 | 0,216 | 0,213 | 4,060 | 0,401 |
| PostgreSQL A | sans | 4,690 | 2,031 | 2,103 | 7,762 | 2,331 |
| PostgreSQL A | avec | 0,269 | 0,284 | 0,277 | 4,001 | 0,434 |
| SQLite B | sans | 2,127 | 1,494 | 1,529 | 11,469 | 1,679 |
| SQLite B | avec | 0,209 | 0,218 | 0,215 | 4,071 | 0,425 |
| PostgreSQL B | sans | 4,676 | 1,999 | 2,079 | 7,694 | 2,190 |
| PostgreSQL B | avec | 0,270 | 0,282 | 0,275 | 3,970 | 0,481 |

Chaque case résume 60 lectures. Les quatre premières mesures de temps donnent la médiane. Le P95 porte sur le curseur croissant en profondeur. La lecture inclut droits, transaction et JSON. Le témoin OFFSET mesure du SQL direct.

Le premier essai SQLite avec index prenait 1,071 puis 1,076 ms en profondeur. Resserrer la borne au jour du curseur avant de comparer le couple jour et code réduit les lignes parcourues. Les deux séries finales restent sous 0,220 ms sur ce poste.

Relevés · requetes-v2.json, sa confirmation et dev.7-pilote. Un lecteur à la fois, sans réseau distant.

## Combien faut-il relire ?

Le classifieur embarqué conserve ses deux réglages. Les mêmes 100 réclamations fictives de confirmation servent aux deux campagnes. Le temps par message est en microsecondes, sans intervention humaine.

| Réglage | Justes | Graves | Autres erreurs | À relire | Médiane | P95 |
|---|---|---|---|---|---|---|
| Prudent A | 6 | 0 | 0 | 94 | 7,08 | 8,96 |
| Élargi A | 22 | 3 | 0 | 75 | 6,92 | 8,50 |
| Prudent B | 6 | 0 | 0 | 94 | 6,92 | 8,50 |
| Élargi B | 22 | 3 | 0 | 75 | 7,04 | 8,67 |

L’accord de deux avis ne garantit pas le bon sujet. Le réglage élargi laisse moins de dossiers à relire mais produit trois erreurs graves. Le réglage prudent garde 94 dossiers pour une personne. Aucun entraînement expérimental externe n’entre dans ces mesures.

### Quatre calculs indépendants

| Cas | Entrées | SiAlors | Go | JavaScript | Python |
|---|---|---|---|---|---|
| Volume · A | 6 000 | 78,477 | 71,793 | 397,183 | 730,565 |
| Alerte · A | 6 000 | 0,770 | 0,037 | 0,075 | 0,981 |
| Avis · A | 200 | 0,108 | 0,110 | 0,188 | 0,510 |
| Accord · A | 10 000 | 0,639 | 0,072 | 0,118 | 1,260 |
| Volume · B | 6 000 | 78,444 | 71,659 | 396,033 | 729,102 |
| Alerte · B | 6 000 | 0,769 | 0,038 | 0,074 | 0,979 |
| Avis · B | 200 | 0,110 | 0,110 | 0,194 | 0,505 |
| Accord · B | 10 000 | 0,636 | 0,072 | 0,118 | 1,263 |

Médianes en millisecondes par lot. Le volume est une prévision, l’alerte surveille les écarts. L’avis classique et l’accord sur cinq faits ne reproduisent pas à eux seuls le travail de supervision.

Relevés · classement-v2.json et vigilance-temps-v2.json, premières séries et confirmations.

## Les seize métiers restent mesurés.

Chaque politique compare les décisions avant et après sur 10 000 dossiers. Les 20 000 avis de chaque scénario ont été contrôlés. Les temps médians en millisecondes proviennent de cent séries.

| Métier | SA 1 | Go 1 | SA 2 | Go 2 | SA 4 | Go 4 |
|---|---|---|---|---|---|---|
| Support | 0,304 | 0,288 | 0,171 | 0,167 | 0,109 | 0,111 |
| Réponses | 0,318 | 0,384 | 0,181 | 0,214 | 0,115 | 0,135 |
| Stock | 0,364 | 0,393 | 0,205 | 0,219 | 0,127 | 0,137 |
| Brouillon | 0,279 | 0,327 | 0,162 | 0,184 | 0,105 | 0,119 |
| Cadence | 0,386 | 0,404 | 0,217 | 0,224 | 0,134 | 0,139 |
| Échéance | 0,384 | 0,499 | 0,217 | 0,272 | 0,134 | 0,164 |
| Export | 0,352 | 0,371 | 0,199 | 0,207 | 0,127 | 0,131 |
| Qualité | 0,370 | 0,394 | 0,206 | 0,220 | 0,129 | 0,138 |
| Location | 0,547 | 1,296 | 0,297 | 0,682 | 0,175 | 0,371 |
| Entretien | 0,859 | 1,668 | 0,451 | 0,883 | 0,256 | 0,471 |
| Achats | 0,373 | 0,414 | 0,207 | 0,227 | 0,130 | 0,142 |
| Tri | 1,969 | 2,259 | 1,016 | 1,151 | 0,547 | 0,619 |
| Recours | 0,899 | 1,441 | 0,473 | 0,748 | 0,266 | 0,410 |
| Cartons | 0,350 | 0,400 | 0,198 | 0,221 | 0,126 | 0,138 |
| Doublons | 2,965 | 3,948 | 1,530 | 1,956 | 0,804 | 1,078 |
| Relais | 1,456 | 4,173 | 0,758 | 2,100 | 0,413 | 1,074 |

SA désigne SiAlors. Le chiffre indique le nombre de processeurs logiques. La médiane de SiAlors est plus basse dans 15 cas sur 16 avec un processeur, 15 avec deux et 16 avec quatre.

Les deux programmes lisent le texte déjà en mémoire. Le disque, la compilation et la comparaison exhaustive des réponses restent hors du chronomètre. Les plafonds de processeurs sont les mêmes des deux côtés.

Relevés · duel-v2.json, deux-v2.json et comparatif-v2.json. Le comparatif à quatre langages conserve chaque résultat.

## Dix mille valeurs par fichier.

Chaque programme lit les valeurs et écrit sa réponse en mémoire. Le calcul spécialisé de Go combine lecture et traitement. Les temps ci-dessous sont les médianes de 40 fichiers, en microsecondes.

| Situation | SiAlors | Go optimisé | JavaScript | Python |
|---|---|---|---|---|
| capteurs | 100,81 | 204,60 | 4 984,58 | 6 465,50 |
| commandes | 206,19 | 324,02 | 922,23 | 1 981,94 |
| froid | 74,69 | 190,77 | 664,75 | 1 291,15 |
| expeditions | 211,94 | 331,60 | 985,54 | 1 950,62 |
| retards | 103,81 | 208,81 | 943,48 | 1 415,21 |
| energie | 228,88 | 354,08 | 1 206,94 | 2 151,25 |
| attente | 83,52 | 200,27 | 830,29 | 978,62 |
| stock | 172,60 | 275,42 | 776,65 | 1 562,38 |
| equipes | 98,94 | 200,00 | 745,62 | 1 036,56 |
| report | 174,96 | 276,08 | 917,60 | 1 468,69 |
| cartons | 150,94 | 270,88 | 789,67 | 1 373,96 |
| thermostat | 129,56 | 214,85 | 757,94 | 1 558,69 |
| palettes | 114,52 | 277,27 | 901,23 | 1 279,90 |
| garantie | 116,19 | 186,73 | 716,50 | 1 273,88 |
| franchise | 89,17 | 130,62 | 832,52 | 1 218,31 |
| alerte | 66,10 | 67,08 | 694,62 | 771,27 |
| tarifs | 116,10 | 178,75 | 753,77 | 758,42 |
| plafond | 76,88 | 148,73 | 631,73 | 1 041,69 |

Sur une autre série de 1 200 fichiers par situation, SiAlors devance Go optimisé sur 18 médianes, 18 P95 et 17 P99 sur 18. Le fichier compte des lignes et des unités différentes selon le scénario.

Relevés · flux-v2.json et latences-v2.json. Les 18 identifiants correspondent aux programmes du dossier banc/flux.

## Où le P99 augmente-t-il ?

Le P99 augmente dans les deux séries sur 4 scénarios. Les fichiers concernés sont « energie », « equipes », « report », « franchise ». Chaque colonne indique des microsecondes par fichier.

| Fichier | Dev.6 · A | Dev.7 · A | Dev.6 · B | Dev.7 · B |
|---|---|---|---|---|
| capteurs | 118,6 | 139,5 | 139,4 | 138,7 |
| commandes | 232,8 | 238,4 | 239,8 | 235,6 |
| froid | 97,0 | 92,1 | 99,5 | 93,5 |
| expeditions | 252,2 | 245,3 | 357,5 | 342,0 |
| retards | 149,7 | 147,4 | 270,4 | 317,8 |
| energie | 277,4 | 414,0 | 345,8 | 428,0 |
| attente | 121,4 | 95,8 | 122,4 | 98,5 |
| stock | 247,2 | 222,0 | 311,9 | 324,7 |
| equipes | 145,9 | 147,2 | 151,7 | 158,1 |
| report | 204,6 | 211,2 | 213,3 | 236,8 |
| cartons | 288,3 | 364,8 | 212,8 | 188,3 |
| thermostat | 200,2 | 176,7 | 150,0 | 158,8 |
| palettes | 165,5 | 169,1 | 167,0 | 165,3 |
| garantie | 172,8 | 163,8 | 162,8 | 172,4 |
| franchise | 129,0 | 140,1 | 129,5 | 143,3 |
| alerte | 97,8 | 92,3 | 119,8 | 114,8 |
| tarifs | 128,0 | 144,3 | 130,5 | 130,0 |
| plafond | 196,2 | 181,9 | 198,7 | 195,5 |

Après tri des 1 200 durées, le P99 est la 1 188ᵉ valeur. Sur les retards, le P99 baisse au premier essai et monte au second. Les différences peuvent venir de la charge du poste. Les ralentissements reproductibles méritent un examen séparé.

Relevés · latences-v2.json et dev.7-confirmation/latences-v2.json. Deux campagnes, chacune sur 21 600 fichiers.

## Le tri dépend des destinations.

Les quatre fichiers contiennent chacun 10 000 colis. Les deux campagnes comprennent soixante lots par situation. Les durées médianes sont en millisecondes.

| Profil | Dev.6 | Dev.7 | Go | JavaScript | Python |
|---|---|---|---|---|---|
| Équilibre | 4,370 | 4,568 | 1,677 | 3,680 | 4,435 |
| Villes vides | 3,924 | 3,778 | 1,647 | 3,615 | 4,239 |
| Pointe | 4,409 | 3,681 | 1,884 | 3,742 | 4,088 |
| Tarifs JSON | 12,702 | 12,792 | 5,947 | 4,240 | 11,164 |

Quand une ville concentre les colis, toutes les autres destinations doivent rester visibles. Pour les tarifs, chaque groupe et chaque réponse JSON sont rapprochés hors chronomètre.

La médiane augmente dans les deux campagnes pour « Équilibre », « Tarifs JSON ».

### Les mêmes numéros dans une collection

| Identifiants | Dev.6 | Dev.7 | Go | Go dense |
|---|---|---|---|---|
| Courants | 88,75 | 89,12 | 429,10 | 120,29 |
| Décalés | 240,56 | 243,94 | 467,40 | 146,67 |
| Dispersés | 206,46 | 205,25 | 509,54 | 294,25 |
| Concentrés | 154,40 | 150,71 | 508,67 | 161,27 |

Relevés · Dernier tableau en µs par lot. Voir destinations-v2.json, sa confirmation, quais-v2.json et variations-v2.json.

## De l’erreur à la correction.

L’éditeur ouvre le même fichier, signale la même position et reçoit la même correction. Les lecteurs sialors et siac ont été testés. Voici les médianes de siac, en microsecondes.

| Fichier | Erreur 6 | Erreur 7 | Corrigé 6 | Corrigé 7 |
|---|---|---|---|---|
| tri · A | 83,02 | 83,15 | 28,46 | 28,54 |
| relais · A | 94,90 | 96,42 | 38,00 | 35,83 |
| colisage · A | 66,63 | 67,40 | 29,12 | 28,94 |
| tri · B | 87,58 | 82,29 | 27,42 | 27,02 |
| relais · B | 121,17 | 119,17 | 50,62 | 39,90 |
| colisage · B | 82,71 | 82,71 | 35,69 | 35,98 |

### Compiler neuf sources identiques

| Source | Dev.6 A | Dev.7 A | Dev.6 B | Dev.7 B |
|---|---|---|---|---|
| colisage | 8,06 | 9,08 | 7,48 | 7,50 |
| tri | 8,58 | 9,12 | 8,44 | 8,00 |
| relais | 14,83 | 13,90 | 12,42 | 12,29 |
| remises | 13,83 | 14,48 | 12,54 | 12,46 |
| anomalies | 15,94 | 14,85 | 13,19 | 14,31 |
| stable | 16,62 | 17,35 | 16,10 | 16,42 |
| boutique | 48,29 | 51,00 | 48,35 | 45,56 |
| achats | 182,75 | 180,10 | 168,04 | 161,98 |
| compilateur | 797,19 | 704,48 | 687,77 | 684,94 |

Deux campagnes de 160 mesures par lecteur et par source. Pour retrouver une ancienne compilation, le cas achats conserve sa source historique. Les services actuels ont leurs propres contrôles.

Relevés · editeurs-v2.json et sa confirmation, mediane160-v2.json et seconde-v2.json. Les deux tableaux sont en µs.

## Les rafales varient selon l’essai.

Cent connexions soumettent 10 000 messages avec SQLite. Les mêmes clés et contenus sont vérifiés. Chaque campagne compte 24 passages en continu et douze en rafales.

| Régime | Dev.6 /s | Dev.7 /s | Débit | P99 · 6 | P99 · 7 |
|---|---|---|---|---|---|
| Continu A | 106 914 | 98 860 | -7,53 % | 1,926 | 2,117 |
| Continu B | 123 507 | 123 521 | +0,01 % | 1,726 | 1,801 |
| Continu C | 124 990 | 124 271 | -0,58 % | 1,720 | 1,749 |
| Rafales A | 102 964 | 102 772 | -0,19 % | 1,452 | 1,391 |
| Rafales B | 101 789 | 92 522 | -9,10 % | 1,508 | 1,861 |
| Rafales C | 107 452 | 108 664 | +1,13 % | 1,234 | 1,234 |

Le débit est exprimé en reçus par seconde. Un résultat élevé est préférable. Le P99 est la médiane des P99 par passage, en millisecondes. Le contrôle C, sans autre banc en parallèle, ne retrouve pas la baisse en rafales des séries A et B. La charge du poste a varié pendant les essais.

### Calculer puis écrire les décisions

| Métier | Changements | Identiques | Calcul ms | JSON ms |
|---|---|---|---|---|
| Retours · A | 3 093 | 6 907 | 0,485 | 5,222 |
| Support · A | 1 819 | 8 181 | 0,525 | 5,070 |
| Retours · B | 3 093 | 6 907 | 0,489 | 5,214 |
| Support · B | 1 819 | 8 181 | 0,533 | 5,061 |

Après redémarrage, les 10 000 reçus de retour ont été rapprochés des décisions initiales. La comparaison de 20 000 avis sur 100 pages conserve toutes les tables et tous les messages. Les dossiers inchangés figurent aussi dans le rapport.

Relevés · continu-v2.json, rafales-v2.json, avis-v2.json et confirmations. Contrôle supplémentaire dans dev.7-controle.

## Retrouver la même édition partout.

Les quatre pieds de page conduisent au journal. La première fiche ouvre le projet des échéances. La version des ateliers, du moteur WebAssembly et de la documentation des assistants doit être identique.

| Point de contrôle | Contenu vérifié |
|---|---|
| Moteur | Deux lecteurs, compilation reproductible, isolation, droits, refus, erreurs et décimaux. |
| Compatibilité | Seize états antérieurs de la 0.9.0 à la dev.6, dont l’interruption et le retour. |
| Navigateur | Chrome, WebKit et Firefox. Douze éditeurs, quinze parcours de saisie et 119 contextes. |
| Site | 24 exemples, 66 exercices, deux thèmes, clavier, zoom et mouvements réduits dès 320 px. |
| Archives | Un éditeur et cinq ateliers autonomes. Version et intégrité des distributions privées. |

Le Worker statique n° 45 dessert 100 % du trafic. Les 428 fichiers publics correspondent à la construction locale. Le contrôle inclut les 133 redirections et la page d’erreur. Seul le manifeste du site et ses règles sont déployés.

### Lire la référence sans interface graphique

Les contrôles vérifient les réponses GET et HEAD de 177 ressources, dont /langage.txt, /llms.txt et /formation.txt. Si un lecteur filtre le domaine, la branche main du dépôt Leghis/SiAlors propose les mêmes contenus.

Cette version reste expérimentale. Les exercices, les mesures sur un poste et les contrôles automatisés ne remplacent pas un essai de reprise supervisé sur l’infrastructure de destination.

Relevés · docs/publication-site-2.0-dev.7.md, docs/mesures/distribution-v2.json et banc/README.md.

[Galerie](https://sialors.ayinamaerik.workers.dev/#comprendre) · [L’île](https://sialors.ayinamaerik.workers.dev/?programme=relief#comprendre) · [Formation](https://sialors.ayinamaerik.workers.dev/formation) · [Atelier après la coupure](https://sialors.ayinamaerik.workers.dev/formation?projet=echeances) · [Résultats par scénario](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#donnees) · [Architecture](architecture-2.0-dev.7.md) · [Procédure sur copie](../projets/services/echeances/README.md) · [Reproduction](../banc/README.md) · [Publication](publication-site-2.0-dev.7.md) · [Inventaire](mesures/distribution-v2.json)
