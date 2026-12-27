import { readFileSync } from "node:fs";
const lire = (f) =>
  JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
export const version = lire("../package.json").version;
export const edition = version.split(".").slice(0, 2).join(".");
export const versionMesures = "1.0.1-rc.8";
export const historique = [
  {
    id:"2.0.0-dev.9",
    titre:"Du calcul à l’application autonome",
    date:"27 décembre 2026",
    url:"/?programme=conduite#comprendre", action:"Simuler un trajet",
    details:[
      ["Calcul natif","La commande natif traduit les calculs compatibles en C puis construit une application sans machine Go embarquée. Avec emettre-c, vous pouvez relire le source avant de le compiler."],
      ["Limites","Les programmes qui demandent des permissions, les services, les modèles et les pilotes gardent le mode SIA2. La construction native demande Clang ou GCC. Le navigateur peut produire le source C sur votre appareil."],
      ["Conduite","Le premier des 25 exemples suit un véhicule sur un circuit fictif. Modifiez la durée d’un feu et observez le déplacement de la voiture voisine. Le lecteur permet de revenir à la ligne qui explique une décision."],
      ["Formation","Le cours comporte 54 exercices de programmation et 24 leçons de règles. Les chapitres précisent le niveau, les acquis utiles et l’objectif. Les étapes 46 à 54 relient la simulation, les tests et l’export."],
      ["Galerie","La carte du métro indique maintenant les durées de chaque liaison. Le sonar compare l’écho aux relevés précédents et l’exemple de tri montre le déplacement de la valeur insérée. La station radio possède son propre cadran."],
      ["Comparaisons","Trois nouvelles règles suivent la voie en travaux, le choix du compilateur et la restauration de relevés. Deux séries séparent le temps de construction et le démarrage des applications."],
      ["Prise en main","L’extension pour Visual Studio Code et les paquets d’essai pour Mac et Linux permettent de travailler sur un projet local. Le dossier de revue distingue les vérifications automatisées des essais avec des personnes."],
    ],
  },
  {
    id:"2.0.0-dev.8",
    titre:"Retrouver un reçu sur un autre hôte",
    date:"26 décembre 2026",
    url:"/relais", action:"Simuler la panne",
    details:[
      ["Services","Deux hôtes peuvent partager une base PostgreSQL dédiée. Une station météo montre comment retrouver la même mesure après une coupure. SQLite garde son fonctionnement local."],
      ["Dépôt","Renvoyez la même demande avec sa clé pour lire le reçu existant. Un contenu différent provoque un conflit. Chaque titulaire consulte son propre suivi."],
      ["Livraison","Chaque réservation a une durée et une génération. Une réponse tardive ne peut pas valider le travail repris. Quand le destinataire ne reconnaît pas les doublons, une livraison douteuse attend une vérification."],
      ["Accès","Le mode partagé exige des certificats aux deux extrémités. L’exploitant peut retirer un rôle pendant le fonctionnement. Le rétablir ne réactive aucun ancien accord lié à la révision précédente."],
      ["Formation","Après les exercices 43 à 45, modifiez trois règles, vérifiez le service et suivez un bulletin du pluviomètre à l’observatoire. L’éditeur et la simulation fonctionnent aussi hors ligne."],
      ["Essais","Les six séries et deux répétitions de 10 000 demandes fictives ont rendu les mêmes reçus sur l’autre hôte. Le récepteur de test a compté chaque dépôt une fois. Les deux machines virtuelles partagent un ordinateur et une base."],
    ],
  },
  {
    id:"2.0.0-dev.7",
    titre:"Programmer en français, de la première fonction aux données persistantes",
    date:"26 décembre 2026",
    url:"/echeances",action:"Essayer la migration",
    details:[
      ["Découverte","Choisissez parmi 24 exemples sur l’accueil. Suivez le code et son résultat, comparez deux entrées et téléchargez le programme ou son dessin."],
      ["Formation","42 exercices de programmation et 24 leçons sur les règles. Lisez le code ligne par ligne et essayez une autre entrée. Les exercices de fichiers et de réseau vérifient les droits dans le navigateur."],
      ["Terminal","Avec sialors ou siac, creer mon-projet fournit une fonction, un test et un programme sans accès externe. Pour reprendre le modèle sur fichier, ajoutez devis après le nom du projet."],
      ["Calendrier","Une date reste un jour civil dans les règles, les programmes et la base. Les durées se comparent en secondes. En modification partielle, omettre une valeur la conserve, null l’efface et zéro reste une valeur."],
      ["Requêtes","Filtrez par période et montant au millionième. Le code départage deux échéances identiques. Une relation privée déclarée impose le même titulaire de chaque côté."],
      ["Migration","Examinez le plan, essayez-le sur une copie puis appliquez le lot. Au retour, les lignes actuelles, les reçus et les événements restent disponibles. Les champs ajoutés sont conservés pour examen."],
      ["Intégration","L’atelier de migration inclut un exemple d’API appelée par une application Node.js. Rejouez une demande après une réponse perdue, puis comparez les reçus."],
      ["Éditeurs","Dès la première lettre, les éditeurs proposent du code. Compléter et Ctrl + Espace ouvrent aussi la liste. Les suggestions prennent en compte le bloc, les types et les fichiers ouverts. Tab avance dans le bloc et reporte les noms liés. Le protocole déclaré précise les opérations réseau proposées."],
      ["Hors connexion","L’archive du site contient aussi Editeur.html. Ouvrez un programme avec ses modules, vérifiez le code et téléchargez une copie de chaque fichier modifié."],
      ["Contrôles","Les essais sur SQLite et PostgreSQL interrompent la migration avant et après sa validation. Le comparatif sépare les recherches avec et sans index, les pages profondes et la restauration."],
    ],
  },
  {
    id:"2.0.0-dev.6",
    titre:"Repérer une rupture et contrôler deux avis",
    date:"26 décembre 2026",
    url:"/vigilance",action:"Prévoir les retours et tester le visa",
    details:[
      ["Prévision","Le dernier relevé, la médiane et la prévision sont visibles ensemble. Avec ia.surveiller, un premier écart demande une vérification. Deux journées de hausse peuvent déjà modifier l’estimation."],
      ["Mesure","Sur 1 000 ruptures fictives inédites, l’erreur moyenne sans alerte passe de 79,80 à 1,81 unité depuis la dev.3. Le nombre de cas sans alerte change aussi, de 139 à 557. Sur toutes les ruptures, le dernier point reste meilleur."],
      ["Classement","Sur 100 réclamations de confirmation, le réglage prudent en transmet six pour validation et en laisse 94 à relire. L’autre réglage en transmet 25, dont trois à tort. Les deux résultats sont publiés."],
      ["Agents","La commande supervision vérifie la révision du dossier, les versions des avis, la politique et le droit du relecteur. Un désaccord bloque l’outil. Un visa peut être refusé, révoqué ou périmé."],
      ["Atelier","Rejouez une hausse de 100 à 200 demandes dans le navigateur. Comparez les classements, retirez un droit avant la reprise et exportez le résultat. L’atelier fonctionne aussi hors ligne."]
    ],
  },
  {
    id:"2.0.0-dev.5",
    titre:"Expliquer un changement de règle",
    date:"26 décembre 2026",
    url:"/avis",action:"Comparer les reçus à 100 €",
    details:[
      ["Reçus","Une action protégée peut conserver la décision, sa ligne, les types, la règle et ses modules avec les faits nécessaires au recalcul. Le service vérifie le titulaire, le droit de lecture et la durée de conservation."],
      ["Simulation","Relisez la décision, vérifiez le calcul historique, puis essayez une nouvelle règle. Le rapport distingue action, motif, branche et ligne. Une preuve manquante bloque le calcul."],
      ["Achats","Les accords d’une commande sont liés à la règle appliquée. Une simulation n’en crée aucun. Si la règle change, les anciens accords ne suffisent plus."],
      ["Atelier","Modifiez le seuil d’un retour, la priorité du support ou le contrôle des commandes. L’éditeur montre la ligne exécutée. Le rapport JSON conserve aussi les dossiers inchangés."],
      ["Intégration","La commande avis et les exemples Go, Python et JavaScript exploitent les résultats détaillés. Les mesures distinguent le temps de calcul et la production du rapport."]
    ],
  },
  {
    id:"2.0.0-dev.4",
    titre:"Un projet dans tous les outils",
    date:"26 décembre 2026",
    url:"/types?etape=6",action:"Transmettre un tarif en JSON",
    details:[
      ["Éditeurs","Ouvrez le programme et ses modules dans le même dossier. Modifier, fermer ou rouvrir un fichier actualise le diagnostic dans le projet. Le serveur de langage travaille uniquement sur les textes ouverts."],
      ["Fonctions","Passez une fonction générique à une autre fonction quand les arguments ou la signature précisent tous ses types. Les contraintes restent vérifiées."],
      ["JSON et API","Un prix peut conserver le nom de son unité en JSON. Une réponse contient un seul cas. Les contrats OpenAPI décrivent aussi les listes, les champs facultatifs et les objets imbriqués des nouvelles requêtes."],
      ["Atelier","Le sixième exercice relie deux fichiers. Corrigez un prix exprimé en grammes, puis téléchargez les deux sources et le résultat JSON."],
      ["Mesures","Le comparatif distingue les villes absentes, les arrivées concentrées sur une ville et le coût de lecture d’un tarif. Les petits fichiers sont mesurés à l’ouverture et après correction."],
      ["Documentation","Le guide des assistants propose onze exemples et des chapitres en texte brut. La référence, la grammaire et les fichiers du projet sont accessibles sans JavaScript."]
    ],
  },
  {
    id:"2.0.0-dev.3",
    titre:"Les grammes et les centimes",
    url:"/types",action:"Calculer un affranchissement",
    details:[
      ["Site","L’accueil montre comment une règle choisit une salle. La formation réunit 42 exercices et conserve les progrès déjà enregistrés sur cet appareil. Dans Comparer, essayez la même tâche en SiAlors et dans quatorze autres langages."],
      ["Types","Nommez deux unités différentes, indiquez les réponses possibles et vérifiez à la compilation qu’aucune n’a été oubliée. Une fonction générique peut préciser les opérations dont elle a besoin."],
      ["Huit quais","Le programme garde sa forme lisible. Le moteur reconnaît certaines répartitions, vérifie les identifiants et préserve l’ordre de chaque groupe. Deux témoins Go servent de comparaison."],
      ["Persistance","Un lot complet doit tenir dans la file. Les collisions et les limites restent contrôlées. La reprise depuis la dev.2 est vérifiée sur une copie."],
      ["Documentation","Un guide en texte brut réunit neuf fichiers exécutables ou vérifiables, la version de chaque parcours et les commandes pour le tester. Le sommaire JSON permet d’y accéder sans naviguer sur le site."]
    ],
  },
  {
    id:"2.0.0-dev.2",
    titre:"Du colis à la liste",
    url:"/types",action:"Essayer les quatre exercices",
    details:[
      ["Types","Une structure ou une fonction peut déclarer jusqu’à huit paramètres de type. Le compilateur les déduit des arguments et contrôle les clés entières ou textuelles."],
      ["Collections","Passez des colis à leurs numéros, calculez la masse totale, retrouvez un colis par numéro ou regroupez les envois par ville."],
      ["Exécution","Les transformations pures de certains fichiers évitent une liste intermédiaire. Le coût logique reste contrôlé. Le premier lot de calculs périodiques est préparé par groupes."],
      ["Vérification","Deux exercices chronométrés complètent le corpus. Chaque résultat est contrôlé. Les mesures et le paquet de développement restent distincts de la RC8."]
    ],
  },
  {
    id:"2.0.0-dev.1",
    titre:"Une règle dans une application",
    url:"/retours",action:"Essayer deux fichiers",
    details:[
      ["Aperçu local","Les six chantiers de la 2.0 sont ouverts. Cette édition sert aux essais. La qualification de référence reste celle de la RC8."],
      ["Langage","Nommez les champs d’une structure. Importez une règle et retrouvez la ligne qui a décidé du résultat."],
      ["Services","Enregistrez des décimaux et des valeurs facultatives. Consultez un dossier par son adresse et parcourez la liste par pages."],
      ["Intelligence","Comparez plusieurs prévisions sur l’historique et conservez les demandes de relecture quand un modèle hésite."],
      ["Mesures","Deux nouveaux calculs sur les palettes et les délais complètent les douze fichiers historiques."]
    ],
  },
  {
    id:"1.0.1-rc.8",
    titre:"Du premier affichage aux données d’une application",
    url:"/debuter",action:"Écrire un premier programme",
    details:[
      ["Apprendre","Commencez dans le navigateur, puis écrivez un programme à partir d’une page blanche. Retrouvez les 24 leçons consacrées aux règles dans leur parcours d’origine."],
      ["Applications","Décrivez une structure et lisez une réponse JSON. La météo illustre deux requêtes à adresse encadrée. Une adresse de service peut recevoir GET et POST avec des droits distincts."],
      ["Sécurité","Consultez les permissions sans lancer le programme. Un essai remplit la base jusqu’à sa limite, reprend l’écriture et vérifie les doublons."],
      ["Mesures","Comparez les petites compilations, les délais de stockage et les calculs sur un, deux ou quatre processeurs. Deux nouveaux cas portent sur le reste des cartons et le réglage d’un thermostat."]
    ],
  },
  {
    id:"1.0.1-rc.7",
    titre:"Une règle modifiée, une file qui se remplit et quatre cœurs au travail",
    url:"/performances#rafales",
    action:"Suivre les délais de 1 à 100 clients",
    details:[
      ["Petites règles","Pour une comparaison simple, le compilateur produit directement les instructions prévues par la grammaire. Un document ouvert conserve ses lignes identiques et vérifie à nouveau tous les types et les droits."],
      ["File durable","Le serveur regroupe les messages prêts sans attendre une minuterie. Les reçus attendent toujours la validation. Un essai fait varier le nombre de clients actifs pour suivre les réponses lentes après la pointe."],
      ["Multicœur","Le moteur répartit les contrôles entre les cœurs disponibles et remet les résultats dans l’ordre. Le comparateur propose désormais un, deux ou quatre processeurs logiques."],
      ["En pratique","Estimez le nombre de postes à ouvrir, puis calculez combien de colis devront attendre le prochain camion."],
    ],
  },
  {
    id:"1.0.1-rc.6",
    titre:"De la petite règle au fichier signé",
    url:"/performances#livraison",
    action:"Comparer les deux chronomètres",
    details:[
      ["Petites règles","Les instructions simples du vocabulaire officiel sont préparées avec la grammaire. Les expressions, les types et les droits sont vérifiés sur chaque fichier. Nous comparons aussi 120 variantes de règles et de workflows."],
      ["Fichier Mac","Un nouveau chronomètre couvre la commande entière. Il inclut la mise en route, les tests du programme, la création du fichier et la signature locale."],
      ["Messages","Quand des dépôts sont déjà en concurrence, le serveur peut les réunir avant de valider le journal. Chaque reçu attend la validation. Un dépôt isolé n’attend pas un groupe."],
      ["Exercices","Repérez le moment où une file sature, puis décidez combien de lampes proposer de commander juste de part et d’autre d’un seuil."],
    ],
  },
  {
    id:"1.0.1-rc.5",
    titre:"Compiler un fichier entier et reprendre un dépôt interrompu",
    url:"/performances#sources",
    action:"Comparer des programmes inédits",
    details:[
      ["Compilation","Le moteur prépare une version native de la grammaire officielle écrite en SiAlors. Quand cette grammaire change, la machine sait encore lire les nouvelles instructions."],
      ["Contrôles","Les tests comparent les instructions et les budgets des deux chemins. Chaque compilation reprend le texte complet et contrôle les permissions."],
      ["Stockage","Les lots SQLite de 128 messages au plus sont écrits en une ou deux requêtes groupées pour les traitements courts admissibles. Les clés déjà présentes sont vérifiées ensemble."],
      ["Reprise","Un nouvel essai simule 9 000 messages identiques et 1 000 contenus en conflit après une perte de reçu. Les serveurs doivent confirmer ou refuser chaque message et préserver la base."],
      ["Formation","Calculez une facture d’énergie par tranches et classez des retards de livraison à la minute près."],
    ],
  },
  {
    id:"1.0.1-rc.4",
    titre:"Vérifier une modification, suivre les délais et confirmer un dépôt",
    url:"/performances#latences",
    action:"Explorer les délais",
    details:[
      ["Compilateur","Une ligne inchangée peut être relue plus vite si son contexte est identique. Les droits et les types sont vérifiés à chaque validation."],
      ["Exécution","La machine peut parcourir une colonne d’entiers sans construire un objet par valeur. Les mêmes limites de taille et d’opérations restent en vigueur."],
      ["Stockage","Une transformation locale courte peut être enregistrée avec le message dans SQLite. Les traitements ordonnés, les échecs et les appels externes gardent leur parcours asynchrone."],
      ["Mesures","Deux cas supplémentaires portent sur un colis réfrigéré et sur les frais d’expédition. Comparez la médiane, le P95, le P99 et le délai maximum sur 1 200 fichiers par situation."],
      ["Reprise","Les essais vérifient les messages confirmés avant un arrêt forcé du serveur, les rejeux et les refus de contenus contradictoires."],
    ],
  },
  {
    id: "1.0.1-rc.3",
    titre: "Démarrer plus vite et lire des mesures dans le désordre",
    url: "/performances#valeurs-melangees",
    action: "Comparer les nouveaux lots",
    details: [
      ["Calcul", "La machine reconnaît les séries qui changent de niveau tout en gardant les mêmes écarts. Elle peut préparer une médiane à partir de moins de combinaisons."],
      ["Données", "La fonction fichiers.entiers lit un nombre par ligne. Elle vérifie le droit de lecture et arrête le traitement en cas de ligne invalide."],
      ["Compilateur", "Les deux compilateurs utilisent des instructions plus petites. Le compilateur en SiAlors réutilise des espaces de travail nettoyés à chaque traduction."],
      ["Contrôles", "Les calculs par tranches sont admis quand les comparaisons et le résultat exact peuvent être établis sur toute la tranche. Sinon, la machine traite les lignes individuellement."],
      ["Mesures", "Les essais sur capteurs et commandes comprennent la lecture, le calcul et la production des réponses. Comparez la médiane et les passages plus lents."],
    ],
  },
  {
    id: "1.0.1-rc.2",
    titre: "Préparer les calculs qui reviennent souvent",
    url: "/performances#lots-repetes",
    action: "Comparer le premier lot aux suivants",
    details: [
      ["Compilateur", "Le compilateur écrit en SiAlors lit les expressions plus vite. Dans l’éditeur, une ligne inchangée peut garder sa traduction. Les types et les permissions sont vérifiés de nouveau."],
      ["Exécution", "Les remises se calculent par tranches. Pour certains grands lots, la machine prépare les combinaisons possibles à la première exécution. Le gain dépend du nombre de lots."],
      ["Sécurité", "La préparation est limitée à 4 096 combinaisons, sans accès aux fichiers ni au réseau. Les erreurs, le suivi ligne par ligne et les limites d’exécution gardent la priorité."],
      ["Mesures", "Deux nouvelles séries de consommation et 40 lots variables montrent les gains et les cas où Go garde l’avantage."],
      ["Disponibilité", "Les deux compilateurs restent disponibles pour des pilotes isolés. La machine est toujours écrite en Go."],
    ],
  },
  {
    id: "1.0.1-rc.1",
    titre: "Un compilateur qui se reconstruit en SiAlors",
    url: "/performances#duel-interne",
    action: "Comparer les deux compilateurs",
    details: [
      ["Autonomie", "Le compilateur SIA2 écrit en SiAlors produit des exécutables pour les programmes, les règles, les workflows et les services. La machine de vérification et d’exécution reste écrite en Go."],
      ["Contrôles", "Trois générations identiques sur le Mac de développement et dans deux systèmes Linux isolés. Les essais Linux portent sur le cœur sans pilote SQLite."],
      ["Intelligence locale", "Le classement reconnaît des indices de forme et peut demander une relecture. Une nouvelle prévision utilise la médiane de douze périodes. Le site explique les essais sur des données publiques."],
      ["Formation", "Compilez une première prévision directement dans le navigateur et voyez comment les instructions sont lues."],
      ["Disponibilité", "Version candidate de la série 1.0. Distribution Apple, deuxième Mac, validation sur site et audit indépendant restent à qualifier."]
    ]
  },
  {
    id: "1.0.0",
    titre: "Prévoir, décider et vérifier chaque engagement",
    url: "/decision",
    action: "Préparer un achat",
    details: [
      ["Intelligence locale", "Entraînez un classement sur vos exemples, prévoyez les ventes et repérez une valeur inhabituelle. Les mesures séparent les bonnes réponses, les erreurs et les cas à relire."],
      ["Achats", "Le service compare des offres sous contraintes de prix, de délai et de quantité. Une modification du dossier ou des droits invalide les accords concernés."],
      ["Compilateur", "Un premier compilateur écrit en SiAlors sait reconstruire son propre exécutable sur Mac. Le moteur des services reste distinct."],
      ["Calcul", "Certaines boucles régulières sont remplacées par des calculs directs. Deux nouveaux bancs portent sur les offres et les anomalies."],
      ["Formation", "Des ateliers interactifs prolongent les premières leçons jusqu’à la compilation. Les règles se lisent ligne par ligne avec une nouvelle palette."],
      ["Disponibilité", "Édition technique à tester en environnement isolé. L’audit indépendant et la qualification en entreprise restent à mener."]
    ]
  },
  {
    id: "0.9.0",
    titre: "Du bouton à la commande, dans un seul programme",
    url: "/services",
    action: "Essayer la boutique",
    details: [
      ["Réseau", "Écrivez un client et un serveur locaux en SiAlors. TCP, UDP, TLS, HTTP et WebSocket permettent d’échanger des textes ou des octets."],
      ["Files", "L’accusé de réception suit l’écriture durable. Les tâches peuvent travailler en parallèle et respecter l’ordre d’une même référence. Une livraison incertaine peut être suspendue."],
      ["Applications", "Les écrans et l’API appellent les mêmes actions. La réservation, le stock et le dépôt en file partagent une transaction dans SQLite ou PostgreSQL."],
      ["Sécurité", "Le serveur vérifie le rôle, l’identité du propriétaire et le contenu des demandes répétées. Chaque écoute et chaque destination nécessitent une autorisation explicite."],
      ["Mesures", "Deux comparaisons sur 100 connexions complètent les 20 cas existants. Une optimisation des boucles réduit le temps du calcul de remises. Go garde l’avantage sur les quatre calculs."],
      ["Formation", "Quatre exercices expliquent où lire le prix, comment annuler une commande, récupérer un reçu et préserver l’ordre des messages."]
    ]
  },
  {
    id: "0.8.0",
    titre: "Écrire et distribuer son premier programme",
    url: "/programmes",
    action: "Calculer le devis",
    details: [
      ["Langage","Déclarez une variable, parcourez une collection et écrivez des fonctions de plusieurs lignes. Les règles, les agents et leurs tests restent disponibles."],
      ["Autonomie","Créez un projet hors ligne, inspectez ses valeurs et distribuez un exécutable sur Mac avec puce Apple. Le destinataire n’a pas besoin du compilateur."],
      ["Sécurité","Les accès système demandent une déclaration et un accord du lanceur. Les modules restent sans droit. Le navigateur exécute les programmes sans accès aux fichiers locaux."],
      ["Apprendre","Quatre exercices corrigés suivent les 24 leçons. Trois exemples ouverts font manipuler un devis, un catalogue et une carte."],
      ["Mesures","Quatre nouveaux programmes complètent les 16 comparaisons de décisions. Les relevés distinguent le moteur de référence, les optimisations et les autres langages."]
    ]
  },
  {
    id: "0.7.1",
    titre: "Accélérer les lots et reconnaître des formulations nouvelles",
    url: "/performances#duel",
    action: "Comparer à ressources égales",
    details: [
      [
        "Performances",
        "Les grands fichiers compatibles se répartissent sur quatre tâches au maximum. Le moteur réunit les résultats dans leur ordre initial et contrôle les doublons entre les tranches.",
      ],
      [
        "IA native",
        "Le mot enrichi active un apprentissage à partir de mots, de paires de mots et de fragments. Les règles existantes gardent le mode classique. La bibliothèque Go accepte jusqu’à 64 catégories.",
      ],
      [
        "Évaluation",
        "Seize situations, dont dix mille messages différents. Une comparaison supplémentaire donne à Go et à SiAlors un ou quatre processeurs logiques. Le test linguistique couvre six langues.",
      ],
      [
        "Formation",
        "Quatre nouvelles leçons abordent les exclusions, les conflits, les fautes de frappe et la relecture. Le support informatique se teste dans la page IA.",
      ],
    ],
  },
  {
    id: "0.7.0",
    titre: "Choisir un outil, transmettre un résultat",
    url: "/agents#essai",
    action: "Suivre une réclamation",
    details: [
      [
        "Langage",
        "Les mots agent, workflow, étape et confier relient une catégorie à une fonction typée puis transmettent le résultat à la suite du programme.",
      ],
      [
        "Sécurité",
        "Le pilote permet de refuser une demande, de retirer un accord et de reprendre avec la révision d’origine. Une seule réponse protégée peut être enregistrée par identifiant.",
      ],
      [
        "IA intégrée",
        "Les nouvelles instructions séparer et écarter demandent une relecture lorsqu’un message mélange deux sujets ou contient une expression signalée. Les résultats sont consultables pour 78 messages fictifs.",
      ],
      [
        "Performances",
        "Un index pour les identifiants de série et la réutilisation des listes numériques accélèrent certains lots. Quinze scénarios comparent les quatre programmes.",
      ],
      [
        "Formation",
        "Quatre nouvelles leçons et une simulation de validation. Trois cas abordent les réclamations, les cartons et le passage entre agents.",
      ],
    ],
  },
  {
    id: "0.6.0",
    titre: "Classer un message et expliquer le choix",
    url: "/ia#essai-ia",
    action: "Essayer le modèle local",
    details: [
      [
        "IA native",
        "Le moteur apprend sur des phrases étiquetées. Une règle peut lire la catégorie et le score, demander une relecture ou proposer une équipe.",
      ],
      [
        "Automatisation",
        "Le jalon 0.5 est complété ici avec une API locale authentifiée, les entrées CSV et JSON Lines, un dépôt par événement et un relais HTTP avec reprise explicite.",
      ],
      [
        "Sécurité",
        "Une application Go peut exiger deux validations distinctes. Le retrait d’un droit, une nouvelle révision ou l’expiration bloquent l’utilisation.",
      ],
      [
        "Langage et performances",
        "Deux fonctions de calendrier, des lots plus compacts et des traces plus rapides. Douze scénarios permettent de comparer les temps avec Go, JavaScript et Python.",
      ],
      [
        "Formation",
        "Quatre leçons supplémentaires et un projet en deux fichiers relient une formule, une permission et huit contrôles indépendants.",
      ],
    ],
  },
  {
    id: "0.5.0",
    titre: "Un accord pour un seul dossier",
    url: "/securite#accord",
    action: "Modifier un export après accord",
    details: [
      [
        "Autorisations",
        "Une application Go peut approuver une proposition pour une personne, une règle et une révision précises. L’accord expire, peut être révoqué et ne sert qu’une fois.",
      ],
      [
        "Langage",
        "Le type date reconnaît les jours du calendrier. Une équipe peut maintenant écrire un test qui attend le code exact d’un refus métier.",
      ],
      [
        "Performances",
        "Le moteur raccourcit le traitement des conditions simples et regroupe les allocations. Un lot de données scalaires peut être préparé pour comparer plusieurs politiques.",
      ],
      [
        "Cas et formation",
        "Trois nouveaux cas portent sur les contrats, les exports et les contrôles de fabrication. Trois leçons complètent le parcours.",
      ],
    ],
  },
  {
    id: "0.4.0",
    titre: "Expliquer chaque décision",
    url: "/atelier?cas=diffusion",
    action: "Essayer les capacités",
    details: [
      [
        "Langage",
        "Une structure nommée décrit les champs d’un dossier. Une précondition peut arrêter le lot avec un code métier. Un calcul inexact peut suivre un repli explicite.",
      ],
      [
        "Sécurité",
        "Une proposition protégée par une capacité revient à « vérifier » tant que l’hôte ne l’accorde pas. Le moteur ne donne aucun accès au réseau ou au disque.",
      ],
      [
        "Traçabilité",
        "L’atelier explique le premier dossier et garde huit traces par onglet. La commande peut enregistrer un journal local sur demande.",
      ],
      [
        "Mesures et formation",
        "Trois cas s’ajoutent aux deux comparatifs de support. Chaque avis est vérifié. Le parcours guidé propose des exercices exécutés dans le navigateur.",
      ],
    ],
  },
  {
    id: "0.3.0",
    titre: "Partager un calcul entre équipes",
    url: "/cas/reparation",
    action: "Revoir le devis",
    details: [
      [
        "Fonctions et modules",
        "Les fonctions typées sont réutilisables dans plusieurs règles. Les fichiers importés sont fournis explicitement.",
      ],
      [
        "Calculs et listes",
        "Les calculs contrôlent les dépassements et la précision. Les listes se filtrent, se transforment et s’additionnent.",
      ],
    ],
  },
  {
    id: "0.2.0",
    titre: "Comparer les données d’un dossier",
    url: "/cas/reservation",
    action: "Revoir la réservation",
    details: [
      [
        "Expressions",
        "Références entre champs, intervalles inclusifs, listes de constantes et décimaux au millionième.",
      ],
      [
        "Lots",
        "Lecture partagée des colonnes compatibles et export de tous les changements en JSON Lines.",
      ],
    ],
  },
  {
    id: "0.1.0",
    titre: "Tester une première règle",
    url: "/cas/support",
    action: "Revoir le support",
    details: [
      [
        "Première version",
        "Règles en français, évaluations typées, exemples intégrés et comparaison de deux politiques sur un fichier CSV.",
      ],
      [
        "Distribution",
        "Une commande locale et un atelier WebAssembly partagent le même moteur de décision.",
      ],
    ],
  },
];
if (historique[0].id !== version)
  throw Error("Le journal des versions doit inclure la version du moteur.");
