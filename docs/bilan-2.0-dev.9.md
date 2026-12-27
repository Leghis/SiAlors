# SiAlors 2.0.0-dev.9 · Bilan de la tâche 6 du 27 décembre 2026

## Du premier essai au calcul autonome.

SiAlors sait désormais livrer certains calculs sans sa machine d’exécution. Le circuit de conduite montre ce que cela change et où s’arrête cette autonomie.

- **25** exemples modifiables, avec deux entrées chacun
- **78** activités réparties en 17 chapitres
- **3** cibles de poste sur un seul ordinateur physique

Le calcul, ses tests et ses limites se vérifient sur le poste. Les applications avec services, stockage ou intelligence locale gardent le moteur SIA2. La dev.9 reste une version d’essai.

## Pour quels projets ?

Un projet peut être utile et complexe avec un langage encore expérimental. La question décisive est ce que l’on peut vérifier avant de lui confier un travail.

### Un projet personnel que je lancerais

Une station d’observation rassemble des mesures fictives. Un programme valide les valeurs, les regroupe par jour et repère les écarts. Un service reçoit les relevés. Un reçu permet de vérifier ce qui a été enregistré après une coupure. Les calculs purs se testent séparément.

| Besoin | Outil | Contrôle à conserver |
|---|---|---|
| Explorer une formule | Site ou éditeur local | Modifier une entrée et lire la sortie |
| Livrer un calcul fixe | siac natif | Vérifier les limites et le résultat |
| Lire et écrire des données | siac compiler | Lister les droits et tester la reprise |
| Brancher une application | JSON ou service | Tester le contrat et les erreurs |
| Étudier un modèle | IA locale | Séparer erreurs, incertitude et coût |

### Ce que je garderais sous contrôle

Je choisirais SiAlors pour ce projet, avec des fichiers fictifs et des tests de bout en bout. Les interfaces JSON permettent aussi de garder une interface graphique ou un service existant dans un autre langage.

Un usage critique demande des garanties supplémentaires sur le déploiement, les données réelles et la reprise. Aucun essai de cette édition ne qualifie la commande d’une voiture, le traitement d’urgences ou un service sans supervision.

Sources · docs/installation.md · docs/calcul-natif.md · docs/revue-independante.md.

## Quand faut-il laisser passer ?

Sur un circuit fictif, des travaux occupent la voie de droite. Pour contourner le chantier, la voiture blanche doit tenir compte d’un véhicule qui arrive sur sa gauche.

### Relire la décision dans le programme

La ligne 2 fixe la durée du rouge à 46 pas. Le programme fournit cinq positions par seconde. Il calcule d’abord l’écart à la voiture bleue, puis le déport et la vitesse. Les trois images proviennent de sa sortie.

```sialors
si ecart = 0 et non libre alors
  cible devient chantier - 1800
  choix devient "Laisser passer"
```

Dans l’extrait, 1 800 centimètres représentent 18 m. En choisissant une cible en amont des travaux, la voiture ralentit. Quand l’intervalle se libère, le déplacement latéral prend 16 pas. Le calcul complet vérifie le feu, la zone de travaux et la proximité du voisin.

### Ce qui est simulé

La position du voisin et l’état du feu sont connus. La scène projette les positions et interpole les déplacements entre deux relevés. Aucun capteur, moteur de perception ou véhicule réel n’est connecté.

Sources · exemples/panorama/conduite.sialors · site/src/conduite.mjs.

## Un seul nombre change le trajet.

Remplacez 46 par 0 à la ligne 2. Les deux images montrent l’approche du même chantier. Observez qui se trouve à gauche et la consigne choisie.

| Départ | Durée | Arrêt au feu | Distance | Opérations |
|---|---|---|---|---|
| Au rouge | 34,0 s | 2,6 s | 215,00 m | 20 179 |
| Au vert | 23,4 s | 0,0 s | 213,72 m | 13 676 |

Au premier départ, le centre du véhicule s’arrête à 47,72 m. Le voisin le rattrape avant les travaux. Au second, le véhicule arrive plus tôt et commence son déport sans attendre. Les deux arrivées respectent la marge finale du programme.

Les 51 durées du rouge, de 0 à 50 pas, donnent 6 999 positions contrôlées. Les valeurs −1 et 51 sont refusées. Les courbes de vitesse et de position latérale permettent de revenir sur chaque pas, puis de retrouver la ligne qui a produit la consigne.

Sources · conduite-v2.json · banc/distribution/conduite.py · site/tests/conduite.mjs.

## Un dessin doit expliquer le calcul.

Une île répond à une montée de la mer. Une carte change quand une ligne de métro rouvre. Les chiffres viennent du programme dans les deux cas.

Sur 361 parcelles, l’eau gagne 152 cases. Le curseur reconstruit le relief dans l’ordre où SiAlors émet les hauteurs. Les compteurs donnent les terres restantes.

La durée entre Jardin et Phare passe de 12 à 2 minutes. Le trajet optimal gagne cinq minutes. Les sept durées affichées sont produites par le fichier que l’on peut modifier et télécharger.

Sources · docs/relecture-2.0-dev.9.md · site/tests/panorama.mjs.

## De la première ligne au projet.

Deux parcours se reprennent séparément. L’un explique comment écrire un programme. L’autre apprend à rédiger une règle, à la tester et à expliquer un refus.

| Niveau | Programmes · 12 chapitres | Règles · 5 chapitres |
|---|---|---|
| Découverte | 1 à 14 · valeurs, boucles, tests | 1 à 5 · conditions et calculs |
| Pratique | 15 à 37 · données, types, IA | 6 à 14 · refus, droits et délais |
| Avancé | 38 à 45 · accès, API, reprise | 15 à 24 · agents et relecture |
| Projet | 46 à 54 · simuler, compiler | Intégration après la leçon 24 |

### Une progression que l’on peut reprendre

Les 17 chapitres donnent leur objectif et leur niveau. Les 15 chapitres qui ont un précédent permettent de retrouver les acquis utiles. Le plan garde les anciens liens et les exercices réussis. Chaque activité présente du code modifiable, une consigne et un moyen de vérifier le travail.

Les neuf dernières étapes reprennent les notions dont la simulation a besoin. On calcule d’abord une distance, puis une décision et un déport. Les dernières étapes isolent le calcul, fixent sa précision et son budget, exécutent les tests et permettent d’exporter les deux sources.

La référence reste nécessaire pour les options du terminal, les pilotes et la mise en service sur plusieurs postes. L’ordre des notions est contrôlé dans le cours. Son efficacité pédagogique reste à évaluer avec des personnes.

Sources · site/src/bases.mjs · site/src/lecons.mjs · site/tests/progression.mjs.

## Trois façons de livrer un calcul.

Un même fichier peut s’exécuter dans SiAlors, devenir une application avec SIA2 ou passer par le compilateur C du poste.

### Rejouer le premier exemple

```sh
source=exemples/panorama/conduite.sialors
bin/siac executer "$source" > mesures.txt
bin/siac compiler "$source" circuit-sia2
bin/siac emettre-c "$source" trajet.c
bin/siac natif "$source" circuit
./circuit > resultat.txt
cmp mesures.txt resultat.txt
```

Exécuter depuis le dépôt construit, dans un répertoire où les sorties sont libres. Les commandes de calcul refusent une destination déjà occupée. Un contrôle cmp silencieux avec un code de retour nul confirme l’identité des deux sorties.

| Commande | Produit | Ce qu’il faut pour l’utiliser |
|---|---|---|
| compiler | Programme avec SIA2 | Même système et architecture |
| emettre-c | Source C autonome | Compilateur C pour le construire |
| natif | Exécutable du poste | Bibliothèques système compatibles |

### Ce qui change pour la personne qui installe

Le fichier natif du circuit écrit les positions et les décisions. Il fonctionne sans Go, sans les sources SiAlors et sans l’éditeur. L’image de la route vient du lecteur du site. L’exécutable en terminal ne contient aucune fenêtre.

Le navigateur permet de vérifier et de télécharger du code. La fabrication de l’application native se fait localement avec Clang ou GCC et des entiers de 128 bits.

Sources · docs/calcul-natif.md · cmd/sialors/cible_c.go.

## Quelles opérations passent en C ?

Le projet est d’abord lu, typé et lié. Le générateur vérifie chaque fonction, y compris les tests. Les instructions admissibles deviennent des calculs et des branches directs.

| Famille | Admis dans ce profil | Garder SIA2 pour |
|---|---|---|
| Valeurs | Entiers, booléens, décimaux, texte | Flottants, types composés |
| Parcours | Listes simples en lecture, intervalles | Écritures, autres collections |
| Logique | Conditions, boucles, appels directs | Fonctions indirectes, génériques |
| Interfaces | Affichage et diagnostics | Droits, fichiers, services, modèles |

### Un refus avant de créer le fichier

Une branche inutilisée suffit à rendre un programme incompatible si elle requiert une opération hors profil. Les tests du projet doivent réussir avant la livraison. Un échec ne doit ni écraser un fichier existant ni lancer le programme en cours de construction.

### Les seuils de l’édition

- **128** fonctions et tests, 8 192 instructions au total
- **2 Mio** de C, 2 048 registres et 32 paramètres par fonction
- **45 s** pour la commande du compilateur C système

Les valeurs texte sont émises sous forme de littéraux protégés. Les noms du projet ne deviennent pas des identifiants C. La compilation utilise un répertoire privé, un environnement réduit et le chemin fixe /usr/bin/cc.

La traduction dépend toujours des outils de départ. La machine SIA2 et ses pilotes utilisent encore Go. Le gain d’autonomie concerne les calculs éligibles.

Sources · programme/cible_c.go · programme/cible/socle.h.

## Obtenir la même réponse ou le même refus.

Pour chaque calcul du corpus, le contrôle compare le texte, les diagnostics et le code de retour. Il vérifie aussi la réponse JSON jusqu’au dernier octet.

- **24** calculs qui terminent normalement
- **22** refus prévus à l’exécution
- **226** comparaisons JSON, budgets inclus

### Une limite vérifiable

```sh
./circuit --json --budget 20179
./circuit --json --budget 20178
```

Le premier appel accepte exactement les 20 179 opérations du circuit. Le second doit signaler l’épuisement du budget sans afficher la trace partielle.

| Contrôle | Critère |
|---|---|
| Précision | Six décimales, aucun arrondi silencieux |
| Travail et appels | 10 millions d’opérations et 64 niveaux d’appel |
| Mémoire et données | 64 Mio logiques, 100 000 éléments par collection |
| Sortie | 1 Mio au total, aucune ligne partielle sur refus |
| Construction | 19 programmes hors cible refusés séparément |

Le corpus comprend aussi des expressions générées, des cas Unicode et les extrêmes des entiers signés. Sur Mac, l’instrumentation des bornes et des comportements indéfinis a donné les mêmes résultats. La vérification d’adresses n’a pas pu être qualifiée sur ce poste.

Sources · calculs-v2.json · scripts/cible_c.py. La mémoire logique ne mesure pas la mémoire du processus.

## Un coût de départ, puis des lancements plus courts.

Le même Mac a construit les trois applications et lu l’intégralité de leur sortie. Les deux séries inversent l’ordre des programmes et alternent les chemins.

### Construire puis lancer · médianes en millisecondes

| Cas | Mode | Construire A | B | Lancer A | B |
|---|---|---|---|---|---|
| Solaire | SIA2 | 56,293 | 50,705 | 8,000 | 7,374 |
| Solaire | Natif | 91,147 | 93,892 | 2,648 | 2,413 |
| Circuit | SIA2 | 94,659 | 51,019 | 12,493 | 11,530 |
| Circuit | Natif | 312,194 | 212,959 | 4,432 | 3,626 |
| Motifs | SIA2 | 90,483 | 98,141 | 12,456 | 11,501 |
| Motifs | Natif | 227,473 | 209,565 | 4,013 | 3,985 |

Chacune des deux séries inclut 12 constructions et 60 lancements par case après deux préchauffages. La comparaison des sorties est hors chronomètre. Les temps incluent le démarrage du processus. Ils ne mesurent pas l’affichage du trajet.

Pour la conduite, l’application passe de 17 547 008 à 51 112 octets. Le résultat du calcul reste identique. Les observations concernent ce système, ces entrées et cette chaîne C.

Sources · applications-v2.json et confirmation · Mac Apple Silicon, sans invité Linux pendant les deux séries.

## Vérifier avant d’installer.

Chaque paquet de poste contient les commandes de la dev.9, les outils de repli de la dev.8, un projet complet, un calcul natif à construire, l’extension et deux pages utilisables hors ligne.

| Plateforme | Taille en Mio | Pièces signées | Début du SHA-256 |
|---|---|---|---|
| Mac arm64 | 49,71 | 24 | 88394857ddcbd659 |
| Linux arm64 | 60,64 | 26 | 2e9f3ca31775c41f |
| Linux x86-64 | 64,22 | 26 | bae007bbde2c05ba |

Les préfixes ci-dessus servent seulement à retrouver le bon fichier. Comparer les 64 caractères de l’empreinte complète obtenue par une voie de confiance avant d’ouvrir ou de lancer le contenu.

### Un contrôle reproductible

```sh
./installer verifier
./installer essayer
./installer activer ../mes-outils
../mes-outils/courant/siac version
```

Le manifeste inclut la plateforme, la version, la version de retour et les empreintes des pièces. L’installateur vérifie la signature, les fichiers et leurs droits. Il refuse les fichiers inattendus, les liens et les changements de contenu. Il copie les commandes dans un emplacement privé et bascule le lien courant.

### Jusqu’où va la garantie ?

Les deux assemblages des trois paquets sont identiques. L’attestation Ed25519 est locale à cette édition. Elle suppose que l’on dispose de la bonne clé publique. Les binaires Mac n’ont pas de signature de distribution Apple ni de notarisation. Les paquets restent privés.

Sources · paquets-v2.json · cmd/installer · distribution/LIRE-MOI.md.

## Corriger, construire, revenir.

Chaque essai part d’un dossier vide. Le premier projet est atteint quand le service de démonstration a été construit. Le parcours se termine après la relecture d’un reçu avec l’édition précédente.

| Cible | Projet A | Projet B | Parcours A | Parcours B |
|---|---|---|---|---|
| Mac arm64 | 0,79 s | 0,74 s | 2,45 s | 2,23 s |
| Linux arm64 | 1,88 s | 1,70 s | 3,80 s | 4,17 s |
| Linux x86-64 | 4,56 s | 3,35 s | 10,63 s | 6,73 s |

Ces durées automatiques démarrent au lancement de la commande essayer. Elles excluent le téléchargement, l’extraction et le démarrage du système. Le Mac utilise deux profils vierges. Les quatre installations Linux utilisent des invités Alpine sans carte réseau sur ce même Mac. L’émulation empêche de comparer la rapidité des processeurs.

### Les vérifications du projet

| Étape | Résultat attendu |
|---|---|
| Diagnostic | Une faute volontaire de type localisée à la ligne 6 |
| Correction | Deux droits explicites et cinq tests réussis |
| Construction | Service local et refus quand un droit manque |
| Donnée | Un reçu pour le montant exact de 100,000001 |
| Retour | Même reçu relu sur une sauvegarde avec la dev.8 |

Les invités commencent sans Go et sans compilateur C. Ils produisent le service et vérifient le refus de la construction native. GCC est ensuite installé hors ligne. Les trois générations du compilateur sont comparées, puis la sortie du circuit et le refus de budget. Le corpus de 46 programmes est ajouté à la première série sur chaque architecture Linux.

Sources · postes-v2.json · scripts/poste-mac.py · scripts/poste-linux.py.

## Une lettre suffit pour commencer.

Dans le navigateur, l’éditeur autonome et l’extension, la saisie commence par les mots du langage puis s’appuie sur les noms visibles et les modules.

### Un essai dans Visual Studio Code

```sialors
utiliser mesures
programme essai
  afficher mesures.doubler(7)
fin
```

Avec le module mesures ouvert dans le même dossier, la commande de l’extension exécute ce programme et affiche 14. La ligne d’accès au module reste éditable. Un autre essai ouvre le C du calcul dans un nouvel onglet.

| Action du test | Observation dans le profil vierge |
|---|---|
| Écrire p | Un squelette de programme est proposé |
| Écrire temps. | La fonction lireDate est proposée |
| Additionner un texte et 1 | Le diagnostic vise la ligne 2 |
| Essayer une lecture de fichier | Le droit est visible, l’exécution est limitée |
| Ouvrir la traduction | Le fichier C apparaît en mémoire |

Le paquet VSIX est local. Les textes ouverts sont transmis au moteur WebAssembly de l’extension. Le projet ne choisit aucun programme de terminal. Les services et les opérations nécessitant un droit système restent dans le terminal.

L’éditeur autonome ouvre aussi les 25 exemples sans connexion. Les brouillons doivent être téléchargés avant la fermeture. Il ne s’agit pas encore d’un environnement de développement de bureau complet.

Sources · editeur/vscode/README.md · editeur/essai-vscode.cjs · scripts/essai-extension.sh.

## Ce qu’une personne peut essayer.

Le kit permet de modifier un seuil de priorité, de le comparer à une cellule de tableur et de relire des décisions en équipe. Le propriétaire a choisi de le garder disponible sans inviter de tiers.

### Un même changement, deux outils

Dans Essai.html, choisir un ordre et démarrer le premier exercice. Faire passer le seuil de quatre à deux heures sur 50 demandes fictives. La feuille simplifiée utilise la cellule B1. L’éditeur exécute la règle SiAlors. La deuxième manche reprend le même objectif dans l’autre outil.

La durée, les essais incorrects, l’aide et l’abandon sont séparés. Le choix d’exporter appartient à la personne. Le fichier ne contient ni le programme saisi, ni un nom, ni une adresse de contact. Le test d’interface ne rejoint jamais une série humaine.

### Les objectifs de départ

| Indicateur | Seuil envisagé | État |
|---|---|---|
| Réussite sans aide | 4 personnes sur 5 en 10 minutes | Non mesuré |
| Erreurs | Moins qu’au tableur | Non mesuré |
| Volonté de recommencer | Au moins 2 personnes sur 5 | Non mesuré |
| Équipe pilote | Lecture seule de 6 décisions | Non réalisée |

L’atelier en équipe présente six décisions dont deux changent. L’avis proposé peut être accepté, contesté ou laissé en doute. Aucun accès à un service réel n’est nécessaire.

Aucun volontaire, aucune prise de contact, aucun taux d’adoption calculé. La revue indépendante est préparée et reste à réaliser.

Sources · distribution/guide-essai.md · banc/distribution/essais.py.

## Que coûte la décision seule ?

Chaque situation comporte 10 000 lignes. Les quatre implémentations traitent les mêmes entrées. Les sorties, refus et numéros de ligne sont relus hors chronomètre, y compris pour les dossiers inchangés.

| Lot en ms | SiAlors | Go | JavaScript | Python |
|---|---|---|---|---|
| Piste A | 0,798 | 0,231 | 0,242 | 2,289 |
| Piste B | 0,483 | 0,113 | 0,187 | 1,601 |
| Cible A | 0,557 | 0,117 | 0,182 | 1,714 |
| Cible B | 0,553 | 0,118 | 0,187 | 1,660 |
| Restauration A | 0,540 | 0,084 | 0,123 | 1,573 |
| Restauration B | 0,621 | 0,128 | 0,140 | 1,728 |

A et B désignent les deux campagnes. Chaque valeur est la médiane de 120 mesures réparties entre huit ordres de passage. Le chronomètre exclut les fichiers, le réseau et la compilation.

Le témoin Go termine les six médianes devant SiAlors. JavaScript est également plus rapide sur ces règles et Python est plus lent. Cet ordre mesure trois calculs isolés, sans renseigner sur la construction ou la maintenance d’une application.

La piste choisit une manœuvre d’après trois faits fictifs. La cible choisit un mode de compilation. La restauration compare deux compteurs. Le service et le circuit complet sont mesurés à part.

Sources · decisions-distribution-v2.json · banc/distribution/decisions.py.

## Quand la réponse se perd.

Chaque service reçoit 10 000 demandes fictives sur deux hôtes reliés à une base PostgreSQL. Une connexion est coupée après l’enregistrement. Le client doit retrouver son reçu sur l’autre hôte.

| Client | Outil | Dépôts/s | P50 ms | P99 ms | Livraisons/s |
|---|---|---|---|---|---|
| Alterné | sialors | 301,0 | 20,4 | 106,3 | 273,5 |
| Alterné | Courtes | 103,0 | 56,6 | 408,6 | 90,7 |
| Alterné | siac | 351,2 | 17,6 | 96,6 | 293,7 |
| Alterné | siac bis | 300,2 | 20,7 | 104,3 | 267,6 |
| Fixe | sialors | 448,1 | 15,0 | 54,9 | 390,5 |
| Fixe | Courtes | 140,4 | 48,3 | 225,3 | 97,0 |
| Fixe | siac | 282,6 | 21,1 | 117,9 | 256,0 |
| Fixe | siac bis | 235,9 | 25,3 | 149,0 | 215,0 |

Les huit clients changent d’hôte à chaque dépôt dans le premier groupe. Dans le second, chacun conserve son hôte. Courtes signifie que le récepteur ferme la connexion après chaque réponse. La répétition siac inverse l’ordre des profils.

### Ce qui reste vérifiable malgré la dispersion

Les huit séries donnent 80 000 reçus identiques. Le récepteur fictif reconnaît les doublons. Un envoi répété peut produire un seul effet parce que la destination vérifie aussi la clé. Sans cette garantie, la livraison peut rester incertaine et nécessite une vérification.

Le retrait d’un rôle a bloqué les deux hôtes. Le rétablissement des accès n’a pas réactivé un accord périmé. La base partagée demeure un point d’arrêt. Les deux invités utilisent le même ordinateur physique.

Sources · relais-v2.json et répétitions · banc/relais/README.md.

## Le débit et les attentes longues.

SQLite tourne dans un seul processus. Les mesures archivées de la dev.8 et celles de la dev.9 proviennent du même Mac. La série C sert de contrôle.

| Profil | Dev.8/s | Dev.9/s | Écart | P99 dev.8 | P99 dev.9 |
|---|---|---|---|---|---|
| Continu A | 65 174 | 63 359 | -2,78 % | 4,543 ms | 4,744 ms |
| Continu B | 57 778 | 66 194 | +14,57 % | 5,105 ms | 3,485 ms |
| Continu C | 45 608 | 42 561 | -6,68 % | 6,292 ms | 7,337 ms |
| Rafales A | 63 183 | 66 314 | +4,96 % | 2,837 ms | 2,515 ms |
| Rafales B | 48 522 | 50 773 | +4,64 % | 3,935 ms | 4,164 ms |
| Rafales C | 45 472 | 50 819 | +11,76 % | 3,407 ms | 4,486 ms |

Chaque débit est la médiane de 24 passages en continu ou de 12 passages en rafales. Le délai est la médiane des P99 des mêmes passages. Les séries conservent également les écarts entre les passages.

### Le constat en continu

En continu, la dev.9 sert moins de demandes par seconde et son P99 augmente dans deux séries sur trois. La deuxième série évolue en sens inverse. En rafales, le débit est meilleur dans les trois séries, mais le P99 augmente lors de la confirmation et du contrôle.

### Comparaison au témoin Go

Continu · écart de débit de SiAlors par rapport à Go dans l’ordre A, B et C · -2,80 %, +7,02 %, -5,99 %.

Rafales · écart de débit de SiAlors par rapport à Go dans l’ordre A, B et C · +8,63 %, -4,11 %, +9,48 %.

Le témoin Go conserve la clé et le message. SiAlors écrit aussi l’état et le reçu. Les essais ne permettent pas d’attribuer tout l’écart au langage.

Sources · continu-v2.json et rafales-v2.json · campagne, confirmation et contrôle.

## Restaurer et vérifier.

Sur une copie de la dev.8, deux titulaires possèdent chacun un dossier. Après migration, 56 écritures ajoutent ou modifient des données. Les deux lecteurs contrôlent les lignes du service avant et après retour de schéma.

### Seize reprises jusqu’à la première lecture HTTP

| Pilote | Outil | Essai en ms | Restauration en ms | Retour en ms |
|---|---|---|---|---|
| SQLite | sialors | 16,015 à 21,709 | 33,074 à 53,708 | 21,360 à 46,890 |
| SQLite | siac | 20,236 à 32,400 | 30,952 à 50,933 | 17,267 à 26,767 |
| PostgreSQL | sialors | 29,036 à 41,114 | 97,676 à 294,246 | 33,497 à 38,596 |
| PostgreSQL | siac | 21,952 à 29,607 | 72,095 à 107,182 | 25,452 à 39,957 |

Les quatre passages par couple vont de la restauration à la première réponse contrôlée. Les copies retrouvent 28 dossiers, 28 avis, 28 événements et 60 reçus. Les colonnes retirées restent séparées au retour. Ces essais concernent les bases du projet Échéances. Le mode partagé exige sa propre base neuve.

### Huit relectures SQLite sous Linux

La copie est également relue hors réseau en mémoire sur ARM64 et x86-64. Les délais vont de 209,210 à 1 519,884 ms. Ils excluent le démarrage de l’invité et le transport HTTP.

### Lire après le 18 000e résultat

| Page de 50 | Sans index A | Avec index A | Sans index B | Avec index B |
|---|---|---|---|---|
| SQLite | 1,821 | 0,253 | 1,812 | 0,255 |
| PostgreSQL | 2,469 | 0,317 | 2,659 | 0,466 |

Médianes en ms sur 60 lectures de 48 000 lignes. Le contrôle compare l’ordre des clés, les dates, les valeurs absentes et le montant au millionième.

Sources · requetes, restauration et reprise-linux · deux campagnes et deux contrôles.

## Seize situations différentes.

Une même entrée passe par deux versions d’une règle. Le résultat inclut aussi les dossiers dont la décision reste identique. Chaque cellule indique le temps médian en millisecondes pour un lot de 10 000 dossiers.

| Lot | SiAlors | Go | JavaScript | Python |
|---|---|---|---|---|
| Support · accusés automatiques | 0,165 | 0,461 | 3,458 | 5,508 |
| Support · quatre réponses | 0,171 | 0,569 | 3,627 | 5,697 |
| Stock après commande | 0,192 | 0,566 | 3,377 | 5,168 |
| Brouillons et pièces jointes | 0,199 | 0,538 | 3,195 | 5,248 |
| Cadences de production | 0,230 | 0,648 | 3,780 | 5,731 |
| Échéances de contrats | 0,258 | 0,788 | 4,917 | 6,657 |
| Exports à relire | 0,254 | 0,584 | 4,583 | 5,932 |
| Contrôle de fabrication | 0,243 | 0,627 | 4,565 | 6,378 |
| Durée des prêts | 0,266 | 1,698 | 15,951 | 5,458 |
| Calendrier de maintenance | 0,529 | 2,448 | 18,082 | 11,880 |
| Commandes de matériel | 0,205 | 0,635 | 4,527 | 5,532 |
| Classement local de messages | 0,897 | 3,067 | 6,551 | 14,687 |
| Agent de réclamation | 0,451 | 1,911 | 5,644 | 10,873 |
| Préparation des cartons | 0,204 | 0,592 | 3,914 | 5,914 |
| Messages tous distincts | 1,426 | 4,799 | 7,134 | 20,568 |
| Relais entre deux agents | 0,688 | 5,283 | 8,700 | 24,820 |

Le témoin spécialisé à quatre processeurs logiques donne une autre comparaison. SiAlors précède Go sur 16 des 16 médianes de cet essai. Les nombres du tableau proviennent du protocole à quatre langages.

Sources · comparatif-v2.json et duel-v2.json · scripts/mesurer-v2.sh.

## Quand le P99 augmente.

Chaque série ordonne 1 200 durées par situation. Le tableau indique le P99 en microsecondes, soit le rang 1 188. Une valeur élevée signale davantage d’attente sur les fichiers les plus lents.

| Fichier | Dev.8 A | Dev.9 A | Dev.8 B | Dev.9 B |
|---|---|---|---|---|
| Capteurs | 170,3 | 230,0 | 318,8 | 343,3 |
| Commandes | 422,2 | 556,8 | 557,7 | 751,5 |
| Froid | 144,3 | 160,4 | 318,8 | 360,6 |
| Expéditions | 398,2 | 415,4 | 1 878,1 | 1 399,4 |
| Retards | 221,0 | 249,0 | 1 041,8 | 847,1 |
| Énergie | 515,1 | 492,0 | 1 395,3 | 1 219,1 |
| Attente | 234,5 | 295,7 | 186,3 | 191,4 |
| Stock | 428,1 | 359,0 | 395,9 | 397,5 |
| Équipes | 241,5 | 222,8 | 243,8 | 275,6 |
| Report | 434,8 | 332,5 | 268,1 | 252,0 |
| Cartons | 366,0 | 391,7 | 259,8 | 331,7 |
| Thermostat | 282,9 | 311,6 | 681,7 | 400,5 |
| Palettes | 543,8 | 419,2 | 263,0 | 309,5 |
| Garantie | 585,9 | 507,5 | 253,5 | 268,5 |
| Franchise | 479,6 | 322,5 | 211,5 | 210,5 |
| Alerte | 136,9 | 131,7 | 264,3 | 233,1 |
| Tarifs | 237,0 | 225,6 | 438,0 | 519,3 |
| Plafond | 385,0 | 384,3 | 464,3 | 547,5 |

Le P99 augmente dans les deux séries pour 5 des 18 situations. Les cas concernés sont Capteurs, Commandes, Froid, Attente, Cartons. La dispersion des temps empêche de conclure à partir d’une médiane isolée.

Sources · latences-v2.json · données identiques sur les deux éditions, deux campagnes.

## Du tri au diagnostic.

Quatre lots de 10 000 colis éprouvent les destinations absentes, un afflux sur une ville et les tarifs. Les deux campagnes conservent les mêmes entrées et le même résultat attendu.

### Tri des colis, médianes en millisecondes

| Lot | Dev.8 A | Dev.9 A | Go A | Dev.8 B | Dev.9 B | Go B |
|---|---|---|---|---|---|---|
| Équilibré | 4,889 | 5,227 | 2,006 | 11,021 | 10,774 | 3,428 |
| Cinq absences | 4,234 | 4,130 | 2,230 | 9,509 | 11,012 | 3,376 |
| Pointe | 4,001 | 4,325 | 2,111 | 8,972 | 7,436 | 3,623 |
| Tarifs | 19,635 | 19,859 | 8,590 | 26,006 | 25,783 | 11,498 |

Les valeurs incluent le traitement du lot en mémoire. Une destination inconnue est une réponse à contrôler. Le nombre de résultats seuls ne permettrait pas de déceler une inversion entre deux colis.

### Éditeur siac, médianes en microsecondes

| Projet | Erreur dev.8 | Erreur dev.9 | Correction dev.8 | Correction dev.9 |
|---|---|---|---|---|
| tri A | 332,5 | 262,6 | 99,1 | 85,0 |
| relais A | 347,7 | 445,3 | 162,2 | 200,4 |
| colisage A | 491,3 | 687,5 | 280,9 | 291,8 |
| tri B | 213,2 | 235,4 | 74,9 | 72,5 |
| relais B | 168,2 | 177,0 | 67,9 | 66,9 |
| colisage B | 137,4 | 128,9 | 59,4 | 60,2 |

Le premier diagnostic du relais entre agents est plus lent dans les deux séries. Le test mesure la réponse à une modification et sa correction. Le calcul du rang des suggestions dans l’éditeur web suit un autre chemin.

Les essais du site vérifient notamment la complétion dès la première lettre, les noms visibles, l’insertion, l’annulation et le rétablissement. Les actions de service ne proposent l’envoi dans une file que dans le contexte d’écriture prévu.

Sources · destinations-v2.json, editeurs-v2.json · deux campagnes et tests des éditeurs.

## Combien de décisions restent à vérifier ?

Ce contrôle porte sur les modèles déjà intégrés à SiAlors. Les deux lots comportent chacun 100 messages fictifs. Le profil prudent et le profil équilibré n’ont pas le même taux de relecture.

| Lot | Profil | Justes | Graves | Autres | À relire | P50 µs |
|---|---|---|---|---|---|---|
| Contrôle | prudent | 6 | 0 | 0 | 94 | 14,8 |
| Contrôle | équilibré | 19 | 0 | 0 | 81 | 15,2 |
| Confirmation | prudent | 6 | 0 | 0 | 94 | 10,4 |
| Confirmation | équilibré | 22 | 3 | 0 | 75 | 9,9 |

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

## Relire avec les anciennes versions.

Les essais portent sur le moteur, les données et les ateliers. Lancer un ancien programme sur la dev.9 ne suffit pas pour garantir qu’un projet récent fonctionne sur une ancienne édition.

### Une compatibilité mesurée, par version

| Édition de départ | Programmes communs sur 25 | Vérification |
|---|---|---|
| 0.9.0 | 15 | Corpus commun |
| 1.0.0 et RC1 à RC7 | 17 | Corpus commun |
| RC8 à dev.6 | 24 | Corpus commun |
| dev.7 à dev.9 | 25 | Galerie complète |

Pour chaque version du contrôle, 132 réponses JSON et 174 lignes de simulation sont comparées. Les 18 transitions vers la dev.9 exercent une interruption d’installation, une reprise, une restauration SQLite et le retour à l’édition de départ. Ces données sont fictives.

### Au-delà des exemples de démonstration

Les 36 cibles de tests aléatoires cumulent 4 696 829 exécutions. La vérification couvre aussi les accès concurrents dans Go, les projets à plusieurs fichiers, l’amorce et le contrôle de dépendances. Les trois navigateurs ont relu le site et les pages autonomes.

Les contrôles de mise en page couvrent 2 475 vues. L’analyse automatisée d’accessibilité a vérifié 240 vues. Ces contrôles accompagnent la relecture visuelle et les essais au clavier.

Le périmètre qualifié exclut Windows, les Mac Intel, une seconde machine physique, la notarisation et l’examen indépendant. Un résultat favorable du corpus n’est pas une certification de sécurité.

Sources · scripts/migration.py · scripts/compatibilite.py · scripts/preuves-v2.py.

## Retrouver le projet après livraison.

Le site donne accès au langage, au cours et aux résultats. Le dépôt conserve les sources et les procédures. Les exécutables d’essai et les éventuels relevés individuels restent locaux.

- **478** ressources publiques contrôlées
- **205** documents directs, sommaire compris
- **n° 48** version du Worker servant tout le trafic

| Pour retrouver… | Point d’entrée |
|---|---|
| La conduite | Accueil, premier exemple ou programme conduite |
| Le cours | Formation, puis étapes 46 à 54 pour le projet |
| Les temps | Comparer, performances, applications |
| Le journal | Pied de page, Version d’essai 2.0.0-dev.9 |
| La documentation texte | /llms.txt, /llms-full.txt et /langage.txt |
| Le code | github.com/Leghis/SiAlors · branche main |

### Conclusion

Cette édition permet d’installer les outils, de livrer un calcul natif borné, de tester un service et de retrouver une sauvegarde avec la version précédente. Les projets privés peuvent être essayés sur les cibles décrites en gardant les contrôles de résultat.

Les ralentissements répétés sur certains fichiers, l’hétérogénéité des postes, la revue et l’adoption restent des limites. La tâche se termine sur une édition de développement.

Sources · docs/publication-site-2.0-dev.9.md · docs/mesures/distribution-v2.json.

[Conduite](https://sialors.ayinamaerik.workers.dev/?programme=conduite#comprendre) · [Cours](https://sialors.ayinamaerik.workers.dev/formation#etape-46) · [Mesures](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#autonomie) · [Journal](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) · [Périmètre](architecture-2.0-dev.9.md) · [Relecture](relecture-2.0-dev.9.md) · [Calcul natif](calcul-natif.md) · [Installation](installation.md) · [Refaire les essais](../banc/distribution/README.md) · [Revue](revue-independante.md) · [Publication](publication-site-2.0-dev.9.md) · [Inventaire](mesures/distribution-v2.json)
