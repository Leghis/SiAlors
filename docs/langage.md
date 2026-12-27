# Référence SiAlors 2.0

Aperçu de développement · 2.0.0-dev.9 · [Grammaire des premiers programmes](grammaire-2.0.0-dev.9.ebnf)

SiAlors est un langage de programmation typé en français. Il permet d’écrire des programmes, des fonctions et des modules, de travailler sur des fichiers, de traiter des collections, de programmer des clients et des services réseau, de stocker des données et de lancer des tâches en parallèle. Il propose aussi des modèles d’IA locale, des règles, des tests et des workflows. Choisissez les fonctions utiles à votre projet.

## Commencer

Lancez `siac creer mon-projet`, `siac tester mon-projet` puis `siac executer mon-projet` pour créer un premier fichier avec une fonction et un test. Le résultat est « Bonjour SiAlors ». Les mêmes commandes existent avec `sialors`. Depuis la dev.7, le modèle initial s’appelle `demarrage`. Pour retrouver l’ancien projet avec un CSV, demandez explicitement `sialors creer mon-projet devis`.

Un autre modèle peut suivre le nom du dossier. Les modèles de programme sont `trajet`, `calendrier`, `parallele` et `devis`. Les modèles réseau et services sont `echo`, `client`, `messagerie`, `envois`, `achats`, `boutique`, `retours`, `echeances` et `relais`. Vérifiez les permissions avant tout lancement. Seul un répertoire neuf peut être créé.

Le plus petit exemple ci-dessous tient dans un fichier indépendant.

```sialors
programme accueil
  afficher "Bonjour"
fin
```

Enregistrez en UTF-8 sous `bonjour.sialors`. Exécutez `siac permissions bonjour.sialors` pour vérifier les droits, puis `siac executer bonjour.sialors`. La sortie est `Bonjour`. [Cours sans installation](https://sialors.ayinamaerik.workers.dev/debuter) · [Plateformes](https://sialors.ayinamaerik.workers.dev/installer).

Un programme exécute une suite de consignes. Une fonction fournit une valeur. Une règle choisit une décision pour chaque dossier. Une action de service reçoit une requête. Le moteur ne mélange pas les déclarations de règles et de programmes dans une même unité. Un test de programme utilise `vérifier`. Un exemple de règle exprime la décision attendue avec `avec` et `alors`. L’index initial d’une liste en programme vaut 0. Une position de règle commence à 1.

## Services sur deux hôtes · Dev.8

Une station de pluie dépose un relevé sur Atlas. La connexion tombe après la validation. Orion reçoit une seconde fois le même relevé. Il renvoie le reçu existant. Le client peut alors vérifier si l’observatoire a aussi confirmé la livraison.

```sh
siac creer station relais
siac verifier station
siac tester station
```

Le projet contient `principal.sialors`. La table privée enregistre la mesure du titulaire. L’action `enregistrer` traite `POST /releves` en transaction. La file persistante `bulletins` garde l’ordre par station. Le serveur a besoin de trois permissions explicites, pour la base, l’écoute et la destination HTTPS. WebAssembly vérifie les déclarations. Les ports et la base restent fermés dans le navigateur.

### Installer le mode partagé

Le mode local garde l’écoute sur `127.0.0.1`. SQLite reste limité à un processus. Le profil partagé exige PostgreSQL, une seule écoute HTTPS, des tables et des actions privées. Il exclut les écrans, les minuteries, les sessions HTTP temporaires et la consignation d’avis. Utiliser une base dédiée neuve, sans schéma SiAlors existant. Il ne s’agit pas d’une migration en place.

Les deux hôtes et l’exploitant doivent employer la même version, le même lecteur, le même programme et les mêmes modules. Un changement d’empreinte bloque l’ouverture. La commande `administrer` passe directement par la base. L’installateur est un rôle distinct des hôtes. Il peut créer le schéma. Les hôtes reçoivent seulement les droits de fonctionnement. Le profil vérifié utilise PostgreSQL 16.

L’URL de `BASE_PRIVEE` a la forme `postgres://atlas@10.0.2.55:5432/relais?sslmode=verify-full&sslcert=/cles/atlas.crt&sslkey=/cles/atlas.key&sslrootcert=/cles/serveurs.crt`. Remplacer les valeurs selon le poste. Utiliser un port, une adresse IPv4 privée explicite ou la boucle locale et des chemins absolus. Le serveur PostgreSQL demande un certificat client. L’URL ne contient pas de mot de passe. Ne jamais publier les clés ou les comptes réels.

Le nom de l’hôte est aussi son rôle de base et le nom commun du certificat. Le certificat couvre ce nom DNS et l’adresse d’écoute. `SIALORS_CERTIFICAT` et `SIALORS_CLE_TLS` désignent les deux mêmes fichiers que dans l’URL. `SIALORS_AUTORITE` désigne les certificats racines des hôtes et du destinataire. `SIALORS_AUTORITE_CLIENTS` sert à vérifier les appelants HTTPS. Le profil exige TLS 1.3 mutuel. Le destinataire est une URL HTTPS littérale sur adresse privée ou locale, sans redirection ni paramètres de requête.

```sh
# Sur le poste de l’exploitant, avec son identité et SIALORS_COMPTES
siac administrer station initialiser atlas orion --base BASE_PRIVEE
# Sur Atlas, sans SIALORS_COMPTES
siac lancer station --hote atlas --interface 10.0.2.15 --bail-ms 1500 \
  --ecouter https://127.0.0.1:9443 --base BASE_PRIVEE \
  --connecter https://10.0.2.56:9444/bulletins
```

Sur Orion, fournir ses propres fichiers, son rôle, `--hote orion` et `--interface 10.0.2.16`. Ces adresses appartiennent au banc privé. Le port reste celui du fichier SiAlors. Sans `--interface`, l’adresse locale déclarée reste en vigueur. La réservation dure 15 secondes par défaut. `--bail-ms` accepte de 100 à 300 000 millisecondes. Pour une installation, prévoir le temps du calcul et du transport. Les 1 500 ms de l’essai permettent de provoquer une réponse tardive.

### Déposer puis retrouver le reçu

Avec un certificat client et un jeton Bearer autorisé, envoyer le JSON `{"code":"S17","station":"Col","pluie":6.25}` à `POST /releves`. Fournir `Content-Type: application/json` et une seule `Idempotency-Key` de 1 à 96 caractères parmi les lettres ASCII, chiffres, tiret et soulignement. Un millionième s’écrit `0.000001`. Une notation avec exposant est refusée ici.

Le titulaire, la route et la clé identifient le dépôt. La méthode et l’identifiant de chemin participent au périmètre des routes concernées. Le service compare le contenu décodé. Même clé et mêmes valeurs rendent le reçu enregistré sans exécuter une deuxième fois la modification. Des valeurs différentes donnent un conflit HTTP 409. Une entrée invalide donne 400. Une file pleine ou un stockage indisponible peuvent donner 503. Après une réponse absente ou ambiguë, conserver la clé initiale.

- `identifiant()` fournit la référence opaque de cette écriture. `X-SiAlors-Suivi` la reprend dans la réponse réussie. `X-Request-Id` distingue les tentatives HTTP. `X-SiAlors-Hote` indique l’hôte qui répond.
- `GET /_suivi/{id}` retrouve l’hôte d’origine et les messages avec leur rang, génération, durée en millisecondes et étapes. La relecture exige le titulaire et le rôle courants. Un autre titulaire reçoit 404. Le suivi ne contient ni le corps du message ni la clé d’origine.
- `GET /_statut` vérifie la disponibilité du stockage. `GET /_contrat` décrit les actions et le suivi dans OpenAPI 3.1. Le certificat client est nécessaire pour ces deux routes.

Le [client Node.js](https://sialors.ayinamaerik.workers.dev/exemples/station-client.txt) s’enregistre sous `client.mjs`. Il essaie Orion après une erreur de connexion ou un 503 d’Atlas. Sa fonction `deposer` accepte les deux hôtes, l’identité, la clé et le relevé. La station est responsable du stockage de la clé avant le premier essai. `suivre` accepte un hôte, l’identité et la référence. Voir le [contrat du service](https://sialors.ayinamaerik.workers.dev/exemples/relais-openapi.json).

### Révoquer les droits et suivre une file

L’exploitant remplace la liste des comptes avec `siac administrer station droits --base BASE_PRIVEE`. La variable `SIALORS_COMPTES` contient un tableau d’objets avec `nom`, `role` et `jeton`. Le tableau vide `[]` retire tous les accès. La nouvelle révision s’applique aux deux hôtes sans redémarrage. Même une liste identique renouvelle la révision. Pour un accord métier, stocker `version_droits()` à l’autorisation, comparer cette valeur lors de l’action et vérifier le rôle avec `habilite`. La révocation empêche un nouveau départ sous l’ancienne révision. Un envoi déjà engagé peut parvenir au destinataire.

Les consommateurs réservent des messages disponibles selon l’horloge de la base. Le numéro de génération, l’hôte et l’échéance protègent la validation. Une réponse arrivée à l’échéance ou après une reprise est écartée. L’ordre est propre à une file, un titulaire et une valeur de groupe. La capacité est commune aux hôtes. `traiter 4 en parallèle` fixe le nombre maximal par hôte.

Le destinataire reçoit la même clé de livraison à chaque tentative du même message. Déclarer `dédupliquer` seulement s’il sait garder cette clé pendant toute la période de reprise. Une réponse HTTP 200, 201 ou 204 complète de 65 536 octets au plus confirme la livraison au sens du transport. Une réponse 202 ne suffit pas. Une livraison après perte de réponse peut rester incertaine. La garantie locale porte sur le dépôt, jamais sur l’effet final d’un service tiers.

| État du suivi | Conséquence |
| --- | --- |
| `attente` | Message à réserver, éventuellement après un délai ou son prédécesseur. |
| `actif` | Un hôte a réservé le message. |
| `livré` | Traitement local terminé ou réception confirmée. |
| `incertain` | Un contact est possible. Contrôler le destinataire avant de conclure. |
| `incident` | Traitement local en échec. Examiner la cause. |
| `suspendu` | Les droits ont changé avant le départ ou l’exploitant a clôturé sans renvoi. |

Les états incertain et incident retiennent la place et bloquent la suite du même groupe. `siac administrer station etat --base BASE_PRIVEE` donne les comptes, l’ancienneté et le P99. `incidents [apres]` liste au plus 100 éléments. Pour continuer, passer le dernier numéro comme curseur. Vérifier la clé distante avec le récepteur et s’assurer que l’envoi précédent ne peut plus aboutir. Faute de preuve, ne rien renvoyer.

```sh
# Une seule de ces commandes, selon la preuve obtenue
siac administrer station confirmer SUIVI RANG GENERATION recu --base BASE_PRIVEE
siac administrer station reprendre SUIVI RANG GENERATION absent --base BASE_PRIVEE
siac administrer station classer SUIVI RANG GENERATION absent --base BASE_PRIVEE
```

`confirmer` constate la réception sans renvoi. `reprendre` autorise un nouvel essai avec la même clé si les droits restent valables. `classer` clôt sans renvoi après constat d’absence. Une commande rejouée ou une génération périmée provoque un conflit. Le [projet de station](../projets/services/relais/principal.sialors) et l’[atelier autonome](https://sialors.ayinamaerik.workers.dev/formation?projet=relais) détaillent les essais.

## Des unités et des réponses précises · Dev.3

Un colis pèse 400 grammes. Son expédition coûte 290 centimes. Ces deux quantités sont entières, mais les confondre produirait une facture fausse. `type Grammes = entier` crée un type distinct. Écrivez `Grammes(400)` pour le construire et `poids.valeur` pour récupérer sa valeur. Le nom distingue les unités. La fonction métier doit encore contrôler le signe et les bornes.

```sialors
type Grammes = entier
type Centimes = entier
variante Offre = Tarif(Centimes) ou Refus(texte) ou AVerifier

fonction offrir(poids : Grammes) : Offre
  si poids.valeur <= 0 alors
    retourner AVerifier()
  fin
  si poids.valeur > 2000 alors
    retourner Refus("Plus de 2 kg")
  fin
  si poids.valeur <= 500 alors
    retourner Tarif(Centimes(290))
  fin
  retourner Tarif(Centimes(490))
fin

fonction expliquer(offre : Offre) : texte
  selon offre
    cas Tarif(prix) alors
      retourner texte(prix.valeur) + " centimes"
    cas Refus(motif) alors
      retourner motif
    cas AVerifier() alors
      retourner "Pesée à vérifier"
  fin
fin

programme affranchissement
  pour chaque grammes dans [400, 1250, 2100, 0]
    afficher expliquer(offrir(Grammes(grammes)))
  fin
fin

test "500 g sont encore au premier tarif"
  vérifier expliquer(offrir(Grammes(500))) = "290 centimes"
  vérifier expliquer(offrir(Grammes(501))) = "490 centimes"
fin
test "La limite inclut deux kilos"
  vérifier expliquer(offrir(Grammes(2000))) = "490 centimes"
  vérifier expliquer(offrir(Grammes(2001))) = "Plus de 2 kg"
fin
test "Une masse négative demande une vérification"
  vérifier expliquer(offrir(Grammes(-1))) = "Pesée à vérifier"
fin
```

Suivez la première ligne de données. `Grammes(400)` passe les deux contrôles, `offrir` produit `Tarif(Centimes(290))` et le premier `cas` extrait `prix`. Le programme affiche `290 centimes`, `490 centimes`, `Plus de 2 kg` puis `Pesée à vérifier`. Remplacez `Grammes(500)` par `Centimes(500)` dans un test. La compilation doit refuser le mauvais type. Retirez `cas AVerifier()` et son retour. Le compilateur signale le chemin oublié.

Un type nominal enveloppe un scalaire parmi `entier`, `décimal`, `booléen`, `texte`, `octets` et `flottant`. Une `variante` énumère de 2 à 64 possibilités. Chaque constructeur porte zéro ou une valeur. Pour en transporter plusieurs, réunissez-les dans une structure. Déclarez `AVerifier` sans parenthèses puis écrivez `AVerifier()` pour le construire ou le reconnaître. Dans `cas Tarif(prix) alors`, `prix` reste local à la branche. Un cas ne peut apparaître qu’une fois. Couvrez tous les cas ou ajoutez `sinon`. Préférez la couverture explicite si une nouvelle réponse doit déclencher une relecture. La paire `json.encoderType` et `json.decoderType` conserve le nom de chaque unité et du cas retenu. Le lecteur refuse une deuxième branche, même en projection.

### Limiter les opérations d’une fonction générique

```sialors
fonction moindre[T: ordonné](a : T, b : T) : T
  si a < b alors
    retourner a
  fin
  retourner b
fin

fonction total[N: nombre](a : N, b : N) : N = a + b

programme plafond
  afficher moindre(35, 24)
  afficher moindre("Lyon", "Tours")
  afficher total(1.25, 2.00)
fin
```

Le programme affiche `24`, `Lyon` et `3.250000`. Les deux valeurs d’un appel ont le même type. Avec `ordonné`, comparez deux entiers, deux décimaux ou deux textes. Avec `nombre`, comparez, additionnez ou soustrayez des entiers ou des décimaux. La multiplication générique et le mélange entier et décimal sont refusés. `clé` accepte les entiers ou les textes. Les calculs restent contrôlés en cas de dépassement.

## Les types en quatre étapes · Dev.2

Un type précise ce que représente une valeur. `400` est un entier, `"400"` est un texte. Une addition de masses utilise des entiers. Les numéros de colis restent des textes et conservent donc leurs premiers zéros. On peut laisser le compilateur déduire le type ou l’annoncer avec `soit masse : entier = 400`.

### Associer des valeurs différentes

```sialors
structure Etiquette[A, B]
  champ code : A
  champ contenu : B
fin

fonction lire[T](e : Etiquette(texte, T)) : T = e.contenu

programme colis
  soit e = Etiquette(contenu: 400, code: "A17")
  afficher lire(e)
fin
```

Chaque lettre entre crochets ouvre une place pour un type. Le compilateur établit ici `A = texte` et `B = entier`. La position des arguments nommés ne change pas ce résultat. `Etiquette(texte, entier)` est le type de `e`. L’appel `lire(e)` rend un entier. Si le premier champ était un nombre, cet appel serait refusé.

### Transformer ou résumer une liste

Dans `projets/programmes/expedition/principal.sialors`, créez les colis A17 et C12 à destination de Lyon, de 400 et 600 grammes. B08 est pour Tours. Lancez `./bin/siac executer projets/programmes/expedition`. Vous obtenez le numéro et la ville du premier, le troisième numéro et la masse totale pour Lyon, 1 000 grammes.

| Fonction du module `series` | Arguments | Résultat |
|---|---|---|
| `appliquer` | `liste(T)` et `fonction(T, U)` | `liste(U)` dans l’ordre original |
| `filtrer` | `liste(T)` et `fonction(T, booléen)` | `liste(T)` des éléments retenus |
| `reduire` | `liste(T)`, départ `U` et `fonction(U, T, U)` | Un `U`. La liste vide rend le départ |
| `indexer` | `liste(T)` et `fonction(T, K)` | `dictionnaire(K, T)`. Un doublon arrête l’exécution |
| `regrouper` | `liste(T)` et `fonction(T, K)` | `dictionnaire(K, liste(T))`. Un groupe par clé, dans l’ordre d’arrivée |

### Choisir les clés et éviter une copie inutile

```sialors
programme quai
  variable groupes = dictionnaire(texte, liste(entier))
  ajouter 400 à groupes["Lyon"]
  soit premier = groupes
  ajouter 600 à groupes["Lyon"]
  afficher somme(premier["Lyon"])
  afficher somme(groupes["Lyon"])
fin
```

Le premier ajout crée le groupe. La sortie est 400 puis 1 000. La copie précédente reste intacte. La valeur est calculée avant la clé. La destination doit être modifiable. `K: clé` limite un paramètre aux types `entier` et `texte`. Une fonction qui accepte n’importe quel type ne peut pas promettre que ce type est une clé.

### Contrat du compilateur

Une à huit lettres majuscules distinctes de A à Z, à déduire entièrement des paramètres ou des champs. Une lettre liée conserve le même type pendant tout l’appel. Une fonction générique passée en argument acquiert sa signature à cet appel. Chaque occurrence a ses propres lettres. Les types fixés par l’appelant restent distincts. Une relation circulaire, une contrainte non prouvée ou une lettre libre produit un diagnostic. Les structures paramétrées peuvent contenir les structures déjà définies. Pour décrire un arbre, `structure Noeud[T]` peut contenir `champ enfants : liste(Noeud(T))`. La liste peut être vide. Une référence à soi-même conserve les mêmes paramètres et doit passer par une liste, une option ou un dictionnaire. Les schémas JSON cycliques sont refusés. Les échanges avec l’hôte restent limités à 32 niveaux. Aucune conversion implicite entre deux structures de noms différents. Pas de fonction générique en guise d’action HTTP. Les contrôles de droits s’appliquent après résolution des types.

Limites de cet aperçu par projet, 256 instances de structures paramétrées et 4 096 champs matérialisés. Un type occupe au plus 1 024 octets avec 48 niveaux en comptant la feuille. La résolution est bornée à 1 048 576 unités de travail, comptées à partir des longueurs de types visitées. Pour une erreur de type, comparez le type déclaré et celui du résultat. Pour un doublon dans `indexer`, corrigez la donnée ou choisissez `regrouper` si les répétitions sont normales.

## Calendrier, requêtes et migrations · Dev.7

Un retour acheté le 30 janvier 2028 peut être demandé jusqu’au 29 février inclus. Calculer le jour civil sans horloge, conserver une durée en secondes et garder les six décimales du montant évite une conversion en heure locale ou en nombre approché.

```sialors
utiliser temps
utiliser json

structure Retour
  champ code : texte
  champ achat : date
  champ attente : durée
  champ montant : décimal
fin

fonction echeance(r : Retour) : date
  retourner temps.ajouterJours(r.achat, 30)
fin

programme calendrier
  soit achat = valeur(temps.lireDate("2028-01-30"))
  soit delai = valeur(temps.lireDuree("2 h"))
  soit retour = Retour("R12", achat, delai, 100.000001)
  afficher echeance(retour)
  afficher temps.secondes(retour.attente)
  afficher json.encoder(retour)
fin

test "Février compte 29 jours en 2028"
  soit debut = valeur(temps.lireDate("2028-01-30"))
  soit limite = valeur(temps.lireDate("2028-02-29"))
  vérifier temps.joursEntre(debut, limite) = 30
  vérifier temps.ajouterJours(debut, 30) = limite
fin
test "Un siècle ordinaire"
  vérifier non valide(temps.lireDate("2100-02-29"))
fin
test "Zéro seconde est une durée"
  vérifier valide(temps.lireDuree("0 s"))
  vérifier non valide(temps.lireDuree("-1 h"))
fin
```

`siac tester projets/programmes/calendrier` vérifie trois cas. `siac executer projets/programmes/calendrier` affiche `2028-02-29`, `7200` puis le dossier JSON. Dans un éditeur du site, taper `temps.` pour afficher les signatures locales ou utiliser Compléter et Ctrl + Espace. Les suggestions dépendent de la position et des fichiers du projet ouverts dans l’exercice. Les flèches parcourent la liste, Entrée insère, Tab avance dans un bloc et Échap ferme la liste.

### Conversions explicites

- `temps.lireDate(texte)` renvoie `option(date)`. Le format accepté est `AAAA-MM-JJ`, de `0001-01-01` à `9999-12-31`, en calendrier grégorien. Les heures, les fuseaux, l’année zéro et les jours inexistants sont refusés. `temps.lireDuree(texte)` renvoie `option(durée)`. Utiliser un nombre entier non négatif et une unité `s`, `min`, `h` ou `j`. Un jour représente 86 400 secondes. Les fractions et les dépassements de l’entier signé à 64 bits sont refusés.
- Vérifier avec `valide` avant de lire une entrée incertaine avec `valeur`. `temps.secondes(attente)` donne un entier. `temps.joursEntre(debut, finPeriode)` donne le nombre signé de jours de la première date à la seconde. `temps.ajouterJours(debut, -1)` donne la veille. Sortir du calendrier est une erreur. Les anciennes fonctions `temps.date` et `temps.jour` conservent leur représentation textuelle ou entière.
- Les règles importées conservent la nature de leurs entrées `date` et `durée`. Les faits du programme doivent avoir ces mêmes types. Une chaîne JSON représente un jour ou une durée dans le format attendu. Les sorties de durée sont normalisées en secondes, par exemple `"7200 s"`. En SQL, le jour est un entier AAAAMMJJ, la durée un entier de secondes et le décimal un entier de millionièmes.
- Sur une option décodée depuis un champ JSON, `fourni(x.frais)` est faux si la clé manque. Pour `null`, `fourni` est vrai et `valide` faux. Pour `0`, les deux sont vrais. Ces trois cas permettent de conserver, d’effacer ou de fixer des frais avec PATCH. Relire une ligne SQL ou encoder une option vide en JSON ne restitue pas l’absence initiale de la clé. L’encodage écrit `null`.

### Recherche et relation autorisée

Le client de démonstration `exemples/retours-web/boutique.mjs` appelle le service depuis un serveur Node.js. `python3 -B scripts/boutique_retours.py` vérifie le double clic, le conflit de clé et le cas hors connexion sur une base de test.

Le service `projets/services/echeances` traite `POST /commandes`, `POST /retours`, `GET /retours/{code}`, `PATCH /retours/{code}`, `GET /echeances` et `GET /rapprochements`. Chaque titulaire possède ses dossiers et ses commandes. Les contrôles portent sur les deux côtés de la relation. Le rôle `gestion` est nécessaire. Les écritures exigent aussi une clé d’idempotence.

- `dossiers.filtrer("echeance,montant", debut, finPeriode, minimum, maximum, apresDate, apresCode, limite, inverse)` combine un champ date et un champ décimal connus à la compilation. Les deux intervalles sont inclusifs. Les lignes sans date ou sans montant sont exclues. Pour la première page, fournir `option(date)` et `""` comme curseur. Transmettre ensuite `présent(dernierJour)` et le dernier code. Le tri se fait par date et code en ordre binaire UTF-8. `inverse` renverse les deux clés. La limite est comprise entre 1 et 200. Le couple départage les égalités mais la pagination ne fige pas les données. Une modification de la clé de tri impose une nouvelle lecture pour obtenir un inventaire cohérent.
- Déclarer `index echeance` pour accélérer le parcours par titulaire, date et code. Déclarer `index commande vers commandes avec Rapprochement` pour utiliser `dossiers.joindre("commande", apres, limite)`. Les deux tables sont privées. La structure de résultat déclare `source : Retour` et `cible : Commande`. Une ligne sans correspondance reste absente du résultat. La relation n’effectue ni suppression en cascade ni écriture. Aucun texte SQL libre n’est accepté.

### Changer de schéma

Arrêter le service et disposer d’une sauvegarde restaurable. Travailler sur une copie. L’outil local `siac` ou `sialors` utilise le projet cible, une autorisation `--base` et le verrou du pilote. L’essai exige un accès en écriture. La base SQLite ou le serveur PostgreSQL restent à la charge de l’opérateur. Le navigateur ne possède aucune de ces permissions.

```sh
siac migration suivi plan --base retours.db
siac migration suivi essayer --base retours.db
siac migration suivi appliquer LOT --base retours.db
siac migration suivi etat --base retours.db
siac migration suivi rapprocher LOT --base retours.db
siac migration suivi relire LOT --base retours.db
```

Le plan compare la déclaration et la base sans démarrer le service. L’essai transforme des copies temporaires dans une transaction annulée. Remplacer `LOT` par le champ `lot` renvoyé après l’essai. Toute dérive de l’inventaire invalide l’essai. Après interruption, `etat` indique `initial`, `appliqué` ou `revenu`. Répéter une application déjà validée avec le même lot conserve son état. Un lot revenu ne peut pas être réactivé.

`rapprocher` contrôle le journal des mutations de tables et les reçus. `relire` montre les lignes, leurs états antérieurs et leurs réponses privées. Ajouter la valeur `suite` après le lot pour la page suivante. Ne jamais publier ces sorties. Sur décision de l’opérateur, `siac migration suivi retour LOT --base retours.db` conserve les lignes complètes avant de retirer les colonnes ajoutées du schéma actif. Les créations, changements et suppressions intervenus depuis l’application sont respectés. `aExaminer` compte les lignes avec au moins une valeur ajoutée à examiner. Une personne décide de la suite. L’inventaire d’un lot revenu est celui du retour. Les effets externes restent à rapprocher séparément.

Un seul lot actif. La voie réversible accepte des colonnes facultatives ajoutées en fin de structure. Elle refuse les changements de clé, de visibilité, de nom, d’ordre, de type ou les suppressions. Pour rester compatible avec les anciens projets, l’ouverture ordinaire sait encore ajouter certains champs scalaires non temporels avec leurs valeurs initiales. Cette voie historique ne produit aucun lot de retour. Préférer le plan explicite. Les copies et les journaux ont besoin d’une politique de conservation distincte de l’expiration des avis.

## Prévision, avis datés et supervision · Dev.6

### Faut-il changer le planning ?

Dans `projets/intelligence/retours/principal.sialors`, une boutique passe d’environ 100 à 200 demandes. `ia.surveiller(serie, horizon)` rend un `ia.Diagnostic`. `ia.tendance` conserve sa signature et retourne la partie prévision de ce calcul. Les fonctions sont locales et déterministes. Elles ne chargent aucun modèle externe.

| Champs du diagnostic | Interprétation |
| --- | --- |
| `valeur`, `bas`, `haut` | Total prévu pour le prochain bloc et fourchette fondée sur le pire écart de contrôle. La borne inférieure est limitée à zéro. Ce ne sont pas des quantiles garantis de la demande future. |
| `erreur`, `temoins`, `methode` | Erreur absolue moyenne entière sur les témoins, leur nombre de 0 à 6 et méthode retenue. Zéro sans témoin ne mesure aucune précision. |
| `dernier`, `mediane` | Total du bloc complet le plus récent et médiane des douze derniers blocs au plus. |
| `suite`, `motif`, `incertain` | Nombre de blocs atypiques cohérents retenus, de 0 à 8, raison éventuelle et demande de relecture. |
| `version`, `politique` | Version de la série et version du réglage, ici `vigilance-1`. |

Fournir une `ia.Serie` du plus ancien au plus récent. L’horizon vaut de 1 à 90 observations. Le moteur utilise de 9 à 23 blocs complets alignés à droite. Il compare la médiane, le dernier point, une pente robuste et des cycles avant d’examiner les témoins. Il faut au moins trois témoins pour se passer d’une relecture. Au premier écart atypique, vérifier le relevé. Deux ou trois blocs de suite demandent encore confirmation. Un niveau cohérent peut être retenu à partir du quatrième. Le manque de recul et une erreur récente importante sur un petit volume peuvent encore imposer une relecture. Une prévision retenue ne valide aucune commande.

Sur les ruptures synthétiques de contrôle, le dernier point reste plus précis toutes cibles confondues. Si la rupture est connue indépendamment du calcul, comparer d’abord avec ce repère. Sinon, vérifier l’origine du changement avant toute action. Une pointe et une hausse durable peuvent commencer par le même relevé.

### Confronter deux avis en mémoire

`ia.confronter(local, second, controle, politique)` rend un `ia.Orientation` avec `classe`, `motif` et `relire`. Pour rejouer le cas complet, exécuter `./bin/siac executer projets/intelligence/validation`.

- `ia.AvisDate(avis, reference, politique, emis)` associe un `ia.Avis(classe, score, relire, version)` à un dossier et à une politique. `emis` est un entier en secondes UTC fourni par l’hôte.
- `ia.Controle(classes, autorise, ambigu, minimum)` fixe les classes admises, le résultat du contrôle métier, l’ambiguïté et le seuil. Utiliser de 2 à 64 noms distincts et un seuil de 1 à 100.
- `ia.Politique(reference, version, local, second, maintenant, validite)` fixe le dossier, la version de politique, les versions attendues des deux modèles, l’instant de contrôle et une durée de 1 à 900 secondes. Les deux versions de modèle doivent être distinctes.
- Une date future, un âge supérieur ou égal à la durée, un refus, une ambiguïté, une relecture déjà demandée, une discordance de référence ou de version, un score insuffisant ou des classes différentes empêchent l’orientation. Le score mesure une marge. Deux modèles peuvent se tromper ensemble.

### Suspendre l’agent avant son outil

Les commandes `siac supervision aide` et `sialors supervision aide` décrivent le même parcours. La syntaxe commune est la suivante.

```text
supervision opération local.sialors second.sialors registre id revision auteur politique seuil secondes champ=valeur ...
```

Les deux workflows ont le même nom d’agent, la même liste ordonnée de classes et une seule capacité commune. Le répertoire de registre doit déjà exister, en dehors des fichiers publics. L’hôte d’essai emploie `SIALORS_CLE_FLUX`, une clé propre de 32 à 256 octets, et simule les droits avec `SIALORS_RELECTEUR` et `SIALORS_CAPACITE`. Ne mettre aucun secret dans les arguments. Le terminal est réservé aux dossiers fictifs. Une application doit authentifier ses utilisateurs et protéger le registre.

1. `lancer` classe deux fois sans droit, avant les arguments de l’outil. Une exclusion, deux sujets incompatibles ou un avis insuffisant laissent le dossier à relire. Un accord admissible attend un visa.
2. `etat` consulte le dossier sans relancer l’outil. `valider` ou `refuser` exige une autre personne habilitée. Cette même personne peut retirer son visa avec `revoquer` avant consommation.
3. `reprendre` vérifie à nouveau les sources, les versions, le dossier, la révision, l’échéance et les droits. Le registre arbitre la consommation du visa. Seul le gagnant reçoit `nouveau=true`. Un outil local pur peut être calculé par plusieurs concurrents. Une proposition ne réalise aucun effet externe. L’hôte reste responsable de l’idempotence et de la livraison.
4. En cas de modification, d’expiration ou de refus, recommencer avec un dossier distinct après examen. Ne jamais déduire une autorisation d’un reçu, d’un score ou d’une relecture.

## Reçus et changements de règle · Dev.5

Une boutique accepte les retours jusqu’au trentième jour. Elle veut vérifier les achats dès 100 €, au lieu de vérifier seulement ceux qui dépassent 100 €. L’[atelier des reçus](https://sialors.ayinamaerik.workers.dev/formation?projet=avis) présente les dossiers un par un. Voici la comparaison reproductible dans le terminal.

```sh
./bin/siac avis comparer exemples/avis/regle.sialors exemples/avis/inclusive.sialors exemples/avis/retours.csv
./bin/sialors --json avis comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
```

- À J30, R1 vaut exactement 100 €. La revue simplifiée de la ligne 6 devient une vérification en ligne 5. R2 à 100,01 € exige déjà cette vérification. R3 à J31 sort à la ligne 4 dans les deux politiques. Les montants de R4 et R5 encadrent le seuil à un millionième près.
- Pour le support, les tickets 43 et 44 deviendraient prioritaires. Une réponse humaine a déjà arrêté l’attente du 46. Il reste en place.
- Les deux lecteurs acceptent `--json` et `--jsonl` avant `avis comparer`. JSON donne le moteur, les deux schémas, les empreintes des politiques, les effectifs et tous les `details`. JSONL livre une paire par ligne. Un dossier inchangé apparaît aussi, à sa place dans le CSV. La commande historique `comparer` conserve son format.
- Chaque paire contient `id`, `avant`, `apres`, `ecarts` et `nature`. L’action, le motif proposé, le numéro de branche et la ligne sont comparés indépendamment. Pour compter une seule fois par dossier, `nature` retient le premier écart dans cet ordre ou `identique`. Branches et lignes commencent à 1. Le `sinon` suit la dernière branche. Un décalage de ligne à lui seul ne change pas le traitement.
- Cette comparaison lit deux règles de décision et une entrée CSV commune. Elle exige des schémas scalaires compatibles et ignore toute autorisation, même accordée à une autre exécution. Le terminal résout les modules de chaque règle dans son propre répertoire. Il n’exécute aucune action de service.

### Conserver explicitement une décision

Dans une action d’écriture protégée en transaction, `garantie.consigner(faits, x.code)` rend la même structure `garantie.Decision` que `garantie.decider(faits)` et demande à l’hôte de garder la preuve. La seconde forme reste pure. Une référence texte de 1 à 96 caractères ASCII parmi les lettres, chiffres, tiret et souligné identifie un reçu par service, titulaire et règle. L’application peut restreindre encore ce format. Un conflit de référence annule la transaction. Une reprise avec la même clé d’idempotence et la même demande restitue le résultat initial.

La base conserve les instructions SIA2 de la règle et de ses modules, le schéma des entrées, les seuls faits utilisés par la règle, la référence, le moteur, l’horodatage, l’expiration, l’action, le motif, la branche et la ligne. Les faits et les instructions restent dans la base. L’empreinte détecte une incohérence accidentelle. Une personne qui contrôle le stockage pourrait réécrire aussi les empreintes. Protéger la base et les sauvegardes, séparer les comptes et ne conserver que le nécessaire. Le reçu ne contient aucun droit et ne remplace pas une preuve signée par un tiers.

Le paramètre `SIALORS_AVIS_JOURS` vaut 90 par défaut et accepte un entier de 1 à 3650. Un nouveau délai s’applique aux nouveaux reçus. L’accès cesse à l’échéance. La base élimine les reçus expirés et les politiques inutilisées lors de la prochaine ouverture du service concerné ou de la prochaine consignation. Les tables métier, les réponses d’idempotence et les sauvegardes ont leur propre cycle de vie. Les anciens dossiers sans preuve ne sont pas reconstitués.

### Relire, recalculer et simuler

Le service connaît les comptes de `SIALORS_COMPTES`. Avec le rôle `lecture_avis:magasin`, un compte peut relire les reçus du titulaire fictif `magasin`. Le rôle `analyse_avis:magasin` ajoute le recalcul et l’essai d’une autre règle. Sans suffixe, la portée se limite aux propres reçus du compte. Un rôle métier seul ne donne aucun accès à ces routes. Réserver l’analyse aux personnes habilitées à connaître les faits, car des règles successives peuvent permettre de les déduire. Après une modification de la configuration, redémarrer le service avec les nouveaux rôles. Le serveur vérifie l’autorisation à chaque appel.

Avec un service local déjà configuré, un dossier R1 existant et un jeton de lecture ou d’analyse injecté dans `SIALORS_JETON_AVIS`, utiliser les commandes suivantes. Le terminal refuse le renvoi vers une autre adresse et limite le service à une origine HTTP de boucle locale avec port.

```sh
./bin/siac avis relire http://127.0.0.1:9086 garantie R1
./bin/siac avis recalculer http://127.0.0.1:9086 garantie R1
./bin/siac --json avis simuler http://127.0.0.1:9086 garantie R1 exemples/avis/inclusive.sialors
./bin/siac --json avis lot http://127.0.0.1:9086 garantie exemples/avis/inclusive.sialors
```

| Opération HTTP sur le service de retours | Effet de lecture |
| --- | --- |
| `GET /_avis/garantie/R1` | Relit la décision enregistrée, sans lancer de règle. |
| `GET /_avis/garantie/R1/recalculer` | Vérifie les pièces et exécute les instructions archivées. |
| `POST /_avis/garantie/R1/simuler` | Vérifie le recalcul, puis applique la candidate aux mêmes faits, sans accord ni écriture. |
| `POST /_avis/garantie/simuler?limite=50` | Analyse les reçus encore valides du titulaire, dans l’ordre des références. |

Les deux POST acceptent un objet JSON avec le texte complet dans `regle` et, au besoin, un objet `modules` qui associe chaque nom au texte du module. Ne pas transmettre un chemin de fichier. Le corps sérialisé est limité à 64 Kio. Le lot renvoie `avis` et éventuellement `suite`. Passer cette référence comme dernier argument de `avis lot` ou comme valeur de `apres` à la page suivante. La limite vaut 50 par défaut, 100 au plus. La lecture de plusieurs pages ne fige pas les écritures concurrentes.

Les états `lu`, `conforme` et `simulé` correspondent aux trois opérations réussies. Un autre moteur, des faits manquants ou des instructions absentes empêchent de conclure. Examiner `incomplet` et `manques`. Un résultat historique différent donne `divergent` et bloque aussi la simulation. Le terminal rend 0 en cas de succès, 1 si un rapport est incomplet ou divergent et 2 pour une erreur. Un refus, un reçu absent, altéré ou expiré ne vaut jamais confirmation. Les commandes ne corrigent aucune pièce et ne remettent aucun message en file.

Pour les achats, les accords distincts sont liés à la politique appliquée. Passer de 2 500 € à 3 000 € laisse la commande de 2 600 € et ses accords intacts pendant l’essai. La mise en service d’une autre règle ne permet pas de réutiliser ces accords pour engager l’achat. Repartir d’une nouvelle demande.

## Relier un programme et une règle · Aperçu 2.0

Le dossier `projets/services/retours` contient le service complet, sa règle `garantie.sialors` et un petit programme `essai.sialors`. Essayez `./bin/siac executer projets/services/retours/essai.sialors`. Les fichiers se trouvent dans la même distribution. Le code suivant suffit avec la règle fournie.

```sialors
utiliser garantie
structure Faits
  champ jours : entier
  champ montant : décimal
fin
programme retour
  soit faits = Faits(montant: 100.00, jours: 30)
  soit d = garantie.decider(faits)
  afficher d.action
  afficher d.proposition
  afficher d.ligne
fin
```

On lit « proposer », « Revue simplifiée » puis 6. Remplacez 100.00 par 100.01. La règle demande une vérification à la ligne 5. Aucun montant ne quitte l’application. Le choix entre construction positionnelle et nommée est libre. Tous les champs sont obligatoires, dans une seule notation. Leurs valeurs sont évaluées dans l’ordre écrit. Les noms et les types de la structure doivent correspondre exactement aux entrées de la règle.

Le nom de la règle correspond au fichier. Une règle importée peut utiliser les modules de calcul du projet. Une règle de service ne peut pas devenir un workflow. Les entrées simples utilisent leurs types SiAlors. Un choix, une date civile ou une durée dans la règle reçoit un texte à valider. Une proposition protégée reste bloquée. `d.empreinte` identifie les instructions de la règle, sans les données du dossier. Elle n’est jamais une preuve d’autorisation. `tester` rejoue les exemples de la règle avec les tests de l’application.

### Ouvrir un projet dans un éditeur

Les commandes `siac editeur` et `sialors editeur` utilisent LSP sur l’entrée et la sortie standard. Envoyez le texte complet du fichier principal et des modules locaux avec `didOpen` ou `didChange`. Dans un même dossier, ouvrir, modifier, fermer puis rouvrir un fichier met à jour les diagnostics des programmes qui y font appel. Un module ouvert seul est vérifié avec le projet qui l’importe. Les modules de la bibliothèque sont intégrés. L’éditeur accepte 64 documents ouverts au plus. Le terminal, lui, lit les dépendances autorisées du projet. Une URI de l’éditeur n’autorise jamais une lecture sur le disque. Le moteur autonome fournit la synchronisation et les diagnostics. Le pilote historique propose aussi le formatage et la navigation dans les symboles.

Avec `siac --json verifier projet` ou `sialors --json verifier projet`, un diagnostic localisé comprend `erreur`, `fichier`, `ligne` et `colonne`. Le terminal et la machine web comptent les caractères Unicode à partir de 1. LSP compte les lignes et les unités UTF-16 à partir de 0. Les erreurs de ressources ou d’image sans source n’ont pas toujours de position. Si une expression comporte plusieurs occurrences du même nom, la colonne peut indiquer la première occurrence plausible.

### Composer deux fonctions et transmettre un tarif

```sialors
utiliser json
utiliser series
type Centimes = entier
variante Offre = Tarif(Centimes) ou AVerifier
fonction copier[A](x : A) : A = x
programme transmettre
  soit prix = [Tarif(Centimes(290)), AVerifier()]
  soit copie = series.appliquer(prix, copier)
  soit document = json.encoderType(copie)
  soit lu = json.decoderType(document, "liste(Offre)")
  vérifier valide(lu)
  afficher json.encoderType(valeur(lu))
fin
```

Ce fichier affiche `[{"Tarif":{"Centimes":290}},{"AVerifier":null}]`. Dans `series.appliquer(prix, copier)`, la liste donne le type `Offre` et le compilateur déduit `fonction(Offre,Offre)`. Pour conserver une fonction sans l’appeler tout de suite, écrivez `soit copie : fonction(entier,entier) = copier`. Sans annotation ni argument pour fixer A, la déclaration est refusée. Les contraintes `nombre`, `ordonné` et `clé` continuent à s’appliquer. Une fonction générique reste interdite comme action de service.

Pour le même calcul avec deux fichiers, ouvrez `projets/programmes/offres/principal.sialors` et `port.sialors` puis lancez `siac tester projets/programmes/offres` et `siac executer projets/programmes/offres`. Le prix porte alors la clé `port.Centimes`. Une masse à la place de ce prix est refusée. La correction consiste à passer le prix en centimes, sans renommer arbitrairement un poids.

### Services et données

- Une route GET lit. Les routes POST, PUT, PATCH et DELETE exigent `en transaction` et un rôle authentifié. L’application définit elle-même le traitement et la réponse. L’en-tête `Idempotency-Key` est obligatoire pour ces quatre méthodes. Pour une même cible et une même clé, répéter la demande retrouve le reçu, modifier le contenu provoque un conflit.
- `route GET "/retours/{code}"` lie le dernier segment au champ texte `code` de la structure d’entrée. Il ne peut pas être redonné dans la requête. Identifiant de 1 à 96 lettres ASCII, chiffres, tirets ou traits bas. Pour une écriture dont le seul champ est ce segment, envoyez un corps vide. Sinon les autres champs forment un objet JSON.
- Une écriture peut recevoir des structures, listes, variantes, unités et options imbriquées dans le corps JSON. Le chemin fournit seul sa clé. Un corps ne dépasse pas 65 536 octets. Un texte reçu ne dépasse pas 4 096 octets et ne contient pas NUL. Le serveur vérifie le corps avant d’ouvrir la transaction. Les champs supplémentaires, répétés, hors limites ou de type incorrect sont refusés. Les paramètres de GET restent scalaires, éventuellement facultatifs.
- Une action dont l’entrée contient un champ composé ou facultatif utilise les unités nommées. Les actions à entrée scalaire déjà admises gardent leur représentation historique, y compris `{"valeur":500}` pour une unité en sortie. Une variante contient toujours un seul cas et ses unités portent leur nom. Le document OpenAPI 3.1 de `GET /_contrat` distingue le corps du chemin, les choix exclusifs et les champs obligatoires des champs facultatifs.
- Dans `projets/services/envois`, la route `POST /envois/A17` reçoit par exemple `{"colis":[{"masse":{"Grammes":400}}]}`. Avec le rôle gestion et une clé d’idempotence, elle renvoie `{"code":"A17","masse":{"Grammes":400},"offre":{"Tarif":{"Centimes":290}}}`. Un poids nul demande une vérification. Un colis trop lourd ou un plafond dépassé produit un refus. Aucune expédition réelle.
- Les entrées d’API acceptent un décimal exact. Les tables acceptent aussi `option(texte)`, `option(entier)`, `option(booléen)`, `option(décimal)`, `option(date)` et `option(durée)`. Un champ absent en base devient une option vide. La clé demeure un texte non vide. Le formulaire automatique reste limité aux entrées texte, entier ou booléen d’une route POST fixe.
- `dossiers.apres("", 20)` commence par les 20 premières clés. Remplacer le texte vide par la dernière clé reçue pour continuer dans l’ordre de la base. `dossiers.compter()` compte les lignes accessibles. `dossiers.chercher("montant", 12.50, 20, 0)` applique une égalité. `dossiers.entre("montant", 5.00, 25.00, 20, 0)` inclut les bornes. La taille d’une page va de 1 à 200. Les filtres gardent la séparation des titulaires. Deux pages successives ne figent pas un instantané si les données changent.
- `ia.tendance(serie, horizon)` prévoit le total de la prochaine période à partir de 9 à 23 périodes complètes récentes. Une période couvre de 1 à 90 observations. Inspecter `incertain` et `temoins` avant d’agir. `ia.arbitrer(avis, cadre)` examine la liste des classes, le seuil, l’ambiguïté et l’accord métier. Un avis ne donne jamais une permission. Voir `projets/intelligence/suivi`.

## Outils de la RC8 et extensions de la dev.4

- `quotient(a, b)` donne la partie entière vers zéro, `a % b` donne le reste. `/` reste exact. Division par zéro et dépassement du quotient signé interrompent le calcul.
- `minimum(liste)` et `maximum(liste)` sur une liste non vide d’entiers ou de décimaux exacts. `textes.decimal(s)` donne une option comme `textes.entier(s)`. `textes.remplacer(s, ancien, nouveau)` remplace toutes les occurrences disjointes. Le motif doit être non vide et la sortie ne peut dépasser 8 Mio.
- `vérifier condition sinon "explication"` permet un diagnostic choisi dans un programme. L’explication est littérale. Une action conserve son refus métier.
- En dev.4, `json.encoderType(v)` représente une unité par une seule clé portant son nom qualifié et une variante par son seul cas actif. Un cas sans donnée contient `null`. `json.decoderType(texte, "liste(port.Offre)")` lit ce format et renvoie un résultat à contrôler avec `valide`, `raison` et `valeur`. Le nom du type doit être un littéral connu à la compilation. Une expression variable, une branche ou une unité inconnue, un champ privé non exposable et les types récursifs sont refusés. Même `json.projeter` ne peut retirer un second cas. Les fonctions historiques `json.encoder` et `json.decoder` conservent la clé `valeur` pour les anciennes unités hors variante. Ce format ne prouve pas l’unité d’origine.
- `json.decoder(texte, "Article")` retourne un `résultat(Article,texte)`. Le nom littéral désigne une structure ou une variante locale déclarée. Lecture stricte par défaut. `json.projeter` accepte les champs supplémentaires et les vérifie aussi pour les doublons et limites. Un champ `option(T)` manquant ou nul donne une option vide. Les autres champs sont obligatoires. Les objets, listes, booléens, textes, entiers et décimaux peuvent être imbriqués. Pas d’exposant pour les valeurs numériques lues, ni d’arrondi implicite. Profondeur 32, 32 768 valeurs et 1 Mio par document. Une option d’option est ambiguë et refusée. `json.encoder(valeur)` produit le texte JSON. Une option vide devient null.
- `réseau.interroger(adresse, [parametre])` retourne un `résultat(texte,texte)`. Le programme principal déclare et reçoit le modèle littéral exact. Une à huit valeurs de requête de 256 octets au plus remplacent les marqueurs `{valeur}` dans leur ordre. Encodage par le client, aucun jeton ajouté, aucune redirection. HTTPS ou HTTP local sur 127.0.0.1 avec port. La réponse est limitée à 64 Kio. [Exemple complet](https://sialors.ayinamaerik.workers.dev/exemples/meteo.sialors).
- Une action GET et une action POST peuvent partager le même chemin. Les colonnes de table restent scalaires ou facultatives. Les réponses acceptent aussi les structures imbriquées, listes, décimaux et options. Les fichiers du service et les accès externes restent séparés.

## Programmes autonomes de la 0.8

**Point de départ.** Pour calculer, répéter une opération et produire un résultat, ouvrez [l’atelier des programmes](https://sialors.ayinamaerik.workers.dev/programmes). Pour décider entre plusieurs réponses à partir d’un dossier, utilisez une règle. Les deux modes utilisent des fichiers `.sialors`. Le reste de cette référence, à partir de « Une règle », décrit le mode décision.

```text
programme colis
  variable total = 0
  pour chaque livraison dans [2, 5, 7]
    total devient total + livraison
  fin
  afficher total
fin
```

Le premier arrivage fait passer le compteur de 0 à 2. Les deux suivants le font monter à 7 puis à 14. Le premier `fin` ferme la boucle. Le second termine le programme. Pour essayer, enregistrez ce fichier sous `colis.sialors`, puis lancez `sialors executer colis.sialors`. Le terminal affiche `14`.

### D’une fonction à un test

```text
fonction prix_unitaire(prix : entier, reduction : entier) : entier
  vérifier reduction >= 0 et reduction <= prix
  retourner prix - reduction
fin
programme magasin
  soit montant = prix_unitaire(500, 50)
  afficher monnaie(montant, "EUR")
fin
test "Réduction de cinquante centimes"
  vérifier prix_unitaire(500, 50) = 450
fin
```

`soit` fixe le résultat de l’expression à droite du signe égal. Une fonction reçoit des paramètres typés et retourne le type promis sur tous les chemins. `vérifier` arrête le calcul si la proposition est fausse. Le programme affiche `4,50 EUR`. `sialors tester magasin.sialors` lance seulement les tests. Les tests restent sans accès système. Le constructeur les rejoue avant de produire l’exécutable.

### Règles de lecture et de portée

1. Commencez par les `utiliser`, les structures et les fonctions. Déclarez exactement un `programme` et vos blocs `test "nom"`. Les commentaires commencent par `#`, en dehors des guillemets. Respectez les accents et la casse. Les espaces en début de ligne facilitent la lecture.
2. Une déclaration est visible dans son bloc après son initialisation. Un même nom ne peut pas masquer une variable de son bloc parent. Les paramètres, les noms de boucle et les déclarations `soit` sont fixes. Seule une `variable` accepte `devient`. Une affectation conserve le type. Les changements ultérieurs d’une collection ne modifient pas les copies faites auparavant.
3. Écrivez `si condition alors`, un bloc, éventuellement `sinon` et un deuxième bloc, puis `fin`. Pour plusieurs valeurs, utilisez `selon expression`, des branches `cas 1 alors`, un `sinon` et `fin`. Un seul chemin est retenu. Les deux branches sont vérifiées à la compilation. Les opérateurs `et` et `ou` s’arrêtent dès que la réponse est connue.
4. `pour chaque i dans intervalle(0, 3)` parcourt 0, 1 et 2. La borne finale est exclue. `tant que condition` teste la condition avant chaque tour. Terminez chaque boucle par `fin`. Une boucle sur une liste parcourt la version de la liste au début du tour d’ensemble.
5. Pour une fonction courte, utilisez `fonction double(n : entier) : entier = n * 2`. Les fonctions multilignes terminent par `fin`. La récursion est bornée. Le moteur refuse les accès au système depuis les fonctions, y compris celles d’une bibliothèque.
6. Une fonction peut recevoir une autre fonction. `fonction(entier, booléen)` désigne une fonction qui reçoit un entier et répond par un booléen. `[T]` introduit un paramètre de type déduit à l’appel. Une fonction générique peut par exemple recevoir `liste(T)` et renvoyer `option(T)`. La dev.2 peut en déduire jusqu’à huit.

### Valeurs et collections

| Besoin | Écriture et comportement |
|---|---|
| Compter | `entier` signé sur 64 bits. Division exacte, `%` pour le reste. Un dépassement est une erreur. |
| Calculer un prix | `décimal` à six décimales au plus. `monnaie(450, "EUR")` attend des centimes entiers. |
| Approcher un calcul | `flottant(25)` convertit un entier. `maths.racine` et `maths.arrondir` servent aux calculs approchés. Les valeurs non finies sont refusées. |
| Texte ou octets | `taille("été")` vaut 3 caractères Unicode. `taille(textes.encoder("été"))` vaut 5 octets en UTF-8. |
| Liste | `variable panier = liste(entier)` puis `ajouter 12 à panier`. Le premier indice vaut zéro. `panier[0] devient 15` exige un indice existant. `trier` rend une copie et `somme` additionne les nombres exacts. |
| Index | `variable prix = dictionnaire(texte, entier)` puis `prix["A"] devient 300`. Une clé est un texte ou un entier. `chercher(prix, "B")` rend une option. `prix["B"]` échoue si la clé manque. |
| Ensemble | `variable vus = ensemble(texte)`, `ajouter "A" à vus`, `contient(vus, "A")`. `clés(vus)` suit l’ordre de première insertion. |
| Absence | `option(entier)` est vide, `présent(0)` contient zéro. `valide` indique la présence. `valeur` lit le contenu et `ou_sinon(option, repli)` fournit un repli. Les arguments des fonctions sont évalués avant l’appel. |
| Résultat | `succès(3, "")` et `échec(0, "rupture")` ont le type `résultat(entier, texte)`. Utilisez `valide`, puis `valeur` ou `raison`. Ce sont deux variantes explicites. |
| Données structurées | `structure Ligne` suivie de déclarations `champ prix : entier` puis `fin`. Les valeurs sont fournies dans l’ordre des champs, par exemple `Ligne(300)`. Les champs se lisent avec un point. |

### Un projet à plusieurs fichiers

```text
utiliser fichiers
utiliser tarif
programme devis
  requiert lecture "commandes.csv"
  soit lignes = fichiers.lire_csv("commandes.csv", tarif.Ligne)
  soit montant = tarif.total(lignes)
  afficher monnaie(montant, "EUR")
fin
```

`utiliser tarif` charge le fichier voisin `tarif.sialors`. Celui-ci commence par `module tarif`, contient des structures ou fonctions et termine par `fin`. `privé fonction` réserve une fonction au module. Les dépendances sont directes. Cette édition ne résout pas une chaîne d’imports imbriqués. Les bibliothèques `series` et `calculs` sont écrites en SiAlors et embarquées dans le terminal.

```text
utiliser series
fonction positif(n : entier) : booléen = n > 0
programme tri
  soit valeurs = series.filtrer([0, 5, 3], positif)
  afficher somme(valeurs)
fin
```

### Bibliothèque disponible

| Module | Fonctions |
|---|---|
| `series` | `premier`, `filtrer` et `appliquer` sur les listes. |
| `calculs` | `minimum`, `maximum` et `borner` sur les entiers. |
| `textes` | `majuscules`, `minuscules`, `contient`, `decouper`, `joindre`, `entier`, `encoder`, `decoder`, `correspond` avec motif de 512 octets au plus. |
| `json` | `lire` et `ecrire` pour un objet de textes, sans clés répétées. Pour les objets imbriqués, utilisez les nouveaux appels typés décrits ci-dessus. |
| `temps` | `date` transforme des secondes Unix en date UTC. `jour("2026-12-21")` donne 1 pour lundi, jusqu’à 7 pour dimanche. |
| `maths` | `racine` et `arrondir` pour les flottants. |
| `compression` | `compresser` et `decompresser` pour du texte UTF-8 au format gzip. |
| `fichiers` | `lire`, `lignes`, `lire_csv`, `contenu` pour lister un dossier et `creer` pour un nouveau fichier. L’en-tête CSV reprend les noms de champs, dans n’importe quel ordre. |

### Qui autorise quoi ?

Le bloc `programme` énumère les droits avant toute instruction. Le lanceur exige les autorisations correspondantes. Les noms sont littéraux, locaux, sans séparateur de dossier, point initial ni lien symbolique. Le terminal lit depuis le dossier du fichier source. Un exécutable autonome utilise le dossier courant.

| Déclaration | Au lancement | Dans le programme |
|---|---|---|
| `requiert lecture "prix.csv"` | `--lire prix.csv` | `fichiers.lire("prix.csv")` |
| `requiert écriture "total.txt"` | `--ecrire total.txt` | `vérifier fichiers.creer("total.txt", "24")`, création exclusive |
| `requiert répertoire "rapports"` | `--dossier rapports` | `fichiers.contenu("rapports")` |
| `requiert environnement "REGION"` | `--env REGION` | `environnement("REGION")` |
| `requiert arguments` | `--arguments -- bonjour` | `arguments()` |
| `requiert horloge` | `--horloge` | `horloge()` en secondes Unix |
| `requiert hasard` | `--hasard` | `hasard(10)` entre 0 inclus et 10 exclu |

Les fichiers déjà créés restent présents après une erreur ultérieure. N’accordez aucun droit inutile. Une donnée autorisée peut être affichée, envoyée à une sortie autorisée ou visible dans le débogueur. Utilisez des données fictives pour les tests et gardez le débogage privé.

### Limites et diagnostics

Le terminal accepte jusqu’à 256 Kio de sources au total, 32 modules, des lignes de 2 048 octets, 64 appels imbriqués, 100 000 éléments par collection, 128 interactions avec le système, 8 Mio par fichier et 1 Mio de sortie. Chaque exécution dispose de 10 millions d’opérations et de 64 Mio d’allocations logiques. Ce compteur ne mesure pas la mémoire totale du processus. `--budget 5000` abaisse le plafond. Le navigateur limite le fichier à 64 Kio, l’exécution du programme à 2 millions d’opérations et la sortie à 32 Kio. Il refuse tous les droits système.

`sialors doc` présente les commandes. `sialors deboguer dossier --ligne 6 --pause` attend une touche avant la ligne. Entrée avance, `c` continue et `q` arrête. Les points d’arrêt de module prennent la forme `--ligne tarif.sialors:8`. Le profilage comptabilise les opérations et la mémoire logique hors compilation. Le diagnostic indique la ligne à examiner.

## Une règle

```text
règle suivi
  entrée canal : choix(web, boutique)
  entrée attente : durée
  entrée confirmé : booléen
  soit en_retard = attente >= 2 h
  si non confirmé alors vérifier
  si canal = web et en_retard alors proposer "Prioritaire"
  sinon conserver
fin

exemple "La borne compte"
  avec canal = web, attente = 120 min, confirmé = vrai
  alors proposer "Prioritaire"
fin
```

La source est en UTF-8. Les identifiants sont sensibles aux accents et à la casse. Ils commencent par une lettre latine ou un souligné et peuvent ensuite inclure des chiffres. Le nom `id` est réservé à l’identifiant du CSV dans les entrées et les variables. Utilisez des accents précomposés. Le langage ignore les lignes vides et le texte après `#` hors chaînes. L’indentation facilite la lecture. Chaque déclaration ou branche occupe une ligne.

Une règle commence par les entrées et, éventuellement, les variables immuables `soit` dont le type est déduit de leur expression. Une variable peut lire les entrées et les variables précédentes. Le programme évalue les branches dans l’ordre et s’arrête à la première correspondance. Le dernier `sinon` couvre les autres cas. Une réponse contient l’action, la proposition éventuelle et le numéro de la ligne retenue.

## Complément 0.7.1

### Méthode enrichie

La déclaration `modèle demande enrichi` change le mode d’apprentissage pour le seul bloc nommé. Les mêmes mots `classe`, `écarter`, `séparer`, `classer`, `score_ia` et `confier` restent disponibles. Omettre `enrichi` conserve le classement classique.

```text
modèle support enrichi
  classe papier "imprimante impression papier"
  classe papier "imprimer une feuille"
  classe reseau "connexion internet wifi"
  classe reseau "réseau routeur sans fil"
  séparer papier reseau
fin
règle equipe
  entrée message : texte
  soit sujet = classer(support, message, 60)
  si sujet = papier alors proposer "Impression"
  si sujet = reseau alors proposer "Réseau"
  sinon vérifier
fin
exemple "Imprimer"
  avec message = "imprimer une feuille"
  alors proposer "Impression"
fin
exemple "Deux équipes"
  avec message = "imprimante et internet"
  alors vérifier
fin
```

La méthode enrichie distingue les catégories à partir des mots, de paires consécutives et de fragments de trois ou quatre caractères. Elle conserve les marques combinatoires au sein des mots. Le score est une transformation de la marge entre les deux premiers résultats. Il n’est pas interchangeable avec le score du modèle classique. Revalider le seuil sur des demandes hors apprentissage. À score nul, sans signal, en cas d’égalité ou de conflit explicite, la classe est `inconnu`. Un fragment ressemblant à un mot connu peut tromper le moteur. Les précautions détectent les termes déclarés, pas toutes leurs déformations.

Une règle peut utiliser 64 classes, 128 exemples d’apprentissage et 512 mots distincts par modèle. La méthode enrichie ajoute 2 304 unités de coût par appel, même si son résultat est réutilisé. Une règle avec un classifieur coûteux peut nécessiter des lots plus petits. La bibliothèque Go `sialors/classement` est une interface séparée qui accepte jusqu’à 64 classes. Elle ne gère ni droits ni outils.

### Lots

Les grands CSV simples peuvent être répartis en quatre tranches au plus. L’ordre des lignes et la vérification des doublons restent globaux. Des identifiants ambigus, des formes non canoniques ou un diagnostic nécessitant une ligne précise peuvent ramener au lecteur de référence. Le coût maximal anticipe une seconde lecture. Le détail complet et les petits fichiers restent séquentiels. Les lots numériques préparés peuvent aussi être rejoués en parallèle.

## Nouveautés de la 0.7

### Choisir un outil et enchaîner les calculs

Une règle commence par `règle` et utilise des variables `soit`. Un workflow commence par `workflow` et nomme chaque étape. On peut utiliser les fonctions, structures, types et préconditions de la même façon. Un agent associe les catégories d’un modèle à des fonctions pures définies avant lui dans le projet.

```text
fonction suivi(h : entier) : entier = h - 48
fonction comptes(h : entier) : entier = h - 24
modèle sujet
  classe livraison "colis livraison retard"
  classe livraison "commande colis suivi"
  classe facture "facture paiement montant"
  classe facture "facture paiement reçu"
fin
agent accueil
  modèle sujet seuil 80
  outil livraison = suivi
  outil facture = comptes
fin
workflow reclamation
  entrée message : texte
  entrée heures : entier
  exiger heures >= 0 sinon erreur DELAI "Durée négative."
  étape ecart = confier(accueil, message, heures)
  étape hors_delai = ecart >= 0
  si hors_delai alors proposer "Ouvrir un dossier" requiert escalade
  sinon conserver
fin

exemple "Facture au seuil"
  avec message = "facture paiement", heures = 24
  alors vérifier
fin

exemple "Colis dans le délai"
  avec message = "colis retard", heures = 30
  alors conserver
fin
```

1. `modèle` apprend à différencier livraison et facture. Les entrées reçues ensuite n’ajoutent aucun mot au modèle.
2. `agent` associe une seule fonction à chaque catégorie. Ici les deux outils reçoivent un entier et rendent un entier. Une fonction importée peut être qualifiée par le nom de son module.
3. `étape ecart = confier(accueil, message, heures)` classe le message. Si le modèle reconnaît une facture au seuil choisi, l’outil `comptes` reçoit uniquement les heures. Si le modèle s’abstient, le programme rend immédiatement `vérifier` à la ligne de la délégation, avant les arguments et les étapes suivantes.
4. `étape hors_delai` reprend le résultat sous la forme d’une condition. Un autre agent pourrait recevoir ce résultat dans un nouvel appel. Les références à une étape future sont refusées.
5. `requiert escalade` protège la proposition. Une règle ou un workflow sans permission rend `vérifier` à la ligne de la branche protégée. Le pilote de l’hôte peut ensuite enregistrer une validation et reprendre le dossier.

Une délégation doit être l’expression entière d’une étape. Elle ne s’imbrique pas dans `essayer` ou une autre expression. Chaque agent exige un modèle connu et un seuil entier de 0 à 100. `inconnu` reste réservé. Limites de huit agents, huit outils par agent, 32 étapes, huit arguments par outil et 16 niveaux d’appels. Chaque étape paie le coût du classement, des arguments et du plus coûteux des outils possibles. Les budgets par dossier et par lot restent en vigueur. Une égalité ou l’absence de mots reconnus suspend toujours le calcul. Les erreurs de calcul restent des erreurs.

### Trois situations à tester

```sh
./bin/sialors --trace evaluer exemples/recours/regle.sialors "message=montant du paiement" heures=30
./bin/sialors --trace evaluer exemples/relais/regle.sialors "incident=logiciel application panne totale" heures=12
./bin/sialors simuler exemples/colisage/regle.sialors exemples/colisage/lot.csv
```

Le navigateur exécute les mêmes programmes avec WebAssembly. Les trois étapes d’un processus sensible restent séparées. `workflow lancer` enregistre la demande, `workflow valider` vérifie une personne habilitée distincte et `workflow reprendre` contrôle à nouveau les droits et la révision. `refuser` et `revoquer` arrêtent la demande. Une nouvelle tentative ne crée pas une deuxième réponse locale. L’hôte fournit les identités et protège la clé. Aucun modèle ne dispose d’un droit d’écriture dans le registre.

### Quand le classement doit s’arrêter

Après les lignes `classe` et avant le `fin` du modèle, on peut définir des situations à relire. Dans [la boutique](../projets/tri/boutique.sialors), `séparer livraison facture` exige que les mots propres à ces deux catégories ne soient pas présents ensemble. Un terme présent dans plusieurs catégories n’est propre à aucune. `écarter "ne concerne pas"` force une relecture quand ces trois mots se suivent, après découpage et passage en minuscules. L’ordre des mots compte. Le modèle ignore la ponctuation et conserve les accents.

Une paire non ordonnée ne peut être déclarée qu’une fois. On peut écarter jusqu’à huit expressions distinctes de un à huit mots. Les exclusions ne modifient pas les fréquences apprises. Elles ajoutent un coût forfaitaire de 128 unités à chaque classement protégé. L’entrée reste limitée à 128 mots, même si l’une des premières expressions demande une relecture.

En cas de conflit ou d’exclusion, `classer` retourne `inconnu` et `score_ia` retourne zéro, même si le seuil demandé vaut zéro. `confier` suspend immédiatement le workflow. Dans une règle simple, il faut expliciter le sort de la catégorie inconnue. La trace `prudence` signale le motif sans reproduire le message. [Essais et limites](modeles.md).

## Nouveautés de la 0.6

### Apprendre sur des exemples de texte

Dans ce magasin, « livraison » et « facture » sont deux catégories. Le programme apprend sur les phrases qui suivent chaque mot-clé `classe`. Un message reçu ne modifie jamais cet apprentissage. Les blocs `exemple` de la règle testent le résultat attendu. Ils ne servent pas à apprendre.

```text
modèle accueil
  classe livraison "colis livraison retard"
  classe livraison "commande colis suivi"
  classe facture "facture paiement montant"
  classe facture "facture paiement reçu"
fin
règle orientation
  entrée message : texte
  soit motif = classer(accueil, message, 80)
  si motif = inconnu alors vérifier
  si motif = livraison alors proposer "Logistique"
  sinon proposer "Facturation"
fin

exemple "Le mot colis ne suffit pas"
  avec message = "colis"
  alors vérifier
fin

exemple "Deux indices"
  avec message = "Mon colis est en retard"
  alors proposer "Logistique"
fin
```

`classer(nom, texte, seuil)` produit un choix fermé compris entre `inconnu` et les catégories dans leur ordre de première apparition. Le seuil est un entier littéral de 0 à 100 inclus. La valeur exacte du seuil est acceptée. `score_ia(nom, texte)` donne un entier de 0 à 100 avant ce filtre. Une égalité en tête ou l’absence de tout mot reconnu renvoie toujours zéro et `inconnu`. Un appel dans la règle produit une étape de trace avec le nom du modèle, le résultat et le score, sans le texte reçu.

Le modèle naïf de Bayes multinomial est appris à la compilation. Une suite de lettres ou chiffres forme un mot. La casse est ignorée, les accents sont conservés. Les mots répétés comptent plusieurs fois, les mots inconnus sont ignorés et l’ordre est perdu. Les catégories ont le même poids initial. Pour chaque mot et chaque catégorie, le moteur divise le nombre d’occurrences augmenté de 1 par le nombre de mots de la catégorie augmenté de la taille du vocabulaire. Il additionne les logarithmes de ces poids arrondis au millionième puis normalise les poids relatifs. Le score arrondi est une préférence interne. Il ne garantit pas une probabilité de réussite.

Avec ces exemples, « colis » vaut 75 et « colis en retard » vaut 86. « colis facture » donne une égalité. « Ceci ne concerne ni le paiement ni la facture » provoque une erreur de tri. Évaluer les refus et les erreurs sur des messages distincts des phrases d’apprentissage. Un classement ne confère jamais de permission. Les agents de la 0.7 choisissent des fonctions déclarées. La production de texte libre reste hors du moteur.

Déclarer les modèles dans le fichier principal après les fonctions et avant les structures et la règle. Les limites suivantes s’appliquent.

- Quatre modèles au maximum. De 2 à 64 catégories chacun. Le nom `inconnu` est réservé à l’abstention.
- Au plus 128 phrases et 512 mots distincts par modèle. Une phrase d’apprentissage comporte de 1 à 128 mots.
- Au plus 128 mots par message et 1 024 octets par valeur d’entrée. Le coût statique d’un appel inclut 128 unités par catégorie, en plus du texte et de l’opération.

### Calculer un délai

`jours_entre(date_a, date_b)` rend le nombre signé de jours de la première date à la seconde. À dates égales il vaut zéro. `ajouter_jours(date_a, entier)` décale la date en avant ou en arrière. Le calendrier civil est indépendant de la machine et du fuseau. La période admise va du 1er janvier 0001 au 31 décembre 9999. Sortir de cet intervalle déclenche `DATE_LIMITE`.

```text
règle location
  entrée depart : date
  entrée retour : date
  exiger retour >= $depart sinon erreur DATES "Dates inversées."
  soit limite = ajouter_jours(depart, 5)
  si retour > $limite alors vérifier
  sinon conserver
fin

exemple "Année bissextile"
  avec depart = "2028-02-27", retour = "2028-03-03"
  alors conserver
fin
```

Les nouveaux noms de fonctions `jours_entre`, `ajouter_jours`, `classer` et `score_ia` sont réservés. Renommer toute fonction personnalisée homonyme avant migration.

### Exécuter une règle depuis une application

La règle produit une décision. Les adaptateurs du programme hôte choisissent les données et ce qui est fait du résultat. Le service écoute uniquement sur 127.0.0.1 avec un jeton obligatoire, sans capacité métier et sans chargement de code reçu. Utiliser un répertoire privé distinct pour chaque flux. Le fichier d’entrée .jsonl contient un objet de chaînes par ligne, avec un identifiant unique `id` de 1 à 64 lettres ASCII, chiffres, traits d’union ou soulignés.

```sh
mkdir -m 700 decisions
./bin/sialors automatiser exemples/tri/regle.sialors projets/controles/messages.jsonl decisions
./bin/sialors automatiser exemples/tri/regle.sialors exemples/tri/lot.csv decisions
```

Chaque commande vérifie les exemples et les données avant le premier dépôt. Un lot contient au plus 1 000 dossiers et 8 Mio, un objet JSON au plus 64 Kio. Un dépôt est créé sans écrasement. Un conflit avec un fichier existant ou une erreur disque peut laisser les décisions déjà déposées. Conserver les clés pour reprendre le travail. La commande de lot n’appelle aucun relais.

Le serveur se lance avec `./bin/sialors servir exemples/tri/regle.sialors 8787 decisions` après définition de `SIALORS_JETON`. Chaque requête comporte un en-tête `Authorization` de type Bearer. Les routes `GET /v1/etat` et `POST /v1/decider`, `/v1/expliquer`, `/v1/simuler`, `/v1/evenements` sont décrites dans la page Technique. Le dépôt d’événement HTTP peut appeler une adresse HTTPS fixée par l’exploitant. Les doublons donnent 409. Un échec de livraison donne 202. `./bin/sialors livrer decisions demande-01` reprend le dépôt sous la même clé. Le destinataire doit dédupliquer. Aucune garantie de livraison unique de bout en bout.

L’hôte Go peut exiger deux validations pour une proposition protégée. `hote.OuvrirDouble` reçoit le programme, la demande, une durée et une fonction qui vérifie les habilitations. Appeler `Valider` avec deux identités indépendantes distinctes du sujet, puis `Utiliser` avec la demande inchangée. Le contrôle vérifie de nouveau les habilitations et la révision. `Revoquer` bloque l’utilisation. L’hôte doit authentifier les personnes, protéger les données et vérifier l’action réelle. Les validations sont en mémoire.

## Nouveau dans la 0.5

### Dates civiles

Une `date` est un jour du calendrier grégorien entre le 1er janvier 0001 et le 31 décembre 9999. Les années bissextiles sont vérifiées. Utilisez exactement dix caractères AAAA-MM-JJ, sans espaces, heure ni fuseau. Le moteur n’utilise jamais la date du système. Fournissez la date de référence comme entrée ou comme constante dans la règle.

```text
règle calendrier
  entrée expiration : date
  entrée renouvele : booléen
  si renouvele alors conserver
  si expiration <= "2027-03-31" alors proposer "Prévenir le responsable"
  sinon conserver
fin

exemple "Dernier jour du trimestre"
  avec expiration = "2027-03-31", renouvele = faux
  alors proposer "Prévenir le responsable"
fin
```

Dans le CSV, écrivez `C1,2027-03-31,faux` sous `id,expiration,renouvele`. En source, la valeur entre guillemets prend le type date dans un contexte qui attend une date, notamment à droite d’un champ date. Une chaîne isolée conserve le type texte. Les comparaisons entre dates, `entre` et `dans` sont permises. Les opérations arithmétiques et les déclarations `liste(date)` ne font pas partie de cette version. Une structure personnalisée qui portait le nom `date` doit être renommée.

### Tester un refus métier

```text
règle inspection
  entrée controlees : entier
  entrée defauts : entier
  exiger controlees entre 1 et 1000000 et defauts >= 0 et defauts <= $controlees sinon erreur COMPTAGE "Comptage incohérent."
  si defauts * 100 >= controlees * 2 alors proposer "Inspection"
  sinon conserver
fin

exemple "Comptage impossible"
  avec controlees = 200, defauts = 201
  alors erreur COMPTAGE
fin
```

`alors erreur COMPTAGE` ne réussit que si la précondition portant le code COMPTAGE échoue. Un code inconnu est rejeté à la compilation. Une décision ordinaire, un autre code ou une erreur de calcul font échouer ce test. Dans le résultat JSON de `tester`, l’action de test `erreur` indique le code dans `proposition` et la ligne de la précondition dans `obtenu.ligne`. Le champ `ok` signale le résultat. Lors d’une évaluation réelle, l’erreur reste `METIER.COMPTAGE` et un lot invalide est refusé en entier.

### Préparer un lot réutilisable en Go

`lot, err := avant.Preparer(csv)` contrôle les identifiants, les colonnes et les valeurs scalaires. Après vérification de l’erreur, `lot.Comparer(avant, apres)` ou `lot.Simuler(apres)` rejoue toutes les préconditions et applique les droits de chaque programme. Les règles doivent avoir exactement les mêmes entrées dans le même ordre, avec les mêmes types et le même ordre des choix. Le CSV peut réorganiser ses colonnes. Les listes utilisent le traitement direct.

Le lot reste en mémoire tant que l’application le conserve. Il est immuable et utilisable concurremment. Limites cumulatives de 8 Mio, 100 000 dossiers, 400 000 valeurs, puis budget de calcul à chaque passage. Le stockage supplémentaire n’est utile que pour rejouer les mêmes données. La préparation n’atteste pas que le contenu satisfait les préconditions métier.

### Accord local de l’application hôte

Le paquet Go `sialors/hote` offre `Approuver(programme, demande, duree)`. La demande porte un `Sujet` et une `Revision` de 1 à 128 caractères ASCII parmi les lettres, chiffres et `._-:`, une `Capacite` et les `Donnees` exactes. L’hôte doit authentifier le sujet, choisir une règle de confiance, vérifier le droit et attribuer au document complet une révision immuable. Le moteur vérifie que la proposition atteinte demande effectivement ce seul droit.

Le résultat `Accord` est local au processus, sans sérialisation des droits. `accord.Utiliser(programme, demande)` ne retourne la proposition qu’une fois. Une copie de l’accord ne donne aucune utilisation supplémentaire. Une différence de sujet, de révision, de droit, d’empreinte des sources ou de données brutes rend cette tentative et les suivantes impossibles. `accord.Revoquer()` annule un accord encore disponible. La durée doit être positive et ne peut dépasser quinze minutes. À l’échéance l’utilisation échoue, même si l’hôte a conservé la poignée. L’hôte doit libérer ses accords inutilisés, limiter leur nombre et vérifier à nouveau les droits au moment d’une action réelle. Le démonstrateur du site utilise deux minutes et une identité fictive.

L’option `--autoriser` et le sélecteur de l’atelier permettent une simulation répétée de capacités sur une règle. L’accord à usage unique est une interface distincte destinée à l’application hôte.

## Types et expressions

| Type | Valeur d’exemple | Contrainte |
| --- | --- | --- |
| `date` | `"2028-02-29"` | Jour civil valide de 0001 à 9999 |
| `entier` | `-4` | Entier signé sur 64 bits, sans séparateur de milliers |
| `décimal` | `-2.50` | Nombre exact au millionième, avec un point si la partie fractionnaire est présente |
| `durée` | `120 min` | Entier positif ou nul avec s, min, h ou j. Un jour vaut 86 400 secondes |
| `booléen` | `vrai` | vrai ou faux |
| `texte` | `"commande web"` | Chaîne UTF-8 entre guillemets doubles dans la règle, texte brut dans le CSV |
| `liste(entier)` | `[1, 2, 3]` | Zéro à 32 éléments du même type. Les listes imbriquées et les listes de choix ne sont pas admises |
| `choix(a, b)` | `a` | Liste fermée de deux identifiants distincts au minimum |

Les opérateurs `=` et `!=` comparent deux valeurs scalaires de même type. Le préfixe `$` rend la référence à une variable explicite. À droite d’une comparaison avec un choix, il distingue le nom d’un champ d’une valeur littérale du choix. Une comparaison entre choix exige les mêmes libellés dans le même ordre. Les champs `entier` et `décimal` ont des types distincts. Les opérateurs `<`, `<=`, `>`, `>=` s’appliquent aux nombres, aux dates et aux durées. Les comparaisons sont évaluées avant `non`, puis viennent `et` et `ou`. Utilisez des parenthèses pour lever une ambiguïté. Les connecteurs évaluent le second membre uniquement si nécessaire. Toutes les données d’entrée sont validées, y compris celles des branches non retenues.

## Version 0.4 · Dossiers, contrôles et capacités

```text
structure Message
  champ externe : booléen
  champ fichiers : entier
fin
règle diffusion
  entrée message : Message
  exiger message.fichiers >= 0 sinon erreur INVENTAIRE "Vérifiez le nombre de fichiers."
  si message.externe et message.fichiers > 0 alors proposer "Relecture externe" requiert diffusion_externe
  sinon conserver
fin

exemple "À relire sans autorisation"
  avec message.externe = vrai, message.fichiers = 1
  alors vérifier
fin
```

### Structures personnalisées

Une structure décrit les champs obligatoires d’une entrée. Placez-la après les modules, imports et fonctions, avant la règle. Un champ peut utiliser tout type de valeur ou une structure déjà déclarée. Les structures peuvent servir plusieurs fois. Les cycles sont impossibles dans cet ordre. Limites de 16 structures, quatre niveaux et 32 champs élémentaires après dépliage de toutes les entrées. Les structures ne sont pas des paramètres de fonctions en 0.4. Passez leurs champs individuellement.

Le CSV, les exemples et l’API Go emploient les noms complets comme `message.externe`. Une structure imbriquée peut donner `commande.client.nom`. Les colonnes manquantes ou supplémentaires et les champs mal typés invalident le dossier.

```text
id,message.externe,message.fichiers
D2,vrai,1
D1,faux,1
D3,vrai,0
```

### Erreurs explicites

Placez les préconditions `exiger` après les entrées et avant les variables. La première précondition fausse arrête l’évaluation et le lot entier. Le code est un identifiant distinct par précondition, le message est un texte constant de 256 octets au plus. Avec `--json`, le champ `code` vaut ici `METIER.INVENTAIRE`. En Go, `errors.As` permet de retrouver `*moteur.ErreurMetier`. Le plafond est de 32 préconditions par règle.

`essayer(expression, repli)` évalue le second argument uniquement en cas de division par zéro, de perte de précision, de dépassement arithmétique ou de durée négative. Les deux expressions doivent avoir le même type. Une erreur du repli remonte normalement. Un champ manquant, un index de liste hors limites, un quota dépassé ou une capacité absente ne peuvent être contournés ainsi. Exemple avec une cadence négative réservée aux calculs impossibles.

```text
règle cadence
  entrée pièces : entier
  entrée heures : entier
  exiger pièces >= 0 et heures >= 0 sinon erreur MESURE "Vérifiez les valeurs."
  soit rythme = essayer(pièces / heures, -1)
  si rythme < 0 alors vérifier
  sinon conserver
fin

exemple "Durée nulle"
  avec pièces = 12, heures = 0
  alors vérifier
fin
```

Le nom de fonction `essayer` est désormais réservé à cette opération. Si un ancien projet a déclaré sa propre fonction de ce nom, renommez-la. Les nouveaux mots en tête de déclaration restent utilisables comme noms de champs dans les contextes appropriés.

### Capacité d’une proposition

Seule une décision `proposer` peut se terminer par `requiert nom`. Quand la condition est vraie et la capacité absente, le programme rend immédiatement `vérifier` à cette ligne. La règle ne reçoit aucun droit par défaut. En Go, `p.Capacites()` énumère les capacités requises, `p.AvecCapacites("diffusion_externe")` retourne une nouvelle vue et `q.AvecCapacites()` révoque les droits sur une autre copie. Un droit inconnu ou répété est refusé. Les fonctions et les modules ne peuvent pas accorder de droits.

Dans le terminal, répétez `--autoriser` si plusieurs capacités sont nécessaires. Cette option s’applique aux commandes `evaluer`, `simuler` et `comparer`. En comparaison locale, les deux programmes doivent reconnaître tous les droits demandés. Dans l’atelier, les exemples et la référence restent sans droit, seule la règle de travail reçoit la capacité simulée. Une modification du programme ou un changement de scénario retire la capacité.

```sh
./bin/sialors --json --trace evaluer exemples/diffusion/regle.sialors message.externe=vrai message.fichiers=1
./bin/sialors --autoriser diffusion_externe simuler exemples/diffusion/regle.sialors exemples/diffusion/lot.csv
```

Cette capacité régit une proposition de la branche annotée. L’hôte reste responsable du choix de la règle approuvée, de l’authentification et de la vérification réelle avant tout effet externe. Une règle modifiable librement pourrait omettre la clause. Aucun programme SiAlors n’envoie de message.

### Explications et historique

L’API `p.Expliquer(donnees)` produit la décision, la trace et l’erreur éventuelle. `p.ExpliquerPremier(csv)` concerne exclusivement le premier dossier. Utilisez-la après validation de l’ensemble du lot. Une trace décrit les préconditions, les variables, les tests de branches, les replis et les capacités, dans la limite de 256 étapes. Elle ne reproduit ni identifiant CSV, ni valeurs, ni proposition libre. Les noms, les codes, les résultats logiques et les lignes peuvent néanmoins révéler des informations sur la règle ou le dossier.

L’atelier garde en mémoire huit traces de calculs réussis, effaçables et perdues au rechargement. Le terminal n’écrit aucun historique sans `--journal`. Choisissez un dossier privé existant. L’option enregistre une trace par évaluation, y compris en cas d’échec de validation après compilation. Une impossibilité d’écriture fait échouer la commande. `historique` affiche au plus cent fichiers récents, sans supprimer les précédents.

```sh
mkdir -p journal-local
./bin/sialors --journal journal-local evaluer exemples/diffusion/regle.sialors message.externe=vrai message.fichiers=1
./bin/sialors --json historique journal-local
```

L’empreinte SHA-256 identifie le texte principal et les modules fournis, rangés par nom. La version du moteur et les contrôles de capacité observés sont enregistrés séparément. Le journal est local, modifiable et sans rotation automatique. Il n’est ni signé ni certifié. Organisez sa conservation et son accès dans l’application.

## Fonctions, modules, calculs et collections en 0.3

```text
module atelier
  fonction facturable(montant : décimal) : booléen = montant > 0
  fonction avec_frais(montant : décimal) : décimal = montant + 2.50
  fonction total(lignes : liste(décimal)) : décimal = somme(transformer(filtrer(lignes, facturable), avec_frais))
fin
utiliser atelier
règle reparation
  entrée montants : liste(décimal)
  entrée plafond : décimal
  si taille(montants) = 0 ou minimum(montants) < 0 ou plafond < 0 alors vérifier
  si atelier.total(montants) > $plafond alors proposer "Demander un accord"
  sinon conserver
fin

exemple "Un centime de trop"
  avec montants = [20.00, 0.00, 30.00], plafond = 54.99
  alors proposer "Demander un accord"
fin
```

L’intervention à zéro est gratuite. Deux frais de 2,50 € s’ajoutent aux 50 €. Le total atteint 55 €. Quand la liste est vide, le premier terme du `ou` suffit. Le minimum n’est alors jamais calculé.

### Fonctions et visibilité

Une fonction tient sur une ligne, reçoit de zéro à huit paramètres typés et retourne la valeur d’une expression de son type déclaré. Les arguments sont évalués une seule fois, de gauche à droite. Chaque fonction peut appeler d’autres fonctions déjà déclarées et les fonctions des modules qu’elle importe directement. Elle ne peut lire aucune entrée implicite de la règle. Ni récursion, ni accès aux fichiers, ni appel de service. Les fonctions d’un module sont publiques sous son nom. Les imports ne se propagent pas automatiquement à l’appelant.

Les variables `soit` sont calculées dans l’ordre avant les conditions. Pour protéger une opération, placez-la dans la partie droite d’un `et` ou d’un `ou` dont la partie gauche vérifie le prérequis. Un calcul fautif dans `soit` est signalé même si la variable n’est pas utilisée ensuite.

### Arithmétique exacte

| Forme | Résultat et règle |
| --- | --- |
| `a + b`, `a - b` | Même type numérique ou deux durées. Une durée doit rester positive ou nulle |
| `a * b` | Produit de deux entiers ou deux décimaux. Un entier peut multiplier une durée ou un décimal |
| `a / b` | Quotient exact de deux entiers ou de deux décimaux. Un décimal ou une durée peut aussi être divisé par un entier. Deux durées donnent un rapport entier exact |
| `a % b` | Reste entre deux entiers, du signe du dividende si non nul |
| `-a` | Opposé d’un entier ou d’un décimal |

Une valeur hors capacité, une division par zéro ou un résultat impossible à représenter exactement interrompt l’évaluation. `5 / 2` est refusé, `5.00 / 2` donne 2,50 et `1.00 / 3` nécessiterait un arrondi donc échoue. Utilisez un point pour expliciter les constantes décimales. Les variables de type entier ne sont jamais converties automatiquement en décimaux. Les types `entier`, `décimal` et `durée` restent distincts.

### Collections immuables

Une liste contient des entiers, des décimaux, des durées, des booléens ou des textes de même type. Les doublons sont permis et l’ordre est conservé. Les éléments d’un littéral sont des constantes. La première valeur détermine le type quand il n’est pas donné par le contexte. La liste vide `[]` exige un type connu, par exemple dans un exemple, un paramètre ou un résultat déclaré. Les listes ne se comparent pas directement.

| Expression | Résultat |
| --- | --- |
| `taille(xs)` | Nombre d’éléments |
| `élément(xs, 1)` | Premier élément. Les positions hors limites échouent |
| `contient(xs, valeur)` | Booléen, avec vérification du type de la valeur |
| `somme(xs)` | Somme dans l’ordre avec vérification de chaque addition. Zéro si la liste est vide |
| `minimum(xs)`, `maximum(xs)` | Valeur extrême d’une liste non vide de nombres ou de durées |
| `filtrer(xs, test)` | Éléments pour lesquels la fonction nommée renvoie vrai |
| `transformer(xs, f)` | Nouvelle liste des résultats de la fonction nommée. Le type peut changer |

Dans le terminal, passez une liste en un seul argument, par exemple `"montants=[20.00, 0.00, 30.00]"`. Dans le CSV, protégez par des guillemets les champs contenant des virgules. Pour une liste de textes, doublez les guillemets internes selon la syntaxe CSV.

```text
id,montants,plafond
D1,"[20.00, 0.00, 30.00]",55.00
D2,"[20.00, 0.00, 30.00]",54.99
D3,[],55.00
```

### Projet à plusieurs fichiers

Dans l’atelier, placez les modules au début du programme. En ligne de commande, un fichier externe nommé `atelier.sialors` doit contenir exactement le module `atelier`, délimité par `module atelier` et `fin`. L’option `--module` est répétable après `--json` ou `--jsonl` et avant la commande. Les deux versions comparées reçoivent le même registre de modules. Pour comparer deux définitions différentes du même module, placez chaque définition dans sa source principale respective.

```sh
cd projets/reparation
../../bin/sialors --module atelier.sialors tester devis.sialors
../../bin/sialors --module atelier.sialors comparer devis.sialors suivi.sialors lot.csv
```

En Go, `moteur.CompilerProjet(source, map[string]string{"atelier": texteDuModule})` reçoit les contenus en mémoire. Un import est un nom logique. Aucun chemin n’est déduit de ce nom. Toutes les sources fournies sont vérifiées, y compris les modules inutilisés. Les cycles, noms répétés et imports absents sont refusés.

## Champs et intervalles introduits en 0.2

```text
règle remise
  entrée taux : décimal
  entrée plafond : décimal
  entrée canal : choix(agence, web, partenaire)
  si non (taux entre 0 et 100) alors vérifier
  si taux > $plafond et canal dans (agence, web) alors proposer "Relire"
  sinon conserver
fin

exemple "Le plafond est inclus"
  avec taux = 14.50, plafond = 14.5, canal = web
  alors conserver
fin
```

- `taux > $plafond` lit le plafond du dossier actuel. La référence peut viser une entrée ou une variable booléenne déjà déclarée. Les affectations d’un exemple restent des constantes.
- `entre` inclut les deux bornes constantes pour les entiers, les décimaux, les dates et les durées. La borne basse doit être inférieure ou égale à la borne haute. Le premier `et` sépare les deux bornes.
- `dans` recherche la valeur dans une liste de 1 à 32 constantes du même type. Une valeur répétée est une erreur, y compris `1 h` et `60 min`. Les opérateurs `entre` et `dans` restent utilisables comme noms en dehors de cette position.
- Les décimaux vont exactement de `-9223372036854.775808` à `9223372036854.775807`. Utiliser des chiffres avant le point et de un à six après, ou un nombre entier sans point. Ne pas écrire d’exposant ni de signe `+`. Le point est aussi obligatoire pour la partie fractionnaire dans les CSV. Les valeurs hors limites ou trop précises sont refusées sans arrondi.

## Forme d’un fichier

```text
programme   = module*, import*, fonction*, modèle*, agent*, structure*, ( règle | workflow ), exemple*
agent       = "agent" nom, "modèle" nom "seuil" entier, outil+, "fin"
outil       = "outil" nom "=" [ nom "." ] nom
workflow    = "workflow" nom, entrée+, contrôle*, étape+, branche+, "sinon" décision, "fin"
étape       = "étape" nom "=" ( expression | délégation )
délégation  = "confier" "(" nom "," expression { "," expression } ")"
modèle      = "modèle" nom, [ "enrichi" ], classe+, précaution*, "fin"
précaution  = "séparer" nom nom | "écarter" texte
classe      = "classe" nom chaîne
structure   = "structure" nom, champ+, "fin"
champ       = "champ" nom ":" ( type | structure antérieure )
contrôle    = "exiger" expression "sinon" "erreur" nom chaîne
chemin      = nom { "." nom }
module      = "module" nom, import*, fonction+, "fin"
import      = "utiliser" nom
fonction    = "fonction" nom "(" [ paramètre { "," paramètre } ] ")" ":" type "=" expression
paramètre   = nom ":" type
règle       = "règle" nom, entrée+, contrôle*, variable*, branche+, "sinon" décision, "fin"
entrée      = "entrée" nom ":" ( type | nom de structure )
variable    = "soit" nom "=" expression
branche     = "si" expression "alors" décision
expression  = conjonction, { "ou" conjonction }
conjonction = terme, { "et" terme }
terme       = "non" terme | somme [ comparaison ]
comparaison = opérateur somme | "entre" constante "et" constante
            | "dans" "(" constante { "," constante } ")"
opérateur   = "=" | "!=" | "<" | "<=" | ">" | ">="
somme       = produit { ("+" | "-") produit }
produit     = facteur { ("*" | "/" | "%") facteur }
facteur     = "-" facteur | "(" expression ")" | constante | [ "$" ] chemin | appel
appel       = [ nom "." ] nom "(" [ argument { "," argument } ] ")"
argument    = expression | [ nom "." ] nom de fonction pour filtrer ou transformer
liste       = "[" [ constante { "," constante } ] "]"
décision    = "conserver" | "vérifier" | "proposer" chaîne [ "requiert" nom ]
exemple     = "exemple" chaîne, "avec" affectation { "," affectation }, "alors" décision, "fin"
affectation = chemin "=" constante
```

Les symboles + et * indiquent une répétition obligatoire ou facultative. La condition finale de chaque `si` doit être booléenne. Les exemples suivent la règle et doivent fournir chaque entrée exactement une fois. Le test porte sur la décision et son libellé. La comparaison entre fichiers ignore les simples décalages de lignes.

## Dossiers CSV

Le séparateur est la virgule. Un lot contient une première ligne avec une colonne `id` unique et exactement une colonne par entrée. L’ordre est libre. Chaque ligne physique non vide après l’en-tête identifie un dossier distinct. Les sauts de ligne dans les champs sont interdits. Un identifiant ne contient aucun caractère de contrôle, même en début ou fin. Les espaces extérieurs sont ignorés et le résultat doit occuper de 1 à 128 octets. Un champ contenant une virgule est entouré de guillemets doubles selon le format CSV. Les valeurs inconnues doivent être représentées explicitement, par exemple avec un choix `inconnue`. Une colonne ou une valeur invalide interrompt le lot sans produire de bilan partiel.

Une comparaison nécessite deux règles acceptant le même lot. Elle retourne le nombre de changements et les décisions avant et après. Les compteurs portent sur tous les dossiers. Le détail est limité aux 200 premiers changements, ou aux 200 premiers dossiers pour une simulation.


## Récupérer tous les changements

```sh
./bin/sialors --jsonl comparer exemples/support/avant.sialors exemples/support/apres.sialors exemples/support/tickets.csv
```

La commande locale produit un objet JSON par changement, dans l’ordre du CSV. Il contient `id`, `avant` et `apres`. Elle n’écrit aucune ligne en l’absence de changement. Une entrée invalide, même à la fin, ne produit aucune ligne de résultat et renvoie le code 2 avec un diagnostic sur la sortie d’erreur. Une erreur d’écriture peut laisser un flux incomplet. Toujours vérifier le code de sortie avant de réutiliser un export. Conserver les identifiants et les propositions dans un emplacement approprié.

L’API Go `ComparerTout` donne le même bilan que `Comparer` avec tous les détails des changements, au plus 100 000. La mémoire nécessaire augmente avec le nombre de différences. Le navigateur et `--json` conservent la limite d’affichage de 200 lignes.

## Limites de calcul

L’ensemble des sources est limité à 64 Kio. Une règle contient au plus 32 entrées, 32 variables, 128 branches et 128 exemples. Le projet admet 16 modules et 64 fonctions, avec 16 appels imbriqués et 24 niveaux d’analyse d’expression. Une ligne contient au plus 2 048 octets et 192 jetons. Une valeur reçue du CSV ou de l’application occupe au plus 1 024 octets.

Le compilateur additionne les coûts de tous les chemins sans exécuter la règle. Une valeur ou une opération coûte une unité. Un appel compte aussi le coût du corps et des arguments. Filtrer ou transformer réserve le coût de 32 appels de la fonction fournie. Le plafond est de 8 192 unités par règle et par dossier. Un modèle de plus de 32 catégories porte ce plafond à 12 288 pour permettre une inférence. Un lot entier dispose de 67 108 864 unités, cumulées sur les deux règles lors d’une comparaison. Ces unités sont une estimation de travail, pas une durée. En cas de dépassement, réduire la taille du lot. Le moteur indique la limite calculée.

Les exemples dont le calcul échoue sans qu’un refus métier précis soit attendu renvoient `ok` à faux et un champ `erreur`. Les décisions normales conservent le format JSON de la 0.2.


## Services et applications de la 0.9

Un **programme** calcule puis s’arrête. Un **service** reste disponible pour des demandes successives. Un **écran** décrit ce que voit la personne. Une **action** est la fonction exécutée sur le serveur. Une **table** conserve les données. Une **file** garde les travaux qui peuvent attendre, par exemple préparer un colis.

### Premier essai, une seule lampe

Sur Mac avec puce Apple, ouvrez **Essayer la boutique.command** dans la distribution. Dès que le terminal annonce que le service est prêt, ouvrez l’adresse affichée et entrez la clé dans le champ « Clé de session ». Réservez une unité de l’article A. Essayez encore. Vous devez voir un refus et une seule réservation à 45 €. Arrêtez avec Ctrl + C. Les données de cet essai temporaire sont supprimées.

Pour conserver une boutique, créez-la depuis le répertoire extrait. Les commandes ci-dessous supposent un terminal privé macOS. Les valeurs de session ne doivent jamais rejoindre le code, un dépôt ou une capture. Pour vos propres données, utilisez un dossier privé et une gestion de secrets appropriée.

```sh
./bin/sialors creer magasin boutique
./bin/sialors verifier magasin
cle=$(./bin/sialors cle)
export SIALORS_COMPTES=$(printf '[{"nom":"lea","role":"vente","jeton":"%s"}]' "$cle")
printf '%s\n' "$cle"
./bin/sialors lancer magasin --ecouter http://127.0.0.1:9080 --base boutique.db
```

Le fichier `magasin/principal.sialors` contient le projet. Le modèle associe la même action à un formulaire et à la route `POST /reservations`. Le client choisit une référence et une quantité. Le serveur contrôle les droits et lit le prix en centimes. Le prix ne fait jamais partie de la demande. Voici le corps de l’action du modèle.

```text
action reserver(achat : Achat) : Reservation requiert vente
  route POST "/reservations" en transaction
  vérifier achat.quantite > 0 sinon "Choisissez une quantité positive."
  soit article = stock.lire(achat.reference)
  vérifier article.disponible >= achat.quantite sinon "Stock insuffisant pour cette quantité."
  soit reste = article.disponible - achat.quantite
  vérifier stock.modifier(Article(article.reference, article.libelle, reste, article.prix_centimes))
  soit total = achat.quantite * article.prix_centimes
  soit demande = Reservation(identifiant(), achat.reference, achat.quantite, total)
  vérifier commandes.creer(demande)
  vérifier expeditions.envoyer(demande)
  retourner demande
fin
```

`en transaction` lie la baisse de stock, la commande, le message et la conservation du reçu. Une erreur annule l’ensemble. `vérifier` évalue un booléen et interrompt en cas d’échec. Le texte littéral de `sinon` peut être lu par le client. N’y mettez aucune information confidentielle. `compte()` renvoie l’identité et `identifiant()` fournit une référence stable pour la demande en écriture.

### Décrire l’écran

```text
écran boutique "/"
  titre "La réserve"
  libellé quantite "Quantité"
  monnaie prix_centimes "EUR"
  tableau "Catalogue" depuis catalogue
  formulaire "Réserver" appelle reserver
  graphique "Stock disponible" depuis catalogue valeur disponible
  tableau "Mes réservations" depuis historique
fin
```

Cet extrait simplifie les libellés du fichier complet. Une vue de données attend une action GET sans argument qui retourne une liste de structures. Le graphique utilise un champ entier. Un formulaire attend une action POST. Les champs sont déduits du type d’entrée. Le navigateur reçoit les descriptions des champs et les résultats autorisés. Le contrôle des données reprend côté serveur même si WebAssembly est indisponible. Le serveur produit la vue publique initiale. Les tableaux et graphiques sont ensuite vérifiés toutes les 1,2 secondes dans un onglet visible et changent seulement si les données évoluent. C’est un rafraîchissement périodique. Le jeu de composants est limité à ces vues et aux options de présentation prévues.

**Exercice.** Dans le modèle, remplacez `valeur disponible` par `valeur prix_centimes` et donnez au graphique le titre « Prix en centimes ». Arrêtez puis relancez. Le graphique représente maintenant le prix qui reste fixe. Le tableau, lui, montre la quantité qui diminue. Réservez une unité de B pour le vérifier.

### Dialoguer avec une autre application

Consultez le document OpenAPI sur `GET /_contrat` et la disponibilité HTTP sur `GET /_statut`. Un état prêt n’est pas un diagnostic du disque ou des traitements. La boutique répond à `GET /articles` publiquement. Pour les appels privés, utilisez `Authorization: Bearer` suivi d’une clé de compte ou de session. `POST /_session` échange une clé de compte contre une session de quinze minutes et `DELETE /_session` révoque cette session. Les clés de compte fournies par `SIALORS_COMPTES` restent valides durant le processus. Pour les révoquer, retirez-les de sa configuration puis redémarrez. Seul le serveur connaît la liste des comptes.

| Demande | Résultat attendu |
|---|---|
| `GET /commandes` avec le rôle `vente` | Uniquement les lignes de ce compte |
| `POST /reservations` avec `Content-Type: application/json`, `Idempotency-Key: essai-01` et `{"reference":"A","quantite":1}` | Un objet de réservation si A est disponible |
| Même compte, route, clé et contenu après perte de la réponse | Le reçu initial, même si le stock vaut désormais zéro |
| Même clé avec une quantité différente | Conflit 409 |
| Champ non prévu, répété ou de mauvais type | Refus 400 |
| Rôle absent ou différent | Refus 403 |
| File pleine | Refus 503 et transaction annulée |

Pour une nouvelle opération, choisissez une nouvelle clé. Elle contient 1 à 96 lettres ASCII, chiffres, tirets ou traits de soulignement. Gardez le couple clé et contenu en cas de réponse incertaine. Le formulaire garde la clé dans l’onglet pour un nouvel essai identique. En cas de fermeture de l’onglet, consultez l’historique avant de commander à nouveau. L’API n’accepte aucun POST de rôle `public`. Les actions GET peuvent accepter une structure dont les champs deviennent des paramètres de requête. Le préfixe `/_` reste réservé au moteur. `X-Request-Id` sert à rapprocher une demande du journal limité du serveur.

### Tables, index et sauvegarde

`table commandes de Reservation privée` lie chaque ligne à son compte. La clé métier est de type `texte`. Les champs acceptés sont `texte`, `entier` et `booléen`. L’ordre des champs compte pour `initial`. Ces lignes sont insérées à la création d’une table partagée. `index reference` crée un index, y compris pour les recherches d’un compte. Le moteur lie les valeurs aux paramètres des requêtes. Aucune commande SQL n’est demandée à l’auteur.

| Forme dans une action | Effet |
|---|---|
| `stock.lire("A")` | Lit la ligne ou signale son absence |
| `stock.lister(20, 0)` | Lit au plus vingt lignes par ordre de clé, à partir de la première |
| `commandes.chercher("reference", "A", 20, 0)` | Filtre exact sur une colonne de texte, avec pagination |
| `stock.creer(article)`, `stock.modifier(article)`, `stock.supprimer("A")` | Modifient en POST et signalent par un booléen si une ligne a changé |

La taille d’une page va de 1 à 200 objets, le décalage de 0 à 1 000 000. Ajouter une colonne en fin de structure crée une colonne initialisée à zéro, à faux ou au texte vide. Le changement de clé, de propriétaire, d’ordre ou de type d’une colonne existante est refusé. Avant de changer le type d’un message, terminez et archivez les envois existants. Aucune conversion automatique des messages ou des anciens reçus n’est proposée.

Arrêtez la boutique avec Ctrl + C. Avec le même terminal et une destination neuve, contrôlez le journal, sauvegardez, puis relancez la copie. La sauvegarde SQLite est un instantané cohérent de la base, sans le programme ni les secrets.

```sh
./bin/sialors messages magasin expeditions --base boutique.db
./bin/sialors creer secours boutique
./bin/sialors sauvegarder magasin secours/boutique.db --base boutique.db
./bin/sialors lancer secours --ecouter http://127.0.0.1:9080 --base boutique.db
```

Vérifiez que le compte retrouve son historique. Après l’arrêt de la copie, exécutez `unset cle SIALORS_COMPTES`. Si vous avez modifié le projet, restaurez aussi le même code. Isolez les sorties réseau avant de relancer une sauvegarde pour éviter de répéter des envois. Les journaux et les reçus contiennent des données métier. Ils sont conservés sur disque sans expiration automatique ni chiffrement applicatif. Prévoyez les droits sur le dossier, la surveillance de sa taille et un plan d’archivage.

`base sqlite "boutique.db"` utilise SQLite embarqué, WAL et synchronisation complète. Un seul processus SiAlors à la fois ouvre la base. `base postgres "BOUTIQUE_PG"` lit l’URL dans la variable du même nom, avec l’accord `--base BOUTIQUE_PG`. Utilisez une base PostgreSQL dédiée, un rôle restreint et `sslmode=verify-full` avec hôte vérifiable. Le mode `disable` est limité à un répertoire de socket Unix privé du compte local, sans hôte réseau. En mode classique, une session unique prend un verrou consultatif. Après une rupture, arrêtez et relancez pour le reprendre. Le mode partagé de la dev.8 possède une installation distincte dans une base dédiée. PostgreSQL, certificats, sauvegardes et restauration de ce serveur sont administrés séparément.

### Réseau et files de travail

Une écoute se déclare dans `service`, une destination de client dans `programme`. Le lancement doit autoriser exactement ces adresses. Utilisez les fichiers des modèles `echo`, `client` et `messagerie` pour suivre ce parcours. Créez le serveur d’écho dans un dossier neuf et démarrez-le.

```sh
./bin/sialors creer reponse echo
./bin/sialors lancer reponse --ecouter tcp://127.0.0.1:9082 --ecouter udp://127.0.0.1:9083 --ecouter http://127.0.0.1:9084
```

Dans un autre terminal depuis le même dossier, enregistrez ce programme sous `sonde.sialors`. TCP envoie le texte. UDP échange ses octets. La dernière ligne les reconvertit en texte.

```text
utiliser réseau
utiliser textes
programme sonde
  requiert connexion "tcp://127.0.0.1:9082"
  requiert connexion "udp://127.0.0.1:9083"
  afficher réseau.envoyer("tcp://127.0.0.1:9082", "Lampe")
  soit charge = textes.encoder("Étage 3")
  soit retour = réseau.octets("udp://127.0.0.1:9083", charge)
  afficher textes.decoder(retour)
fin
```

Exécutez `./bin/sialors executer sonde.sialors --connecter tcp://127.0.0.1:9082 --connecter udp://127.0.0.1:9083`. Le terminal affiche « Reçu : Lampe » et « Étage 3 ». Retirez une autorisation pour observer le refus. Arrêtez le service avec Ctrl + C.

- TCP et TLS utilisent une longueur de quatre octets en ordre réseau, puis au plus 65 536 octets. UDP utilise un datagramme, avec un maximum de 60 000 octets à l’émission du client. Une ligne `écouter websocket "/direct" appeler repondre` partage l’écoute HTTP ou HTTPS. Le mode client accepte aussi `ws` et `wss`. TLS et HTTPS attendent les chemins PEM via `SIALORS_CERTIFICAT` et `SIALORS_CLE_TLS`.
- `réseau.obtenir(url)`, `réseau.poster(url, json, cle)` et `réseau.resoudre("dns://exemple.org")` sont réservés au programme principal, avec une adresse littérale autorisée. Les requêtes HTTP ne suivent pas les redirections. L’option `--jeton-client URL` réserve `SIALORS_JETON_CLIENT` à cette destination. Un secret doit passer par une connexion chiffrée ou la boucle locale.
- Par défaut, les écoutes se limitent à `127.0.0.1`. Le profil partagé décrit au début de cette référence peut aussi écouter sur l’adresse privée indiquée avec `--interface`. Il exige l’identité de l’hôte et le certificat des deux extrémités. Les gestionnaires directs de texte ou d’octets sont accessibles aux autres processus de la machine. N’y exposez aucune donnée sensible. Un gestionnaire de file attend une clé. Le code des fonctions ordinaires ne peut ouvrir une connexion.
- `taches.appliquer([1, 2, 3], carre, 2)` avec `utiliser taches` applique une fonction pure aux valeurs et attend une liste dans l’ordre initial. Une erreur interrompt le groupe. Le parallélisme va de 1 à 32 sur au plus 10 000 éléments simples. Les budgets sont partagés, les groupes imbriqués sont sérialisés. `toutes les 60 s appeler bilan` dans un service appelle périodiquement une fonction pure qui reçoit le temps Unix en secondes et renvoie le texte à afficher. La minuterie n’est pas un calendrier persistant.

### Interrompre la messagerie et reprendre

```sh
./bin/sialors creer depot messagerie
./bin/sialors creer expediteur client
export SIALORS_CLE_RESEAU=$(./bin/sialors cle)
./bin/sialors lancer depot --ecouter tcp://127.0.0.1:9081 --base messages.db &
serveur=$!
```

Attendez le message « prêt ». Dans ce même terminal, lancez le client puis arrêtez le serveur pour examiner un message.

```sh
./bin/sialors executer expediteur --connecter tcp://127.0.0.1:9081 --cle-reseau tcp://127.0.0.1:9081
kill -INT "$serveur"
wait "$serveur"
./bin/sialors messages depot messages lot-0 --base messages.db
unset SIALORS_CLE_RESEAU
```

`réseau.publier(url, cle, message)` dépose un message. `réseau.lot(url, prefixe, messages, n)` ouvre jusqu’à 128 connexions TCP ou TLS pour 10 000 éléments maximum. Les identifiants commencent à `prefixe-0`. Un dépôt confirmé signifie que le message a été enregistré. Le traitement peut encore être en attente. Réutilisez les mêmes clés et les mêmes contenus après une coupure. Modifier un message déjà déposé avec la même clé provoque un conflit.

Dans le service local, `file expeditions de Reservation` conserve les commandes avant leur préparation. `limite 10000 messages` borne les travaux en cours ou en attente, jusqu’à 100 000. `traiter 4 en parallèle` lance au plus quatre traitements de ce lot, jusqu’à huit. `ordre par reference` fait patienter les messages suivants d’une référence tant qu’un travail précédent reste en attente, actif ou incertain. `réessayer 3 fois` autorise trois tentatives supplémentaires. `sinon envoyer vers incidents` nomme les échecs conservés dans le journal.

Une file locale peut demander `livrer "https://exemple.org/colis"` avec autorisation explicite de cette URL. Le serveur transmet le message en JSON avec une clé stable. N’ajoutez `dédupliquer` que si le destinataire s’engage à reconnaître cette clé pendant toute la période de reprise. Sinon, après un doute, vérifiez le résultat auprès de lui. À l’arrêt, utilisez `messages PROJET FILE CLE --base BASE` puis `confirmer PROJET FILE CLE --base BASE` si la livraison est acquise ou `reprendre PROJET FILE CLE --base BASE` si elle doit être tentée de nouveau. Les modèles locaux de cet exemple n’appellent aucun transporteur. Pour le profil partagé, voir « Services sur deux hôtes » et les opérations de `siac administrer`. Le modèle `relais` déclare un destinataire HTTPS privé.

Pour distribuer le modèle, utilisez `./bin/sialors construire magasin magasin/boutique` puis lancez `./boutique --ecouter http://127.0.0.1:9080 --base boutique.db` depuis le dossier du destinataire, après configuration de ses propres comptes. Le moteur et l’interface sont embarqués. Gardez les répertoires de données distincts des fichiers distribués.


## Décider avec des données locales · 1.0

Le mot `utiliser ia` donne accès à une bibliothèque locale. Les exemples ci-dessous se lancent depuis le répertoire extrait. Aucun modèle à télécharger. Les ventes, les identités et les commandes sont fictives.

```sh
./bin/sialors executer projets/intelligence/prevision
./bin/sialors tester projets/intelligence/approvisionnement
./bin/sialors executer projets/intelligence/approvisionnement
./bin/sialors executer projets/intelligence/intentions --lire apprentissage.csv --lire controle.csv
```

### Prévoir les ventes

```text
utiliser ia
programme ventes
  soit historique = ia.Serie("v1", [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27])
  soit demain = ia.prevoir(historique, 1)
  afficher demain.valeur
  afficher demain.methode
fin
```

Chaque entier représente une quantité pour une durée identique. Ici, 16 jours de ventes augmentent d’une unité par jour. La valeur attendue est 28. Enlevez le dernier jour puis vérifiez si la prévision devient 27. En cas de rupture brutale, relisez la proposition. Ne remplacez jamais une vente inconnue par zéro sans vérifier sa signification.

| Appel | Ce qu’il calcule | Contrat |
| --- | --- | --- |
| `ia.Serie(version, valeurs)` | Une liste ordonnée du plus ancien au plus récent | Version locale de 1 à 64 octets. Jusqu’à 4 096 entiers de 0 à un milliard. Contrôles au calcul |
| `ia.prevoir(serie, horizon)` | Total du prochain bloc | Horizon de 1 à 90. Au moins deux blocs complets. Jusqu’aux 32 derniers blocs, alignés sur la fin de la série |
| `ia.delai(distances, delais, distance)` | Régression linéaire à une variable, arrondie à l’entier | Au moins huit paires, longueurs identiques. Le dernier quart mesure les erreurs. Extrapolation signalée |
| `ia.anomalie(serie, mesure, minimum)` | Écart à la médiane au-delà de cinq écarts absolus médians | Au moins sept observations. Rayon au moins égal au minimum positif |
| `ia.rythme(serie, mesure, minimum, periode)` | Écart à la médiane de la phase attendue | Période connue de 2 à 128. Huit cycles complets. Rayon commun estimé à partir des écarts de toutes les phases |
| `ia.Offre(nom, prix, delai, capacite)` | Une proposition fournisseur | Nom non vide, prix unitaire positif en centimes. Quantité et délai positifs ou nuls |
| `ia.choisir(besoin, budget, jours, offres, limite)` | Sélection de l’offre la moins chère qui peut satisfaire tout le besoin | Budget en centimes. Limite de recherche de 1 à 4 096 offres. Un arrêt anticipé interdit d’engager la dépense |

La prévision donne `valeur`, `bas`, `haut`, `methode`, `erreur`, `temoins`, `version` et `incertain`. La fourchette empirique utilise les écarts absolus historiques. Elle ne garantit aucune couverture future. Une alerte indique `centre`, `rayon`, `anormale` et `version`. Comparez toujours la nouvelle valeur à un passé qui ne la contient pas.

### Distinguer un conseil d’un engagement

Un `ia.Plan` contient `fournisseur`, `quantite`, `montant`, `ecartees`, `motif` et `incertain`. Pour 20 ventes attendues et 12 lampes en magasin, 8 suffisent sans réserve. La réserve de 5 fait passer la commande à 13. Pin offre 170 € mais met neuf jours, au-delà des sept permis. Chêne livre en trois jours et facture 200 €. Les deux montants sont 1 600 € et 2 600 €. Passez le délai à huit jours. Sans offre admissible, le plan est incertain et doit s’arrêter.

Ouvrez **Essayer les achats.command** sur Mac ou créez un dossier avec `./bin/sialors creer magasin achats`. Pour un lancement manuel, définissez des comptes distincts comme dans le lanceur, puis utilisez `./bin/sialors lancer magasin --ecouter http://127.0.0.1:9085 --base achats.db`. Le magasin intègre les ventes dans le fichier SiAlors. Il émet un événement local, sans achat externe.

1. `GET /simulation` calcule les deux propositions. L’acheteur soumet un code et une réserve à `POST /projets`.
2. Le responsable sélectionne le dossier et confirme avec `POST /accords`. Dès 250 000 centimes, un contrôleur distinct doit confirmer via `POST /controles`.
3. Seul l’acheteur initial peut demander `POST /engagements`. Dans la même transaction, le service relit les faits, vérifie les rôles avec `habilite` et compare la révision des droits avec `version_droits()`. Il réserve la proposition et dépose un seul événement.
4. `POST /situation` est réservé à la gestion. Tout changement de révision exige un nouvel examen, même après rétablissement du prix. La fonction `ia.empreinte` identifie le contenu d’une liste ordonnée de textes. La vérification des comptes reste obligatoire.

### Apprendre et contrôler la qualité

```text
utiliser ia
programme orientation
  soit jeu = [ia.Exemple("stock", "lampe stock"), ia.Exemple("vente", "vente prix")]
  soit modele = ia.apprendre(jeu, "essai-1")
  soit avis = ia.classer(modele, "stock lampe", 60)
  afficher avis.classe
  afficher avis.relire
  soit bilan = ia.evaluer(modele, [ia.Exemple("vente", "prix")], 60)
  afficher bilan.justes
fin
```

Chaque classe correspond à une destination. Le score de 0 à 100 mesure l’écart entre les meilleurs sujets. Relevez le seuil pour demander davantage de relectures. `ia.evaluer` retourne `justes`, `erreurs`, `relectures` et `version`. Gardez les exemples d’évaluation à part. Les phrases de cet exercice illustrent l’interface. Elles sont trop peu nombreuses pour décider d’une mise en service.

`ia.apprendre` construit le classifieur enrichi, `ia.renforcer` combine trois ordres d’apprentissage. Le second ne gagne pas systématiquement. Un apprentissage par exécution locale, hors service et tâches imbriquées. Les paramètres du modèle sont opaques et restent en mémoire. De 2 à 64 classes, au plus 20 000 exemples et 8 Mio de textes cumulés. Une phrase est limitée à 1 024 octets et 128 mots. La bibliothèque limite aussi les indices et coefficients. Les règles déclaratives gardent leur propre format plus compact, documenté ci-dessous.

### Ventes irrégulières et messages à relire

`ia.prevoirStable(serie, horizon)` demande au moins douze périodes entières. Le programme additionne les observations de chaque période en partant de la fin et prend la médiane des douze derniers totaux. Si les deux valeurs centrales diffèrent, leur moyenne est arrondie à l’entier supérieur. Il conserve jusqu’à dix erreurs sur les périodes précédentes. `temoins` vaut zéro quand il n’y a aucun recul. Dans ce cas, la fourchette ne mesure aucune fiabilité et `incertain` vaut vrai. Vérifiez ce champ avant d’agir.

`ia.apprendreFormes(exemples, "tri-1")` ajoute des indices de forme aux fragments de texte. `ia.orienter(modele, phrase, 40, "urgent", 70)` exige 70 pour la catégorie urgente et 40 pour les autres. Chaque seuil est un entier de 0 à 100. Le second doit être au moins égal au premier. La classe choisie doit exister. Le score est une marge, sans interprétation en pourcentage de certitude. Un avis à relire ne doit jamais entraîner d’action automatique. Le module expérimental d’arbitrage n’est associé à aucun modèle neuronal.

### Traduire un programme et reconstruire le compilateur

```sh
./bin/siac verifier compilateur/independant.sialors
./bin/siac reconstruire compilateur/independant.sialors C1
./C1 reconstruire compilateur/independant.sialors C2
cmp C1 C2
```

Dans un dossier de travail, créez `calcul.sialors` avec les trois lignes suivantes.

```text
programme calcul
  afficher (7 + 4) * 3
fin
```

Depuis la dev.9, un calcul pur dispose aussi de deux commandes. `siac emettre-c calcul.sialors calcul.c` émet un source C11. `siac natif calcul.sialors calcul` le compile sur le poste avec `/usr/bin/cc` et produit un exécutable sans la machine SIA2. Les deux commandes valident le périmètre et les tests avant d’écrire une nouvelle sortie. Elles existent aussi avec `sialors`. Les entiers, décimaux exacts, booléens, textes, listes simples, intervalles, conditions, boucles et fonctions sont couverts dans les [limites de la cible](calcul-natif.md). Les services, les modèles, les règles liées, les droits et les pilotes demandent toujours SIA2. L’exécutable natif accepte `--json` et `--budget N`, avec N compris entre 1 et 10 000 000. WebAssembly peut émettre le texte du calcul, sans lancer de compilateur système.

`./bin/siac instructions calcul.sialors` affiche les instructions symboliques SIA2. `./bin/siac compiler calcul.sialors calcul` crée un fichier autonome. `./calcul` affiche 33. Pour un service, passez les autorisations habituelles au démarrage, depuis le dossier qui contient la base. Les tests intégrés doivent réussir avant la création d’un exécutable.

Une règle devient aussi un programme autonome. Les modules sont recherchés dans son dossier. Les capacités s’accordent à chaque appel. Le programme produit du JSON. `--trace` ajoute les étapes et l’empreinte du plan compilé. Cette empreinte est distincte de celle du texte original.

```sh
./bin/siac compiler projets/achats/commande.sialors achat
./achat quantite=10 prix=500
./achat --autoriser engagement quantite=10 prix=500
./bin/siac compiler projets/controles/relais.sialors relais
./relais --trace "incident=ordinateur écran" heures=48
```

La première commande d’achat rend `vérifier`, la deuxième propose une revue. Le relais s’interrompt pour relecture faute d’information. Le terminal `sialors` conserve la voie de développement en Go, notamment pour le débogage, les comparaisons et la reprise durable. `sialors construire` utilise SIA2. Un plan embarqué réalise une décision locale à chaque appel. Le journal de reprise, les connexions et les pilotes système sont fournis séparément par l’hôte. Le compilateur écrit en SiAlors se reconstruit avec `siac` installé, sans kit Go. La machine, le contrôle des types, les opérations natives et les pilotes sont encore en Go. Les limites de temps, de mémoire et d’image peuvent refuser une source volumineuse même valide. Consultez la [qualification de la 1.0](qualification.md).

### Reprise depuis la 0.9

`workflow migrer` est réservé à un dossier 0.9.0 ou 1.0.0 en attente, sans décision ni visa. Utilisez les mêmes arguments que pour `workflow etat`. L’hôte doit fournir la clé d’origine, la source et les données inchangées, la même révision et une personne habilitée distincte de l’auteur. La migration conserve le délai initial. Elle réserve le visa de la 0.9, puis impose un nouvel accord explicite en 1.0. Un dossier déjà validé ou refusé ne peut pas être transféré par cette commande. Terminez son traitement sur la version d’origine ou procédez à une nouvelle revue maîtrisée.



## Notes historiques de compilation

## Petites règles et gros fichiers · 1.0.1-rc.7

Le code reste le même. Dans un document ouvert par `siac`, les lignes identiques à la même position peuvent reprendre leur traduction. Le fichier entier repasse à la vérification des noms, des types et des permissions. Fermer le document supprime cette mémoire. La commande de compilation complète repart du texte entier.

Sur un lot CSV, chaque tranche contrôle ses identifiants. La fusion vérifie aussi les doublons entre tranches, dans la limite de 100 000 dossiers. Un même identifiant rencontré au début et à la fin du fichier invalide donc le lot. La première erreur est expliquée dans l’ordre du fichier. Quatre processeurs logiques au maximum participent à la même comparaison.

Dans [postes à ouvrir](../banc/flux/equipes.sialors), essayez 0, 20, 21, 60 et 61 dans `mesures.txt`, un nombre par ligne. Les réponses sont 0, 1, 2, 2 et 4. Dans [colis restants](../banc/flux/report.sialors), essayez 127, 128, 129. Les réponses sont 0, 0, 1. Les nombres sont ici des quantités positives ou nulles.

## De la règle au fichier signé · 1.0.1-rc.6

Un petit programme de décision passe par les mêmes contrôles qu’une application plus grande. Si vous changez un seuil, `siac` relit votre texte entier. Les noms d’instructions courants sont préparés avec la grammaire. Aucune clé, ligne du client ou réponse précédente ne sert à deviner la suivante.

Avec [la boutique de lampes](../banc/flux/stock.sialors), écrivez 11, 12, 35 et 36 sur des lignes distinctes de `mesures.txt`. Compilez avec `siac compiler stock.sialors stock`. L’exécutable est créé dans un emplacement libre, avec des permissions réservées au propriétaire. Sur Mac, la signature est locale. Pour lui donner uniquement le droit de lire ce fichier, lancez `./stock --lire mesures.txt`. Les quatre réponses sont 37, 24, 1 et 0. Avec onze lampes restantes, la boutique veut revenir à 48. Dès douze, sa cible passe à 36. Aucun achat n’est envoyé.

Dans [l’exercice sur la file](../banc/flux/attente.sialors), remplacez le fichier de mesures par 31, 32, 79, 80, 127 et 128. Vous devez obtenir 0, 1, 1, 2, 2 et 3. Le résultat exprime un niveau d’alerte fictif. En service réel, un message en attente de traitement et un dépôt validé ont des significations distinctes. Un reçu confirme le dépôt. Si le destinataire est distant, vérifiez aussi son état de livraison.

## Compilation complète et rejeu · 1.0.1-rc.5

Le fichier `compilateur/independant.sialors` reste la source de la grammaire. Pour un programme ordinaire, `siac` utilise la traduction native de la grammaire officielle. Il lit l’intégralité du fichier, construit les instructions SIA2 et fait contrôler chaque accès. Une version modifiée du compilateur fonctionne grâce à la machine interprétée. Les instructions et budgets sont comparés pendant la qualification.

Pour l’essayer, créez dans un dossier vierge un fichier `mesures.txt` contenant 99, 100, 101, 599, 600 et 601, un entier par ligne. Copiez-y [le programme de facturation](../banc/flux/energie.sialors). Exécutez `siac compiler energie.sialors energie` puis `./energie --lire mesures.txt`. Les montants en centimes sont 1 688, 1 700, 1 718, 10 682, 10 700 et 10 725. [Le classement des retards](../banc/flux/retards.sialors) montre comment tester les deux côtés d’un seuil.

Pour reprendre une demande, le client doit conserver sa clé d’origine et son contenu. Une clé identique avec un contenu modifié reçoit `CONFLIT`. Les demandes restent soumises à la capacité du service. Une livraison réseau peut encore être en attente après l’accusé de dépôt. Consultez le journal avant de conclure que le destinataire a reçu le message.

## Compiler, lire et confirmer · 1.0.1-rc.4

Le compilateur `siac` traduit chaque ligne en tenant compte de son contexte. Le validateur de document peut conserver la traduction d’une ligne pure tant que le texte, le bloc, la profondeur et le mode de lecture sont identiques. Il recommence la liaison, y compris les contrôles des types et des droits. La commande de compilation complète repart de la source.

Pour traiter une liste de mesures, placez un entier décimal signé par ligne dans `mesures.txt`. Déclarez `requiert lecture "mesures.txt"` et utilisez `pour chaque x dans fichiers.entiers("mesures.txt")`. Accordez le droit à l’exécution avec `--lire mesures.txt`. Un fichier invalide est refusé avant la boucle. Les limites restent de 100 000 éléments et 8 Mio. [Le tarif d’expédition](../banc/flux/expeditions.sialors) suppose des poids positifs ou nuls, en grammes.

Pour un dépôt TCP, conservez la clé et le contenu jusqu’à la réponse `OK`. Un envoi identique sous la même clé est accepté une seule fois. Un contenu différent sous la même clé déclenche `CONFLIT`. SQLite peut enregistrer le résultat d’un court traitement local de texte dans la transaction du dépôt. Pour les traitements asynchrones et les livraisons externes, le reçu confirme seulement le dépôt. Conservez les contrôles de l’état et des reprises. [Exemple complet](../projets/services/messagerie/principal.sialors).
