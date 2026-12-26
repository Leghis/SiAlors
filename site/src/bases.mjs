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
export const chapitres = [
  "Les premières lignes",
  "Répéter et choisir",
  "Réutiliser un calcul",
  "Organiser les données",
];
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
    "Le mot « soit » donne un nom à une valeur qui reste fixe. Une place coûte 4 €. Le signe * multiplie le prix par le nombre de places.",
    "Calculez le prix de trois places en changeant uniquement la quantité.",
    `programme billet
  soit prix = 4
  soit places = 1
  afficher prix * places
fin`,
    "places = 1",
    "places = 3",
    "12",
    "Le prix d’une place reste le même. Changez le 1.",
    "Le calcul utilise 4 pour prix et 3 pour places. Si le prix change, une seule ligne sera à modifier.",
  ),
  exemple(
    "Modifier une quantité",
    "Une variable est une valeur qui peut changer. L’ordinateur calcule ce qui est écrit à droite de « devient », puis range le résultat dans la variable à gauche.",
    "Il reste 10 billets. Deux personnes achètent chacune une place. Affichez le stock restant.",
    `programme guichet
  variable stock = 10
  stock devient stock + 2
  afficher stock
fin`,
    "+ 2",
    "- 2",
    "8",
    "Une vente retire des billets du stock.",
    "La ligne qui modifie le stock lit 10, retire 2 et range 8 sous le même nom.",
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
    "Le guichet",
    "Page blanche. Utilisez ce que vous venez d’apprendre pour faire un calcul sans modèle.",
    "Créez un programme. Donnez la valeur 4 au nom « places ». Une place coûte 6 €. Affichez le total, sans le symbole €. Nous essaierons aussi avec 2 places.",
    `programme spectacle
  soit places = 4
  afficher places * 6
fin`,
    "24",
    "Commencez par « programme spectacle ». Ajoutez « soit places = 4 ». Utilisez « afficher » et le signe * pour le calcul. Terminez par « fin ».",
    "Le calcul fonctionne pour 4 places et pour 2 places. Afficher directement 24 ne suffit pas.",
    ["places", 4, 2, "12"],
  ),
  exemple(
    "Lire une liste",
    "Une liste garde plusieurs valeurs dans l’ordre. Les crochets entourent les valeurs. Dans un programme, la première position porte le numéro 0.",
    "Les arrivages comptent 2, 5 et 7 caisses. Affichez le deuxième arrivage.",
    `programme depot
  soit caisses = [2, 5, 7]
  afficher caisses[0]
fin`,
    "caisses[0]",
    "caisses[1]",
    "5",
    "Comptez les positions à partir de zéro.",
    "La position 0 donne 2. La position 1 donne 5. La position 2 donne 7.",
  ),
  exemple(
    "Parcourir les arrivages",
    "Une boucle répète une consigne. Ici, « pour chaque » la répète pour chaque arrivage. Le nom « lot » vaut d’abord 2, puis 5, puis 7.",
    "Gardez ce qui a déjà été reçu à chaque passage et affichez la somme des arrivages.",
    `programme reception
  variable total = 0
  pour chaque lot dans [2, 5, 7]
    total devient lot
  fin
  afficher total
fin`,
    "devient lot",
    "devient total + lot",
    "14",
    "Ajoutez chaque lot au total précédent.",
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
    "Une fonction permet de réutiliser un calcul. Ici, elle reçoit un nombre entier, donc sans virgule. Le mot « retourner » donne le résultat du calcul.",
    "Chaque carton contient 12 bouteilles. Corrigez le calcul pour retrouver le contenu de 3 cartons.",
    `fonction bouteilles(nombre : entier) : entier
  retourner nombre + 12
fin

programme depot
  afficher bouteilles(3)
fin`,
    "nombre + 12",
    "nombre * 12",
    "36",
    "Il y a douze bouteilles dans chacun des trois cartons.",
    "Une seule fonction calcule le contenu de n’importe quel nombre de cartons.",
  ),
  exemple(
    "Vérifier un calcul",
    "Un test décrit le résultat attendu. Si la condition qui suit « vérifier » est fausse, SiAlors signale une erreur. Ici, le test a lieu avant l’affichage.",
    "Le test indique que quatre cartons doivent donner 48 bouteilles. Réparez la fonction et gardez le test.",
    `fonction bouteilles(n : entier) : entier
  retourner n * 10
fin

programme depot
  afficher bouteilles(2)
fin

test "Quatre cartons"
  vérifier bouteilles(4) = 48
fin`,
    "* 10",
    "* 12",
    "24",
    "Le test utilise quatre cartons. L’affichage en utilise deux.",
    "Le test valide 48 pour quatre cartons. Le programme affiche 24 pour deux cartons.",
  ),
  exemple(
    "Diviser sans arrondir",
    "Le signe / demande un résultat exact. La fonction « quotient » garde la partie entière. Le symbole % donne le reste.",
    "Pour 17 bouteilles, affichez le nombre de cartons pleins, puis les bouteilles restantes. Essayez la division avant de la corriger.",
    `programme expedition
  afficher 17 / 12
  afficher 17 % 12
fin`,
    "17 / 12",
    "quotient(17, 12)",
    "1\n5",
    "Remplacez la division par quotient(17, 12).",
    "Un carton complet utilise 12 bouteilles. Il en reste 5. On retrouve bien 17 en calculant 1 × 12 + 5.",
  ),
  projet(
    "Les cartons à commander",
    "Page blanche. Une fonction peut poser une question puis retourner une réponse différente selon le cas.",
    "Écrivez une fonction cartons qui reçoit un entier positif ou nul et renvoie le nombre de cartons de 12 nécessaires. Affichez cartons(13). Nous testerons aussi 0, 12, 24 et 25.",
    `fonction cartons(n : entier) : entier
  soit pleins = quotient(n, 12)
  si n % 12 > 0 alors
    retourner pleins + 1
  fin
  retourner pleins
fin

programme envoi
  afficher cartons(13)
fin`,
    "2",
    "Commencez par fonction cartons(n : entier) : entier. Si le reste dépasse zéro, ajoutez un carton au quotient.",
    "Treize bouteilles occupent deux cartons. On ajoute un carton seulement quand il reste des bouteilles.",
    "vérifier cartons(0) = 0 et cartons(12) = 1 et cartons(24) = 2 et cartons(25) = 3",
  ),
  exemple(
    "Chercher un article",
    "Un dictionnaire associe une clé à une valeur. Ici, la clé est le nom de l’article. La fonction « chercher » renvoie une option, qui contient le stock si l’article existe et reste vide sinon.",
    "Demandez le stock de lampes. Si le nom est absent du dictionnaire, « ou_sinon » fournit la valeur 0.",
    `programme stock
  variable produits = dictionnaire(texte, entier)
  produits["lampe"] devient 7
  afficher ou_sinon(chercher(produits, "livre"), 0)
fin`,
    '"livre"',
    '"lampe"',
    "7",
    "La clé doit correspondre au nom placé entre les premiers crochets.",
    "Si la clé est absente, 0 est notre valeur de remplacement. Une absence et un stock de zéro ont des sens différents.",
  ),
  exemple(
    "Décrire une fiche",
    "Une structure regroupe des informations appelées champs. Ici, la fiche « Article » contient un texte et un nombre. Le point permet de lire un champ précis.",
    "Affichez la quantité de lampes à la place du nom du produit.",
    `structure Article
  champ nom : texte
  champ stock : entier
fin

programme inventaire
  soit produit = Article("Lampe", 6)
  afficher produit.nom
fin`,
    "produit.nom",
    "produit.stock",
    "6",
    "Remplacez le nom de champ qui vient après le point.",
    "La fiche conserve les deux valeurs. Après le point, « stock » sélectionne la quantité à afficher.",
  ),
  exemple(
    "Lire une réponse JSON",
    "Le format JSON permet à deux applications d’échanger des données. Le module « json » vérifie que les champs reçus correspondent à votre structure. Un résultat peut contenir une valeur ou expliquer un échec.",
    "Le stock arrive sous forme de texte. Corrigez le nombre entre guillemets dans le message. Les barres inverses servent à écrire des guillemets à l’intérieur du texte.",
    String.raw`utiliser json
structure Article
  champ stock : entier
fin

programme livraison
  soit message = "{\"stock\":\"6\"}"
  soit lu = json.decoder(message, "Article")
  si valide(lu) alors
    afficher valeur(lu).stock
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
    "Le bon de livraison",
    "Page blanche. Une fiche sert à calculer combien d’articles ont été livrés.",
    "Déclarez une structure « Livraison » avec deux champs entiers, « cartons » puis « pieces ». Écrivez une fonction « total » qui reçoit cette fiche et multiplie les champs. Affichez le total de Livraison(3, 8).",
    `structure Livraison
  champ cartons : entier
  champ pieces : entier
fin

fonction total(lot : Livraison) : entier
  retourner lot.cartons * lot.pieces
fin

programme reception
  afficher total(Livraison(3, 8))
fin`,
    "24",
    "Dans « fonction total(lot : Livraison) : entier », lisez « lot.cartons » et « lot.pieces ».",
    "La même fonction traite un lot vide ou plusieurs cartons de tailles différentes.",
    "vérifier total(Livraison(0, 8)) = 0 et total(Livraison(2, 5)) = 10",
  ),
];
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
