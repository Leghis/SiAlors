// Les exemples partent d'un programme que l'on peut modifier. La seconde
// entrée permet d'observer une autre exécution de la même solution.
function exercice(
  titre,
  notion,
  consigne,
  solution,
  changement,
  sortie,
  indice,
  preuve,
  variante,
  plus = {},
) {
  const [bon, depart] = changement;
  const source = solution.replace(bon, depart);
  if (source === solution || !solution.includes(variante[0]))
    throw Error("Exercice incomplet · " + titre);
  return {
    titre,
    notion,
    consigne,
    solution,
    source,
    sortie,
    indice,
    preuve,
    variante,
    ...plus,
  };
}

// Les acquis des dix-huit étapes historiques gardent leurs identifiants.
export const approfondir = [
  exercice(
    "Découper une phrase",
    "Un module rassemble des fonctions. La ligne 1 importe textes. Le point entre le module et la fonction permet de choisir une opération. decouper sépare le texte à chaque occurrence du séparateur.",
    "Affichez la deuxième couleur, vert, en utilisant le séparateur du texte.",
    `utiliser textes
programme lumiere
  soit couleurs = textes.decouper("bleu/vert/rouge", "/")
  afficher couleurs[1]
fin`,
    ['"/")', '",")'],
    "vert",
    "L’index 1 désigne la deuxième case. Découpez d’abord sur la barre oblique.",
    "La ligne 3 produit trois mots. La ligne 4 choisit celui du milieu. Avec une virgule, la liste ne contient qu’une case.",
    ["bleu/vert/rouge", "matin/midi/soir", "midi"],
  ),
  exercice(
    "Compter sans doublon",
    "Un ensemble ne conserve chaque valeur qu’une fois. Contrairement à une liste, il sert à représenter une appartenance sans s’appuyer sur une position.",
    "Ajoutez à l’ensemble le nom lu par la boucle et affichez le nombre de stations distinctes.",
    `programme stations
  variable noms = ensemble(texte)
  pour chaque lieu dans ["Est", "Sud", "Est"]
    ajouter lieu à noms
  fin
  afficher taille(noms)
fin`,
    ["ajouter lieu", 'ajouter "Est"'],
    "2",
    "La variable lieu contient le nom de la station en cours.",
    "L’ajout de Est à la ligne 4 n’a aucun effet au troisième passage. Deux noms différents subsistent.",
    ['"Sud", "Est"', '"Sud", "Nord"', "3"],
  ),
  exercice(
    "Construire un index",
    "Le dictionnaire associe une clé à une valeur. chercher renvoie une option. ou_sinon fournit une valeur de départ si la clé n’existe pas.",
    "Comptez le nombre de fois où la note do apparaît. Lisez l’ancien compteur avant de l’augmenter.",
    `programme notes
  variable compte = dictionnaire(texte, entier)
  pour chaque note dans ["do", "mi", "do", "sol"]
    soit actuel = ou_sinon(chercher(compte, note), 0)
    compte[note] devient actuel + 1
  fin
  afficher compte["do"]
fin`,
    ["actuel + 1", "1"],
    "2",
    "À la ligne 5, ajoutez 1 à actuel.",
    "La première occurrence crée le compteur à 1. La suivante réutilise ce compteur au lieu de repartir de zéro.",
    ['"sol"', '"do"', "3"],
  ),
  exercice(
    "Encoder et retrouver du texte",
    "Les caractères et les octets ne se comptent pas de la même façon. encoder produit les octets UTF-8. decoder reconstruit le texte quand les octets sont valides.",
    "Transformez le texte en majuscules avant de l’encoder. Conservez l’accent.",
    `utiliser textes
programme message
  soit nom = "été"
  soit donnees = textes.encoder(textes.majuscules(nom))
  afficher textes.decoder(donnees)
fin`,
    ["textes.majuscules(nom)", "nom"],
    "ÉTÉ",
    "Le résultat de textes.majuscules peut devenir l’argument de textes.encoder.",
    "La ligne 4 transforme les caractères avant la conversion en octets. La ligne 5 restitue les mêmes lettres accentuées.",
    ['"été"', '"forêt"', "FORÊT"],
  ),
  exercice(
    "Compresser un message",
    "La compression transforme un texte en octets. La décompression doit permettre de retrouver le texte initial. Sur une petite phrase, le résultat compressé peut prendre plus de place.",
    "Remplacez l’affichage de la taille par le texte reconstruit.",
    `utiliser compression
programme archive
  soit phrase = "nord nord sud"
  soit bloc = compression.compresser(phrase)
  afficher compression.decompresser(bloc)
fin`,
    ["compression.decompresser(bloc)", "taille(bloc)"],
    "nord nord sud",
    "Passez le bloc d’octets à compression.decompresser.",
    "La ligne 5 effectue l’opération inverse de la ligne 4. Aucun fichier n’est écrit.",
    ["nord nord sud", "étoile étoile", "étoile étoile"],
  ),
  exercice(
    "Distinguer deux unités",
    "Avec type, deux quantités peuvent partager la même représentation sans être interchangeables. La fonction attend des mètres. Pour calculer, elle lit le champ valeur.",
    "Corrigez le type de la distance pour calculer 350 cm sans modifier la fonction.",
    `type Metres = entier
type Secondes = entier

fonction centimetres(d : Metres) : entier
  retourner d.valeur * 100
fin

programme piste
  afficher centimetres(Metres(3)) + 50
fin`,
    ["Metres(3)", "Secondes(3)"],
    "350",
    "Relisez la signature ligne 4. Le nom du type précède les parenthèses.",
    "La ligne 9 donne trois mètres à la fonction, puis ajoute cinquante centimètres. La confusion avec une durée est détectée avant l’exécution.",
    ["Metres(3)", "Metres(7)", "750"],
  ),
  exercice(
    "Lire une valeur facultative",
    "Une option distingue une valeur présente d’une valeur absente. Un zéro peut être une vraie mesure. ou_sinon ne choisit le remplacement que si la valeur est absente.",
    "Indiquez qu’une sonde a vraiment mesuré zéro, sans toucher à la valeur de remplacement.",
    `programme sonde
  soit mesure = présent(0)
  afficher ou_sinon(mesure, -1)
fin`,
    ["présent(0)", "option(entier)"],
    "0",
    "Utilisez présent autour du nombre.",
    "La ligne 2 contient une mesure valide. La ligne 3 lit donc 0. En l’absence de mesure elle aurait affiché −1.",
    ["présent(0)", "option(entier)", "-1"],
  ),
  exercice(
    "Traiter toutes les variantes",
    "Une variante donne un nom à chaque forme possible. Ici un signal peut contenir une mesure ou être coupé. selon oblige à traiter les deux cas.",
    "Dans le cas Mesure, renvoyez la valeur portée par le signal.",
    `variante Signal = Mesure(entier) ou Coupe

fonction lire(s : Signal) : entier
  selon s
    cas Mesure(n) alors
      retourner n
    cas Coupe() alors
      retourner -1
  fin
fin

programme radio
  afficher lire(Mesure(8))
fin`,
    ["retourner n", "retourner 0"],
    "8",
    "Le nom entre parenthèses à la ligne 5 n’existe que dans cette branche.",
    "La ligne 6 renvoie 8. Avec Coupe, le même calcul rejoint la ligne 8. Supprimez un cas pour voir le diagnostic du compilateur.",
    ["lire(Mesure(8))", "lire(Coupe())", "-1"],
  ),
  exercice(
    "Additionner des décimaux",
    "Le type décimal conserve jusqu’à six chiffres après le point. Il convient quand une différence d’un millionième doit rester observable. Un dépassement de précision est signalé.",
    "Ajoutez un millionième à 0,999999 et affichez si la somme vaut exactement 1.",
    `programme laboratoire
  soit mesure = 0.999999
  soit correction = 0.000001
  afficher mesure + correction = 1.00
fin`,
    ["0.000001", "0.000002"],
    "vrai",
    "Six chiffres suivent le point. Seul le dernier vaut 1.",
    "La ligne 4 compare les valeurs sans arrondir le résultat. L’opérateur = vérifie l’égalité.",
    ["0.999999", "0.999998", "faux"],
  ),
  exercice(
    "Traverser un 29 février",
    "Un jour civil n’a ni heure ni fuseau. lireDate vérifie le calendrier et renvoie une option. Si la date existe, ajouterJours permet de se déplacer dans ce calendrier.",
    "À partir du 28 février 2028, affichez le premier jour de mars.",
    `utiliser temps
programme calendrier
  soit debut = temps.lireDate("2028-02-28")
  si valide(debut) alors
    afficher temps.ajouterJours(valeur(debut), 2)
  sinon
    afficher "Date inconnue"
  fin
fin`,
    ["valeur(debut), 2", "valeur(debut), 1"],
    "2028-03-01",
    "2028 est bissextile. Comptez aussi le 29 février.",
    "La ligne 4 empêche de lire une option vide. La ligne 5 ajoute deux jours en tenant compte du mois et de l’année.",
    ["2028-02-28", "2100-02-29", "Date inconnue"],
  ),
  exercice(
    "Convertir une durée",
    "Une durée compte un nombre entier de secondes. Le module temps accepte s, min, h et j avec un nombre positif ou nul. Le calcul ne lit pas l’horloge.",
    "Convertissez un enregistrement de trois minutes en secondes.",
    `utiliser temps
programme audio
  soit duree = temps.lireDuree("3 min")
  si valide(duree) alors
    afficher temps.secondes(valeur(duree))
  sinon
    afficher "Durée invalide"
  fin
fin`,
    ["3 min", "3 s"],
    "180",
    "L’unité se trouve dans la chaîne passée à lireDuree.",
    "Une minute compte soixante secondes. La ligne 5 donne un entier exploitable dans un autre calcul.",
    ["3 min", "-1 s", "Durée invalide"],
  ),
  exercice(
    "Écrire une fonction générique",
    "La lettre T entre crochets représente un type à déterminer lors de l’appel. Les deux paramètres utilisent le même T. Le résultat garde ce type.",
    "Renvoyez le second argument. Vérifiez la fonction sur un nombre et un texte.",
    `fonction second[T](a : T, b : T) : T
  retourner b
fin
programme choix
  afficher second(7, 9)
  afficher second("matin", "soir")
fin`,
    ["retourner b", "retourner a"],
    "9\nsoir",
    "Les arguments sont appelés a et b, quel que soit leur type.",
    "La ligne 2 convient à deux appels différents. Mélanger un entier et un texte dans un seul appel empêcherait de choisir T.",
    ['"soir"', '"midi"', "9\nmidi"],
  ),

  exercice(
    "Passer une fonction en argument",
    "Une fonction peut servir de paramètre à une autre. Le module series fournit filtrer. Il parcourt une liste et ne conserve que les valeurs pour lesquelles le test renvoie vrai.",
    "Conservez les nombres pairs et affichez leur somme.",
    `utiliser series
fonction garder(n : entier) : booléen
  retourner n % 2 = 0
fin

programme filtrage
  soit nombres = [2, 3, 6, 9]
  afficher somme(series.filtrer(nombres, garder))
fin`,
    ["% 2 = 0", "% 2 = 1"],
    "8",
    "Le reste de la division par deux vaut zéro pour un nombre pair.",
    "La ligne 8 passe la fonction elle-même à filtrer. Les nombres 2 et 6 sont retenus, leur somme donne 8.",
    ["[2, 3, 6, 9]", "[3, 5, 8, 10]", "18"],
  ),
  exercice(
    "Placer des points sur un cercle",
    "Dans intervalle(0, 5), la première borne est incluse et la dernière exclue. Le reste de la division ramène toute position entre 0 et 4.",
    "Multipliez chaque numéro par trois avant de le ramener sur le cercle de cinq points.",
    `programme cercle
  soit facteur = 3
  pour chaque point dans intervalle(0, 5)
    afficher (point * facteur) % 5
  fin
fin`,
    ["facteur = 3", "facteur = 1"],
    "0\n3\n1\n4\n2",
    "Gardez le nombre de points fixe. Modifiez la valeur du facteur.",
    "Pour le point 2, la ligne 4 donne 6 % 5, donc 1. La rosace de l’accueil applique ce principe à 160 points.",
    ["facteur = 3", "facteur = 2", "0\n2\n4\n1\n3"],
    { lien: "/?programme=rosace#comprendre", action: "Tracer la rosace" },
  ),
  exercice(
    "Répartir un calcul",
    "taches.appliquer distribue un même calcul sur les éléments d’une liste. Son dernier argument borne le nombre de tâches simultanées. La liste des résultats garde l’ordre de départ.",
    "Élevez chaque mesure au carré, puis additionnez les résultats. Gardez la limite de deux tâches.",
    `utiliser taches
fonction carre(n : entier) : entier = n * n

programme spectre
  soit mesures = [1, 2, 3, 4]
  soit energies = taches.appliquer(mesures, carre, 2)
  afficher somme(energies)
fin`,
    ["= n * n", "= n + n"],
    "30",
    "La ligne 2 définit le calcul pour une seule valeur.",
    "La ligne 6 donne 1, 4, 9 et 16. Le navigateur partage ce travail sur la même machine. Un calcul court ne devient pas nécessairement plus rapide.",
    ["[1, 2, 3, 4]", "[2, 4, 6, 8]", "120"],
  ),
  exercice(
    "Calculer une prévision locale",
    "ia.Serie donne un nom à des observations rangées de la plus ancienne à la plus récente. Une période a toujours la même durée. L’horizon indique la taille du bloc à prévoir. Le résultat est le total de ce bloc.",
    "Estimez le nombre de vélos loués le jour suivant, à une seule période de distance.",
    `utiliser ia
programme station
  soit jours = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25]
  soit serie = ia.Serie("velos", jours)
  soit estimation = ia.prevoir(serie, 1)
  afficher estimation.valeur
fin`,
    ["serie, 1", "serie, 2"],
    "27",
    "Le deuxième argument de prevoir correspond à l’horizon.",
    "Les valeurs progressent ici de deux unités par jour. L’estimation à un jour donne 27. Avec un horizon de 2, la série est regroupée par paires et le total prévu vaut 48. Ce nombre ne désigne pas les locations du seul surlendemain.",
    ["serie, 1", "serie, 2", "48"],
    { lien: "/?programme=velos#comprendre", action: "Afficher la série" },
  ),
  exercice(
    "Repérer un changement de niveau",
    "Un détecteur d’anomalies compare une mesure à un historique. ia.anomalie reçoit une série, la nouvelle valeur et un réglage de sensibilité. Il renvoie notamment le booléen anormale.",
    "Testez un relevé de 60 sur la série habituelle. La mesure à tester doit rester séparée du passé.",
    `utiliser ia
programme capteur
  soit jours = [18, 20, 19, 20, 21, 20, 22, 19]
  soit passe = ia.Serie("nord", jours)
  soit alerte = ia.anomalie(passe, 60, 2)
  afficher alerte.anormale
fin`,
    ["passe, 60", "passe, 20"],
    "vrai",
    "Changez le deuxième argument de la ligne 5.",
    "La valeur 60 est éloignée des observations précédentes. Une alerte indique un écart à examiner. Elle ne dit rien de sa cause.",
    ["passe, 60", "passe, 20", "faux"],
  ),
  exercice(
    "Classer un texte sur sa machine",
    "Chaque exemple associe une classe à une phrase. apprendre construit un petit classifieur en mémoire. classer lit ensuite un texte avec un seuil. Utilisez des exemples variés pour évaluer les erreurs sur des phrases nouvelles.",
    "Faites classer la phrase « observer les étoiles ». Vérifiez la classe affichée.",
    `utiliser ia
programme club
  soit a = ia.Exemple("ciel", "observer les étoiles")
  soit b = ia.Exemple("ciel", "observer la lune")
  soit c = ia.Exemple("mer", "observer les vagues")
  soit d = ia.Exemple("mer", "suivre la marée")
  soit modele = ia.apprendre([a, b, c, d], "club")
  soit avis = ia.classer(modele, "observer les étoiles", 60)
  afficher avis.classe
fin`,
    ['modele, "observer les étoiles"', 'modele, "suivre la marée"'],
    "ciel",
    "Les quatre étiquettes des lignes 3 à 6 restent fixes. Modifiez le texte à classer ligne 8.",
    "Le modèle retrouve ici une phrase connue. Ce test de fonctionnement ne mesure pas sa précision sur des textes inconnus. Essayez ensuite une formulation différente et regardez aussi avis.score.",
    ['modele, "observer les étoiles"', 'modele, "observer les vagues"', "mer"],
    { lien: "/formation?aide=ia", action: "Explorer le classement" },
  ),
  exercice(
    "Compiler un test de régression",
    "Un test documente un résultat attendu. Il permet de changer une fonction et de vérifier qu’elle fonctionne encore aux limites prévues. Chaque instruction vérifier doit produire un booléen vrai.",
    "Corrigez la conversion des minutes en secondes. Conservez les deux tests.",
    `fonction secondes(minutes : entier) : entier
  retourner minutes * 60
fin
programme cinema
  afficher secondes(2)
fin
test "Une minute"
  vérifier secondes(1) = 60
fin
test "Aucune minute"
  vérifier secondes(0) = 0
fin`,
    ["minutes * 60", "minutes * 30"],
    "120",
    "Contrôlez le facteur de conversion de la ligne 2. Ne changez pas les valeurs attendues dans les tests.",
    "Le moteur exécute les deux tests et affiche la durée de deux minutes. Le même fichier permet de rejouer ces contrôles.",
    ["afficher secondes(2)", "afficher secondes(5)", "300"],
    { tests: 2 },
  ),

  exercice(
    "Déclarer la lecture d’un fichier",
    "Un programme précise le fichier qu’il veut lire. Le vérificateur compare les accès écrits dans le code aux droits déclarés. Le navigateur peut faire ce contrôle sans ouvrir votre disque.",
    "La lecture porte sur mesures.txt. Corrigez la déclaration de droit, puis vérifiez le programme.",
    `utiliser fichiers
programme sismographe
  requiert lecture "mesures.txt"
  soit lignes = fichiers.lignes("mesures.txt")
  afficher taille(lignes)
fin`,
    ['lecture "mesures.txt"', 'lecture "autre.txt"'],
    "lecture:mesures.txt",
    "Le nom entre guillemets des lignes 3 et 4 doit être identique.",
    "Le terminal peut maintenant demander ce seul accès avec --lire mesures.txt. Le navigateur a vérifié la déclaration sans lire le fichier.",
    ["mesures.txt", "serie.txt", "lecture:serie.txt"],
    {
      verifier: true,
      lien: "/formation?aide=securite",
      action: "Comprendre les permissions",
    },
  ),
  exercice(
    "Préparer un client TCP",
    "Un client initie la connexion avec un serveur. Le protocole tcp transporte un flux ordonné. Le droit connexion précise l’adresse exacte. 127.0.0.1 désigne la machine locale.",
    "Déclarez le même port que celui de la ligne 5, puis vérifiez le droit demandé.",
    `utiliser réseau
programme client
  requiert connexion "tcp://127.0.0.1:9081"
  soit mesures = ["nord", "sud"]
  soit recus = réseau.lot("tcp://127.0.0.1:9081", "lot", mesures, 2)
  afficher taille(recus)
fin`,
    ['connexion "tcp://127.0.0.1:9081"', 'connexion "tcp://127.0.0.1:9082"'],
    "connexion:tcp://127.0.0.1:9081",
    "Une adresse autorisée pour un port ne donne aucun droit sur un autre.",
    "La vérification associe la destination à la permission. Pour exécuter le lot sur la machine, le serveur de messagerie doit être lancé et le client autorisé.",
    ["9081", "9092", "connexion:tcp://127.0.0.1:9092"],
    {
      verifier: true,
      lien: "/formation?aide=technique#reseau-langage",
      action: "Du client au serveur",
    },
  ),
  exercice(
    "Distinguer un flux et un datagramme",
    "Le serveur attend une connexion TCP pour recevoir du texte. En UDP, il traite un message d’octets indépendant. Le protocole impose ici la signature de la fonction appelée.",
    "Le serveur TCP doit écouter sur 9082 et le serveur UDP sur 9083. Corrigez le second port.",
    `fonction echo(message : texte) : texte = message
fonction renvoi(d : octets) : octets = d
service onde
  écouter tcp "127.0.0.1:9082" appeler echo
  écouter udp "127.0.0.1:9083" appeler renvoi
fin`,
    ["9083", "9085"],
    "écoute:tcp://127.0.0.1:9082\nécoute:udp://127.0.0.1:9083",
    "La ligne 5 déclare l’entrée UDP. Conservez le nom de la fonction renvoi.",
    "Les deux adresses figurent dans les droits. Le vérificateur contrôle aussi que la fonction de chaque port reçoit le bon type de donnée. Aucun port n’est ouvert ici.",
    [
      "9082",
      "9182",
      "écoute:tcp://127.0.0.1:9182\nécoute:udp://127.0.0.1:9083",
    ],
    { verifier: true },
  ),
  exercice(
    "Vérifier une API HTTP",
    "Une route associe une méthode et une adresse à une action. GET permet de lire une information. Dans ce projet local, l’action publique renvoie un texte et le service déclare sa base SQLite.",
    "Faites écouter le service sur le port 9080. Vérifiez que le fichier radio.db figure toujours dans les permissions.",
    `action lire() : texte requiert public
  route GET "/signal"
  retourner "Station en service"
fin

service radio
  écouter http "127.0.0.1:9080"
  base sqlite "radio.db"
fin`,
    ["9080", "9081"],
    "base:radio.db\nécoute:http://127.0.0.1:9080",
    "Le chemin /signal est celui de la requête. Le port, lui, se trouve à la ligne 7.",
    "Sur le serveur démarré au terminal, GET /signal demande le texte de la ligne 3. Ici vous avez seulement vérifié le service et ses deux permissions.",
    ["radio.db", "onde.db", "base:onde.db\nécoute:http://127.0.0.1:9080"],
    {
      verifier: true,
      lien: "/?programme=signal#comprendre",
      action: "Modifier le service",
    },
  ),
  exercice(
    "Organiser des données privées",
    "Une structure décrit chaque station. La table associe les lignes à leur titulaire. La clé distingue les stations d’un même compte. Une action protégée compte uniquement les lignes visibles.",
    "Rétablissez la clé code, de type texte, pour vérifier le service qui lit la table des stations.",
    `structure Station
  champ code : texte
  champ niveau : entier
fin
table stations de Station privée
  clé code
fin
action nombre() : entier requiert recherche
  route GET "/nombre"
  retourner stations.compter()
fin
service releves
  écouter http "127.0.0.1:9090"
  base sqlite "sondes.db"
fin`,
    ["clé code", "clé niveau"],
    "base:sondes.db\nécoute:http://127.0.0.1:9090",
    "La clé doit désigner un champ texte. Le niveau peut être identique pour plusieurs stations.",
    "La structure, la clé, la route et les droits sont vérifiés ensemble. La base et les comptes doivent être préparés sur la machine avant toute requête.",
    [
      "sondes.db",
      "science.db",
      "base:science.db\nécoute:http://127.0.0.1:9090",
    ],
    {
      verifier: true,
      lien: "/formation?projet=echeances#selection",
      action: "Simuler un filtre sur des lignes",
    },
  ),
  exercice(
    "Retrouver le reçu d’un dépôt",
    "Une station peut présenter deux fois la même clé après une coupure. L’accès est déjà contrôlé ici. Si la clé est connue, comparez le contenu avant de rendre le reçu existant.",
    "Pour une clé connue et un contenu identique, affichez « même reçu ». Un contenu différent doit produire « conflit ».",
    `fonction deposer(connue : booléen, identique : booléen) : texte
  si non connue alors
    retourner "nouveau dépôt"
  fin
  si identique alors
    retourner "même reçu"
  fin
  retourner "conflit"
fin

programme station
  afficher deposer(vrai, vrai)
fin`,
    ["si identique alors", "si non identique alors"],
    "même reçu",
    "La ligne 5 doit accepter un contenu identique. Retirez la négation.",
    "Ici la fonction décrit le choix. Dans le service réel, la clé est limitée au titulaire et à sa route. Le conflit correspond à une réponse HTTP 409.",
    ["deposer(vrai, vrai)", "deposer(vrai, faux)", "conflit"],
  ),
  exercice(
    "Fixer la fin d’une réservation",
    "Un hôte a le droit de terminer un travail pendant une durée appelée bail. Une autre machine peut le reprendre à l’échéance. Le numéro de génération augmente à chaque réservation.",
    "À 1 500 ms, affichez « expiré ». Avant la limite, le numéro de la réservation doit encore être celui du travail en cours.",
    `fonction etat(numero : entier, generation : entier, instant : entier) : texte
  si numero != generation alors
    retourner "ancienne réponse"
  fin
  si instant >= 1500 alors
    retourner "expiré"
  fin
  retourner "valide"
fin

programme calcul
  afficher etat(1, 1, 1500)
fin`,
    [">= 1500", "> 1500"],
    "expiré",
    "Incluez l’instant exact de l’échéance dans le cas expiré.",
    "Une ancienne réponse reste invalide même si le bail suivant dure encore. Sur les hôtes privés, PostgreSQL fournit l’heure et arbitre les réservations.",
    ["etat(1, 1, 1500)", "etat(1, 2, 1510)", "ancienne réponse"],
  ),
  exercice(
    "Déclarer la livraison d’un bulletin",
    "Une file persistante garde les messages à traiter. Son destinataire HTTPS doit figurer dans les permissions. Le mot dédupliquer suppose que ce destinataire reconnaît la clé de livraison.",
    "Corrigez l’adresse pour terminer par /bulletins au pluriel. Vérifiez les trois permissions. Le port de la station reste 9443.",
    `fonction preparer(x : texte) : texte = x
file bulletins de texte
  conserver sur disque
  réessayer 3 fois
  livrer "https://10.0.2.56:9444/bulletins" dédupliquer
  à chaque avis appeler preparer(avis)
fin

action envoyer() : booléen requiert observation
  route POST "/releves" en transaction
  retourner bulletins.envoyer("S17")
fin

service station
  écouter https "127.0.0.1:9443"
  base postgres "BASE_PRIVEE"
fin`,
    ["/bulletins", "/bulletin"],
    "base:BASE_PRIVEE\nconnexion:https://10.0.2.56:9444/bulletins\nécoute:https://127.0.0.1:9443",
    "Modifiez uniquement le chemin entre les guillemets de la ligne 5.",
    "Le navigateur vérifie les droits sans ouvrir la base ni le réseau. Pour comprendre la perte d’une réponse, simulez la panne de la station.",
    ["9444", "9445", "base:BASE_PRIVEE\nconnexion:https://10.0.2.56:9445/bulletins\nécoute:https://127.0.0.1:9443"],
    { verifier:true, lien:"/formation?projet=relais",action:"Suivre un bulletin sur deux hôtes" },
  ),
  exercice(
    "Passer du temps à la distance",
    "Une simulation avance par petits pas de durée fixe. Ici, cinq pas font une seconde. La vitesse est exprimée en centimètres par pas. Ajouter une vitesse à chaque tour donne la nouvelle position.",
    "Le mobile avance de 140 cm par pas. Affichez sa position après une seconde. Attention à la dernière borne de l’intervalle.",
    `programme piste
  soit avance = 140
  variable position = 0
  pour chaque tour dans intervalle(0, 5)
    position devient position + avance
  fin
  afficher position
fin`,
    ["intervalle(0, 5)", "intervalle(0, 4)"],
    "700",
    "Avec 5 comme seconde borne, la boucle parcourt 0, 1, 2, 3 puis 4.",
    "Cinq déplacements de 140 cm donnent 700 cm, soit sept mètres. Dans la simulation complète, la vitesse change selon la situation.",
    ["avance = 140", "avance = 80", "400"],
  ),
  exercice(
    "Choisir une manœuvre",
    "Une fonction peut s’arrêter dès son premier retourner. Il faut alors examiner d’abord la situation prioritaire. Sur notre piste fictive, le feu rouge prime sur la disponibilité de la voie.",
    "La voie est libre mais le feu est rouge. Corrigez la première condition pour que le mobile attende. Gardez le test du passage au vert.",
    `fonction choix(rouge : booléen, libre : booléen) : texte
  si rouge alors
    retourner "attendre"
  fin
  si libre alors
    retourner "passer"
  fin
  retourner "patienter"
fin
programme piste
  afficher choix(vrai, vrai)
fin
test "Voie libre au vert"
  vérifier choix(faux, vrai) = "passer"
fin`,
    ["si rouge alors", "si non rouge alors"],
    "attendre",
    "Le paramètre rouge suffit à décider si la première branche doit être prise.",
    "Le premier retour évite d’interpréter une voie libre comme une autorisation. L’autre essai place un voisin sur cette voie, au vert.",
    ["afficher choix(vrai, vrai)", "afficher choix(faux, faux)", "patienter"],
    { tests: 1 },
  ),
  exercice(
    "Trouver une limite de passage",
    "Pour comparer deux positions sur un axe, on soustrait celle du véhicule suivi à celle du véhicule observé. La différence est positive quand le voisin est devant. Les distances sont celles d’un jeu de données fictif.",
    "Dans cet exercice, la voie n’est considérée libre que pour un écart strictement supérieur à 1 400 cm devant ou à 2 600 cm derrière. Corrigez la première comparaison.",
    `fonction libre(ecart : entier) : booléen
  retourner ecart > 1400 ou ecart < -2600
fin
programme piste
  afficher libre(10400 - 9000)
fin
test "Derrière"
  vérifier libre(-2601)
  vérifier non libre(-2600)
fin`,
    ["ecart > 1400", "ecart >= 1400"],
    "faux",
    "Le signe > exclut la borne. Le signe >= l’accepte.",
    "La différence vaut exactement 1 400. Une seule unité supplémentaire change la réponse. Ces seuils servent à apprendre les comparaisons.",
    ["10400 - 9000", "10401 - 9000", "vrai"],
    { tests: 1 },
  ),
  exercice(
    "Tracer un déplacement latéral",
    "La position latérale passe de 175 à −175 cm en seize pas. La courbe démarre et finit en douceur. Pour conserver des entiers, on effectue tout le produit avant d’utiliser quotient.",
    "Retrouvez le milieu entre les deux voies à mi-parcours. Le déplacement doit être nul au début et atteindre 350 cm au dernier pas.",
    `fonction cote(pas : entier) : entier
  vérifier pas >= 0 et pas <= 16
  soit parcours = 350 * pas * pas * (48 - 2 * pas)
  retourner 175 - quotient(parcours, 4096)
fin
programme piste
  afficher cote(8)
fin
test "Aux extrémités"
  vérifier cote(0) = 175
  vérifier cote(16) = -175
fin`,
    ["parcours, 4096", "parcours, 2048"],
    "0",
    "Au pas 16, le facteur 16 × 16 × (48 − 32) vaut 4 096. Divisez par ce facteur.",
    "Au huitième pas, la moitié du déplacement est faite. Le mobile passe entre les voies. Les deux tests vérifient les extrémités.",
    ["afficher cote(8)", "afficher cote(12)", "-120"],
    { tests: 1 },
  ),
  exercice(
    "Mesurer un arrêt",
    "Une mesure n’est utile qu’avec son unité. Comptez les instants où la vitesse vaut zéro. Chaque observation représente 200 millisecondes. Le produit donne la durée de l’arrêt.",
    "Trois observations consécutives indiquent une vitesse nulle. N’ajoutez au compteur que les vitesses nulles et affichez la durée totale en millisecondes.",
    `programme arret
  soit vitesses = [24, 12, 0, 0, 0, 8, 16]
  variable pauses = 0
  pour chaque vitesse dans vitesses
    si vitesse = 0 alors
      pauses devient pauses + 1
    fin
  fin
  afficher pauses * 200
fin`,
    ["si vitesse = 0", "si vitesse > 0"],
    "600",
    "Pour reconnaître un arrêt, comparez la vitesse à zéro avec le signe =.",
    "Les trois valeurs nulles forment un seul arrêt de 600 ms. Dans le trajet complet, choisissez Feu, faites avancer le curseur puis trouvez la ligne qui choisit la manœuvre.",
    ["0, 0, 0", "0, 0, 8", "400"],
    { lien:"/?programme=conduite#comprendre", action:"Suivre le trajet complet" },
  ),
  exercice(
    "Séparer le calcul de la lecture",
    "Une fonction pure reçoit tout ce qui lui est nécessaire dans ses paramètres. Pour tester un calcul sans lire un capteur, on lui fournit des valeurs fictives. L’acquisition des mesures reste à la charge de l’application.",
    "La fonction doit calculer une différence pour n’importe quelle première mesure. Remplacez la constante par le paramètre debut.",
    `fonction variation(debut : entier, dernier : entier) : entier
  retourner dernier - debut
fin
programme mesure
  afficher variation(18, 24)
fin
test "Baisse"
  vérifier variation(8, 3) = -5
fin`,
    ["dernier - debut", "dernier - 12"],
    "6",
    "La seconde mesure peut être inférieure à la première. Le test vérifie ce cas.",
    "La même fonction peut être testée puis intégrée à un service. Sa version autonome de calcul n’a besoin d’aucun droit sur le système.",
    ["variation(18, 24)", "variation(24, 18)", "-6"],
    { tests: 1 },
  ),
  exercice(
    "Préserver la précision",
    "La division de deux entiers doit tomber juste. Lorsque la valeur finale est fractionnaire et représentable au millionième, on peut choisir deux opérandes décimaux. Les deux modes d’exécution conservent cette règle.",
    "Trois quarts d’une heure de studio sont utilisés. Obtenez une fraction exacte de l’heure en remplaçant les deux entiers par des décimaux.",
    `programme studio
  afficher 3.0 / 4.0
fin`,
    ["3.0 / 4.0","3 / 4"],
    "0.750000",
    "Ajoutez .0 après chaque nombre. Le point est le séparateur des décimaux dans le code.",
    "0,75 est représentable exactement. Avec 1.0 / 3.0, le programme signale un calcul inexact. Aucun des deux modes ne choisit un arrondi.",
    ["3.0 / 4.0","1.0 / 8.0","0.125000"],
  ),
  exercice(
    "Borner le travail",
    "Chaque passage dans une boucle consomme une partie du budget d’opérations. Deux intervalles imbriqués multiplient le nombre de passages. Le compteur ci-dessous mesure les cases visitées. Une case peut exiger plusieurs opérations du moteur.",
    "La grille a 8 colonnes et 6 lignes. Parcourez toutes les cases, sans ajouter une ligne de trop.",
    `programme mosaique
  soit colonnes = 8
  soit lignes = 6
  variable cases = 0
  pour chaque y dans intervalle(0, lignes)
    pour chaque x dans intervalle(0, colonnes)
      cases devient cases + 1
    fin
  fin
  afficher cases
fin`,
    ["intervalle(0, lignes)", "intervalle(0, lignes + 1)"],
    "48",
    "L’intervalle de 0 à lignes exclut la borne lignes.",
    "Le bloc intérieur s’exécute 48 fois. Au terminal, siac --json executer mosaique.sialors donne le coût complet, avec les deux boucles et l’affichage.",
    ["colonnes = 8", "colonnes = 10", "60"],
  ),
  exercice(
    "Livrer un calcul testé",
    "Une même source peut devenir une application SIA2 ou un programme natif de calcul. Dans le second cas, SiAlors contrôle les opérations utilisées, lance les tests et produit un source C. Le compilateur C de l’ordinateur termine la construction.",
    "Un rang contient huit places. Prévoyez un rang supplémentaire si des personnes restent debout. Conservez les tests, essayez une autre entrée puis exportez le calcul.",
    `fonction rangs(nombre : entier) : entier
  vérifier nombre >= 0 et nombre <= 8000
  retourner quotient(nombre + 7, 8)
fin
programme salle
  afficher rangs(17)
fin
test "Rang plein"
  vérifier rangs(16) = 2
fin
test "Une place en plus"
  vérifier rangs(9) = 2
fin`,
    ["nombre + 7","nombre + 6"],
    "3",
    "Avec 17 personnes, on veut trois rangs. Le premier nombre dont le quotient par 8 vaut 3 est 24.",
    "Le navigateur a exécuté le programme avec WebAssembly. Vous pouvez télécharger les sources et construire le même calcul sur votre poste. Les services et leurs pilotes continuent d’utiliser SIA2.",
    ["rangs(17)","rangs(16)","2"],
    { tests: 2 },
  ),
];

export function autreVersion(fiche, source) {
  if (!fiche.variante) return null;
  const [a, b, resultat] = fiche.variante;
  return [source.replaceAll(a, b), resultat];
}
