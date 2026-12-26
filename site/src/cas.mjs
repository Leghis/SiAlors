// Les exemples guidés sont des fiches pédagogiques lisibles sans démarrer le moteur.
export const cas = [
  {
    id: "support",
    nom: "Support client",
    titre: "Quand un ticket devient-il prioritaire ?",
    fichier: "priorité",
    param: "Temps écoulé",
    choix: ["1 h", "2 h", "4 h"],
    defaut: 1,
    contexte:
      "Lina attend une réponse. Le robot lui a envoyé un accusé de réception, mais aucun conseiller n’a encore répondu.",
    lignes: [
      "si réponse = inconnue alors vérifier",
      "si réponse = humaine alors conserver",
      'si attente >= 2 h alors proposer "Prioritaire"',
      "sinon conserver",
    ],
    schema: [
      "réponse : choix(aucune, automatique, humaine, inconnue)",
      "attente : durée",
    ],
    donnees: [
      "réponse = automatique, attente = 1 h",
      "réponse = automatique, attente = 2 h",
      "réponse = automatique, attente = 4 h",
    ],
    resultats: [
      ["File standard", "Le délai de deux heures n’est pas encore atteint.", 3],
      [
        "Prioritaire",
        "Deux heures pile suffisent. Un accusé automatique ne remplace pas une réponse humaine.",
        2,
      ],
      [
        "Prioritaire",
        "Lina attend depuis quatre heures sans réponse humaine. Le seuil est dépassé.",
        2,
      ],
    ],
  },
  {
    id: "ia",
    nom: "Agents IA",
    titre: "Qui relit le courriel de l’assistant ?",
    fichier: "relecture",
    param: "Contenu du brouillon",
    choix: ["Texte seul", "Avec un PDF", "Inconnu"],
    defaut: 1,
    contexte:
      "Un assistant prépare un compte rendu pour un client. La messagerie indique le nombre de pièces jointes. Le message reste en brouillon.",
    lignes: [
      "si inventaire = inconnu ou pièces_jointes < 0 alors vérifier",
      'si pièces_jointes > 0 alors proposer "Responsable"',
      'sinon proposer "Auteur"',
    ],
    schema: ["inventaire : choix(connu, inconnu)", "pièces_jointes : entier"],
    donnees: [
      "inventaire = connu, pièces_jointes = 0",
      "inventaire = connu, pièces_jointes = 1",
      "inventaire = inconnu, pièces_jointes = 0",
    ],
    resultats: [
      ["Auteur", "La personne qui a demandé le brouillon peut le relire.", 2],
      [
        "Responsable",
        "Le compte rendu est joint. Un responsable doit le relire avant tout envoi.",
        1,
      ],
      [
        "À vérifier",
        "Le service ne confirme pas la liste des pièces jointes. La première condition bloque la suite.",
        0,
      ],
    ],
  },
  {
    id: "donnees",
    nom: "Données",
    titre: "Faut-il rapprocher ces deux contacts ?",
    fichier: "contacts",
    param: "Données en commun",
    choix: ["Nom seul", "Nom et e-mail", "E-mail seul"],
    defaut: 1,
    contexte:
      "Deux fiches arrivent dans le fichier clients. L’équipe veut repérer les doublons sans fusionner les comptes de deux homonymes.",
    lignes: [
      'si même_nom et même_email alors proposer "Doublon possible"',
      "si même_email alors vérifier",
      "sinon conserver",
    ],
    schema: ["même_nom : booléen", "même_email : booléen"],
    donnees: [
      "même_nom = vrai, même_email = faux",
      "même_nom = vrai, même_email = vrai",
      "même_nom = faux, même_email = vrai",
    ],
    resultats: [
      [
        "Fiches séparées",
        "Le nom seul ne suffit pas à identifier une personne.",
        2,
      ],
      [
        "Doublon possible",
        "Les deux indices concordent. L’équipe peut examiner les fiches avant de les fusionner.",
        0,
      ],
      [
        "À vérifier",
        "Deux noms différents partagent une adresse. Il peut s’agir d’une boîte commune.",
        1,
      ],
    ],
  },
  {
    id: "boutique",
    nom: "E-commerce",
    titre: "À qui confier cette demande de retour ?",
    fichier: "retour",
    param: "État de la commande",
    choix: ["Incomplète", "En boutique", "Partenaire"],
    defaut: 0,
    contexte:
      "Sam demande un retour. La boutique doit d’abord retrouver la commande et identifier le vendeur qui pourra répondre.",
    lignes: [
      'si non complète alors proposer "Demander la référence"',
      'si canal = partenaire alors proposer "Équipe partenaires"',
      'sinon proposer "Service retours"',
    ],
    schema: ["complète : booléen", "canal : choix(boutique, partenaire)"],
    donnees: [
      "complète = faux, canal = boutique",
      "complète = vrai, canal = boutique",
      "complète = vrai, canal = partenaire",
    ],
    resultats: [
      [
        "Demander la référence",
        "Il manque le numéro de commande. La demande reste ouverte.",
        0,
      ],
      [
        "Service retours",
        "La vente a eu lieu dans la boutique. Le dossier est complet.",
        2,
      ],
      [
        "Équipe partenaires",
        "Le vendeur est un partenaire. Son équipe peut maintenant examiner le dossier.",
        1,
      ],
    ],
  },
  {
    id: "devops",
    nom: "DevOps",
    titre: "Faut-il un second avis avant de déployer ?",
    fichier: "déploiement",
    param: "Contexte de la livraison",
    choix: ["En test", "En semaine", "Vendredi"],
    defaut: 2,
    contexte:
      "Une équipe prépare une mise à jour. Elle exige une deuxième relecture le vendredi pour les changements en production.",
    lignes: [
      'si cible = test alors proposer "Essai isolé"',
      'si vendredi alors proposer "Double relecture"',
      'sinon proposer "Relecture habituelle"',
    ],
    schema: ["cible : choix(test, production)", "vendredi : booléen"],
    donnees: [
      "cible = test, vendredi = vrai",
      "cible = production, vendredi = faux",
      "cible = production, vendredi = vrai",
    ],
    resultats: [
      [
        "Essai isolé",
        "La cible est un environnement de test. La première condition suffit.",
        0,
      ],
      [
        "Relecture habituelle",
        "La procédure ordinaire s’applique à cette livraison en semaine.",
        2,
      ],
      [
        "Double relecture",
        "La mise à jour concerne la production un vendredi. Aucun déploiement n’est lancé.",
        1,
      ],
    ],
  },
  {
    id: "apprendre",
    nom: "Apprentissage",
    titre: "« Dès » et « après », quelle différence ?",
    fichier: "borne",
    param: "Durée du trajet",
    choix: ["59 min", "60 min", "61 min"],
    defaut: 1,
    contexte:
      "Un élève doit distinguer un trajet de plus d’une heure d’un trajet d’une heure exactement. Deux comparaisons suffisent.",
    lignes: [
      'si trajet > 1 h alors proposer "Plus d’une heure"',
      'si trajet = 1 h alors proposer "Une heure pile"',
      'sinon proposer "Moins d’une heure"',
    ],
    schema: ["trajet : durée"],
    donnees: ["trajet = 59 min", "trajet = 60 min", "trajet = 61 min"],
    resultats: [
      [
        "Moins d’une heure",
        "Les deux conditions sont fausses. La ligne « sinon » donne le résultat.",
        2,
      ],
      [
        "Une heure pile",
        "Soixante minutes valent une heure. Le signe > exclut l’égalité, la deuxième condition la reconnaît.",
        1,
      ],
      [
        "Plus d’une heure",
        "Le trajet dépasse une heure. La première condition est vraie.",
        0,
      ],
    ],
  },
];
export function source(c) {
  if (c.programme) return c.programme;
  const declarations = c.schema.map((s) => "  entrée " + s).join("\n");
  const conditions = c.lignes.map((s) => "  " + s).join("\n");
  const tests = c.donnees.map((d, i) => {
    const ligne = c.lignes[c.resultats[i][2]];
    const verdict = ligne.includes(" alors ")
      ? ligne.split(" alors ")[1]
      : ligne.slice(6);
    return (
      'exemple "' +
      c.choix[i] +
      '"\n  avec ' +
      d +
      "\n  alors " +
      verdict +
      "\nfin"
    );
  });
  return (
    "règle " +
    c.fichier +
    "\n" +
    declarations +
    "\n" +
    conditions +
    "\nfin\n\n" +
    tests.join("\n\n") +
    "\n"
  );
}
