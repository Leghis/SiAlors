// Le moteur évalue la réponse à chaque exercice avec deux situations imposées.
export const lecons = [
  [
    "Écrire une condition",
    "Signalez les trajets de plus d’une heure. Retirez le signe = pour que la règle laisse passer le train à 60 minutes et le signale à 61.",
    "entrée trajet : durée",
    "trajet >= 1 h",
    "trajet > 1 h",
    ["trajet = 60 min", false],
    ["trajet = 61 min", true],
    "apprendre",
  ],
  [
    "Combiner deux faits",
    "Un ticket devient prioritaire après deux heures incluses, seulement si une personne n’a pas répondu. Utilisez et, puis non.",
    "entrée attente : durée\nentrée réponse : booléen",
    "attente >= 2 h",
    "attente >= 2 h et non réponse",
    ["attente = 2 h, réponse = vrai", false],
    ["attente = 2 h, réponse = faux", true],
    "support",
  ],
  [
    "Comparer des champs",
    "Une salle est trop petite si l’effectif dépasse sa capacité. Remplacez la constante par la valeur du champ capacité, précédée de $. Ici, écrire capacité sans $ fonctionne aussi. Le signe précise que vous lisez un autre champ.",
    "entrée invités : entier\nentrée capacité : entier",
    "invités > 12",
    "invités > $capacité",
    ["invités = 13, capacité = 14", false],
    ["invités = 7, capacité = 6", true],
    "reservation",
  ],
  [
    "Calculer un montant",
    "Ajoutez 2,50 € de frais à chaque devis. Vérifiez si le total dépasse 55 €. Les décimaux s’écrivent avec un point.",
    "entrée prix : décimal",
    "prix > 55",
    "prix + 2.50 > 55",
    ["prix = 52.50", false],
    ["prix = 52.51", true],
    "devis",
  ],
  [
    "Additionner une liste",
    "Une liste rassemble le coût de plusieurs interventions. Utilisez somme(lignes) pour repérer les devis dont le total dépasse 50 €. La taille indique le nombre de lignes.",
    "entrée lignes : liste(décimal)",
    "taille(lignes) > 50",
    "somme(lignes) > 50",
    ["lignes = [20.00, 30.00]", false],
    ["lignes = [10.00, 41.00]", true],
    "reparation",
  ],
  [
    "Réutiliser une fonction",
    "Un module regroupe des fonctions réutilisables. Celui qui se nomme frais propose la fonction ajouter. Appelez frais.ajouter(prix) avant de comparer au plafond de 40 €.",
    "entrée prix : décimal",
    "prix > 40",
    "frais.ajouter(prix) > 40",
    ["prix = 37.50", false],
    ["prix = 38.00", true],
    "reparation",
    "module frais\nfonction ajouter(x : décimal) : décimal = x + 2.50\nfin\nutiliser frais\n",
  ],
  [
    "Lire une structure",
    "Le type Article regroupe les quantités. Vérifiez la réserve si le stock après la commande tombe sous cinq. Les champs se lisent avec un point.",
    "entrée article : Article",
    "article.stock < 5",
    "article.stock - article.demande < 5",
    ["article.stock = 12, article.demande = 7", false],
    ["article.stock = 12, article.demande = 8", true],
    "reserve",
    "structure Article\nchamp stock : entier\nchamp demande : entier\nfin\n",
  ],
  [
    "Prévoir une erreur",
    "Si la division exacte échoue, la mesure doit être vérifiée. Donnez à essayer le calcul et une valeur de repli négative, puis testez cette valeur.",
    "entrée pièces : entier\nentrée heures : entier",
    "pièces / heures < 0",
    "essayer(pièces / heures, -1) < 0",
    ["pièces = 44, heures = 4", false],
    ["pièces = 44, heures = 0", true],
    "rendement",
  ],
  [
    "Protéger une proposition",
    "proposer prépare une réponse à valider. Ici, une capacité est une permission. Le message externe avec pièce jointe exige la permission diffusion_externe. Complétez la décision avec requiert diffusion_externe. Ici, le moteur n’a reçu aucun droit.",
    "entrée externe : booléen\nentrée fichiers : entier",
    'proposer "Relecture"',
    'proposer "Relecture" requiert diffusion_externe',
    ["externe = vrai, fichiers = 1", true],
    ["externe = faux, fichiers = 1", false],
    "diffusion",
    "",
    true,
  ],
].map(
  (
    [
      titre,
      objectif,
      entrees,
      saisie,
      solution,
      av,
      ap,
      cas,
      module = "",
      droit = false,
    ],
    i,
  ) => {
    const debut =
      module +
      "règle leçon_" +
      (i + 1) +
      "\n" +
      entrees
        .split("\n")
        .map((l) => "  " + l)
        .join("\n") +
      "\n  si " +
      (droit ? "externe et fichiers > 0 alors " : "");
    const fin = (droit ? "" : " alors vérifier") + "\n  sinon conserver\nfin";
    const tests = [av, ap].map(([faits, v], j) => ({
      faits,
      attendu: v ? "vérifier" : "conserver",
      nom: "Situation " + (j + 1),
    }));
    return {
      titre,
      objectif,
      saisie,
      solution,
      cas,
      debut,
      fin,
      tests,
      capacite: droit ? "diffusion_externe" : "",
    };
  },
);
export function programme(lecon, saisie) {
  return (
    lecon.debut +
    saisie +
    lecon.fin +
    "\n\n" +
    lecon.tests
      .map(
        (t) =>
          `exemple "${t.nom}"\n  avec ${t.faits}\n  alors ${t.attendu}\nfin`,
      )
      .join("\n\n")
  );
}

// Les neuf premières positions gardent la progression locale des éditions précédentes.
lecons.push(
  {
    titre: "Lire une date",
    objectif:
      "Repérez les contrats à relire au plus tard le 31 mars 2027. Incluez le dernier jour du trimestre. La date s’écrit entre guillemets, année en premier.",
    cas: "echeance",
    debut: "règle trimestre\n  entrée expiration : date\n  si ",
    fin: " alors vérifier\n  sinon conserver\nfin",
    saisie: 'expiration < "2027-03-31"',
    solution: 'expiration <= "2027-03-31"',
    tests: [
      {
        nom: "Dernier jour",
        faits: 'expiration = "2027-03-31"',
        attendu: "vérifier",
      },
      {
        nom: "Lendemain",
        faits: 'expiration = "2027-04-01"',
        attendu: "conserver",
      },
    ],
  },
  {
    titre: "Tester un refus",
    objectif:
      "L’atelier contrôle 200 pièces. Exigez que le nombre de pièces défectueuses ne dépasse pas le total, avec le code COMPTAGE. Le second test attend précisément cette erreur.",
    cas: "qualite",
    debut:
      "règle refus\n  entrée total : entier\n  entrée defauts : entier\n  exiger ",
    fin: ' sinon erreur COMPTAGE "Revoir la saisie."\n  si defauts > 0 alors vérifier\n  sinon conserver\nfin',
    saisie: "defauts >= 0",
    solution: "defauts >= 0 et defauts <= $total",
    tests: [
      {
        nom: "Lot entier",
        faits: "total = 200, defauts = 200",
        attendu: "vérifier",
      },
      {
        nom: "Impossible",
        faits: "total = 200, defauts = 201",
        attendu: "erreur COMPTAGE",
      },
    ],
  },
  {
    titre: "Protéger un export",
    objectif:
      "Un fichier masqué de 100 lignes ou plus doit être relu. Protégez la proposition avec la capacité partage. Le moteur travaille ici sans autorisation.",
    cas: "export",
    capacite: "partage",
    debut:
      "règle extrait\n  entrée masque : booléen\n  entrée lignes : entier\n  si non masque alors vérifier\n  si lignes >= 100 alors ",
    fin: "\n  sinon conserver\nfin",
    saisie: 'proposer "Relecture du fichier"',
    solution: 'proposer "Relecture du fichier" requiert partage',
    tests: [
      {
        nom: "Accord absent",
        faits: "masque = vrai, lignes = 100",
        attendu: "vérifier",
      },
      {
        nom: "Sous le seuil",
        faits: "masque = vrai, lignes = 99",
        attendu: "conserver",
      },
    ],
  },
);

const apprentissage = `modèle accueil
  classe livraison "colis livraison retard"
  classe livraison "commande colis suivi"
  classe facture "facture paiement montant"
  classe facture "facture paiement reçu"
fin
règle tri
  entrée message : texte
  soit `;
lecons.push(
  {
    titre: "Compter les jours",
    cas: "location",
    objectif:
      "Proposez une prolongation après cinq jours de prêt. Retrouvez le nombre de jours du départ au retour. Le premier jour vaut zéro.",
    debut:
      "règle prêt\n  entrée depart : date\n  entrée retour : date\n  soit duree = ",
    fin: '\n  si duree > 5 alors proposer "Prolongation"\n  sinon conserver\nfin',
    saisie: "jours_entre(retour, depart)",
    solution: "jours_entre(depart, retour)",
    tests: [
      {
        nom: "Cinq jours",
        faits: 'depart = "2028-02-27", retour = "2028-03-03"',
        attendu: "conserver",
      },
      {
        nom: "Six jours",
        faits: 'depart = "2028-02-27", retour = "2028-03-04"',
        attendu: 'proposer "Prolongation"',
      },
    ],
  },
  {
    titre: "Calculer une échéance",
    cas: "entretien",
    objectif:
      "Une visite impose une vérification dès le soixantième jour après la révision. Calculez la date de cette limite.",
    debut:
      "règle visite\n  entrée revision : date\n  entrée controle : date\n  soit limite = ",
    fin: "\n  si controle >= $limite alors vérifier\n  sinon conserver\nfin",
    saisie: "ajouter_jours(revision, 59)",
    solution: "ajouter_jours(revision, 60)",
    tests: [
      {
        nom: "La veille",
        faits: 'revision = "2028-01-01", controle = "2028-02-29"',
        attendu: "conserver",
      },
      {
        nom: "Jour inclus",
        faits: 'revision = "2028-01-01", controle = "2028-03-01"',
        attendu: "vérifier",
      },
    ],
  },
  {
    titre: "Classer un message",
    cas: "tri",
    objectif:
      "L’équipe a fixé un seuil de 80. Une phrase sous ce seuil doit rester à relire. Modifiez le dernier nombre dans l’appel au modèle.",
    debut: apprentissage + "motif = ",
    fin: '\n  si motif = inconnu alors vérifier\n  si motif = livraison alors proposer "Logistique"\n  sinon proposer "Facturation"\nfin',
    saisie: "classer(accueil, message, 60)",
    solution: "classer(accueil, message, 80)",
    tests: [
      {
        nom: "Un seul indice",
        faits: 'message = "colis"',
        attendu: "vérifier",
      },
      {
        nom: "Deux indices",
        faits: 'message = "colis en retard"',
        attendu: 'proposer "Logistique"',
      },
    ],
  },
  {
    titre: "Interpréter le score",
    cas: "tri",
    objectif:
      "Un score strictement inférieur à 75 demande une relecture. Lisez le score calculé pour chaque phrase au lieu de donner une note fixe.",
    debut: apprentissage + "score = ",
    fin: "\n  si score < 75 alors vérifier\n  sinon conserver\nfin",
    saisie: "75",
    solution: "score_ia(accueil, message)",
    tests: [
      {
        nom: "Deux sujets à égalité",
        faits: 'message = "colis facture"',
        attendu: "vérifier",
      },
      { nom: "À la limite", faits: 'message = "colis"', attendu: "conserver" },
    ],
  },
);

// Les quatre activités de la 0.7 gardent les positions déjà mémorisées.
const outils = `fonction suivi(h : entier) : entier = h - 48
fonction comptes(h : entier) : entier = h - 24
modèle sujet
  classe livraison "colis livraison retard"
  classe livraison "commande colis suivi"
  classe facture "facture paiement montant"
  classe facture "facture paiement reçu"
fin
agent accueil
  modèle sujet seuil `;
const affectation = `
  outil livraison = suivi
  outil facture = `;
const corps = `
fin
workflow reclamation
  entrée message : texte
  entrée heures : entier
  exiger heures >= 0 sinon erreur DELAI "Durée négative."
  étape ecart = confier(accueil, message, heures)
  étape hors_delai = ecart >= 0
  si hors_delai alors `;
const reponse = 'proposer "Ouvrir un dossier"',
  reste = "\n  sinon conserver\nfin";
const facture = {
  nom: "Facture après 30 heures",
  faits: 'message = "montant paiement", heures = 30',
  attendu: reponse,
};
const livraison = {
  nom: "Colis après 30 heures",
  faits: 'message = "colis retard", heures = 30',
  attendu: "conserver",
};
lecons.push(
  {
    titre: "Enchaîner deux étapes",
    cas: "colisage",
    objectif:
      "Une palette commence à quatre cartons pleins. Utilisez le nombre de cartons calculé à la première étape. Toutes les pièces de cet exercice remplissent des cartons entiers.",
    debut:
      "workflow emballage\n  entrée pieces : entier\n  entrée capacite : entier\n  étape cartons = pieces / capacite\n  étape palette = ",
    fin: '\n  si palette alors proposer "Palette"\n  sinon conserver\nfin',
    saisie: "pieces >= 4",
    solution: "cartons >= 4",
    tests: [
      {
        nom: "Trois cartons",
        faits: "pieces = 30, capacite = 10",
        attendu: "conserver",
      },
      {
        nom: "Quatre cartons",
        faits: "pieces = 40, capacite = 10",
        attendu: 'proposer "Palette"',
      },
    ],
  },
  {
    titre: "Choisir un outil",
    cas: "recours",
    objectif:
      "Un colis bénéficie de 48 heures. Une facture doit être revue dès 24 heures. Corrigez le nom de la fonction que l’agent doit appeler pour une facture.",
    debut: outils + "80" + affectation,
    fin: corps + reponse + reste,
    saisie: "suivi",
    solution: "comptes",
    tests: [livraison, facture],
  },
  {
    titre: "S’arrêter en cas de doute",
    cas: "recours",
    objectif:
      "« colis » seul vaut 75 sur 100. L’équipe demande une relecture en dessous de 80. Relevez le seuil de l’agent pour appliquer cette consigne.",
    debut: outils,
    fin: affectation + "comptes" + corps + reponse + reste,
    saisie: "60",
    solution: "80",
    tests: [
      {
        nom: "Mot isolé",
        faits: 'message = "colis", heures = 60',
        attendu: "vérifier",
      },
      facture,
    ],
  },
  {
    titre: "Suspendre une proposition",
    cas: "recours",
    capacite: "escalade",
    objectif:
      "Le délai est dépassé. Faites dépendre la proposition du droit escalade. Le navigateur teste votre programme sans ce droit.",
    debut: outils + "80" + affectation + "comptes" + corps,
    fin: reste,
    saisie: reponse,
    solution: reponse + " requiert escalade",
    tests: [{ ...facture, attendu: "vérifier" }, livraison],
  },
);

// Un même vocabulaire, appris dans l'onglet. L'ordre des vingt premières
// leçons est stable pour les personnes qui ont déjà commencé le parcours.
const supportMots = `
  classe papier "imprimante impression papier"
  classe papier "imprimer une feuille"
  classe reseau "connexion internet wifi"
  classe reseau "réseau routeur sans fil"`;
const boitesIT = `
fin
règle equipe
  entrée message : texte
  soit sujet = classer(support, message, `;
const suiteIT = `)
  si sujet = papier alors proposer "Impression"
  si sujet = reseau alors proposer "Réseau"
  sinon vérifier
fin`;
const testIT = (nom, m, s) => ({
  nom,
  faits: 'message = "' + m + '"',
  attendu: s ? 'proposer "' + s + '"' : "vérifier",
});
const imprimante = testIT("Demande simple", "imprimante", "Impression");
lecons.push(
  {
    titre: "Reconnaître une formulation exclue",
    cas: "tri",
    objectif:
      "Lorsqu’une personne écrit « ce n’est pas », le sujet qui suit risque d’être trompeur. Ajoutez une expression à écarter pour demander une relecture.",
    debut: "modèle support" + supportMots + "\n  ",
    saisie: 'écarter "annuler"',
    solution: 'écarter "ce n’est pas"',
    fin: boitesIT + "0" + suiteIT,
    tests: [imprimante, testIT("Un sujet écarté", "Ce n’est pas l’imprimante")],
  },
  {
    titre: "Séparer deux sujets",
    cas: "tri",
    objectif:
      "Une demande contient deux indices d’impression et un indice de réseau. Déclarez les deux sujets incompatibles pour éviter qu’une majorité de mots impose un choix.",
    debut: "modèle support" + supportMots + "\n  ",
    saisie: 'écarter "annuler"',
    solution: "séparer papier reseau",
    fin: boitesIT + "0" + suiteIT,
    tests: [
      testIT("Deux sujets", "imprimante papier et wifi"),
      testIT("Connexion", "internet", "Réseau"),
    ],
  },
  {
    titre: "Reconnaître une faute de frappe",
    cas: "tri",
    objectif:
      "Il manque une lettre dans « imprimnte ». Ajoutez le mot enrichi après le nom du modèle pour utiliser aussi des fragments de mots.",
    debut: "modèle ",
    saisie: "support",
    solution: "support enrichi",
    fin: supportMots + boitesIT + "20" + suiteIT,
    tests: [
      testIT("Une lettre oubliée", "imprimnte", "Impression"),
      testIT("Sans aucun mot", "..."),
    ],
  },
  {
    titre: "Choisir quand relire",
    cas: "tri",
    objectif:
      "Le règlement impose un minimum de 60. Le seuil 100 empêche même les propositions bien étayées. Corrigez cette valeur sans désactiver la séparation des deux sujets.",
    debut:
      "modèle support enrichi" +
      supportMots +
      "\n  séparer papier reseau" +
      boitesIT,
    saisie: "100",
    solution: "60",
    fin: suiteIT,
    tests: [
      testIT("Plusieurs indices", "imprimer une feuille", "Impression"),
      testIT("Deux services", "imprimante et internet"),
    ],
  },
);
