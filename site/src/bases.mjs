import { approfondir } from "./pratiquer.mjs";
// Les numéros restent stables. Les quatre ateliers sans amorce demandent
// de construire un programme complet, puis de le faire varier.
const exemple = (
  titre,
  notion,
  consigne,
  source,
  avant,
  apres,
  sortie,
  indice,
  preuve,
) => ({
  titre,
  notion,
  consigne,
  source,
  solution: source.replace(avant, apres),
  sortie,
  indice,
  preuve,
});
const projet = (
  titre,
  notion,
  consigne,
  solution,
  sortie,
  indice,
  preuve,
  controle,
) => ({
  titre,
  notion,
  consigne,
  source: "",
  solution,
  sortie,
  indice,
  preuve,
  controle,
});
// Les identifiants des exercices restent fixes même si on déplace une frontière.
// [dernière activité, titre, niveau, objectif, prérequis conseillé]
export const parcoursProgrammes = [
  [5,"Les premières lignes","Découverte","Afficher un message, donner un nom à une valeur, la modifier et choisir entre deux réponses."],
  [10,"Boucles et conditions","Découverte","Parcourir plusieurs valeurs et repérer la dernière exécution d’une boucle.", "etape-4"],
  [14,"Fonctions et tests","Découverte","Recevoir un entier, effectuer un calcul exact et vérifier les cas limites avec un test.", "etape-8"],
  [18,"Fiches et données JSON","Pratique","Lire une fiche, repérer une valeur manquante et vérifier la forme d’un message.", "etape-11"],
  [23,"Textes et collections","Pratique","Décomposer un texte, compter les occurrences et vérifier un aller-retour de compression.", "etape-15"],
  [29,"Types et précision","Pratique","Distinguer une unité, une absence, une mesure exacte et une date civile.", "etape-16"],
  [33,"Calcul et parallélisme","Pratique","Réutiliser une fonction avec plusieurs types et répartir un calcul indépendant.", "etape-12"],
  [37,"IA locale et évaluation","Pratique","Séparer une observation de l’historique, interpréter une prévision et tester une régression.", "etape-16"],
  [42,"Fichiers, API et données","Avancé","Déclarer les accès d’un programme avant de connecter une application à des données.", "etape-17"],
  [45,"Reprise d’un service","Avancé","Distinguer un dépôt, son reçu et la confirmation de livraison du message.", "etape-41"],
  [50,"Simuler un trajet","Projet","Passer d’un pas de temps à une trajectoire et vérifier les décisions sur une route fictive.", "etape-13"],
  [54,"Compiler et distribuer","Projet","Isoler le calcul, mesurer son coût et préparer une application utilisable sur un autre poste.", "etape-37"],
];
export const parcoursRegles = [
  [5,"Conditions et calculs","Découverte","Relier les informations d’un dossier à la décision attendue."],
  [11,"Fonctions et refus","Pratique","Réutiliser une règle, distinguer un refus d’une erreur et vérifier ses exemples.", "lecon-4"],
  [14,"Droits et échéances","Pratique","Protéger un export et traiter les limites d’un calendrier.", "lecon-9"],
  [20,"IA, agents et étapes","Avancé","Combiner un classement et plusieurs étapes sans accorder automatiquement le droit d’agir.", "lecon-11"],
  [24,"Relecture des modèles","Avancé","Repérer une exclusion, une contradiction ou un seuil qui laisse passer trop d’erreurs.", "lecon-16"],
];
export const finsChapitres = parcoursProgrammes.map(x=>x[0]);
export const chapitresRegles = parcoursRegles.map(x=>x[1]);
export const chapitres = parcoursProgrammes.map(x=>x[1]);
export const bases = [
  exemple(
    "Afficher un message",
    "Un programme est une suite de consignes. Ici, la première ligne lui donne un nom, la deuxième affiche un message et la dernière marque la fin.",
    "Cliquez sur « Exécuter ». Puis écrivez Bonjour Léa entre les guillemets de la ligne 2 et relancez le programme.",
    `programme accueil
  afficher "Bonjour"
fin`,
    "Bonjour",
    "Bonjour Léa",
    "Bonjour Léa",
    "Les guillemets indiquent où le texte commence et où il se termine.",
    "Les guillemets délimitent le texte. Seuls les caractères entre eux apparaissent à l’écran.",
  ),
  exemple(
    "Donner un nom à un nombre",
    "Le mot « soit » donne un nom à une valeur qui reste fixe. Un robot avance de 4 mètres à chaque pas. Le signe * multiplie la longueur d’un pas par le nombre de pas.",
    "Calculez la distance après trois pas en changeant uniquement le nombre de pas.",
    `programme robot
  soit longueur = 4
  soit pas = 1
  afficher longueur * pas
fin`,
    "pas = 1",
    "pas = 3",
    "12",
    "La longueur d’un pas reste la même. Changez le 1.",
    "La ligne 4 multiplie 4 mètres par 3. Pour simuler un pas plus court, changez la longueur à la ligne 2.",
  ),
  exemple(
    "Modifier une quantité",
    "Une variable est une valeur qui peut changer. L’ordinateur calcule ce qui est écrit à droite de « devient », puis range le résultat dans la variable à gauche.",
    "Le réservoir contient 10 litres. Le robot utilise 2 litres. Affichez le volume restant.",
    `programme reservoir
  variable litres = 10
  litres devient litres + 2
  afficher litres
fin`,
    "+ 2",
    "- 2",
    "8",
    "Le robot consomme du liquide. Il faut soustraire.",
    "La ligne 3 lit 10, retire 2 et range 8 sous le même nom.",
  ),
  exemple(
    "Prendre une décision",
    "Une condition est une question qui a pour réponse vrai ou faux. Si elle est vraie, le premier bloc est exécuté. Sinon, on passe au second.",
    "Il faut accepter la réservation même quand la demande remplit exactement la salle.",
    `programme salle
  soit places = 3
  soit demande = 3
  si demande < places alors
    afficher "Entrée"
  sinon
    afficher "Complet"
  fin
fin`,
    "< places",
    "<= places",
    "Entrée",
    "Le signe <= signifie « plus petit ou égal ».",
    "Avec 3 places pour 3 personnes, la réponse est vraie. Le premier « fin » termine le choix et le second termine le programme.",
  ),
  projet(
    "Assembler des images",
    "Page blanche. Utilisez ce que vous venez d’apprendre pour faire un calcul sans modèle.",
    "Une petite animation montre 6 images par seconde. Donnez la valeur 4 au nom « secondes ». Affichez le nombre d’images à préparer. Nous essaierons aussi avec 2 secondes.",
    `programme animation
  soit secondes = 4
  afficher secondes * 6
fin`,
    "24",
    "Commencez par « programme animation ». Ajoutez « soit secondes = 4 ». Utilisez « afficher » et le signe * pour le calcul. Terminez par « fin ».",
    "Le calcul fonctionne pour 4 secondes et pour 2 secondes. Afficher directement 24 ne suffit pas.",
    ["secondes", 4, 2, "12"],
  ),
  exemple(
    "Lire une liste",
    "Une liste garde plusieurs valeurs dans l’ordre. Les crochets entourent les valeurs. Dans un programme, la première position porte le numéro 0.",
    "Il est tombé 2, puis 5, puis 7 millimètres de pluie. Affichez la mesure du deuxième jour.",
    `programme meteo
  soit mesures = [2, 5, 7]
  afficher mesures[0]
fin`,
    "mesures[0]",
    "mesures[1]",
    "5",
    "Comptez les positions à partir de zéro.",
    "La position 0 donne 2. La position 1 donne 5. La position 2 donne 7.",
  ),
  exemple(
    "Additionner les relevés",
    "Une boucle répète une consigne. Ici, « pour chaque » la répète pour chaque mesure. Le nom « jour » vaut d’abord 2, puis 5, puis 7.",
    "Gardez le cumul de pluie à chaque passage de la boucle et affichez le total sur les trois jours.",
    `programme pluie
  variable total = 0
  pour chaque jour dans [2, 5, 7]
    total devient jour
  fin
  afficher total
fin`,
    "devient jour",
    "devient total + jour",
    "14",
    "Ajoutez chaque jour au total précédent.",
    "Le compteur passe de 0 à 2, puis à 7 et enfin à 14. L’affichage placé après la boucle n’a lieu qu’une fois.",
  ),
  exemple(
    "Savoir quand s’arrêter",
    "Avec « tant que », le programme vérifie une condition avant chaque tour. Dès qu’elle devient fausse, la boucle s’arrête.",
    "Faites un compte à rebours de 3 jusqu’à 1 inclus, avec un nombre par ligne.",
    `programme depart
  variable n = 3
  tant que n > 1
    afficher n
    n devient n - 1
  fin
fin`,
    "n > 1",
    "n > 0",
    "3\n2\n1",
    "Arrêtez la boucle lorsque n atteint zéro.",
    "Après l’affichage de 1, n devient 0. La condition est fausse et la boucle s’arrête.",
  ),
  exemple(
    "Choisir entre plusieurs cas",
    "Le mot « selon » permet de choisir quoi faire en fonction d’une valeur. Chaque « cas » décrit un choix. « sinon » couvre les autres valeurs.",
    "Le code 2 correspond au quai B. Corrigez le numéro du deuxième cas.",
    `programme quai
  soit code = 2
  selon code
  cas 1 alors
    afficher "A"
  cas 3 alors
    afficher "B"
  sinon
    afficher "Accueil"
  fin
fin`,
    "cas 3",
    "cas 2",
    "B",
    "Conservez la valeur du code et changez le cas qui mène à B.",
    "La valeur 2 sélectionne uniquement la ligne qui affiche B.",
  ),
  projet(
    "Un compteur de départ",
    "Page blanche. Utilisez une boucle pour afficher plusieurs nombres.",
    "Nommez votre compteur n. Commencez à 1 et affichez 1, 2 puis 3 sur trois lignes. Nous vérifierons ensuite un départ à 2.",
    `programme compteur
  variable n = 1
  tant que n <= 3
    afficher n
    n devient n + 1
  fin
fin`,
    "1\n2\n3",
    "Dans la boucle « tant que n <= 3 », écrivez « afficher n » avant « n devient n + 1 ».",
    "Le compteur s’arrête à 4. En commençant à 2, on ne lit que 2 puis 3.",
    ["n", 1, 2, "2\n3"],
  ),
  exemple(
    "Créer une fonction",
    "Une fonction permet de réutiliser un calcul. Chaque paramètre a un nom suivi de son type. Ici, « entier » indique un nombre sans virgule. Le type après la parenthèse décrit la réponse. Le mot « retourner » donne le résultat du calcul.",
    "À 12 images par seconde, combien d’images faut-il pour 3 secondes de film ? Corrigez le calcul.",
    `fonction images(nombre : entier) : entier
  retourner nombre + 12
fin

programme film
  afficher images(3)
fin`,
    "nombre + 12",
    "nombre * 12",
    "36",
    "Chacune des trois secondes compte douze images.",
    "La fonction multiplie la durée par 12. Pour 3 secondes, elle renvoie 36.",
  ),
  exemple(
    "Vérifier un calcul",
    "Un test décrit le résultat attendu. Si la condition qui suit « vérifier » est fausse, SiAlors signale une erreur. Ici, le test a lieu avant l’affichage.",
    "Le test indique que quatre secondes doivent donner 48 images. Réparez la fonction et gardez le test.",
    `fonction images(n : entier) : entier
  retourner n * 10
fin

programme film
  afficher images(2)
fin

test "Quatre secondes"
  vérifier images(4) = 48
fin`,
    "* 10",
    "* 12",
    "24",
    "Le test utilise quatre secondes. L’affichage en utilise deux.",
    "Le test valide 48 pour quatre secondes. Le programme affiche 24 pour deux secondes.",
  ),
  exemple(
    "Diviser sans arrondir",
    "Entre deux entiers, le signe / exige une division sans reste. La fonction « quotient » garde la partie entière. Le symbole % donne le reste.",
    "Pour 17 images, affichez le nombre de secondes complètes, puis le nombre d’images restantes. Essayez la division avant de la corriger.",
    `programme dureeFilm
  afficher 17 / 12
  afficher 17 % 12
fin`,
    "17 / 12",
    "quotient(17, 12)",
    "1\n5",
    "Remplacez la division par quotient(17, 12).",
    "Une seconde complète prend 12 images. Il en reste 5. On retrouve bien 17 en calculant 1 × 12 + 5.",
  ),
  projet(
    "La durée d’une vidéo",
    "Page blanche. Une fonction peut poser une question puis retourner une réponse différente selon le cas.",
    "À 12 images par seconde, écrivez une fonction secondes qui reçoit le nombre d’images et renvoie la durée arrondie à la seconde supérieure. Affichez secondes(13). Nous testerons aussi 0, 12, 24 et 25.",
    `fonction secondes(n : entier) : entier
  soit pleins = quotient(n, 12)
  si n % 12 > 0 alors
    retourner pleins + 1
  fin
  retourner pleins
fin

programme projection
  afficher secondes(13)
fin`,
    "2",
    "Commencez par fonction secondes(n : entier) : entier. Si le reste dépasse zéro, ajoutez une seconde au quotient.",
    "Avec 13 images, la première seconde est pleine et la suivante est entamée. Avec 24 images, les deux secondes sont complètes.",
    "vérifier secondes(0) = 0 et secondes(12) = 1 et secondes(24) = 2 et secondes(25) = 3",
  ),
  exemple(
    "Consulter une station météo",
    "Un dictionnaire associe une clé à une valeur. Ici, la clé est le nom de la station. « chercher » renvoie une option, une valeur qui peut manquer. « ou_sinon » donne la réponse de remplacement.",
    "Demandez la température mesurée par la station « lac ». Si le nom est absent du dictionnaire, « ou_sinon » fournit la valeur 0.",
    `programme meteo
  variable stations = dictionnaire(texte, entier)
  stations["lac"] devient 7
  afficher ou_sinon(chercher(stations, "colline"), 0)
fin`,
    '"colline"',
    '"lac"',
    "7",
    "La clé doit correspondre au nom placé entre les premiers crochets.",
    "Si la clé est absente, 0 est notre valeur de remplacement. Une absence et une température de zéro ont des sens différents.",
  ),
  exemple(
    "Décrire une fiche",
    "Une structure regroupe des informations appelées champs. Ici, la fiche « Mesure » contient un texte et un nombre. Le point permet de lire un champ précis.",
    "Affichez la température à la place du nom de la station.",
    `structure Mesure
  champ nom : texte
  champ degres : entier
fin

programme station
  soit releve = Mesure("Lac", 6)
  afficher releve.nom
fin`,
    "releve.nom",
    "releve.degres",
    "6",
    "Remplacez le nom de champ qui vient après le point.",
    "La fiche conserve les deux valeurs. Après le point, « degres » sélectionne la température à afficher.",
  ),
  exemple(
    "Lire une réponse JSON",
    "Le format JSON permet à deux applications d’échanger des données. La ligne « utiliser json » donne accès au module de lecture. « json.decoder » vérifie les champs reçus. Un résultat peut contenir une valeur ou expliquer un échec.",
    "La température arrive sous forme de texte. Corrigez le nombre entre guillemets dans le message. Les barres inverses servent à écrire des guillemets à l’intérieur du texte.",
    String.raw`utiliser json
structure Mesure
  champ degres : entier
fin

programme station
  soit message = "{\"degres\":\"6\"}"
  soit lu = json.decoder(message, "Mesure")
  si valide(lu) alors
    afficher valeur(lu).degres
  sinon
    afficher raison(lu)
  fin
fin`,
    '\\"6\\"',
    "6",
    "6",
    "Remplacez uniquement les cinq caractères autour du 6 par le chiffre 6.",
    "Un nombre JSON et un texte contenant un chiffre sont deux valeurs de types différents.",
  ),
  projet(
    "La taille d’une image",
    "Page blanche. Chaque image rectangulaire est une grille de pixels. Calculez le nombre de pixels à partir de ses dimensions.",
    "Déclarez une structure « Image » avec deux champs entiers, « largeur » puis « hauteur ». Écrivez une fonction « total » qui reçoit cette fiche et multiplie les champs. Affichez le total de Image(3, 8).",
    `structure Image
  champ largeur : entier
  champ hauteur : entier
fin

fonction total(grille : Image) : entier
  retourner grille.largeur * grille.hauteur
fin

programme ecran
  afficher total(Image(3, 8))
fin`,
    "24",
    "Dans « fonction total(grille : Image) : entier », lisez « grille.largeur » et « grille.hauteur ».",
    "La fonction renvoie 24 pour une grille de 3 par 8 et 0 si la largeur est nulle.",
    "vérifier total(Image(0, 8)) = 0 et total(Image(2, 5)) = 10",
  ),
  ...approfondir,
];

// Seule la donnée d'essai varie. La solution et la saisie de l'élève restent
// distinctes. La seconde sortie est vérifiée sur les deux chaînes de lecture.
const essais = [
  ["Bonjour Léa", "Bonjour Sam", "Bonjour Sam"],
  ["pas = 3", "pas = 5", "20"],
  ["litres = 10", "litres = 12", "10"],
  ["demande = 3", "demande = 4", "Complet"],
  ["secondes = 4", "secondes = 2", "12"],
  ["2, 5, 7", "2, 9, 7", "9"],
  ["2, 5, 7", "2, 3, 4", "9"],
  ["n = 3", "n = 2", "2\n1"],
  ["code = 2", "code = 4", "Accueil"],
  ["n <= 3", "n <= 2", "1\n2"],
  ["images(3)", "images(4)", "48"],
  ["images(2)", "images(3)", "36"],
  ["17", "25", "2\n1"],
  ["secondes(13)", "secondes(24)", "2"],
  ['stations, "lac"', 'stations, "colline"', "0"],
  ['"Lac", 6', '"Lac", 8', "8"],
  ['degres\\":6', 'degres\\":8', "8"],
  ["Image(3, 8)", "Image(2, 5)", "10"],
];
essais.forEach((v, i) => {
  bases[i].variante = v;
});
export function autreEssai(x, src) {
  const test = x.controle;
  if (typeof test === "string")
    return [
      src + '\ntest "Contrôle du parcours"\n  ' + test + "\nfin",
      x.sortie,
    ];
  if (!test) return null;
  const [nom, a, b, reponse] = test;
  const r = new RegExp(
    "^(\\s*(?:soit|variable)\\s+" + nom + "\\s*=\\s*)" + a + "\\s*(?:#.*)?$",
    "m",
  );
  if (!r.test(src)) return ["", ""];
  return [src.replace(r, (_, prefixe) => prefixe + b), reponse];
}
