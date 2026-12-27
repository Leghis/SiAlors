# SiAlors 2.0.0-dev.9 · Guide autonome pour assistants de programmation

> Aperçu de développement. Moteur des ateliers du site associé · 2.0.0-dev.9. En cas d’écart, le binaire qui exécutera le fichier détermine la syntaxe disponible. Ne pas confondre édition du guide, moteur installé et qualification de production.

## 01 · Choisir la version et la commande

SiAlors est un langage de programmation en français. Partir du domaine demandé. Une fonction, un algorithme sur des listes, un lecteur de fichier, une API, un client réseau, une file et une prévision sont des projets distincts. N’introduire une règle, un agent ou un modèle que si la tâche en a besoin.

Depuis la dev.7, `siac creer mon-projet` puis `siac tester mon-projet` et `siac executer mon-projet` donnent un premier projet sans droit externe. `sialors` accepte les mêmes commandes. Pour démarrer un graphe, choisir `siac creer carte trajet`. Pour reprendre l’ancien exemple sur CSV, choisir le modèle explicite `devis`. Le navigateur exécute les programmes sans accès système et vérifie les déclarations de services sans ouvrir de port.

Depuis la racine du paquet, lancer `./bin/siac version` et `./bin/sialors --version`. Si les versions divergent, utiliser un seul paquet cohérent. Le premier chemin utilise le compilateur écrit en SiAlors. Le second sert de référence et pilote aussi les services. La machine d’exécution est commune. Aucun code Go à écrire dans un fichier .sialors.

- 1.0.1-rc.8 et 2.0.0-dev.9 partagent ici bonjour, tri, relais et messagerie. Sans version connue, partir de ces fichiers.
- La dev.1 ajoute notamment les arguments nommés des structures et le lien entre une règle et une application.
- La dev.2 permet les structures à plusieurs paramètres de type, les index et les regroupements présentés dans expedition et quais.
- La dev.3 ajoute les unités, les variantes et les contraintes de plafond et affranchissement.
- La dev.4 permet de passer une fonction générique comme argument quand sa signature se déduit de l’appel. Elle ajoute les échanges JSON avec unités et variantes, les corps de requêtes imbriqués et les diagnostics de projets ouverts.
- La dev.5 ajoute la conservation explicite d’un avis dans une action protégée et la comparaison détaillée en lecture seule.
- En dev.6, utiliser `ia.surveiller` pour distinguer le premier écart d’un nouveau niveau. `ia.confronter` vérifie deux avis datés. La commande `supervision` conserve leur version et exige un visa séparé avant l’outil.
- En dev.7, `date` et `durée` sont typées jusqu’à la base. Utiliser `fourni` et `valide` pour un PATCH. Les migrations suivies exigent un essai sur copie.
- En dev.8, le modèle de service `relais` installe la station de la section 26. Le fichier `relais.sialors` de la section 09 reste un exemple distinct de workflow. Les hôtes partagés utilisent la même version et le même lecteur.
- En dev.9, utiliser `siac emettre-c calcul.sialors calcul.c` pour examiner le source et `siac natif calcul.sialors calcul` pour produire un exécutable de calcul sans machine Go. Utiliser des sorties neuves. La construction demande un compilateur système C11 avec entiers sur 128 bits. Les règles liées, les services, les pilotes, les modèles, les accès système, les structures, les dictionnaires et les tâches conservent `siac compiler`. Le navigateur peut émettre du texte C, sans lancer ce compilateur.
- Le circuit de conduite autonome est une simulation fictive. En modifiant `attente` entre 0 et 50, on choisit le nombre de tours de 0,2 seconde avant le feu vert. Le programme calcule une trajectoire de 117 à 171 tours. Il n’y a ni perception réelle ni commande matérielle.
- Sauf indication contraire, les exemples ciblent 2.0.0-dev.9. Chaque bloc sialors est un fichier complet et indépendant, à enregistrer sous le nom donné dans son titre. Les chemins de projets de la référence détaillée partent de la racine du paquet.

Choisir un `programme` pour une suite d’instructions, une `règle` pour décider sur un dossier, un `workflow` pour enchaîner des étapes et un `service` pour écouter et persister. Isoler les effets externes des calculs. Ne pas coller une règle au milieu d’un programme.

## 02 · bonjour.sialors · socle commun

```sialors
programme accueil
  afficher "Bonjour"
fin
```

```sh
./bin/siac verifier bonjour.sialors
./bin/siac permissions bonjour.sialors
./bin/siac executer bonjour.sialors
./bin/siac compiler bonjour.sialors bonjour
./bonjour
```

Sortie attendue de chaque exécution · `Bonjour`. Générer un exécutable seulement dans un dossier de travail maîtrisé, avec un nom disponible, pour la plateforme du paquet.

## 03 · Écrire du SiAlors

- UTF-8, extension .sialors, accents et casse significatifs. Une déclaration ou instruction par ligne. Garder les listes littérales et les appels sur une seule ligne. Commentaire avec # hors chaîne. Chaînes entre guillemets doubles. Fermer les blocs avec `fin`.
- Commencer par les `utiliser` nécessaires. Déclarer les types et fonctions, puis le programme et ses tests. `soit x = 3` lie une valeur, `variable n = 0` autorise `n devient n + 1`. L’égalité s’écrit `=`. Logique avec `vrai`, `faux`, `et`, `ou`, `non`.
- Primitifs des programmes · `entier`, `décimal`, `texte`, `booléen`, `flottant` et `octets`. Point pour les décimaux. Préférer les centimes entiers pour des tarifs. Conversions explicites comme `texte(42)`. Ne pas ignorer les erreurs de dépassement.
- En programme, une liste commence à l’indice 0. Dans les règles, les positions commencent à 1. `intervalle(0, 8)` parcourt 0 à 7. `liste(entier)` construit une liste vide typée. `ajouter 3 à valeurs` requiert une destination modifiable.
- Une fonction courte peut se terminer par `= expression`. Pour plusieurs instructions, utiliser `retourner` et `fin`. En programme, `si condition alors` ouvre un bloc. En règle, la décision peut figurer sur la même ligne.
- Après modification, vérifier le fichier, inspecter ses permissions et lancer `./bin/siac tester fichier.sialors` s’il contient des tests ou des exemples. Ajouter des cas aux bornes, un cas vide et un cas refusé. Comparer la sortie complète. Un programme qui compile peut encore recevoir des données invalides.

## 04 · affranchissement.sialors · unités et variantes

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

Résultat dans l’ordre · 290 centimes, 490 centimes, Plus de 2 kg, Pesée à vérifier. `type Grammes = entier` crée un type distinct. Construire explicitement, extraire par `.valeur`. Ne jamais passer des Centimes à offrir. Le type évite une confusion d’unité. La fonction contrôle la plage. Le scalaire sous-jacent peut être entier, texte, booléen, décimal, flottant ou octets.

Une variante déclare 2 à 64 possibilités, chacune avec zéro ou une donnée. Pour plusieurs champs, porter une structure. Un constructeur sans donnée se déclare sans parenthèses et s’utilise avec (). Une liaison de cas reste locale à sa branche. Couvrir chaque possibilité une seule fois ou prévoir `sinon`. Pour détecter les évolutions, préférer le traitement exhaustif. Pour échanger des unités distinctes, utiliser la paire typée de la section 12.

## 05 · plafond.sialors · fonctions contraintes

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

Résultats · 24, Lyon, 3.250000. Les paramètres entre crochets sont déduits et doivent rester cohérents. `T: ordonné` compare entier, décimal ou texte. `N: nombre` permet les comparaisons, l’addition et la soustraction sur entier ou décimal. `K: clé` accepte entier ou texte. Aucun mélange implicite. Éviter la multiplication sur un paramètre générique nombre.

## 06 · expedition.sialors · structures et collections

```sialors
utiliser series

structure Colis
  champ numero : texte
  champ ville : texte
  champ grammes : entier
fin

structure Etiquette[A, B]
  champ code : A
  champ contenu : B
fin

fonction ville(c : Colis) : texte = c.ville
fonction numero(c : Colis) : texte = c.numero
fonction peser(total : entier, c : Colis) : entier = total + c.grammes

fonction etiqueter[T](c : T, cle : fonction(T, texte)) : Etiquette(texte, T)
  retourner Etiquette(contenu: c, code: cle(c))
fin

programme expedition
  soit colis = [Colis("A17", "Lyon", 400), Colis("B08", "Tours", 250), Colis("C12", "Lyon", 600)]
  soit numeros = series.appliquer(colis, numero)
  soit destinations = series.regrouper(colis, ville)
  soit par_numero = series.indexer(colis, numero)
  soit envoi = etiqueter(par_numero["A17"], numero)
  afficher envoi.code + " pour " + envoi.contenu.ville
  afficher numeros[2]
  afficher series.reduire(destinations["Lyon"], 0, peser)
fin

test "La liste vide conserve la masse de départ"
  vérifier series.reduire(liste(Colis), 50, peser) = 50
fin

test "Une étiquette peut aussi porter une simple masse"
  soit sachet : Etiquette(texte, entier) = Etiquette("A17", 400)
  vérifier sachet.contenu = 400
fin
```

Sortie · A17 pour Lyon, C12, 1000. `series.appliquer` transforme chaque élément. `series.filtrer` garde les éléments satisfaisant une fonction booléenne. `series.reduire` combine avec une valeur initiale, renvoyée sur une liste vide. `series.indexer` refuse les clés en double. `series.regrouper` conserve plusieurs éléments par clé dans leur ordre. Un type de fonction contient les types des paramètres puis le résultat. Les types génériques acceptent jusqu’à huit lettres majuscules distinctes.

## 07 · quais.sialors · fichiers et permissions

```sialors
utiliser fichiers
utiliser series

structure Colis[A, B]
  champ numero : A
  champ masse : B
fin

fonction ouvrir(ligne : entier) : Colis(entier, entier)
  retourner Colis(quotient(ligne, 100000), ligne % 100000)
fin
fonction numero(c : Colis(entier, entier)) : entier = c.numero
fonction quai(c : Colis(entier, entier)) : entier = c.numero % 8
fonction peser(total : entier, c : Colis(entier, entier)) : entier = total + c.masse

programme quais
  requiert lecture "mesures.txt"
  soit colis = series.appliquer(fichiers.entiers("mesures.txt"), ouvrir)
  soit index = series.indexer(colis, numero)
  soit groupes = series.regrouper(colis, quai)
  pour chaque file dans intervalle(0, 8)
    soit lot = groupes[file]
    afficher series.reduire(lot, 0, peser)
    pour chaque c dans lot
      soit trouve = index[c.numero]
      afficher trouve.numero * 100000 + trouve.masse
    fin
  fin
fin
```

Pour une démonstration, créer mesures.txt dans le dossier d’essai avec 1, 100002, 200003, 300004, 400005, 500006, 600007 et 700008, un nombre par ligne. Le quotient par 100000 donne le numéro, le reste donne la masse. Le reste de la division du numéro par 8 donne le quai. Les huit quais doivent ici être représentés et les numéros uniques. Chaque quai produit sa masse totale puis ses lignes. La première paire vaut 1 et 1, la dernière 8 et 700008.

```sh
./bin/siac permissions quais.sialors
./bin/siac executer quais.sialors --lire mesures.txt
```

L’accès requiert la déclaration et un accord explicite pour ce chemin. Si l’accord manque, signaler le droit nécessaire. Ne pas élargir le périmètre pour faire disparaître une erreur. Le moteur peut accélérer le calcul quand il reconnaît la forme complète et vérifie les données. La logique du programme doit rester valable avec le parcours général.

## 08 · tri.sialors · règle et classification locale, socle commun

```sialors
modèle accueil
  classe livraison "colis livraison retard"
  classe livraison "commande colis suivi"
  classe facture "facture paiement montant"
  classe facture "facture paiement reçu"
fin
règle routage
  entrée message : texte
  entrée urgent : booléen
  soit motif = classer(accueil, message, 80)
  si motif = inconnu alors vérifier
  si urgent alors proposer "Priorité"
  si motif = livraison alors proposer "Logistique"
  sinon proposer "Facturation"
fin

exemple "Demande de suivi"
  avec message = "Où est mon colis en retard", urgent = faux
  alors proposer "Logistique"
fin

exemple "Question sur un paiement"
  avec message = "Montant du paiement", urgent = faux
  alors proposer "Facturation"
fin

exemple "Message ambigu"
  avec message = "colis facture", urgent = vrai
  alors vérifier
fin
```

```sh
./bin/sialors verifier tri.sialors
./bin/sialors tester tri.sialors
./bin/sialors --json --trace evaluer tri.sialors "message=colis facture" urgent=vrai
```

La première décision applicable termine la règle. Ici l’ambiguïté entraîne `vérifier` avant le test d’urgence. Une proposition ne déclenche aucune action externe. Avec un CSV conforme au schéma de la règle, employer `./bin/sialors simuler tri.sialors lot.csv`. Le paquet contient un jeu d’essai dans exemples/tri/lot.csv. Écarter les données personnelles des journaux et des traces.

## 09 · relais.sialors · agents et workflow, socle commun

```sialors
fonction materiel() : entier = 48
fonction logiciel() : entier = 24
fonction accelerer(h : entier) : entier = h / 2
fonction garder(h : entier) : entier = h
modèle domaine
  classe poste "ordinateur écran"
  classe logiciel "logiciel application"
fin
modèle impact
  classe bloquant "panne totale"
  classe ordinaire "simple question"
fin
agent diagnostic
  modèle domaine seuil 80
  outil poste = materiel
  outil logiciel = logiciel
fin
agent priorite
  modèle impact seuil 80
  outil bloquant = accelerer
  outil ordinaire = garder
fin
workflow assistance
  entrée incident : texte
  entrée heures : entier
  exiger heures >= 0 sinon erreur DELAI "Durée négative."
  étape base = confier(diagnostic, incident)
  étape limite = confier(priorite, incident, base)
  étape marge = limite - heures
  si marge <= 0 alors proposer "Rappeler"
  sinon conserver
fin

exemple "Blocage complet"
  avec incident = "logiciel application panne totale", heures = 12
  alors proposer "Rappeler"
fin

exemple "Question ordinaire"
  avec incident = "ordinateur écran simple question", heures = 12
  alors conserver
fin

exemple "Impact manquant"
  avec incident = "ordinateur écran", heures = 48
  alors vérifier
fin
```

L’agent choisit parmi des outils déclarés. Le diagnostic propose un délai, le deuxième agent l’ajuste, la dernière étape vérifie la marge. `./bin/sialors tester relais.sialors` contrôle également le cas incertain. Un score de modèle ne confère aucune permission.

## 10 · suivi.sialors · prévision et arbitrage locaux

```sialors
utiliser ia

fonction examiner(avis : ia.Avis, autorise : booléen, doute : booléen) : ia.Orientation
  soit cadre = ia.Controle(classes: ["retour", "suivi"], minimum: 75, autorise: autorise, ambigu: doute)
  retourner ia.arbitrer(avis, cadre)
fin

programme suivi
  soit historique = ia.Serie("retours-v1", [7,10,13,16,19,22,25,28,31,34,37,40,43,46,49,52,55,58,61,64,67,70,73])
  soit demain = ia.tendance(historique, 1)
  si demain.incertain alors
    afficher "Demander une revue"
  sinon
    afficher "Dossiers prévus : " + texte(demain.valeur)
  fin
  soit exemples = [ia.Exemple("retour", "renvoyer mon colis"), ia.Exemple("retour", "rendre mon achat"), ia.Exemple("suivi", "suivre le camion"), ia.Exemple("suivi", "localiser le livreur")]
  soit modele = ia.apprendre(exemples, "tri-v1")
  soit avis = ia.classer(modele, "renvoyer mon colis", 60)
  soit orientation = examiner(avis, vrai, faux)
  afficher orientation.motif
fin

test "Un excellent score ne crée aucun droit"
  soit avis = ia.Avis("retour", 100, faux, "essai")
  vérifier examiner(avis, faux, faux).relire
  vérifier examiner(avis, vrai, vrai).relire
  vérifier examiner(avis, vrai, faux).classe = "retour"
fin
test "Le seuil et la relecture restent prioritaires"
  vérifier examiner(ia.Avis("retour", 74, faux, "essai"), vrai, faux).relire
  vérifier examiner(ia.Avis("autre", 100, faux, "essai"), vrai, faux).relire
  vérifier examiner(ia.Avis("suivi", 95, vrai, "essai"), vrai, faux).relire
fin
```

Le programme affiche une prévision de 76 dossiers et le motif classement local. Ce résultat appartient à la série fictive. Tester sur des observations tenues à l’écart et mesurer les relectures avant usage. Garder les décisions de sécurité déterministes. Aucun service d’inférence externe requis ici.

## 11 · messagerie.sialors · service TCP et file locale, socle commun

```sialors
fonction traiter(message : texte) : texte = message
file messages de texte
  conserver sur disque
  limite 10000 messages
  traiter 4 en parallèle
  réessayer 3 fois
  sinon envoyer vers incidents
  à chaque message appeler traiter(message)
fin
service messagerie
  écouter tcp "127.0.0.1:9081" vers messages
  limite 128 connexions
  base sqlite "messages.db"
fin
```

`./bin/sialors verifier messagerie.sialors` inspecte le service sans écouter. Ne lancer un serveur qu’après accord sur l’adresse, le stockage et la destination des messages. Le service demande une base SQLite locale et une écoute sur la boucle locale. Vérifier les reprises, les doublons, la saturation et les incidents avant de traiter des dossiers réels. Pour un exemple de projet complet, consulter projets/services/retours dans le paquet.

## 12 · transmettre.sialors · fonction générique et JSON typé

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

La liste donne à `copier` la signature `fonction(Offre,Offre)`. Sortie attendue · `[{"Tarif":{"Centimes":290}},{"AVerifier":null}]`. Un cas sans donnée porte null. Le lecteur `json.decoderType` exige un type littéral connu et refuse une autre unité, une deuxième branche, un doublon et un nombre inexact. Contrôler le résultat avec `valide`, lire `raison` en cas d’échec. Les unités des modules conservent leur nom qualifié, par exemple `port.Centimes`. Le format historique des unités hors variante utilise encore `valeur` avec `json.encoder` et `json.decoder`.

## 13 · envois.sialors · service HTTP imbriqué

```sialors
type Grammes = entier
type Centimes = entier
variante Offre = Tarif(Centimes) ou Refus(texte) ou AVerifier

structure Colis
  champ masse : Grammes
  champ note : option(texte)
fin

structure Demande
  champ code : texte
  champ colis : liste(Colis)
  champ plafond : option(Centimes)
fin

structure Simulation
  champ code : texte
  champ masse : Grammes
  champ offre : Offre
fin

fonction peser(d : Demande) : Simulation
  variable total = 0
  pour chaque c dans d.colis
    si c.masse.valeur <= 0 alors
      retourner Simulation(d.code, Grammes(0), AVerifier())
    fin
    total devient total + c.masse.valeur
  fin
  si total = 0 alors
    retourner Simulation(d.code, Grammes(0), AVerifier())
  fin
  si total > 2000 alors
    retourner Simulation(d.code, Grammes(total), Refus("Plus de 2 kg"))
  fin
  variable prix = Centimes(290)
  si total > 500 alors
    prix devient Centimes(490)
  fin
  si valide(d.plafond) et prix.valeur > valeur(d.plafond).valeur alors
    retourner Simulation(d.code, Grammes(total), Refus("Plafond dépassé"))
  fin
  retourner Simulation(d.code, Grammes(total), Tarif(prix))
fin

action proposer_tarif(d : Demande) : Simulation requiert gestion
  route POST "/envois/{code}" en transaction
  retourner peser(d)
fin

service envois
  écouter http "127.0.0.1:9087"
  base sqlite "envois.db"
fin

test "Une masse nulle demande une pesée"
  soit essai = peser(Demande("A17", [Colis(Grammes(0), option(texte))], option(Centimes)))
  vérifier essai.masse.valeur = 0
fin
```

Vérifier et tester ce fichier localement sans ouvrir de port. Exemple de corps pour `POST /envois/A17` avec le rôle gestion et une clé d’idempotence · `{"colis":[{"masse":{"Grammes":400}}]}`. Le code A17 vient uniquement du chemin. Le prix attendu est 290 centimes. Consulter le contrat OpenAPI de l’application pour les champs facultatifs, les cas exclusifs et les unités. Ne jamais déposer de données ou de jetons réels dans un exemple.

## 14 · garantie.sialors · règle de retour initiale

```sialors
règle garantie
  entrée montant : décimal
  entrée jours : entier
  si jours > 30 alors proposer "Hors délai"
  si montant > 100.00 alors vérifier
  sinon proposer "Revue simplifiée"
fin

exemple "Le dernier jour est inclus"
  avec montant = 100.00, jours = 30
  alors proposer "Revue simplifiée"
fin
exemple "Un centime de plus nécessite une vérification"
  avec montant = 100.01, jours = 1
  alors vérifier
fin
exemple "Le délai est dépassé"
  avec montant = 12.50, jours = 31
  alors proposer "Hors délai"
fin
```

Le magasin propose une revue simplifiée pour 100 € à J30 à la ligne 6. Le délai est contrôlé en premier. À J31, la ligne 4 s’applique, même pour un prix supérieur. Le fichier de test est accessible sur https://sialors.ayinamaerik.workers.dev/exemples/retours.csv

## 15 · inclusive.sialors · seuil proposé

```sialors
règle garantie
  entrée montant : décimal
  entrée jours : entier
  si jours > 30 alors proposer "Hors délai"
  si montant >= 100.00 alors vérifier
  sinon proposer "Revue simplifiée"
fin

exemple "Cent euros dès le dernier jour"
  avec montant = 100.00, jours = 30
  alors vérifier
fin
exemple "Un centime de plus nécessite une vérification"
  avec montant = 100.01, jours = 1
  alors vérifier
fin
exemple "Le délai est dépassé"
  avec montant = 12.50, jours = 31
  alors proposer "Hors délai"
fin
```

Enregistrer les deux fichiers sous leurs noms respectifs. Exécuter `./bin/siac --json avis comparer garantie.sialors inclusive.sialors retours.csv`. Le dossier R1 passe de la revue simplifiée à la vérification de la ligne 5. Les quatre autres gardent leur décision. Le résultat contient toutes les paires. Examiner `ecarts` pour les quatre indicateurs et `nature` pour la différence principale. Avec `--jsonl`, chaque ligne représente une paire. Ne jamais déduire un accord d’une proposition.

Dans un service, utiliser `garantie.decider(faits)` pour une décision pure. Réserver `garantie.consigner(faits, code)` à une action protégée en transaction qui doit garder la preuve. La conservation vaut 90 jours par défaut. Les accès au reçu et au recalcul dépendent du rôle et du titulaire. Une preuve incomplète, expirée ou une autre version du moteur interdit de conclure sur l’effet d’une modification. Demander uniquement des exemples artificiels et masquer toute donnée sensible.

## 16 · retours.sialors · diagnostic de rupture

```sialors
utiliser ia

fonction examiner(nombre : liste(entier)) : ia.Diagnostic
  retourner ia.surveiller(ia.Serie("retours-1", nombre), 1)
fin

programme retours
  soit volumes = [99,101,100,100,99,101,100,102,99,98,102,100,99,101,100,99,101,100,100,99,100,101,200]
  soit avis = examiner(volumes)
  afficher "Dernier relevé · " + texte(avis.dernier)
  afficher "Médiane · " + texte(avis.mediane)
  afficher "Prévision · " + texte(avis.valeur)
  si avis.incertain alors
    afficher avis.motif
    afficher "Vérifier le comptage avant de modifier le planning."
  sinon
    afficher "Préparer le planning pour validation."
  fin
fin

test "Une journée ne prouve pas la rupture"
  soit avis = examiner([100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,200])
  vérifier avis.suite = 1 et avis.incertain
  vérifier avis.dernier = 200 et avis.mediane = 100
fin

test "Deux jours de suite, une prévision provisoire"
  soit avis = examiner([100,100,100,100,100,100,100,100,100,100,100,100,100,100,200,202])
  vérifier avis.suite = 2 et avis.incertain et avis.valeur = 201
  vérifier avis.version = "retours-1" et avis.politique = "vigilance-1"
fin

test "Un nouveau niveau stable et quatre jours observés"
  soit avis = examiner([100,100,100,100,100,100,100,100,100,100,100,100,100,100,200,202,200,198])
  vérifier avis.suite = 4 et non avis.incertain
  vérifier avis.valeur = 200 et avis.haut >= avis.dernier
fin
```

La boutique passe à 200 demandes. La médiane et la prévision valent encore 100. Le premier écart demande une vérification. Les tests montrent deux jours consécutifs puis quatre. L’horizon est de un jour. Lire `incertain` avant de retenir `valeur`. La dernière observation reste plus précise sur l’ensemble des ruptures du lot fictif inédit. Une pointe et un doublement durable peuvent commencer de la même manière.

## 17 · validation.sialors · deux avis datés

```sialors
utiliser ia

fonction relire(classe : texte, instant : entier, droit : booléen) : ia.Orientation
  soit politique = ia.Politique("R42", "tri-2", "sujet-2", "controle-1", instant, 60)
  soit controle = ia.Controle(["livraison", "facture"], droit, faux, 65)
  soit local = ia.AvisDate(ia.Avis("livraison", 90, faux, "sujet-2"), "R42", "tri-2", 1000)
  soit second = ia.AvisDate(ia.Avis(classe, 95, faux, "controle-1"), "R42", "tri-2", 1002)
  retourner ia.confronter(local, second, controle, politique)
fin

programme validation
  afficher relire("facture", 1030, vrai).motif
  afficher relire("livraison", 1060, vrai).motif
  afficher relire("livraison", 1030, faux).motif
  si non relire("livraison", 1030, vrai).relire alors
    afficher "Demander une validation distincte"
  fin
fin

test "Un accord ne donne aucun droit"
  vérifier relire("livraison", 1030, faux).relire
  vérifier relire("livraison", 1030, vrai).classe = "livraison"
fin
test "Dates et désaccord"
  vérifier relire("livraison", 1001, vrai).relire
  vérifier relire("livraison", 1060, vrai).relire
  vérifier relire("facture", 1030, vrai).relire
fin
```

Les trois premiers appels rendent respectivement un désaccord, un avis périmé et un refus de la règle. Le dernier appelle à une validation distincte. Les horodatages sont en secondes. Une date future ou l’égalité avec l’échéance bloque l’accord. Les deux avis doivent viser le même dossier et la même politique avec deux versions de modèle distinctes et attendues.

Le test typé est une fonction pure. Pour le parcours avec registre, lire `./bin/siac supervision aide` puis vérifier les deux workflows locaux. La durée maximale est de 900 secondes. Garder les secrets, les droits et le registre dans l’application hôte. Utiliser des messages fictifs au terminal. Un score n’écarte ni une exclusion, ni un sujet contradictoire, ni la nécessité d’un visa habilité.

## 18 · calendrier.sialors · date et durée typées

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

Lancer `siac tester calendrier.sialors` et `siac executer calendrier.sialors`. Le résultat comporte le 29 février 2028, 7200 secondes et le montant 100.000001. Valider les options renvoyées par `temps.lireDate` et `temps.lireDuree` avant de lire des saisies libres. Une date est un jour civil de 0001 à 9999, sans fuseau. Une durée est un entier de secondes non négatif. Une option décodée permet de distinguer une clé JSON absente avec `fourni` d’une clé explicitement nulle avec `fourni` vrai et `valide` faux. Zéro est une valeur.

## 19 · echeancier.sialors · date limite incluse

```sialors
règle echeancier
  entrée achat : date
  entrée demande : date
  entrée attente : durée
  soit limite = ajouter_jours(achat, 30)
  si demande < $achat alors vérifier
  si demande > $limite alors proposer "Hors délai"
  si attente >= 2 h alors proposer "Relancer"
  sinon conserver
fin

exemple "Le dernier jour est inclus"
  avec achat = "2028-01-30", demande = "2028-02-29", attente = 119 min
  alors conserver
fin

exemple "Deux heures exactement"
  avec achat = "2028-01-30", demande = "2028-02-29", attente = 120 min
  alors proposer "Relancer"
fin

exemple "Après le délai"
  avec achat = "2028-01-30", demande = "2028-03-01", attente = 0 s
  alors proposer "Hors délai"
fin
```

## 20 · periode.sialors · titulaire, dates et montants

```sialors
règle periode
  entrée memeCompte : booléen
  entrée echeance : date
  entrée montant : décimal
  si non memeCompte alors conserver
  si echeance < "2028-02-29" ou echeance > "2028-03-31" alors conserver
  si montant < 10.00 ou montant > 100.000001 alors conserver
  sinon proposer "Inclure"
fin

exemple "Le premier jour"
  avec memeCompte = vrai, echeance = "2028-02-29", montant = 10.00
  alors proposer "Inclure"
fin

exemple "Un millionième de trop"
  avec memeCompte = vrai, echeance = "2028-03-31", montant = 100.000002
  alors conserver
fin

exemple "Un autre titulaire"
  avec memeCompte = faux, echeance = "2028-03-01", montant = 12.50
  alors conserver
fin
```

## 21 · rapprochement.sialors · vérifier une écriture tardive

```sialors
règle rapprochement
  entrée recu : booléen
  entrée evenement : booléen
  entrée conserve : décimal
  entrée courant : décimal
  entrée supplement : booléen
  si non recu ou non evenement alors vérifier
  si conserve != $courant alors vérifier
  si supplement alors proposer "Examiner le complément"
  sinon conserver
fin

exemple "Écriture identique"
  avec recu = vrai, evenement = vrai, conserve = 12.50, courant = 12.50, supplement = faux
  alors conserver
fin

exemple "La date ajoutée"
  avec recu = vrai, evenement = vrai, conserve = 12.50, courant = 12.50, supplement = vrai
  alors proposer "Examiner le complément"
fin

exemple "Un écart minime"
  avec recu = vrai, evenement = vrai, conserve = 12.50, courant = 12.500001, supplement = faux
  alors vérifier
fin
```

Pour ces trois règles, exécuter `siac tester nom.sialors` en remplaçant le nom. Chaque exemple est fictif. Le contrôle métier ne confère aucun accès à une base.

## 22 · Évolution d’une base privée

Le service complet utilise `principal.sialors` avec `garantie.sialors` dans le même dossier. Lire les sources de la rubrique Données et migrations du sommaire. `dossiers.filtrer("echeance,montant", debut, finPeriode, minimum, maximum, apresDate, apresCode, limite, inverse)` utilise des bornes inclusives puis un curseur exclusif sur le jour et le code. La première page utilise `option(date)` et `""`. Pour les suivantes, passer une date présente et un code non vide. Une page contient de 1 à 200 lignes au plus. Une jointure entre tables privées exige une relation déclarée et le même titulaire.

Arrêter le service et conserver une sauvegarde restaurable. Sur une copie, examiner `siac migration suivi plan --base retours.db` puis `siac migration suivi essayer --base retours.db`. Seuls les ajouts facultatifs en fin de structure sont réversibles. Utiliser le champ `lot` de l’essai pour `appliquer LOT`. Après interruption, consulter `etat`. Vérifier `rapprocher LOT` et `relire LOT`. Les détails du journal sont privés. Une décision humaine est nécessaire avant `retour LOT`. Le retour conserve les changements ultérieurs et les champs retirés à part. Il n’annule ni une suppression métier ni un effet externe. Consulter le guide d’exploitation du projet pour les limites.

## 23 · depot.sialors · un reçu par titulaire et par clé

```sialors
règle depot
  entrée autorise : booléen
  entrée connue : booléen
  entrée identique : booléen
  si non autorise alors proposer "Refuser"
  si non connue alors proposer "Enregistrer"
  si non identique alors vérifier
  sinon conserver
fin

exemple "Une photo du ciel est déposée pour la première fois"
  avec autorise = vrai, connue = faux, identique = faux
  alors proposer "Enregistrer"
fin
exemple "La réponse a disparu, la même photo revient avec sa clé"
  avec autorise = vrai, connue = vrai, identique = vrai
  alors conserver
fin
exemple "Deux photos différentes portent la même clé"
  avec autorise = vrai, connue = vrai, identique = faux
  alors vérifier
fin
exemple "Le rôle a été retiré"
  avec autorise = faux, connue = vrai, identique = vrai
  alors proposer "Refuser"
fin
```

Cette règle pédagogique représente la décision. Le vrai service exécute l’écriture, le dépôt en file et la conservation du reçu dans la même transaction. Une clé réutilisée avec un autre contenu provoque un conflit 409. Rejouer exactement le même dépôt après une coupure.

## 24 · reservation.sialors · ancienne réponse et fin du bail

```sialors
règle reservation
  entrée titulaire : booléen
  entrée numero : entier
  entrée generation : entier
  entrée instant : entier
  entrée limite : entier
  si non titulaire alors vérifier
  si numero != $generation alors proposer "Écarter la réponse"
  si instant >= $limite alors proposer "Libérer la place"
  sinon conserver
fin

exemple "Le calcul de trajectoire finit pendant la réservation"
  avec titulaire = vrai, numero = 4, generation = 4, instant = 1499, limite = 1500
  alors conserver
fin
exemple "À la milliseconde limite, la réservation est finie"
  avec titulaire = vrai, numero = 4, generation = 4, instant = 1500, limite = 1500
  alors proposer "Libérer la place"
fin
exemple "Une ancienne réponse revient après la reprise"
  avec titulaire = vrai, numero = 4, generation = 5, instant = 1510, limite = 3000
  alors proposer "Écarter la réponse"
fin
exemple "Le calcul appartient à un autre groupe"
  avec titulaire = faux, numero = 4, generation = 4, instant = 42, limite = 1500
  alors vérifier
fin
```

La comparaison utilise des millisecondes. Sur le service, PostgreSQL fournit l’heure. À la limite exacte, le bail a expiré. Une réponse d’une ancienne génération ne peut valider une nouvelle réservation.

## 25 · transmission.sialors · contact sans réponse

```sialors
règle transmission
  entrée confirme : booléen
  entrée enCours : booléen
  entrée contact : booléen
  entrée dedoublonne : booléen
  entrée autorise : booléen
  si confirme ou enCours alors conserver
  si contact et (non dedoublonne ou non autorise) alors vérifier
  si non autorise alors proposer "Suspendre"
  si contact alors proposer "Renvoyer avec la même clé"
  sinon proposer "Envoyer"
fin

exemple "La station émet son premier bulletin"
  avec confirme = faux, enCours = faux, contact = faux, dedoublonne = vrai, autorise = vrai
  alors proposer "Envoyer"
fin
exemple "Un autre hôte travaille encore"
  avec confirme = faux, enCours = vrai, contact = vrai, dedoublonne = vrai, autorise = vrai
  alors conserver
fin
exemple "Le récepteur reconnaît une deuxième tentative"
  avec confirme = faux, enCours = faux, contact = vrai, dedoublonne = vrai, autorise = vrai
  alors proposer "Renvoyer avec la même clé"
fin
exemple "La station a émis sans garantie de déduplication"
  avec confirme = faux, enCours = faux, contact = vrai, dedoublonne = faux, autorise = vrai
  alors vérifier
fin
exemple "Les droits ont changé avant la première émission"
  avec confirme = faux, enCours = faux, contact = faux, dedoublonne = vrai, autorise = faux
  alors proposer "Suspendre"
fin
```

La règle suppose qu’une tentative est disponible. Lorsqu’un envoi a pu partir sans réponse confirmée et sans déduplication, ne pas relancer automatiquement. Toute nouvelle tentative exige des droits actuels.

## 26 · observatoire.sialors · service privé sur deux hôtes

```sialors
utiliser textes

structure Releve
  champ code : texte
  champ station : texte
  champ pluie : décimal
fin
structure Recu
  champ code : texte
  champ suivi : texte
  champ station : texte
  champ pluie : décimal
fin
structure Reference
  champ code : texte
fin

table releves de Recu privée
  clé code
fin

fonction recevable(x : Releve) : booléen
  retourner textes.correspond(x.code, "^[A-Za-z0-9_-]{1,32}$") et taille(x.station) > 0 et taille(x.station) <= 32 et x.pluie >= 0.00
fin
fonction preparer(x : Recu) : texte = x.suivi

file bulletins de Recu
  conserver sur disque
  limite 10000 messages
  traiter 4 en parallèle
  réessayer 3 fois
  ordre par station
  livrer "https://10.0.2.56:9444/bulletins" dédupliquer
  à chaque mesure appeler preparer(mesure)
fin

action enregistrer(x : Releve) : Recu requiert observation
  route POST "/releves" en transaction
  vérifier recevable(x)
  soit recu = Recu(x.code, identifiant(), x.station, x.pluie)
  vérifier releves.creer(recu)
  vérifier bulletins.envoyer(recu)
  retourner recu
fin

action consulter(x : Reference) : Recu requiert observation
  route GET "/releves/{code}"
  retourner releves.lire(x.code)
fin

service observatoire
  écouter https "127.0.0.1:9443"
  base postgres "BASE_PRIVEE"
fin

test "Un jour sec est une mesure"
  vérifier recevable(Releve("A-17", "Col", 0.00))
  vérifier non recevable(Releve("A-18", "Col", -1.00))
fin
```

`siac creer station relais` donne ce service sous le nom `principal.sialors`. Vérifier avec `siac verifier station` et `siac tester station`. Le navigateur peut vérifier le code sans ouvrir de port. En exploitation, utiliser une base PostgreSQL dédiée, des certificats clients et serveurs, un destinataire HTTPS autorisé et `--hote`. L’écoute par défaut reste locale. Les clés et jetons réels doivent rester hors du code et des journaux.

Le client envoie `{"code":"S17","station":"Col","pluie":6.25}` sur `POST /releves` avec un jeton, un certificat et une clé `Idempotency-Key`. Le décimal s’écrit sans exposant. Après confirmation, lire `X-SiAlors-Suivi` puis `GET /_suivi/{id}` avec le même titulaire et le même rôle. Une clé de livraison reprend la référence et le rang du message. Le code 202 ou un accusé tronqué ne prouve pas la livraison.

Pour une application Node.js, lire le [client de la station](https://sialors.ayinamaerik.workers.dev/exemples/station-client.txt). L’enregistrer sous `client.mjs`. `deposer` attend les deux hôtes, l’identité, la clé déjà enregistrée et le relevé. Conserver la valeur de pluie en texte décimal jusqu’à la construction du JSON. `suivre` reçoit un hôte, l’identité et la référence du reçu. Voir aussi le [contrat OpenAPI](https://sialors.ayinamaerik.workers.dev/exemples/relais-openapi.json).

L’exploitant dispose de `siac administrer station etat --base BASE_PRIVEE` et de `incidents` pour rapprocher les dossiers. Avec un reçu distant, confirmer sans renvoi. Avec l’absence établie et aucun envoi en cours, reprendre explicitement ou classer. Sans preuve, garder le doute. `droits` remplace les comptes et change la révision. Pour vérifier un accord métier, conserver puis comparer `version_droits()` dans les actions d’écriture et contrôler `habilite`. Voir « Services sur deux hôtes » dans la référence.

## 27 · Contrôle final et accès direct

- Ouvrir ensemble les fichiers du projet dans le même dossier. Le serveur de langage relit uniquement les documents ouverts et les modules intégrés. `siac --json verifier chemin` et `sialors --json verifier chemin` précisent le fichier, la ligne et la colonne quand la position est connue. LSP compte en unités UTF-16 depuis zéro.

- En cas de refus, restituer le diagnostic et sa ligne. Réduire le fichier fautif. Contrôler d’abord la version, le mot réservé, le type, la fin de bloc, l’exhaustivité puis les permissions.
- Ne jamais inventer de module, de commande ou d’accès. Conserver le code dans la syntaxe SiAlors. Distinguer ce qui a été exécuté de ce qui reste à vérifier.
- Index machine et empreintes des fichiers sur https://sialors.ayinamaerik.workers.dev/llms.json
- Référence de développement sur https://sialors.ayinamaerik.workers.dev/llms/langage.txt
- Grammaire partielle sur https://sialors.ayinamaerik.workers.dev/llms/grammaire.txt
- Référence correspondant au moteur du site sur https://sialors.ayinamaerik.workers.dev/langage.txt
