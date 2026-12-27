# Comparer quatre implémentations

**Édition 2.0.0-dev.9.** [Installer et compiler](distribution/README.md) · [Mesurer un service à deux hôtes](relais/README.md) · [Rejouer les campagnes](#autonomie-et-distribution--200-dev9) · [Lire le bilan](../docs/bilan-2.0-dev.9.md)

À la racine du projet, `make comparer` compile le moteur et le témoin Go puis exécute les témoins Python et JavaScript. Les résultats et les CSV synthétiques sont recréés dans `banc/` sans modifier les données publiées. L’ensemble des résultats de référence est dans [comparatif.json](../docs/mesures/comparatif.json).

| Jeu | Politique initiale | Politique suivante |
| --- | --- | --- |
| site | Priorité à 4 h | 2 h, accusés automatiques |
| varie | Priorité à 4 h | 2 h, quatre origines et des attentes variées |
| reserve | Réassort sous 2 exemplaires | Sous 5, avec demande supérieure au stock traitée séparément |
| diffusion | Vérification à partir de 2 fichiers externes | À partir de 1, sans capacité accordée |
| rendement | Renfort sous 10 pièces par heure | Sous 12, division impossible ou inexacte à vérifier |
| echeance | Prévenir pour les échéances non renouvelées au 31 janvier 2027 inclus | Au 31 mars 2027 inclus |
| export | Relire dès 200 lignes masquées | Dès 100, sans capacité accordée |
| qualite | Proposer une inspection dès 3 % de défauts | Dès 2 %, par comparaison de produits entiers |
| location | Prêt de sept jours | Cinq jours |
| entretien | Contrôle à 90 jours | À 60 jours, borne incluse |
| achats | Revue à partir de 5 000 | À partir de 2 500, sans la capacité engagement |
| tri | Classer dès un score de 60 | Dès un score de 80, contrôle des messages ambigus avant l’urgence |
| recours | Alerter 24 heures après le délai choisi par l’agent | Alerter au délai exact, sans capacité |
| colisage | Préparer une palette dès six cartons pleins | Dès quatre cartons pleins |
| relais | Rappel six heures après la limite calculée par deux agents | Rappel dès la limite |

Chaque CSV compte 10 000 lignes. Le générateur utilise la graine 76501. Les anciennes règles des treize derniers jeux sont construites en ne changeant que la borne de la règle courante. Les libellés, lignes et identifiants des 20 000 avis de chaque jeu sont contrôlés hors chronomètre. La version SiAlors effectue cette validation en blocs de 200 pour dépasser la limite de l’aperçu. Les quatre programmes vérifient aussi leurs bilans complets à chaque lancement. Une divergence interrompt le banc.

L’ordre de démarrage tourne sur quatre passages. Chaque processus réalise 12 échauffements et 25 mesures. La préparation de la règle, la lecture disque, l’audit exhaustif et la sérialisation finale sont exclus. Les temps incluent la lecture du texte CSV, le calcul des deux politiques et la production du bilan standard. Les témoins spécialisés ne reconnaissent que le format attendu. Le témoin Go utilise à présent un index dimensionné à l’avance et un compteur par ligne. Ses temps ne sont pas directement comparables aux anciens scripts. Les quatre programmes n’ont pas les mêmes contraintes de validation. Les résultats ne classent pas les langages en général.

Le témoin Go des dates vérifie directement les dix caractères et les années bissextiles. Le test `TestDatesTemoin` le confronte au calendrier standard. Les données d’échéance sont validées par les quatre implémentations. La comparaison SiAlors utilise toujours le CSV, sans réutiliser de lot déjà décodé. La commande `make mesure` chronomètre séparément la préparation et les comparaisons répétées.

Le classement emploie deux catégories et les mêmes quatre phrases apprises avant le chronométrage. Les messages de la campagne de vitesse sont synthétiques. Le témoin spécialisé peut calculer un score une seule fois pour deux seuils. Le moteur exécute les deux règles. Pour la qualité du classement, utiliser la [campagne distincte sur 24 phrases](../docs/mesures/ia.json). Le banc compare des implémentations sur des entrées valides. Le jeu de location et celui d’entretien contiennent uniquement des dates valides et ordonnées.

Les trois scénarios 0.7 incluent la lecture et les calculs locaux du workflow. Le test recours apprend les mêmes deux catégories que le tri. Le relais utilise deux autres modèles à deux catégories, pour le sujet et pour l’impact. Les témoins peuvent partager l’inférence entre les deux versions d’un seuil. SiAlors partage les premières étapes strictement identiques ainsi que le dernier classement brut pour un même texte et une même définition de modèle au sein du lot. Les seuils, les branches de décision et leurs capacités restent propres à chaque version. Les validations humaines, le registre et le réseau restent en dehors du chronomètre. Les [contrôles de qualité de l’IA native](../docs/modeles.md) utilisent un protocole distinct.

Pour ajouter un scénario, étendre `SCENARIOS` et `generate` dans `experience.py`, les règles et témoins de `mesurer.go`, `policies` dans `py.py` et `decide` dans `js.cjs`. Ajouter une vérification à `mesurer_test.go` et une explication à `site/contenu/blocs.mjs`. Conserver toutes les situations des éditions précédentes.

Le contrôle hors chronomètre confronte aussi `ComparerTout` au détail des deux simulations séparées, y compris les changements qui suivent les 200 premiers résultats. Le test vérifie l’identifiant, la décision, le libellé et le numéro de ligne.

## Défis de la 0.7.1

Le seizième jeu, `uniques`, change la référence de chaque message du scénario `tri`. L’apprentissage et les seuils sont inchangés. La référence numérique nouvelle empêche de réutiliser un texte entier. Ce jeu ne simule pas 10 000 intentions différentes.

1. Lancer `make comparer`. Les quatre programmes reçoivent exactement les mêmes entrées. Les témoins Go, Python et JavaScript historiques traitent les lignes en série. SiAlors peut utiliser jusqu’à quatre tâches. Les durées du langage chargé excluent la compilation et les accès au disque.
2. Lancer `make duel` pour donner le même plafond de processeurs logiques aux deux implémentations. Le témoin `specialise` conserve les fonctions métier de Go, utilise une lecture simplifiée du format connu, un index de bits, des tranches et de la mémoire réutilisable. Les programmes sont mesurés successivement. Aucun délai n’est injecté. Les quatre configurations alternent leur position sur quatre passages. Chacune réalise 12 échauffements puis 25 mesures par passage. Le premier passage contrôle les sorties détaillées hors chronomètre.
3. La commande précédente lance aussi `TestDuel`. Des fenêtres tournantes sur les 10 000 dossiers font apparaître chaque identifiant dans les 200 premiers résultats. Les simulations accélérées sont confrontées au lecteur de référence et la comparaison au programme Go indépendant. Le détail intégral est vérifié séparément avec `ComparerTout`.
4. `GOMAXPROCS=4 go test ./banc -run '^$' -bench BenchmarkDuel -benchmem -benchtime=230ms -count=5` vérifie cinq familles de dossiers après création des CSV. Les octets alloués par appel excluent une partie des réserves déjà constituées. Ils ne mesurent pas la mémoire maximale du processus.

Le parallèle reste limité à quatre voies. Une charge simultanée peut entraîner une exécution séquentielle. Le CPU, la température et la fréquence du processeur peuvent influencer les résultats. Un écart de quelques pour cent est à vérifier sur une autre machine. Le test compare des programmes et non la vitesse théorique de deux langages. Le témoin Go optimisé est spécialisé dans les fichiers valides du banc. Le moteur SiAlors vérifie aussi les entrées non conformes.

## 0.8 · quatre programmes indépendants de la lecture de fichiers

À la racine, `make programmes` construit le lanceur et le témoin local. Les trois autres programmes sont exécutés par Node, Python et le moteur de référence. Le script alterne les cinq exécutions sur quatre séries de 25, après dix échauffements par processus. Le moteur et le témoin Go sont limités à un processeur logique. Les boucles Python et JavaScript sont séquentielles. Le temps exclut le démarrage, la compilation SiAlors et la comparaison des résultats. La conversion de la sortie en texte est incluse. Les durées très courtes, en particulier celles de JavaScript avec compilation à la volée, varient selon l’échauffement. Conserver les séries et le 95e centile.

Le cumul va de 0 à 9 999. L’énergie additionne les carrés de −5 000 à 4 999. L’inventaire distribue les articles dans 97 groupes et compare chaque compteur. Les remises utilisent des prix en centimes de 300 à 9 999 et retirent 200 centimes dès 5 000. Les trois premiers cas peuvent profiter d’une réduction ou d’un regroupement. Le dernier conserve un branchement. Les témoins spécialisés n’ont pas les mêmes quotas et contrôles arithmétiques que SiAlors. Le chemin de référence partage le lecteur et les types avec le moteur optimisé. [Données brutes](../docs/mesures/programmes.json).

## 0.9 · Réponses et dépôts durables

`make services` construit un client commun et quatre serveurs de comparaison. Le premier cas répond à un texte sur TCP. Le second valide une clé puis écrit le message dans SQLite avant d’envoyer le reçu. SiAlors et Go par lots regroupent jusqu’à 128 dépôts reçus. Les trois autres témoins utilisent une validation par ligne. Le témoin Go réutilise le cadrage des octets du moteur. SiAlors entretient aussi les états de la file et prépare la consommation asynchrone. Les programmes diffèrent donc dans le travail de fond. Ce protocole compare ces implémentations sur une machine donnée.

Chaque passage démarre un processus dans un dossier neuf. Les quatre passages alternent l’ordre des solutions. Les serveurs Go et SiAlors ainsi que le client Go sont chacun plafonnés à un processeur logique pour le code Go. Le client ouvre les 100 connexions avant le départ. Sur chacune, il envoie une trame et attend la réponse, cent fois. La charge fait 64 octets avant la longueur de quatre octets. Pour un dépôt, elle inclut la clé de test et l’identifiant. Chaque échange a un délai de cinq secondes côté client. Le temps exclut le lancement, l’ouverture des connexions et la comparaison des 10 000 réponses. Le délai inclut le trajet aller-retour. Après le test, les 10 000 contenus en base doivent correspondre à la clé attendue. Le chronomètre s’arrête au dernier accusé, avant la vérification de la fin du consommateur de SiAlors.

Les sorties sont dans `docs/mesures/services.json`. Le débit est le nombre de réponses divisé par le temps global. Le P95 est la valeur de rang 9 500 sur 10 000 délais triés. Le site donne la médiane des quatre débits et celle des quatre P95. La mémoire résidente est échantillonnée par `ps` toutes les 50 ms environ côté serveur. Le maximum observé peut manquer un pic bref. `services-avant.json` conserve la série initiale avant regroupement et réutilisation des requêtes.

Sur macOS, `python3 -B banc/services/repos.py` réutilise le même processus pour dix lots. `lsof` doit retrouver la seule écoute après chaque vague et le journal doit conserver 10 000 clés distinctes malgré les neuf réémissions. Les valeurs de `docs/mesures/repos.json` indiquent la mémoire au démarrage, après chaque vague et après quatre secondes d’attente supplémentaires. L’allocateur peut conserver des pages pour des requêtes suivantes.

## 1.0 · Nouveaux calculs et qualité de l’IA

`make intelligence` exécute les scénarios de `banc/intelligence` dans les quatre langages. Chaque passage traite 10 000 lignes calculées en mémoire. Le premier concerne une médiane, la dispersion et un écart anormal. Le second cherche une offre à temps dans le budget et les capacités disponibles. Les lignes produites sont respectivement des indicateurs et des montants. Comparer ces lignes ne vérifie pas à lui seul le choix du fournisseur. Les tests du service le vérifient séparément. Quatre rotations, chacune avec 10 échauffements et 25 temps. Les résultats et l’ordre restent contrôlés en dehors du chronomètre. Les durées en nanosecondes incluent la constitution des lignes de sortie en mémoire.

Pour mesurer une prévision en avançant dans le temps, la dernière date d’entrée précède chaque bloc évalué. Seules les observations passées sont accessibles au calcul. Le banc des cycles fait varier le niveau, l’amplitude, le sens et la taille des anomalies. La période de 14 jours est connue. Le test simple et le test cyclique reçoivent tous deux les mêmes 112 jours précédents. Les données commerciales sont synthétiques.

Depuis la racine, avec l’[archive MASSIVE 1.0](https://amazon-massive-nlu-dataset.s3.amazonaws.com/amazon-massive-dataset-1.0.tar.gz) placée à la valeur de la variable `MASSIVE`, utiliser un répertoire de sortie privé. L’empreinte de l’archive est vérifiée avant lecture. Aucun texte du corpus n’entre dans le site ou l’archive SiAlors.

```sh
python3 -B scripts/reglages.py "$MASSIVE" reglages.txt
python3 -B scripts/intentions.py "$MASSIVE" dev validation.json
python3 -B scripts/intentions.py "$MASSIVE" test intentions.json
python3 -B scripts/endurance.py "$MASSIVE" endurance.json
go run ./banc/qualite cycles > cycles.json
python3 -B scripts/preuves.py
```

Le dernier contrôle vérifie les relevés conservés dans `docs/mesures`. La sélection a lieu sur le développement français uniquement. [Hypothèses, coût des erreurs et limites](../docs/protocole-1.0.md). L’épreuve d’endurance reprend les données françaises déjà vues pour quantifier le coût d’inférence en mémoire. Le temps de chaque exécution du programme de classement, lancement et apprentissage compris, est conservé dans `totalMS`. La campagne d’endurance isole les appels au classifieur natif préentraîné en mémoire.

## Qualification SIA2 · 1.0.1-rc.1

- `make comparer-compilateurs` génère les entrées CSV historiques et compare les deux traducteurs du même dépôt. Lancer cette commande sur un Mac sans autre charge de calcul. Les sources, les séries et les durées sont rassemblées dans `banc/autonomie` et `docs/mesures/autonomie.json`. Le calcul de la médiane de durée tronque les demi-nanosecondes.
- `make intelligence` conserve les anomalies et les offres. Le cas `stable` vérifie pour chaque entrée la quantité prévue et l’erreur moyenne réunies dans un entier. Dans cette plage de données, l’erreur reste inférieure à 1 000. Le cas `rythme` vérifie la décision de signalement pour des ventes alternées. Les témoins partagent les données. La comparaison des sorties complètes est faite hors chronomètre. Le témoin Go appelle les mêmes primitives natives que la machine SiAlors.
- Pour refaire les mesures de terrain, placer les archives originales de [SMS Spam Collection](https://archive.ics.uci.edu/dataset/228/sms+spam+collection) et [Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail) dans un répertoire privé, sous les noms `sms.zip` et `retail.zip`. Le script vérifie leurs empreintes. Prévoir un dossier de sortie qui n’existe pas encore. Les fichiers de données restent hors dépôt.

```sh
umask 077
python3 -B banc/terrain/preparer.py "$ARCHIVES" "$PRIVE/donnees"
python3 -B banc/terrain/evaluer.py "$PRIVE/donnees" dev
python3 -B banc/terrain/evaluer.py "$PRIVE/donnees" test
python3 -B scripts/preuves.py
python3 -B banc/autonomie/rapport.py "$PRIVE/rapport.html"
```

La classification emploie `bin/siac` avec deux permissions de lecture dans un dossier temporaire. La prévision mesure directement les primitives partagées avec SiAlors. Les poids ne sortent pas du processus. Le rapport lit les données de mesure et les ressources de `site/dist` après construction du site. Les jeux en anglais ne valident pas une précision multilingue. Consulter [le protocole](../docs/architecture-1.0-production.md) et [les limites](../docs/qualification.md).

## 1.0.1-rc.2 · Premier lot, réutilisation et lecture directe

- Lancer `make comparer-compilateurs` sur un Mac peu sollicité. La commande conserve les 17 duels historiques dans `docs/mesures/autonomie.json` et écrit aussi `docs/mesures/phases.json`. Pour refaire uniquement la deuxième partie, lancer `go run ./banc/autonomie phases`. Le protocole utilise un processeur logique et 40 observations par variante. Chaque programme neuf est lié avant la mesure, sans avoir été exécuté. La table de la machine reste à préparer pendant la mesure. Le nettoyage mémoire a lieu avant chaque candidat.
- Pour reproduire `base-rc1.json`, extraire séparément `v1.0.1-rc.1`, exécuter `make comparer`, puis `go run ./banc/autonomie` dans cette copie. Les cas historiques sont identiques, à l’exception du compilateur qui traduit sa propre version. Comparer les résultats hors chronomètre. `scripts/preuves.py` recalcule les statistiques et vérifie l’égalité des 16 empreintes communes. Les archives nommées `*-1.0.1-rc.1.*` sont les séries publiées précédemment.
- Le lot variable commence à 101, puis le départ augmente de 104 729 à chaque essai. La machine reçoit un argument virtuel. Les trois témoins Go reçoivent un entier. Le calcul direct réserve son tampon. Le deuxième construit une table et le troisième optimise aussi la conversion en texte. Les phases démarrage et réutilisation sont séparées. Chaque jeu produit 10 000 lignes vérifiées intégralement. Le seuil estimé compare le coût d’un premier lot puis de N − 1 lots aux médianes des deux variantes. Une durée de compilation ou de lancement supplémentaire déplace ce seuil.
- `make intelligence` ajoute `seuils` et `derive` aux quatre cas historiques. Un appareil produit sept relevés et une nouvelle mesure. Il faut retourner la référence centrale si la mesure s’écarte anormalement, ou −1. Un premier jeu change de profil parmi 53 références. Le second fait croître la référence à chaque pas. Les témoins Go, Python, JavaScript et SiAlors utilisent tous la même règle et comparent les sorties complètes. La campagne de 100 passages mesure les programmes échauffés. Voir les 40 premiers passages indépendants dans `phases.json`.
- Après les campagnes, lancer `python3 -B scripts/preuves.py` puis `python3 -B banc/autonomie/rapport.py comparaison.html` depuis la racine avec `site/dist` construit. Les textes de synthèse de cette édition concernent les mesures archivées du Mac M3. Relire ces textes si les données sont remplacées.

## 1.0.1-rc.3 · Répéter les mesures et mélanger les entrées

Pour le comparatif interne, préparer des copies de la RC2 et de la RC3. Lancer `make comparer-compilateurs` dans chaque copie et `make intelligence` dans la nouvelle édition. Rejouer `python3 -B banc/autonomie/repliquer.py ../SiAlors-rc2 .` depuis la RC3 avec le chemin de la copie précédente. La commande construit séparément les deux témoins, puis lance les campagnes internes dans l’ordre ABBA puis BAAB. A désigne la RC2. Chaque version compte quatre séries de quarante observations. `repetitions.json` contient les échantillons et `mediane160.json` les agrégats. Les premiers relevés isolés sont également conservés avec `autonomie.json`, `phases.json`, `base-rc2.json` et `phases-rc2.json`.

`make flux` compare deux programmes qui lisent un fichier d’entiers. Cent vingt fichiers synthétiques sont préparés, dont 40 pour échauffer les processus. Chaque série inclut cinq échauffements puis dix jeux différents. Les 40 jeux mesurés par tâche donnent 400 000 réponses à contrôler par participant. La graine est 10391. Les lectures sont effectuées en mémoire. Les mesures incluent la conversion en entiers et en texte, hors transport du banc et disque. Le Go direct utilise les mêmes calculs statistiques. Le témoin optimisé lit les petits nombres directement et prépare le seuil d’alerte une fois par fichier. Pour consulter la distribution des durées, voir `docs/mesures/flux.json`.

En complément du réseau historique, après `make services`, la commande `python3 -B banc/services/alternance.py ../SiAlors-rc2/bin/sialors` mesure les dépôts dans des bases temporaires séparées. Le même client teste les deux éditions et Go par lots sur chaque permutation des trois témoins, deux fois. Une vérification relit les 10 000 contenus à chaque passage. Les écarts sur les débits locaux ne prédisent pas les performances d’un stockage de production.

## 1.0.1-rc.4 · Mesurer les délais élevés et le stockage

Préparer deux copies locales propres, A à la révision `d7fed13` et B à la révision de cette candidate. Utiliser les mêmes versions d’outils, sans charge concurrente. Les commandes ci-dessous partent de B et supposent que la copie A est dans `../SiAlors-rc3`. Le banc de flux et les deux nouveaux exemples sont les seuls fichiers de mesure à ajouter à cette copie jetable pour lui fournir les mêmes entrées.

```sh
(cd ../SiAlors-rc3 && make comparer-compilateurs)
make comparer-compilateurs
make intelligence
make duel
make programmes
make flux
make services
cp ../SiAlors-rc3/docs/mesures/autonomie.json docs/mesures/base-rc3.json
cp ../SiAlors-rc3/docs/mesures/phases.json docs/mesures/phases-rc3.json
cp banc/flux/main.go banc/flux/*.sialors ../SiAlors-rc3/banc/flux/
(cd ../SiAlors-rc3 && go build -trimpath -o bin/mesurer-flux ./banc/flux)
python3 -B banc/autonomie/repliquer.py ../SiAlors-rc3 .
python3 -B banc/flux/latences.py ../SiAlors-rc3/bin/mesurer-flux
python3 -B banc/services/alternance.py ../SiAlors-rc3/bin/sialors
python3 -B banc/services/ecritures.py
python3 -B banc/services/repos.py > docs/mesures/repos.json
cp banc/resultats-complets.json docs/mesures/comparatif.json
cp banc/resultats-duel.json docs/mesures/duel.json
python3 -B scripts/preuves.py
```

Les quatre programmes de `banc/flux` lisent les mêmes fichiers en SiAlors, Go, JavaScript et Python. `froid` classe des températures autour de 2, 8 et 25 degrés. `expeditions` applique un tarif progressif aux seuils de 50, 500 et 3 000 grammes. Le calcul de contrôle par tranches est écrit séparément. La campagne courte mesure 40 fichiers par situation. La longue utilise la graine 471619, 60 séries de cinq échauffements et vingt jeux différents. Le classement est le rang supérieur pour P95 et P99, la moyenne des deux milieux pour P50. Les 240 premières observations par série de moteur et de situation ont été conservées lors du passage à 1 200. Le script peut aussi tout refaire à partir de zéro.

Le premier essai sur disque alterne A, B et un témoin Go à transactions regroupées. Le second alterne les deux compilateurs de B et un témoin Go à insertions multiples. Dans chacun, douze passages par serveur avec une base neuve, même client, contenu, clé et synchronisation complète. Les deux campagnes ont des témoins différents. Aucun classement ne doit additionner leurs temps. Les résultats antérieurs publiés sont conservés avec le suffixe `-1.0.1-rc.3`. Pour générer le rapport hors ligne, construire le site puis lancer `python3 -B banc/autonomie/rapport.py comparaison.html`. Après toute nouvelle campagne, vérifier les commentaires qui interprètent les relevés du Mac de développement.

## 1.0.1-rc.5 · Compilation complète et reprises

Utiliser une copie propre de `028789c` comme A (RC4) et cette candidate comme B (RC5). Reprendre les étapes de la RC4 en remplaçant le chemin précédent par `../SiAlors-rc4` et les deux fichiers de référence par `base-rc4.json` et `phases-rc4.json`. Les neuf fichiers historiques sont identiques, y compris la grammaire. Conserver la compilation complète séparée du document ouvert. Le chronomètre ne couvre ni la préparation du socle ni le démarrage du processus. Les comparaisons de règles et les mesures par fichier sont deux autres protocoles.

- Après `make comparer-compilateurs`, exécuter `go run ./banc/autonomie sources > docs/mesures/sources.json` depuis la RC5. Quatre échauffements et quarante sources nouvelles par taille, un, seize et cent vingt-huit tarifs. Les deux lecteurs prennent le même texte en mémoire, à tour de rôle en premier. Chaque programme est exécuté hors chronomètre. Un deuxième calcul des textes et des prix attendus dans `scripts/preuves.py` vérifie les empreintes des 120 sources et sorties.
- Les deux nouveaux programmes de `make flux` sont `retards` et `energie`. Les témoins pilotés par `banc/flux/mesurer.py` testent chaque côté des bornes de temps et de consommation. La campagne longue mesure les six cas sur 1 200 fichiers par moteur, 60 séries de 20 mesures avec cinq échauffements avant chaque série. Exécuter `python3 -B banc/flux/latences.py ../SiAlors-rc4/bin/mesurer-flux` après avoir compilé le banc et les exemples de la RC5 dans la copie jetable de la RC4. Utiliser une campagne neuve.
- Après `make services`, lancer `python3 -B banc/services/alternance.py ../SiAlors-rc4/bin/sialors`, puis `python3 -B banc/services/ecritures.py` et `python3 -B banc/services/alternance.py ../SiAlors-rc4/bin/sialors --rejeu`. Dans ce troisième essai, le client dépose d’abord 10 000 textes uniques hors chronomètre. Les 10 000 messages mesurés réutilisent leurs clés. Le contenu de chaque dixième message change. Chaque client doit recevoir les confirmations et les conflits attendus. La comparaison des reçus et la relecture du journal ont lieu en dehors de la mesure. Le témoin Go par insertions multiples vérifie lui aussi le contenu par groupe de clés. Le débit du troisième essai mesure des réponses, sans ajout de nouvelles lignes. Le premier et le troisième comparent douze passages par serveur. Le deuxième va jusqu’à 24 passages en conservant les douze premiers.
- Sur le Mac, pour contrôler toute la commande, lancer `python3 -B banc/autonomie/livraison.py ../SiAlors-rc4/bin/siac > commande.json` avec les distributions arm64 extraites de la RC4 et de la RC5. Le script compare les deux exécutables aux empreintes publiées avant la première commande. Il alterne l’ordre des deux candidats sur 22 paires par source. Les deux premières servent d’échauffement. Le temps inclut le lancement du processus, la lecture, la vérification, l’écriture et la signature locale. Chaque fichier signé est revérifié hors chronomètre puis comparé à la première sortie de cette version. La référence `docs/mesures/livraison.json` contient toutes les durées, y compris les échauffements.
- Lancer `python3 -B scripts/preuves.py`, construire le site puis lancer `python3 -B banc/autonomie/rapport.py comparaison.html`. Les fichiers suffixés `-1.0.1-rc.4` conservent les résultats publiés précédemment. Les mesures de la variante intermédiaire sont archivées séparément, sans être agrégées aux résultats de la RC5.

## 1.0.1-rc.6 · Règles courtes, fabrication et dépôts

Repartir de la révision `7f7da33` pour la RC5. Pour éviter toute confusion, la série A utilise la RC5 et la série B la RC6 dans les fichiers de compilation. Dans les trois essais de stockage, A, B et C désignent des protocoles distincts. Les scripts de la RC6 contrôlent les numéros de version. Utiliser les exécutables distribués de chaque version pour l’essai de signature.

- Rejouer la préparation des CSV et les campagnes de la RC5. Conserver les mesures de la copie précédente dans `base-rc5.json` et `phases-rc5.json`. Lancer `python3 -B banc/autonomie/repliquer.py ../SiAlors-rc5 .`. Vérifier les neuf empreintes en plus des sorties. Mesurer aussi `go run ./banc/autonomie sources` et `go run ./banc/autonomie courtes` en récupérant les sorties dans deux fichiers distincts. Les programmes de tarifs et les petites règles sont deux corpus séparés. Les seuils, les destinations ou les délais changent dans les 120 variantes. Le code SiAlors n’utilise aucune extension en Go.
- Depuis la RC6 extraite sur un Mac Apple Silicon, lancer `python3 -B banc/autonomie/livraison.py ../SiAlors-rc5/bin/siac > commande.json`. Les trois blocs de deux échauffements et vingt mesures produisent 396 fichiers distincts, contrôlés puis retirés. Les six échauffements par cas et version restent dans les données brutes avec leur ordre d’origine. La médiane des 60 observations restantes est la moyenne des rangs 30 et 31. Le P95 est la valeur de rang 57. Les outils et les sources sont vérifiés par empreinte. Ces mesures comprennent la construction et la signature. Le lecteur historique en Go ne dispose pas de cette commande.
- Pour les huit situations à entrées variables, ajouter les versions RC6 de `banc/flux/*.sialors` et `banc/flux/main.go` à une copie de mesure de la RC5. Ne modifier ni sa grammaire ni sa machine. Recompiler le banc de flux dans les deux copies. Lancer `make flux` et `python3 -B banc/flux/latences.py ../SiAlors-rc5/bin/mesurer-flux` dans la RC6. L’exercice `stock` change de cible à 12 lampes. L’exercice `attente` change de niveau à 32, 80 et 128 messages. Chacun est reproduit en SiAlors, Go, JavaScript et Python. La vérification indépendante borde chaque seuil de part et d’autre.
- Sur une machine au repos, après `make services`, utiliser `python3 -B banc/services/alternance.py ../SiAlors-rc5/bin/sialors`, `python3 -B banc/services/ecritures.py` puis `python3 -B banc/services/alternance.py ../SiAlors-rc5/bin/sialors --rejeu`. Conserver chaque passage. Les six ordres sont répétés deux fois, quatre fois et deux fois respectivement. Pour la reprise, les 9 000 succès et les 1 000 refus attendus comptent dans le débit de réponses. Pour les autres campagnes, chaque reçu correspond à une nouvelle clé. Contrôler ensuite la mémoire au repos avec `python3 -B banc/services/repos.py`.
- `python3 -B scripts/preuves.py` contrôle les mesures. Après la construction du site, `python3 -B banc/autonomie/rapport.py comparaison.html` fabrique les tableaux consultables sans réseau. Les fichiers `-1.0.1-rc.5` sont l’historique de la précédente distribution. Les données des pilotes intermédiaires restent séparées. Les essais de concurrence, d’autonomie et de migration complètent les mesures de vitesse.

## 1.0.1-rc.7 · Réponses lentes et concurrence

La référence A est la RC6 (`a7d44db`). Préparer les deux copies et les commandes comme pour la RC6, conserver `base-rc6.json` et `phases-rc6.json`. Les deux nouveaux calculs sont `equipes` et `report`. Copier le contenu SiAlors et Go de `banc/flux` de la RC7 dans la copie de mesure RC6 avant de construire le témoin de flux. Les modèles, les seuils du classifieur et les neuf fichiers de compilation restent inchangés.

- Lancer `go run ./banc/autonomie courtes` et `go run ./banc/autonomie editions` séparément, vers `docs/mesures/courtes.json` et `docs/mesures/editions.json`. Les 120 variantes sont les mêmes. Le second test ouvre un document par famille et poursuit l’édition après quatre exercices d’échauffement. Le lecteur Go relit tout le texte. Les trois exemples sont exécutés et comparés hors mesure.
- Après `make duel`, exécuter `cd banc && python3 -B duel.py --deux`. Cela ajoute `deux.json` avec deux processeurs logiques, 100 observations par programme pour chacun des 16 jeux, soit 3 200 mesures. Les quatre passages alternent le départ. La vérification exhaustive des résultats reste active.
- Après `make services`, reprendre les campagnes d’alternance et d’insertions multiples. Ajouter `python3 -B banc/services/rafales.py ../SiAlors-rc6/bin/siac`. Cent connexions restent ouvertes. Chaque série de 10 000 requêtes contient successivement 40, 320, 1 280, 8 000, 320 et 40 demandes. Chaque client envoie un message à la fois. Chaque phase attend tous les reçus précédents. Les douze passages reprennent deux fois les six permutations. Le P99 de 40 requêtes est le maximum. Ne pas additionner les centiles. Les données de `rafales.json` permettent de recalculer les rangs.
- `python3 -B scripts/preuves.py` relit ces nouvelles mesures et les historiques. Vérifier aussi `TestPlanOuvert`, `TestFormesCourtes`, `TestLotSousPression`, `TestRafalesEtReouverture` et `FuzzColonnes`. Suivre la qualification Mac et Linux décrite dans `docs/editions.md`.

Pour isoler le changement du serveur, reprendre la commande de `rafales.py` avec `--continu`. Elle compare les deux `siac` distribués et Go optimisé avec 100 clients actifs tout le temps. Quatre rotations complètes donnent 24 séries par serveur. Ce second essai de 720 000 requêtes est distinct de `ecritures.py` qui compare aussi le lecteur historique. Les deux séries sont publiées séparément.

## 1.0.1-rc.8 · Petites compilations complètes, fichiers et stockage

Préparer une copie isolée de la RC7 au commit `16cb361` et une de la RC8. Un paquet antérieur extrait convient aussi pour les exécutables signés. Depuis le dépôt, pour créer la copie des sources de mesure puis ajouter les deux cas **uniquement au banc** de la RC7, lancer les commandes suivantes.

```sh
ancien="$(mktemp -d)"
git archive 16cb361 | tar -x -C "$ancien"
cp banc/flux/*.sialors banc/flux/*.go "$ancien/banc/flux/"
(cd "$ancien" && make executable && go build -trimpath -o bin/mesurer-flux ./banc/flux)
make executable
go build -trimpath -o bin/mesurer-flux ./banc/flux
go build -trimpath -o bin/mesurer-services ./banc/services
```

Conserver l’original des mesures distribuées. Exécuter `make comparer` dans les deux dossiers pour préparer les CSV. Dans une copie de travail de la RC8, reprendre les commandes d’autonomie, de phases, de livraison et de duel décrites plus haut, avec la RC7 comme référence. Conserver les données de `base-rc7.json` et `phases-rc7.json`. Relancer `sources`, `courtes` et `editions` séparément. Comparer les deux budgets du duel historique puis lancer `duel.py --deux` depuis `banc`. Les témoins du calcul des cartons et du thermostat doivent être à jour dans les quatre langages. Utiliser le même terminal afin de conserver la variable `ancien`.

```sh
python3 -B banc/autonomie/repliquer.py "$ancien" .
(cd banc/flux && python3 -B mesurer.py)
python3 -B banc/flux/latences.py "$ancien/bin/mesurer-flux"
python3 -B banc/services/alternance.py "$ancien/bin/sialors"
python3 -B banc/services/ecritures.py
python3 -B banc/services/alternance.py "$ancien/bin/sialors" --rejeu
python3 -B banc/services/rafales.py "$ancien/bin/siac"
python3 -B banc/services/rafales.py "$ancien/bin/siac" --continu
```

Les mesures `flux-pilote-rc8.json` et `pilotes-rc8.json` conservent les essais de conception et ne participent à aucun score officiel. Les séries officielles utilisent les programmes de la distribution. Comparer le P99 de **chaque passage**, sa médiane, ses valeurs centrales et le débit, sans mélanger les deux campagnes en continu. Pour distinguer les causes de variabilité, refaire les séries sur une autre machine et relever le support et la charge du système.

Après mise à jour des preuves, lancer `python3 -B scripts/preuves.py`, `CAPTURES=1 make qualifier` et `python3 -B banc/autonomie/rapport.py comparaison.html`. Les contrôles de contenu et le rapport attendent un site construit. Voir aussi [l’ordre des vérifications](../docs/editions.md).

## Historique 2.0.0-dev.1

Dans la branche étiquetée `v2.0.0-dev.1`, le script `scripts/mesurer-v2.sh` accepte un dossier **de mesure jetable** de la RC8 avec ses deux exécutables. Il y copie les lanceurs et le corpus en laissant intactes les sources du moteur. Utiliser, par exemple, une extraction neuve de la distribution précédente. Les résultats de la RC8 restent dans les fichiers historiques. L’aperçu utilise le suffixe `-v2.json`. Ne pas écraser la copie de qualification originale.

```sh
./scripts/mesurer-v2.sh ../mesure-rc8/SiAlors
python3 -B scripts/preuves-v2.py
```

Les fichiers `palettes.sialors` et `garantie.sialors` complètent le groupe de douze. Le premier calcule le nombre d’unités complètes par 24. Le second calcule les jours restants. Le cas de garantie du banc porte uniquement sur ce calcul. L’application de remboursement avec base et permissions suit son propre protocole dans `scripts/retours.py`. Vérifier les chiffres d’un seul Mac sur un autre poste avant toute généralisation.

Le dossier `docs/mesures/pilote-2` contient les deux explorations de la prévision et les campagnes intermédiaires. La comparaison finale mesure l’aperçu développé après ces essais. Les versions de mesure comportent la même grammaire et les mêmes pilotes de calcul que la distribution d’essai. L’autorisation explicite de migrer depuis la RC8 a été ajoutée pendant les vérifications qui ont suivi les chronométrages. Les chronométrages ne couvrent pas la migration.

## Historique 2.0.0-dev.2

Les fichiers de la première campagne sont conservés dans `docs/mesures/dev.1`. Une nouvelle mesure modifie les fichiers `*-v2.json` du répertoire parent. Utiliser uniquement deux extractions de travail sur une même machine. Le lanceur écrit les pilotes de mesure dans la copie temporaire de la dev.1. Il ne modifie ni son compilateur ni sa machine.

```sh
./scripts/mesurer-v2.sh ../copie-dev1/SiAlors
python3 -B scripts/preuves-v2.py
python3 -B banc/v2/rapport.py bin/comparatif.html
```

La commande de vérification recalcule les résultats attendus, leurs empreintes et les rangs des mesures. Elle n’effectue aucun nouveau chronométrage. La dernière commande régénère le comparatif et `docs/bilan-2.0-dev.2.md`. Les empreintes des exécutables de la distribution privée résident dans `docs/mesures/distribution-v2.json`.

Deux nouvelles situations examinent une transformation typée. `franchise` calcule les grammes facturables au-delà d’un kilo sur le même source SiAlors dans les deux versions. `alerte` signale un retard de 45 minutes. La dev.1 ne peut pas appliquer une fonction d’entier vers booléen avec sa bibliothèque. Le témoin `alerte.dev1` emploie donc une boucle explicite. En Go, la voie optimisée des deux nouveaux cas parcourt directement les octets et fabrique la sortie en un passage. Les implémentations JavaScript et Python sont directes. Les valeurs sont synthétiques, choisies notamment autour des seuils. Chaque ligne de sortie est contrôlée hors mesure. Ces exercices ne mesurent pas l’accès physique au disque.

Les seize situations sur fichiers ont deux séries distinctes, 40 fichiers par situation dans les quatre langages et 1 200 par situation dans les deux versions SiAlors et le témoin Go optimisé. La série longue alterne les six permutations dix fois. Les scénarios de décision par lots disposent de leur propre protocole à 1, 2 et 4 processeurs. Les campagnes de compilation `repetitions` et `confirmation` sont deux répétitions complètes du même protocole ABBA puis BAAB. La seconde a été décidée après observation d’une dispersion élevée. Publier les deux. Les mesures de débit SQLite portent sur les mêmes versions que la série longue. Les transactions conservent des données complémentaires dans le cas SiAlors.

### Un programme avec plusieurs collections

Le cas de [la répartition sur huit quais](v2/quais.sialors) a un protocole distinct. Chaque lot contient 10 000 numéros uniques en ordre aléatoire, associés à des masses de 1 à 50 000 g. La division par 100 000 sépare les deux valeurs et le reste de la division du numéro par huit détermine le quai. Le programme cherche les numéros dans un dictionnaire, organise les colis en groupes et renvoie huit sommes et les 10 000 lignes dans l’ordre attendu. Go réserve de la place et rassemble la lecture, le rangement et le calcul des totaux dans une boucle. SiAlors garde des collections intermédiaires. Python et JavaScript utilisent aussi des dictionnaires et des groupes.

La variante [avec les numéros](v2/quais-direct.sialors) calcule les totaux pendant le rangement, regroupe les numéros et conserve les masses dans un dictionnaire. Les deux programmes SiAlors sont prévus pour ce corpus où chacun des huit quais reçoit des colis. Les formats, les lectures et les refus sur numéros en double sont testés. Pour une autre application, prévoir explicitement les quais vides.

Six rotations changent le point de départ de l’ordre des six chemins, dont le lecteur de référence de SiAlors. Les cinq premiers lots de chaque rotation servent à l’échauffement. Les 20 suivants donnent 120 observations par chemin. Mesurer du texte en mémoire au texte en mémoire, sans la compilation, le transport JSON ni le contrôle intégral de la réponse. Le nombre de processeurs logiques de la machine Go est fixé à un pour SiAlors et Go. Le vérificateur recalcule les totaux avec des tranches de huit et filtre les lignes dans l’ordre d’origine. Les percentiles élevés sur 120 lots sont sensibles à quelques mesures. Garder cet essai à part des seize exercices de transformation directe.

Les allocations sont relevées sur un lot séparé, à graine fixe dans `BenchmarkQuais`. La commande `go test ./banc/v2 -run '^$' -bench '^BenchmarkQuais$' -benchmem -benchtime=20x -count=5 -cpu=1` produit cinq séries de 20 passages. `banc/v2/memoire.py` conserve les octets alloués et le nombre d’allocations par passage, ainsi que les deux compteurs logiques internes de SiAlors. Les chronométrages de cette commande ne sont pas utilisés. Une allocation cumulée mesure le travail de création d’objets, elle ne mesure pas la mémoire simultanément occupée.

Pour repérer où les objets sont créés, exécuter une session de profilage séparée depuis la racine. Les passages instrumentés ralentissent l’application et ne servent pas au comparatif.

```sh
go test -c -o bin/profil-quais ./banc/v2
(cd banc/v2 && ../../bin/profil-quais -test.run='^$' -test.bench='^BenchmarkQuais$/^quais-direct$' -test.cpu=1 -test.benchtime=50x -test.memprofilerate=64 -test.memprofile=../../bin/quais.mem)
go tool pprof -top -alloc_objects bin/profil-quais bin/quais.mem
go tool pprof -top -alloc_space bin/profil-quais bin/quais.mem
```

Recommencer avec `^quais$` pour la version avec fiches. Le nombre d’allocations et les octets cumulés répondent à deux questions différentes. Comparer les deux avant de retenir une optimisation. Les échantillons bruts de profilage restent locaux.

## Aperçu 2.0.0-dev.3

Préparer deux dossiers de mesure jetables. La référence est une extraction de la dev.2 avec ses deux binaires. Conserver les originaux. Depuis la dev.3, le lanceur renouvelle les pilotes de mesure et les entrées dans ces deux dossiers. Il remplace les relevés du dossier de travail. La dev.2 historique est dans `docs/mesures/dev.2`.

```sh
./scripts/mesurer-v2.sh ../copie-dev2/SiAlors
python3 -B scripts/preuves-v2.py
python3 -B banc/v2/rapport.py bin/comparatif.html
```

Les deux dernières commandes peuvent aussi relire les relevés déjà présents. Le rapport utilise l’inventaire de qualification du paquet. Une nouvelle séquence de chronométrage ne renouvelle pas cet inventaire.

- Sur 18 programmes de fichiers, la série courte mesure 40 lots chacun avec SiAlors, Go, JavaScript et Python. Les deux nouveaux cas sont un tarif avec une unité et une variante, et un plafond exprimé par une fonction contrainte. La série longue alterne les six ordres pour les trois chemins dev.2, dev.3 et Go optimisé. Chaque chemin traite 216 millions de nombres après échauffement. Les sources équivalentes `.dev2` permettent de comparer les résultats sans la nouvelle syntaxe.
- Sur les huit quais, `banc/v2/quais.py` génère neuf rotations des neuf chemins. Chaque chemin traite 180 lots de 10 000 colis et trois autres séries de 90 lots. Cinq lots de préchauffage par rotation sont exclus. Le générateur recalcule les huit totaux et retrouve chaque détail dans l’ordre des entrées. Les 4 503 600 lignes attendues par chemin sont vérifiées hors mesure. Les profils supplémentaires déplacent tous les numéros, dispersent les clés et chargent un seul quai à 93 %. Les deux témoins Go utilisent respectivement une table de hachage et une fenêtre de bits avec un dictionnaire pour les numéros extérieurs. Les deux formes de SiAlors de la dev.2 sont réexécutées sur ces mêmes lots.
- Les compteurs d’allocation sont relevés à part. La taille cumulée ne décrit pas le pic de mémoire. Les tableaux du stockage donnent les médianes des débits et des centiles par passage, avec la pire valeur P99 à côté. Le lecteur Go de SiAlors et les programmes spécialisés Go correspondent à deux comparaisons indépendantes.

Le dossier `docs/mesures/dev.3-pilote` conserve la première campagne avant l’ajout de l’index des grands numéros et l’évolution du second programme Go. Elle reste distincte de la campagne de l’édition livrée. Les charges des 18 fichiers sont identiques. Les totaux par centile de ces deux passages figurent dans le bilan. La qualification du paquet et les sommes de contrôle des exécutables utilisent la campagne finale.

## 2.0.0-dev.4 · Éditeurs et destinations

Préparer deux copies de mesure séparées de tout travail actif. La première contient cette édition et la seconde le tag `v2.0.0-dev.3` reconstruit avec `make executable`. Le lanceur de la série longue et ses fichiers d’entrée sont copiés dans la seconde copie. Utiliser un dossier de référence jetable. Depuis la première copie, lancer `./scripts/mesurer-v2.sh ../reference-dev3`. Cette commande inclut la nouvelle série, également accessible seule par `./scripts/mesurer-projets.sh ../reference-dev3` après `make executable`. Ne pas chronométrer pendant les tests avec détection de courses ou pendant la compilation d’autres projets.

- Les [trois règles](destinations/editeurs.py) passent 40 fois par version et par éditeur, dans des ordres équilibrés. Le chronomètre va de l’envoi du texte à la réception complète du diagnostic, puis de la correction à la liste vide. L’initialisation est exclue. L’erreur et la position sont vérifiées après la mesure. Les lignes et colonnes LSP commencent à zéro.
- Le [générateur](destinations/mesurer.py) prépare 10 000 envois par lot avec des clés texte uniques et huit destinations, dont la chaîne vide. Il parcourt les versions dans les deux sens avec décalage de l’ordre. Deux lots de chauffe précèdent cinq lots conservés à chaque tour. L’examen hors chronomètre compare la totalité des octets à une réponse indépendante par filtrages successifs. Il inclut les lignes inchangées, les huit récapitulatifs, les cas de contrôle et l’ordre des colis. Un lot vide et une clé répétée en fin de liste sont exercés à part.
- Les profils réparti, cinq destinations absentes et pointe sur Lyon comprennent chacun 60 lots par voie. Le dernier exercice encode, relit et réécrit les tarifs sur 50 lots. La dev.3 ne connaît pas ce format typé. Le programme général, le chemin optimisé et les témoins Go, Python et JavaScript partagent les mêmes données. Les contrôles de documents mal formés relèvent de tests séparés. Les temps mesurent le travail en mémoire, hors transport, compilation et comparaison finale.
- Le [profil des allocations](destinations/memoire.py) utilise un processeur logique et trois alternances dev.3, dev.4, dev.4, dev.3. Chacun des six relevés par version est calculé sur 2 000 compilations ou dix lots. Les octets alloués ne sont pas la mémoire maximale du processus.
- `python3 -B scripts/preuves-v2.py` recalcule les statistiques, les positions attendues et les empreintes déterministes à partir des sources et des relevés. Pour rejouer les témoins sur un sous-ensemble, utiliser `python3 -B banc/destinations/mesurer.py --court` après la construction des deux lanceurs. Les résultats de la dev.3 sont dans [leur dossier historique](../docs/mesures/dev.3/).

Après la série principale, laisser les essais de navigateur se terminer et lancer `python3 -B banc/destinations/confirmer.py ../reference-dev3` avec les mêmes exécutables et les mêmes témoins. Les résultats restent dans [dev.4-confirmation](../docs/mesures/dev.4-confirmation/). Sans argument, cette commande recalcule les statistiques du second passage puis exige les mêmes entrées, les mêmes décisions et les mêmes requêtes d’édition que dans la première campagne. Les deux séries ne sont pas fusionnées.

Depuis la racine du paquet, `python3 -B scripts/inventaire-v2.py` contrôle les fichiers et les empreintes. Pour régénérer les résultats en texte et en HTML à partir des relevés conservés, puis créer le PDF avec Chrome et les dépendances du site, utiliser un répertoire de sortie distinct.

```sh
mkdir -p bin/relecture
python3 -B banc/destinations/bilan.py bin/relecture/Comparatif.html bin/relecture/bilan.md
node banc/destinations/imprimer.mjs bin/relecture/Comparatif.html bin/relecture/Bilan.pdf
```

## Historique 2.0.0-dev.5 · De la règle au rapport complet

Pour rejouer cette édition, utiliser les scripts à la révision `b1a0d48`. Les mesures courantes sont celles de la dev.6.

Les [anciens résultats](../docs/mesures/dev.4/) restent accompagnés de [leur deuxième campagne](../docs/mesures/dev.4-confirmation/). Le programme d’achats de cette édition utilise une règle séparée. Pour conserver les mêmes entrées dans la série de compilation historique, `autonomie/achats-dev4.sialors` reprend exactement le fichier utilisé jusqu’à la dev.4. Son empreinte est également celle de l’essai RC8. Le nouveau service est testé dans la campagne fonctionnelle.

### Deux activités, quatre implémentations

[Le protocole](avis/mesurer.py) produit des CSV déterministes. Chaque série garde les deux règles, le nombre de dossiers, les vérifications requises avant et après et les empreintes des entrées et de la sortie complète. Les résultats s’appuient sur des données fictives.

| Activité | Tailles | Changement de condition | Décisions attendues sur le grand lot |
| --- | --- | --- | --- |
| Retours | 1, 5, 10 000 | Vérifier dès 100 € à délai constant | 3 093 actions différentes, 6 907 dossiers identiques |
| Support | 1, 6, 10 000 | Donner la priorité dès 120 minutes au lieu de 240 | 1 819 actions différentes, 8 181 dossiers identiques |

- [Règles des retours](../exemples/avis) et [règles du support](../exemples/support). Le [lanceur Go](avis/main.go) appelle les instructions SiAlors liées sans accord dans la voie SiAlors. Dans la voie Go, il emploie une implémentation spécialisée. [Python](avis/temoin.py) et [JavaScript](avis/temoin.mjs) ont leurs propres conditions. Aucun témoin ne délègue ses décisions à SiAlors. Les clients d’intégration sont dans un autre dossier.
- Les mêmes octets sont donnés à tous les processus. La lecture et la préparation des entrées précèdent le chronomètre. Une unité de monnaie contient un million de pas dans les retours. Les durées de support sont intégralement en minutes. Ces témoins sont écrits pour le CSV synthétique documenté ici.
- La fonction `attendu` détermine les résultats indépendamment, avec des décimaux exacts et des intervalles de minutes. Elle contrôle l’identité, l’ordre, les deux actions et motifs, les deux numéros de branche et de ligne, les quatre indicateurs et la catégorie. Elle force aussi un changement au dernier dossier. Chaque rapport complet est contrôlé octet par octet hors chronomètre. Le parent échoue à la première différence. Les deux terminaux sont aussi confrontés à cette attente en JSON et JSONL.
- Le calcul inclut les paires et leurs catégories. Le second chronomètre mesure l’écriture en mémoire du même document JSON UTF-8, sans les métadonnées propres à la commande. Ni écriture sur le disque, ni transport, ni comparaison des résultats dans les deux durées. Ne pas additionner deux centiles pour annoncer le délai de bout en bout. Le temps de compilation des règles et les délais SQLite sont dans des campagnes distinctes.
- Pour chaque voie et chaque taille, huit processus sont lancés dans des ordres équilibrés par rotations et inversions. Chaque processus fournit un premier passage, deux passages de chauffe et quinze mesures, soit 120 temps de calcul et autant d’écritures. La médiane est la moyenne des valeurs centrales. Les rangs 114 et 119 donnent P95 et P99. Les huit premiers passages restent séparés. La mémoire est le pic de mémoire résidente du processus en octets, incluant les bibliothèques et les entrées. Les observations brutes restent en nanosecondes et en octets.
- Les deux campagnes ont les mêmes entrées et les mêmes sorties. La charge du Mac peut changer. Interpréter prudemment les délais très courts et les extrémités des distributions. Le délai humain est facultatif et séparé. Aucun relevé humain n’a été utilisé pour cette édition.

### Reproduire depuis le dépôt

Dans le dépôt Git, `make avis` produit les deux campagnes spécifiques. Pour reproduire aussi les autres campagnes sur un poste disponible, partir de deux dossiers de travail neufs, extérieurs au dépôt, et exécuter les commandes ci-dessous depuis la racine. Le premier état de la branche publique, `53c8fd9`, contient la dev.4 de référence. Les lanceurs remplacent les mesures de la copie de travail et préparent les exécutables dans les deux copies.

```sh
essai=$(mktemp -d)
mkdir "$essai/dev4" "$essai/dev5"
git archive 53c8fd9 | tar -xf - -C "$essai/dev4"
git archive b1a0d48 | tar -xf - -C "$essai/dev5"
(cd "$essai/dev4" && make executable)
cd "$essai/dev5"
./scripts/mesurer-v2.sh ../dev4
make avis
python3 -B banc/destinations/confirmer.py ../dev4
python3 -B banc/services/rafales.py ../dev4/bin/siac --confirmation
python3 -B banc/services/rafales.py ../dev4/bin/siac --continu --confirmation
python3 -B banc/flux/latences.py ../dev4/bin/mesurer-flux --confirmation
python3 -B scripts/preuves-v2.py
python3 -B banc/destinations/confirmer.py
```

Les 18 situations historiques et les 16 duels sont maintenus. La dev.4 accepte les tarifs typés, le quatrième profil des colis utilise donc aussi 60 lots. Chaque campagne couvre 240 lots par voie. Les trois textes d’éditeur sont testés dans les deux lecteurs et les deux versions, avec 40 sessions par combinaison. Les horaires de la première et de la seconde série ne sont jamais fusionnés.

La [première série longue](../docs/mesures/dev.5/latences-v2.json) a montré une forte hausse de P99 sur les retards. La [seconde série](../docs/mesures/dev.5-confirmation/latences-v2.json) reprend les 18 situations, y compris celles favorables à la dev.5. Elle réutilise les mêmes exécutables et la même graine, avec les six permutations des trois voies répétées dix fois. Sur 25 fichiers par passage, les cinq premiers servent à la chauffe. Chaque résultat est vérifié après la mesure. Le P99 est le rang 1 188 sur 1 200 fichiers par situation et par voie. Les deux campagnes restent distinctes. Les observations extrêmes varient notamment avec la charge du poste.

Le débit SQLite de la première série était plus faible qu’en dev.4 dans les deux modes. La seconde série de [messages continus](../docs/mesures/dev.5-confirmation/continu-v2.json) et de [rafales](../docs/mesures/dev.5-confirmation/rafales-v2.json) reprend donc les mêmes exécutables, les mêmes six permutations dans le même ordre et 100 connexions. Elle est lancée séparément des tests de navigateur et de compilation. Chaque campagne contrôle 1 080 000 reçus. Le débit indiqué est la médiane par passage. Pour chaque délai, la médiane porte sur le centile par passage. Ces dépôts historiques de messages ne font pas appel à la nouvelle consignation des avis.

Les relevés complets sont dans [avis-v2.json](../docs/mesures/dev.5/avis-v2.json) et [sa confirmation](../docs/mesures/dev.5-confirmation/avis-v2.json). Pour contrôler les résultats publiés sans les remplacer, exécuter `python3 -B scripts/preuves-v2.py` puis `python3 -B banc/destinations/confirmer.py`. Pour reconstruire le [bilan](../docs/bilan-2.0-dev.5.md) depuis le dépôt publié avec les dépendances du site installées, utiliser les commandes suivantes.

```sh
mkdir -p bin/relecture
python3 -B banc/avis/bilan.py bin/relecture/Comparatif.html bin/relecture/bilan.md
node banc/destinations/imprimer.mjs bin/relecture/Comparatif.html bin/relecture/Bilan.pdf
```

## 2.0.0-dev.6 · Prévision, classement et supervision

### Rejouer la qualification sans écraser les temps publiés

Les [réglages](vigilance/gel.json) et le [générateur](vigilance/protocole.py) ont été figés avant le tirage. La graine 82191858 reste fixe pour les reproductions. La [qualification](vigilance/qualifier.py) présente au programme 23 relevés sans la cible suivante. Elle vérifie les sorties de `siac` et `sialors` sur 3 000 séries historiques, 6 000 séries de contrôle et 1 000 paires supplémentaires avec le même passé. Avec les deux anciennes distributions privées, l’option `--references chemin-dev3 chemin-dev5` recalcule et remplace le témoin. Sans cette option, le contrôle reprend leurs résultats ligne à ligne depuis les [relevés publiés](../docs/mesures/vigilance-v2.json). Les deux anciennes versions ont donné les mêmes prévisions et les mêmes alertes.

```sh
make executable
go build -buildvcs=false -trimpath -o bin/vigilance ./banc/vigilance
python3 -B scripts/supervision.py
python3 -B scripts/preuves-v2.py
python3 -B banc/destinations/confirmer.py
```

Sur chaque profil, le contrôleur donne l’erreur absolue moyenne sur toutes les cibles puis sur chaque groupe sans alerte, leur intersection, les dossiers signalés en plus et ceux qui ne le sont plus. L’indicateur fixé avant le tirage compare les deux moyennes sans alerte avec un plafond sur les relectures. Les moyennes sur les mêmes lignes sont aussi conservées. Avec une seule rupture commune aux deux groupes sans alerte, il serait trompeur d’attribuer la baisse à une précision accrue sur chacun de ces dossiers. Sur les 139 de l’ancienne version, la baisse est de 41,2 % et 138 réclament maintenant une relecture.

Pour les deux lots de classement, le [contrôle](vigilance/tri.py) vérifie les empreintes des réglages, les sept catégories, les doubles après normalisation, les versions, chaque résultat, les erreurs et les délais. Le lot de confirmation a été écrit après avoir fixé le second réglage. Un incident de sécurité mal classé ou une destination proposée à tort pour un message à suspendre compte comme erreur grave. Les confusions entre facture et livraison sont comptées séparément. Les exclusions et les contradictions doivent rester bloquées, y compris à un seuil de classement nul. Le contrôle du [registre](../conduite/supervision_test.go) couvre notamment les appels concurrents et le retrait du droit à la reprise.

### Quatre calculs dans les quatre langages

| Calcul | Dossiers par passage | Ce que le chronomètre inclut |
| --- | ---: | --- |
| `volume` | 6 000 | Diagnostic complet de treize champs, fonction typée depuis SiAlors et primitive directe depuis Go |
| `vigilance` | 6 000 | Règle de passage à une personne sur les mêmes indicateurs, sans recalculer la prévision |
| `messages` | 200 | Un avis classique, avant tout outil, avec le coût de la trace de l’agent en SiAlors |
| `concordance` | 10 000 | Cinq faits, contrôle du refus, de l’ambiguïté, de l’accord, de l’âge et du score, sans registre |

Les [programmes en Go et SiAlors](vigilance/main.go) et les témoins en [Python](vigilance/temoin.py) et [JavaScript](vigilance/temoin.mjs) reçoivent les mêmes entrées fictives déjà préparées. Le [pilote](vigilance/mesurer.py) examine chaque sortie après l’arrêt du chronomètre et conserve les empreintes des entrées et des réponses, y compris les lignes inchangées. Les quatre cas sont des opérations séparées. On ne peut pas additionner leurs durées pour en déduire celle d’un dossier complet.

Chaque campagne alterne huit ordres de passage, trois tours de chauffe puis quinze mesures par ordre. Les médianes, P95 et P99 portent sur 120 durées par opération et par langage. Le premier calcul et le pic du processus figurent dans les fichiers. Le coût des deux modèles et de la mise en attente dans un registre en mémoire est mesuré séparément pour chaque réclamation avec quatre essais de chauffe et quarante mesures par dossier. La décision d’orienter, le nombre de relectures et la durée de travail d’une personne sont trois notions distinctes. Seules les deux premières sont qualifiées ici.

### Produire de nouvelles campagnes dans deux copies isolées

Pour conserver les chiffres existants, travailler dans des dossiers jetables. La commande `make vigilance` reconstruit les programmes, contrôle la prévision, remplace les deux séries propres à la dev.6 et les compare. Les autres relevés reprennent le corpus historique et les deux campagnes pour les avis, colis, éditeurs, délais, rafales et flux continu. Les 20 fichiers historiques de la dev.5 sont dans [dev.5](../docs/mesures/dev.5), ses six confirmations restent dans [dev.5-confirmation](../docs/mesures/dev.5-confirmation).

```sh
essai=$(mktemp -d)
mkdir "$essai/dev5" "$essai/dev6"
git archive b1a0d48 | tar -xf - -C "$essai/dev5"
git archive HEAD | tar -xf - -C "$essai/dev6"
(cd "$essai/dev5" && make executable)
cd "$essai/dev6"
./scripts/mesurer-v2.sh ../dev5
make avis
python3 -B banc/destinations/confirmer.py ../dev5
python3 -B banc/services/rafales.py ../dev5/bin/siac --confirmation
python3 -B banc/services/rafales.py ../dev5/bin/siac --continu --confirmation
python3 -B banc/flux/latences.py ../dev5/bin/mesurer-flux --confirmation
make vigilance
python3 -B scripts/preuves-v2.py
python3 -B banc/destinations/confirmer.py
```

[Première série IA](../docs/mesures/vigilance-temps-v2.json) · [Confirmation](../docs/mesures/dev.6-confirmation/vigilance-temps-v2.json) · [Tri](../docs/mesures/classement-v2.json) · [Confirmation du tri](../docs/mesures/dev.6-confirmation/classement-v2.json) · [Bilan de la dev.6](../docs/bilan-2.0-dev.6.md).

Pour reproduire le bilan dans la version publiée, conserver les mesures d’origine et installer les dépendances du site. Les contrôles de l’inventaire complet s’exécutent sur la distribution extraite.

```sh
mkdir -p bin/relecture
python3 -B banc/vigilance/bilan.py bin/relecture/Comparatif.html bin/relecture/bilan.md
node banc/destinations/imprimer.mjs bin/relecture/Comparatif.html bin/relecture/Bilan.pdf
```

## Données, migrations et éditeurs · 2.0.0-dev.7

Les commandes de cette section concernent le code de la révision `6f5b004`. Les [données d’origine](../docs/mesures/dev.7) sont conservées avec les [confirmations](../docs/mesures/dev.7-confirmation).

La [dev.6](../docs/mesures/dev.6) et ses [confirmations](../docs/mesures/dev.6-confirmation) restent disponibles. Les séries de la dev.7 ajoutent trois règles aux comparaisons de la dev.6, deux pilotes de stockage et deux exercices de restauration. Les temps de règle excluent le service et les lectures SQL.

| Cas | 10 000 entrées fictives par cas | Vérification individuelle |
| --- | --- | --- |
| `echeancier` | Date de départ, échéance et secondes | Jour négatif, délai de trente jours, seuil à deux heures |
| `periode` | Titulaire, date, montant en millionièmes | Année bissextile, bornes inclusives, montant distant d’un millionième |
| `rapprochement` | Reçu, événement, montant avant et après, complément | Pièce absente, différence d’une unité minimale, complément à examiner |

[Le générateur](donnees/mesurer.py) prépare une vérité de référence distincte. SiAlors, Go, [Python](donnees/temoin.py) et [JavaScript](donnees/temoin.mjs) exécutent les mêmes lignes. Chaque action, proposition et numéro de ligne est comparé après le chronométrage, y compris quand le programme conserve la ligne. Les deux séries alternent les ordres, avec trois chauffes et quinze mesures par ordre. Voir les [résultats](../docs/mesures/donnees-v2.json) et leur [répétition](../docs/mesures/dev.7-confirmation/donnees-v2.json).

### Reproduire sur des copies de travail

Les écritures qui suivent remplacent les mesures dans la copie. Préparer les deux arbres dans un dossier neuf. Prévoir Go, Python 3, Node et les dépendances locales décrites dans [les éditions](../docs/editions.md).

```sh
essai=$(mktemp -d)
mkdir "$essai/dev6" "$essai/dev7"
git archive 78fa391 | tar -xf - -C "$essai/dev6"
git archive 6f5b004 | tar -xf - -C "$essai/dev7"
(cd "$essai/dev6" && make executable)
cd "$essai/dev7"
make vigilance
./scripts/mesurer-v2.sh ../dev6
make avis
python3 -B banc/destinations/confirmer.py ../dev6
python3 -B banc/services/rafales.py ../dev6/bin/siac --confirmation
python3 -B banc/services/rafales.py ../dev6/bin/siac --continu --confirmation
python3 -B banc/flux/latences.py ../dev6/bin/mesurer-flux --confirmation
make donnees
python3 -B banc/services/rafales.py ../dev6/bin/siac --controle
python3 -B banc/services/rafales.py ../dev6/bin/siac --continu --controle
```

Le [contrôle du stockage](../docs/mesures/dev.7-controle) se fait sans autre banc en parallèle. Les deux premières campagnes ont partagé ponctuellement la machine avec d’autres travaux. Par rapport à la dev.6, le débit SQLite en rafales change d’environ −0,2 %, −9,1 % et +1,1 %. En continu, les variations sont de −7,5 %, +0,01 % et −0,6 %. Ces chiffres locaux ne permettent pas d’isoler une cause. Vérifier aussi les P99 et les conflits. Chaque série garde 24 passages continus et 12 en rafales de 10 000 demandes pour chaque implémentation.

### Requêtes et reprise

En plus des deux campagnes, les [reprises pendant les tests du site](../docs/mesures/dev.7-controle/reprises-v2.json) regroupent deux séries de quatre restaurations HTTP locales et de deux redémarrages sous Linux. Le protocole de lecture et les valeurs attendues sont identiques. Les durées de ces séries sont présentées séparément. Le nombre de passages ne permet pas d’attribuer tous les écarts à la charge.

Sur une instance PostgreSQL **jetable**, fournir `SIALORS_PG_ESSAI` avec `sslmode` explicite et, pour la création et la restauration de bases isolées, `PGHOST` (répertoire du socket Unix), `PGPORT` et `PGUSER`. Placer les outils du serveur, dont `pg_dump` et `pg_restore`, dans le chemin de recherche. L’édition utilise PostgreSQL 16.16. Sans cette instance, le script HTTP peut tester uniquement SQLite en omettant `--postgres-temporaire` et en gardant la sortie hors des séries publiées.

```sh
make requetes
python3 -B scripts/echeances.py --ancienne ../dev6 --postgres-temporaire --copie "$essai/copie" --sortie docs/mesures/restauration-v2.json
python3 -B scripts/echeances.py --ancienne ../dev6 --postgres-temporaire --sortie docs/mesures/dev.7-confirmation/restauration-v2.json
```

[Les requêtes](../services/mesures_donnees_test.go) portent sur 48 000 lignes et deux titulaires. Pour chaque rang et sens de lecture, 60 durées avec index et 60 sans, par pilote et par campagne. Les pages de 50 sont comparées au tri de référence, y compris après 18 000 lignes. Le témoin avec décalage sert au contrôle du résultat et suit son propre chemin SQL. Le [premier essai](../docs/mesures/dev.7-pilote) précède le resserrement de la borne de date. La [reprise HTTP](../scripts/echeances.py) inclut la restauration locale et la première réponse. Les copies ne contiennent que des retours fictifs.

Pour le changement de machine virtuelle, fournir dans `NOYAUX` les deux noyaux de référence et disposer de QEMU et d’un compilateur C statique pour la cible (Zig 0.14.1 lors du relevé). Les invités n’ont pas de réseau. Le temps couvre la copie locale dans l’invité, le contrôle et le premier appel direct au service, hors démarrage et transfert. Les deux mesures de chaque série sont réunies dans l’ordre arm64, amd64.

```sh
for serie in docs/mesures docs/mesures/dev.7-confirmation; do
  for arch in aarch64 x86_64; do
    CC="zig cc -target $arch-linux-musl" python3 -B scripts/qualification_linux.py "$NOYAUX" "$arch" --copie "$essai/copie" --sortie "$essai/$arch.json"
  done
  python3 -c 'import json,sys,pathlib as p; print(json.dumps([json.loads((p.Path(sys.argv[1])/f"{a}.json").read_text())[0] for a in ("aarch64","x86_64")], indent=2))' "$essai" > "$serie/reprise-linux-v2.json"
done
python3 -B scripts/preuves-v2.py
python3 -B banc/destinations/confirmer.py
```

Le [bilan](../docs/bilan-2.0-dev.7.md) est généré depuis les relevés publiés et les preuves de distribution, avec les dépendances du site installées.

```sh
mkdir -p bin/relecture
python3 -B banc/donnees/bilan.py bin/relecture/Comparatif.html bin/relecture/bilan.md
node banc/destinations/imprimer.mjs bin/relecture/Comparatif.html bin/relecture/Bilan.pdf
```

## Reprise et livraison · 2.0.0-dev.8

La [station météo](../projets/services/relais/README.md) et le service de retours du [banc à deux hôtes](relais/README.md) utilisent le même mécanisme. On chronomètre séparément le dépôt d’une demande, sa livraison au récepteur et le temps pour retrouver le reçu malgré la panne. Le premier lot alterne les machines à chaque demande. Dans le second lot, quatre clients restent sur Atlas et quatre sur Orion. La relecture exhaustive utilise toujours l’autre hôte. Deux répétitions de siac en ordre inverse complètent les six résultats. Chaque lot comporte trois séries indépendantes de 10 000 demandes fictives. Le contrôle force le récepteur à fermer la connexion après une réponse. Les deux autres séries emploient respectivement `sialors` et `siac`.

Les comparaisons en mémoire portent sur trois décisions supplémentaires. Le [dépôt](../projets/controles/depot.sialors) distingue nouvelle demande, relecture, conflit et accès refusé. La [réservation](../projets/controles/reservation.sialors) contrôle la génération et l’échéance. La [transmission](../projets/controles/transmission.sialors) distingue l’attente, la suspension, l’incertitude et la reprise. Le fichier [decisions.py](relais/decisions.py) donne séparément le résultat attendu pour les 30 000 dossiers par langage. Les quatre implémentations reçoivent les mêmes entrées. Les contrôles comparent les lignes et les décisions hors du temps mesuré, y compris les réponses qui conservent l’état. Chaque série collecte 120 mesures après chauffe. Un calcul sur des valeurs en mémoire ne mesure pas la reprise du service.

### Reproduire dans une copie neuve

Fournir Git, Make, Go 1.27.5 avec le compilateur C pour SQLite, Node.js, Python, les utilitaires de PostgreSQL 16 avec TLS, deux noyaux Linux et les outils du [banc à deux hôtes](relais/README.md). Les contrôles SQL utilisent uniquement une base PostgreSQL locale et jetable indiquée par `SIALORS_PG_ESSAI`. Exécuter avec un compte utilisateur ordinaire. La base des deux invités est créée séparément par le banc. Les commandes suivantes écrivent dans les copies de travail. Se placer sur le commit de cette édition.

```sh
set -eu
essai=$(mktemp -d)
mkdir "$essai/dev7" "$essai/dev8"
git archive 6f5b004 | tar -xf - -C "$essai/dev7"
git archive HEAD | tar -xf - -C "$essai/dev8"
(cd "$essai/dev7" && make executable)
cd "$essai/dev8"
make executable
make vigilance
./scripts/mesurer-v2.sh ../dev7
make avis
python3 -B banc/destinations/confirmer.py ../dev7
python3 -B banc/services/rafales.py ../dev7/bin/siac --confirmation
python3 -B banc/services/rafales.py ../dev7/bin/siac --continu --confirmation
python3 -B banc/flux/latences.py ../dev7/bin/mesurer-flux --confirmation
make decisions-relais
python3 -B banc/services/rafales.py ../dev7/bin/siac --controle
python3 -B banc/services/rafales.py ../dev7/bin/siac --continu --controle
make requetes
make donnees
```

Pour les restaurations, placer les noyaux contrôlés par [qualification_linux.py](../scripts/qualification_linux.py) dans `$NOYAUX/aarch64/kernel` et `$NOYAUX/x86_64/kernel`. Pour la charge privée, utiliser le dossier `$ALPINE` qui contient les deux fichiers ARM64 épinglés par [invites.py](relais/invites.py). Zig 0.14.1 est utilisé pour les deux variantes Linux avec SQLite statique. Définir ces chemins absolus dans le terminal. Les quatre répertoires de sortie doivent être neufs. La procédure garde les mesures initiales à part jusqu’à réussite de tous les essais.

```sh
python3 -Bu scripts/mesurer-reprises.py ../dev7 "$NOYAUX" "$essai/reprises"
banc/relais/qualifier.sh "$ALPINE" "$essai/rotation"
banc/relais/qualifier.sh "$ALPINE" "$essai/fixe" --client-fixe
mkdir -p "$essai/bis/fixe" "$essai/bis/alternance"
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -buildvcs=false -tags sia2 -trimpath -ldflags='-s -w' -o "$essai/lecteur" ./cmd/sialors
python3 -Bu banc/relais/mesurer.py --cli bin/siac --moteur "$essai/lecteur" --alpine "$ALPINE" --sia2 --schemas --client-fixe "$essai/bis/fixe/relais-v2.json"
python3 -Bu banc/relais/mesurer.py --cli bin/siac --moteur "$essai/lecteur" --alpine "$ALPINE" --sia2 --schemas "$essai/bis/alternance/relais-v2.json"
cp -R "$essai/bis/." docs/mesures/dev.8-repetition/
cp -R "$essai/reprises/." docs/mesures/
cp -R "$essai/rotation/." docs/mesures/
cp -R "$essai/fixe/." docs/mesures/dev.8-fixe/
python3 -B scripts/preuves-v2.py
python3 -B banc/destinations/confirmer.py
```

Pour relire les relevés fournis sans mesurer la vitesse, voir `make verifier-v2`. Le contrôle des données réseau recalcule les débits depuis les durées, les profils et les invariants des agrégats. Il faut relancer `qualifier.sh` pour effectuer de nouvelles coupures et vérifier chaque reçu individuel. Aucune donnée de travail réelle n’est nécessaire. Les copies du service, journaux et secrets sont éphémères.

### Lire les variations

Les mesures sont locales sur Apple M3. Certaines séries historiques ont ponctuellement partagé la machine avec des vérifications du site. Les contrôles de débit sont exécutés l’un après l’autre. La charge générale du Mac peut varier pendant la mesure. Les trois séries SQLite sont visibles dans les [résultats détaillés](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#mesures-v2). Les deux témoins de stockage n’écrivent pas exactement le même état.

Le [bilan](../docs/bilan-2.0-dev.8.md) distingue les résultats de l’édition des [essais intermédiaires](../docs/mesures/dev.8-pilote/README.md). Les relevés de la dev.7 restent dans [dev.7](../docs/mesures/dev.7), [dev.7-confirmation](../docs/mesures/dev.7-confirmation) et [dev.7-controle](../docs/mesures/dev.7-controle). Le comparatif imprimable se reconstruit après la publication.

```sh
python3 -B banc/relais/bilan.py bin/comparatif.html docs/bilan-2.0-dev.8.md
node banc/destinations/imprimer.mjs bin/comparatif.html bin/bilan.pdf
```

## Autonomie et distribution · 2.0.0-dev.9

La dernière [campagne de poste](distribution/README.md) ajoute trois scénarios dans les quatre langages et deux comparaisons entre application SIA2 et application native. Les règles de piste, de cible et de restauration prennent chacune 10 000 entrées fictives. Un choix de voie mesuré isolément ne chronomètre ni le parcours complet ni son affichage. Les résultats antérieurs sont [archivés](../docs/mesures/dev.8/). Leurs confirmations conservent le préfixe de leur édition.

Pour reprendre les mesures historiques, préparer deux copies privées indépendantes, sans versions de développement concurrentes dans le même dossier. La référence correspond à `26731d71c3ed199dd2c6afdda0d8c994f597cf13`. Construire les deux commandes dans chaque copie. Les commandes suivantes remplacent les relevés de la copie de travail. Utiliser un rôle et une base PostgreSQL jetables pour `SIALORS_PG_ESSAI` et les noyaux dans `NOYAUX`. Les variables désignent des chemins absolus.

```sh
essai=$(mktemp -d)
make executable
(cd "$REF" && make executable)
make vigilance
./scripts/mesurer-v2.sh "$REF"
make avis
python3 -B banc/destinations/confirmer.py "$REF"
python3 -B banc/services/rafales.py "$REF/bin/siac" --confirmation
python3 -B banc/services/rafales.py "$REF/bin/siac" --continu --confirmation
python3 -B banc/flux/latences.py "$REF/bin/mesurer-flux" --confirmation
make decisions-distribution
python3 -B banc/services/rafales.py "$REF/bin/siac" --controle
python3 -B banc/services/rafales.py "$REF/bin/siac" --continu --controle
make requetes
python3 -B scripts/mesurer-reprises.py "$REF" "$NOYAUX" "$essai/reprises"
cp -R "$essai/reprises/." docs/mesures/
make donnees
```

Appliquer ensuite les [trois profils et les deux répétitions du relais](relais/README.md) en conservant le même dossier `essai`. Copier `releves/.` dans `docs/mesures/`, `fixe/.` dans `docs/mesures/dev.9-fixe/` et `bis/.` dans `docs/mesures/dev.9-repetition/`. Enfin lancer `make decisions-relais`, la [campagne de distribution](distribution/README.md) et les commandes suivantes.

```sh
python3 -B scripts/preuves-v2.py
python3 -B banc/destinations/confirmer.py
```

Les deux campagnes de stockage et le contrôle conservent leurs rangs. Le protocole de vigilance relit la référence gelée et vérifie son contenu avant de l’attribuer à la version précédente. Aucune réponse attendue n’est fournie au moteur. Les 18 jeux de flux, les 16 jeux historiques et les cas récents sont présentés séparément. Les temps locaux varient avec la charge et l’émulation. Certains essais ont partagé la machine avec les contrôles du site. Signaler chaque ralentissement répété, même si la tendance globale est favorable.
