// Aide à la lecture, distincte de la validation effectuée par le compilateur.
const explications = [
  [/^file\s/u, "Nomme la file et indique le type de chacun des messages qu’elle accepte."],
  [/^conserver sur disque/u, "Enregistre les messages dans la base afin de les retrouver après un arrêt."],
  [/^réessayer\s/u, "Limite les nouvelles tentatives. Sans garantie contre les doublons, un envoi douteux reste à vérifier."],
  [/^traiter\s/u, "Fixe le nombre de traitements simultanés de cette file sur chaque hôte."],
  [/^ordre par\s/u, "Traite dans l’ordre les messages d’un même groupe, par exemple ceux d’une station."],
  [/^livrer\s.*dédupliquer/u, "Déclare la destination HTTPS. Elle doit reconnaître la clé de livraison pour ignorer un doublon."],
  [/^livrer\s/u, "Déclare la destination HTTPS. Une réponse perdue demande un contrôle avant tout renvoi."],
  [/^à chaque\s/u, "Indique quelle fonction prépare chaque message de la file."],
  [/^route POST .*en transaction/u, "Regroupe le reçu, les modifications et le dépôt en file. En cas d’erreur, rien de ce groupe n’est validé."],
  [/^retourner\s+\w+\.envoyer\(/u, "Dépose un message dans la file. L’envoi au destinataire peut se produire plus tard."],
  [/^base postgres\s/u, "Le texte entre guillemets nomme une variable d’environnement. L’adresse et les clés restent hors du programme."],
  [
    /^programme\b/,
    "Donne un nom au programme et marque le début des instructions à exécuter.",
  ],
  [
    /^utiliser\b/,
    "Rend les éléments publics de ce module disponibles dans le fichier.",
  ],
  [
    /^module\b/,
    "Regroupe des fonctions ou des types que d’autres fichiers pourront utiliser.",
  ],
  [
    /^requiert\b/,
    "Déclare un accès nécessaire. Son utilisation au terminal demande encore une autorisation de lancement.",
  ],
  [
    /^structure\b/,
    "Donne un nom à un groupe de champs. Les valeurs d’une même fiche resteront ensemble.",
  ],
  [/^champ\b/, "Déclare un champ et indique son type après les deux-points."],
  [
    /^type\b/,
    "Crée un type distinct. Cette opération aide à éviter les mélanges d’unités.",
  ],
  [
    /^variante\b/,
    "Énumère les formes possibles de la valeur. Chaque forme peut porter une information.",
  ],
  [
    /^fonction\b/,
    "Nomme un calcul. Les paramètres figurent entre parenthèses. Le type du résultat suit la parenthèse fermante.",
  ],
  [
    /^retourner\b/,
    "Termine l’appel en donnant ce résultat au code qui a demandé le calcul.",
  ],
  [
    /^test\b/,
    "Nomme un test. Les vérifications qui suivent décrivent ce qui doit être vrai.",
  ],
  [
    /^soit\b/,
    "Calcule ce qui est à droite du signe = et donne un nom à cette valeur fixe.",
  ],
  [
    /^variable\b/,
    "Crée une valeur modifiable et lui donne sa valeur initiale.",
  ],
  [
    /\bdevient\b/,
    "Calcule d’abord le nouveau résultat à droite, puis le range à la place de la valeur à gauche.",
  ],
  [/^ajouter\b/, "Insère un élément dans la collection indiquée après « à »."],
  [
    /^tant que\b/,
    "Teste la condition avant chaque passage. Vérifiez qu’une instruction permettra de quitter la boucle.",
  ],
  [
    /^pour chaque\b/,
    "Parcourt la collection. Le nom après « chaque » désigne tour à tour chacun de ses éléments.",
  ],
  [/^selon\b/, "Choisit la branche qui correspond à la valeur examinée."],
  [/^cas\b/, "Décrit une valeur ou une variante attendue dans le bloc selon."],
  [
    /^si\b.*\balors\b/,
    "Teste la condition entre si et alors. La branche correspondante s’exécute quand la condition est vraie.",
  ],
  [
    /^sinon\b/,
    "Précise la suite quand les conditions précédentes n’ont pas été satisfaites.",
  ],
  [
    /^afficher\b/,
    "Évalue l’expression puis ajoute son résultat à la sortie du programme.",
  ],
  [
    /^table\b/,
    "Associe un ensemble de lignes à une structure. Une table privée isole les titulaires.",
  ],
  [/^clé\s/u, "Désigne le champ qui identifie une ligne dans la table."],
  [
    /^index\b/,
    "Déclare un accès par un autre champ. Une relation vers une autre table doit être explicite.",
  ],
  [
    /^action\b/,
    "Décrit une opération du service, ses données, son résultat et le rôle autorisé.",
  ],
  [/^route\b/, "Associe une méthode HTTP et un chemin à l’action en cours."],
  [
    /^service\b/,
    "Ouvre la description d’un serveur. Les adresses d’écoute suivent.",
  ],
  [
    /^écouter\s/u,
    "Déclare un protocole, une adresse et, selon le protocole, une fonction chargée de traiter le message.",
  ],
  [
    /^base\b/,
    "Indique au service le pilote et la base à ouvrir avec une autorisation explicite.",
  ],
  [
    /^règle\s/u,
    "Nomme une règle que le moteur évaluera sur les données indiquées.",
  ],
  [
    /^entrée\s/u,
    "Déclare un fait et son type. Chaque simulation donne à ce fait une valeur précise.",
  ],
  [
    /^exiger\b/,
    "Vérifie une condition obligatoire avant de poursuivre. En cas de refus, le diagnostic indiqué est rendu.",
  ],
  [/^exemple\b/, "Nomme une situation qui servira à tester la règle."],
  [/^avec\b/, "Donne les valeurs utilisées par cet exemple."],
  [/^alors\b/, "Indique le résultat attendu pour cette situation."],
  [
    /^proposer\b/,
    "Décrit le résultat suggéré. Une capacité requise doit encore être accordée.",
  ],
  [/^conserver\b/, "Laisse la situation inchangée."],
  [
    /^vérifier(?:\s|$)/u,
    "Dans un test, exige une expression vraie. Dans une règle, vérifier signale un cas à examiner.",
  ],
  [
    /^classe\s/u,
    "Associe un exemple de texte à une catégorie. Plusieurs exemples peuvent décrire la même catégorie.",
  ],
  [
    /^workflow\s/u,
    "Nomme un traitement qui réunit plusieurs étapes. Les résultats précédents peuvent servir aux étapes suivantes.",
  ],
  [
    /^étape\s/u,
    "Calcule la valeur placée après le signe = et la rend disponible sous le nom de cette étape.",
  ],
  [
    /^agent\s/u,
    "Déclare un agent qui pourra sélectionner un des outils indiqués dans ce bloc.",
  ],
  [
    /^outil\s/u,
    "Associe le sujet à gauche du signe = au calcul à appeler lorsqu’il est reconnu.",
  ],
  [
    /^modèle\s/u,
    "Déclare le modèle de classement local. Le mode enrichi apprend aussi des fragments de mots.",
  ],
  [
    /^écarter\s/u,
    "Exclut une formulation reconnue avant de proposer une catégorie.",
  ],
  [
    /^séparer\s/u,
    "Demande une relecture si deux sujets incompatibles sont reconnus ensemble.",
  ],
  [
    /^fin$/,
    "Ferme le bloc en cours. L’indentation permet de le retrouver visuellement.",
  ],
  [/^(#|\/\/)/, "Commentaire de l’auteur. Le moteur l’ignore."],
];
const mots = [
  [/\bintervalle\(/, "La borne de fin est exclue."],
  [/\bquotient\(/, "quotient renvoie la partie entière de la division."],
  [/%/, "Le symbole % donne le reste de la division entière."],
  [/\bvalide\(/, "valide indique si une option contient une valeur."],
  [
    /\bou_sinon\(/,
    "ou_sinon indique la valeur à employer si l’option est vide.",
  ],
  [/\bsomme\(/, "somme additionne les éléments de la liste."],
  [/\btaille\(/, "taille compte les éléments."],
  [
    /\btemps\.lireDate\(/,
    "lireDate contrôle le format et l’existence du jour.",
  ],
  [
    /\bjson\.decoder\(/,
    "Le décodage vérifie la forme des données avant de les utiliser.",
  ],
  [
    /\bia\.prevoir\(/,
    "L’horizon indique la taille du bloc dont on prévoit le total.",
  ],
  [/\bia\.classer\(/, "Le dernier argument correspond au seuil de classement."],
];

export function sensLigne(ligne) {
  const texte = explications.find(([test]) => test.test(ligne))?.[1];
  if (!texte) return "";
  const complement = mots.find(([test]) => test.test(ligne))?.[1];
  return complement ? texte + " " + complement : texte;
}

export function expliquerLignes(liste, texte, selection) {
  const contenu = document.createDocumentFragment();
  const lignes = texte.split("\n");
  for (const [i, brute] of lignes.slice(0, 100).entries()) {
    const ligne = brute.trim();
    if (!ligne) continue;
    const rang = document.createElement("li");
    const code = document.createElement(selection ? "button" : "code");
    code.textContent = String(i + 1).padStart(2, "0") + "  " + ligne;
    if (selection) {
      code.type = "button";
      code.onclick = () => selection(i + 1);
    }
    const sens = document.createElement("p");
    sens.textContent =
      sensLigne(ligne) ||
      "Cette ligne fait partie de l’expression ou de la déclaration en cours. Relisez aussi la ligne précédente.";
    rang.append(code, sens);
    contenu.append(rang);
  }
  if (!contenu.childElementCount || lignes.length > 100) {
    const message = document.createElement("li");
    message.textContent =
      lignes.length > 100
        ? "Cette lecture porte sur les 100 premières lignes."
        : "Écrivez une première ligne pour commencer.";
    contenu.append(message);
  }
  liste.replaceChildren(contenu);
}

export const exemplesRegles = [
  "60 minutes représentent exactement une heure. La première situation conserve le résultat. La minute supplémentaire du second trajet fait passer à vérifier.",
  "L’attente vaut deux heures dans les deux essais. Le premier message a déjà reçu une réponse. Le second demande une vérification. Les deux conditions doivent être vraies ensemble.",
  "Un groupe de 13 personnes tient dans une salle de 14. Sept personnes ne tiennent pas dans une salle de six. La capacité doit provenir de chaque ligne.",
  "52,50 plus 2,50 donne 55. Le premier total atteint la limite. Un centime supplémentaire la dépasse.",
  "Les deux listes donnent 50 et 51. La somme de la liste entière est comparée au seuil de 50.",
  "Le module frais ajoute 2,50. Les totaux deviennent 40 et 40,50. Seul le second dépasse 40.",
  "Lire les deux champs d’une même fiche donne 12 − 7 = 5 puis 12 − 8 = 4. Le deuxième calcul passe sous 5.",
  "44 divisé par 4 donne 11. Quand le nombre d’heures vaut zéro, essayer fournit −1 pour signaler le calcul impossible.",
  "Un fichier destiné à une personne extérieure exige le droit de diffusion. Si le droit manque, le moteur demande une relecture. Un fichier interne reste inchangé.",
  "Le 31 mars est inclus dans la période. Le 1er avril vient après. La comparaison porte sur des jours civils.",
  "200 défauts pour 200 unités est possible. Le nombre 201 est incompatible avec ce total. Le refus COMPTAGE précède l’évaluation du taux.",
  "Cent lignes masquées atteignent la limite. Sans droit de partage, le moteur demande une relecture. À 99 lignes, la règle conserve la situation.",
  "Le calendrier tient compte du 29 février 2028. Entre le 27 février et le 3 mars, cinq jours se sont écoulés. Le 4 mars donne six jours.",
  "Soixante jours après le 1er janvier 2028, nous arrivons au 1er mars. Le 29 février précède l’échéance d’un jour.",
  "Un seul mot laisse la demande incertaine. L’expression « colis en retard » apporte assez d’indices pour proposer la logistique dans ce modèle.",
  "Un score sert à évaluer une proposition. Une demande qui mélange colis et facture exige de conserver le doute.",
  "Trente pièces remplissent trois cartons de dix. Quarante en remplissent quatre. Le nombre de cartons calculé par la première étape détermine la suivante.",
  "Le premier texte relève du transport. Seul le texte sur le montant et le paiement doit déclencher la demande destinée aux comptes.",
  "Un message ancien reste incertain si son sujet manque de précision. Le seuil s’applique au score du modèle et le délai s’applique au message.",
  "La proposition d’ouverture d’un dossier exige un droit. En son absence, le moteur demande une vérification même si le classement correspond.",
  "Le mot imprimante est un indice. La phrase « Ce n’est pas l’imprimante » l’exclut explicitement, ce qui empêche de suivre cet indice seul.",
  "Le papier et le wifi renvoient à deux domaines différents. La demande mélangée reste à examiner, une demande sur Internet seul peut être classée.",
  "Le modèle enrichi reconnaît des fragments dans « imprimnte ». Une suite de signes sans mot reste indéterminée.",
  "Un seuil plus bas laisse passer « imprimer une feuille ». La séparation des sujets reste active pour « imprimante et internet ».",
];
