// Dans chaque série, l'ordre est celui des tests du programme.
// La situation reste compréhensible sans notation informatique.
export const situations = {
  piste: [
    "Au feu rouge, la voie de gauche est libre mais le chantier ferme celle de droite.",
    "Le feu est vert et la voie de droite est dégagée. Il y a du monde à gauche.",
    "La voie de droite est fermée et la voie de gauche est libre. Le feu est vert.",
  ],
  cible: [
    "Les tests passent, mais le programme lit un fichier.",
    "Le calcul est compatible. Cette machine ne dispose pas de compilateur C.",
    "Le programme est compatible, testé, sans accès et le poste dispose du compilateur C.",
  ],
  restaurer: [
    "Une copie de dix relevés existe. Impossible d’en lire le contenu.",
    "Neuf observations ont été relues sur les dix attendues.",
    "Les dix observations sont présentes et lisibles.",
  ],
  echeancier: [
    "Le client se manifeste le 29 février, après 119 minutes dans la file.",
    "La même demande attend exactement deux heures.",
    "La demande arrive le 1er mars, sans attente.",
  ],
  periode: [
    "Le premier jour de la période, le retour atteint exactement dix euros.",
    "Le 31 mars, le montant dépasse la limite d’un millionième.",
    "Le retour est dans la période mais appartient à un autre compte.",
  ],
  rapprochement: [
    "Le reçu et l’événement sont présents. Les deux sommes sont identiques.",
    "Une échéance enregistrée après la migration doit être relue.",
    "Les deux sommes diffèrent d’un millionième.",
  ],
  vigilance: [
    "La boutique vient de passer de 100 à 200 demandes en une journée.",
    "Deux jours de suite, 200 puis 202 retours ont été comptés.",
    "Quatre jours autour de 200 demandes confirment le changement.",
  ],
  concordance: [
    "Le message est ambigu, malgré un score de 100.",
    "Les avis datent de cinq minutes exactement.",
    "Le moins net des deux avis atteint 60. Il reste une seconde.",
  ],
  recours: [
    "Un colis est en retard. Le client attend depuis 30 heures.",
    "La question porte sur le montant du paiement. Elle date de 30 heures.",
    "Une demande de 90 heures contient « colis facture ».",
  ],
  colisage: [
    "30 pièces, avec 10 places par carton.",
    "40 pièces, avec 10 places par carton.",
    "32 pièces à répartir dans des cartons de 10.",
  ],
  relais: [
    "Un logiciel est en panne totale depuis 12 heures.",
    "Une question ordinaire sur un écran attend depuis 12 heures.",
    "Le dossier mentionne l’ordinateur et l’écran sans préciser la panne.",
  ],

  tri: [
    "Une cliente demande où est son colis en retard.",
    "Un client pose une question sur le montant du paiement.",
    "Le message urgent contient seulement « colis facture ».",
  ],
  location: [
    "Le prêt court du 27 février au 3 mars 2028.",
    "Le même matériel est rendu le 4 mars 2028.",
    "Le départ est saisi en mars et le retour en février de la même année.",
  ],
  entretien: [
    "Révisée le 1er janvier 2028, la machine est revue le 29 février.",
    "La visite a lieu le 1er mars 2028, soixante jours après la révision.",
    "La visite du 1er avril arrive après la date prévue.",
  ],
  achats: [
    "La commande porte sur quatre articles à 500 €.",
    "Cinq articles à 500 € sont demandés sans permission particulière.",
    "Le prix de trois articles a été saisi à zéro.",
  ],

  echeance: [
    "Le contrat expire le 18 février 2027. Le renouvellement a déjà été signé.",
    "Le contrat expire le 31 mars 2027 et reste à renouveler.",
    "Le contrat non renouvelé expire le 1er avril 2027.",
  ],
  export: [
    "Des données restent visibles sur cet extrait de 20 lignes.",
    "L’extrait comporte 120 lignes masquées. Le droit de partage manque.",
    "Les 99 lignes ont été masquées. L’extrait reste sous le seuil de relecture.",
  ],
  qualite: [
    "L’équipe relève trois pièces défectueuses sur les 200 contrôlées.",
    "Sur les 200 pièces contrôlées, quatre présentent un défaut.",
    "La saisie indique 201 pièces défectueuses pour 200 contrôlées.",
  ],
  reserve: [
    "Sur douze exemplaires en stock, un client en commande sept.",
    "Un client commande huit exemplaires sur les douze disponibles.",
    "Un client demande treize exemplaires. Il n’y en a que douze.",
  ],
  diffusion: [
    "Un message interne contient une pièce jointe.",
    "Le destinataire est externe et le brouillon contient un fichier. Aucune capacité n’a été accordée.",
    "Le brouillon destiné à un client ne contient aucun fichier.",
  ],
  rendement: [
    "Le lot compte 48 pièces produites en quatre heures.",
    "Le lot compte 44 pièces produites en quatre heures.",
    "Le lot compte 44 pièces, mais la durée saisie est nulle.",
  ],
  support: [
    "Lina a écrit il y a une heure. Seul un robot a répondu.",
    "Lina attend depuis deux heures pile. Elle a reçu un accusé automatique.",
    "Quatre heures ont passé depuis le message de Lina. Seul le robot lui a répondu.",
  ],
  ia: [
    "Le brouillon est prêt. La messagerie confirme qu’il ne contient aucun fichier.",
    "La messagerie trouve un PDF joint au brouillon de réponse.",
    "La messagerie ne parvient pas à vérifier la présence de pièces jointes.",
  ],
  donnees: [
    "Deux clients ont le même nom, mais des adresses e-mail différentes.",
    "Le nom et l’adresse e-mail concordent dans les deux fiches.",
    "Deux proches utilisent la même boîte de réception avec des noms différents.",
  ],
  boutique: [
    "Sam a acheté en boutique. Il manque le numéro de commande.",
    "La référence est présente et l’achat vient de la boutique.",
    "La référence est présente, mais la vente a eu lieu chez un partenaire.",
  ],
  devops: [
    "Vendredi, une équipe prépare un essai sur une copie du service.",
    "Mardi, la nouvelle version concerne le service utilisé par les clients.",
    "Vendredi, une mise à jour va modifier le service utilisé par les clients.",
  ],
  apprendre: [
    "Le bus a mis 59 minutes. Le trajet a-t-il dépassé une heure ?",
    "Le trajet a duré 60 minutes exactement. Est-ce plus d’une heure ?",
    "Le bus a mis 61 minutes pour rejoindre le terminus.",
  ],
  livraison: [
    "Le colis est arrivé avec 50 minutes de retard. La remise est confirmée.",
    "Le colis est encore en route. Le livreur prévoit 30 minutes de retard.",
    "Le retard estimé est de 45 minutes, mais le suivi du colis est indisponible.",
  ],
  stock: [
    "Il reste deux exemplaires en boutique. Le fournisseur a déjà confirmé une livraison.",
    "Il reste deux exemplaires et aucune livraison n’est prévue.",
    "Il reste exactement cinq exemplaires. Aucun réassort n’est en cours.",
  ],
  devis: [
    "Une offre standard comporte 14,99 % de remise.",
    "L’offre est sur mesure, avec une remise de 14,99 %.",
    "Une offre standard atteint précisément 15 % de remise.",
  ],
  intervention: [
    "La machine est identifiée et un technicien a déjà un dossier ouvert.",
    "La machine est identifiée. Aucune intervention n’est en cours.",
    "Une intervention existe, mais le signalement ne donne pas le numéro de la machine.",
  ],
  synthese: [
    "L’IA remet une synthèse sans citer de document.",
    "Le résumé cite trois documents. L’équipe ne peut pas ouvrir l’un d’eux.",
    "Les trois sources mentionnées sont accessibles à la personne chargée de la relecture.",
  ],
  publication: [
    "L’article a été approuvé hier. Une phrase vient de changer.",
    "La version approuvée hier est restée identique.",
    "L’auteur a fini sa première version. Personne ne l’a encore approuvée.",
  ],
  assistant: [
    "Un utilisateur demande à consulter une tâche.",
    "L’assistant propose de changer la date de la tâche.",
    "L’application ne reconnaît pas l’opération demandée par l’assistant.",
  ],
  import: [
    "La fiche contient un nom de produit, mais aucune référence fournisseur.",
    "La référence est disponible. Le nom du produit manque.",
    "Le nom du produit et sa référence sont tous les deux présents.",
  ],
  incidents: [
    "Le service ralentit depuis dix minutes. Une équipe suit déjà l’incident.",
    "Le service ralentit depuis exactement cinq minutes sans aucun suivi.",
    "Le ralentissement a commencé il y a 45 secondes. Aucun dossier n’est ouvert.",
  ],
  langue: [
    "Le compte est en anglais. Le client demande explicitement une réponse en français.",
    "Le client ne précise aucune préférence. Son compte est en anglais.",
    "Le client ne précise aucune langue et celle du compte est inconnue.",
  ],
  formation: [
    "La personne commence sa formation et n’a terminé aucun module.",
    "La personne a terminé l’introduction. L’exercice reste à faire.",
    "La plateforme signale un exercice terminé alors que l’introduction obligatoire manque.",
  ],
  reparation: [
    "Deux interventions de 20 € et 30 € sont facturées. La troisième est sous garantie. Le plafond est de 55 €.",
    "Deux interventions coûtent 20 € et 30 €. La troisième est gratuite. Le plafond est de 54,99 €.",
    "Le devis ne comporte encore aucune ligne. Son plafond est de 55 €.",
  ],
  reservation: [
    "Douze personnes sont attendues dans une salle de douze places.",
    "Un collègue s’ajoute au groupe. Il faut maintenant treize places.",
    "La demande indique zéro participant. La salle dispose de douze places.",
  ],
};
