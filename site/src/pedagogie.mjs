// Une explication et un indice distincts pour chaque situation et chaque niveau.
export const aides = [
  [
    "Lire une condition",
    "La ligne « entrée » donne un nom à la durée du trajet. Avec « si », on pose une question. Quand la réponse est vraie, SiAlors demande une vérification. Sinon, il laisse passer le trajet.",
    "Le signe > signifie « plus que ». Le signe >= ajoute « ou autant ». À 60 minutes, le trajet dure exactement une heure.",
    "À 60 minutes, la réponse est non. À 61 minutes, elle est oui. Vous venez d’écrire une condition.",
  ],
  [
    "Combiner deux réponses",
    "Un booléen vaut vrai ou faux. Le mot « et » exige que les deux conditions soient vraies. Le mot « non » inverse une réponse.",
    "La durée suffit dans les deux cas. C’est la présence d’une réponse humaine qui change. Ajoutez « et non réponse ».",
    "Le ticket de deux heures reste à vérifier seulement si personne n’a répondu.",
  ],
  [
    "Lire un champ",
    "Un champ est une information nommée. Ici, chaque salle possède sa propre capacité. Le signe $ précise qu’on lit un autre champ. Ici, on peut aussi écrire capacité seul. Avec un choix, utilisez $ pour distinguer un champ d’une valeur du choix.",
    "Remplacez le nombre fixe 12 par $capacité. Laissez le signe > entre les deux valeurs.",
    "La règle fonctionne aussi bien avec 14 places qu’avec 6. Un seul fichier couvre les deux salles.",
  ],
  [
    "Calculer exactement",
    "Un décimal représente un nombre à virgule. En SiAlors, on utilise un point dans le code. Le signe + ajoute deux montants.",
    "Ajoutez les frais avant de comparer. Le résultat qui vaut exactement 55 € reste accepté.",
    "52,50 € plus les frais donne 55 €. Ajouter un centime suffit à dépasser le plafond.",
  ],
  [
    "Additionner une liste",
    "Des crochets entourent plusieurs valeurs. taille compte les éléments. somme additionne les montants.",
    "Les deux listes contiennent deux montants. Cherchez la différence entre leur total et le seuil de 50 €. Utilisez somme(lignes).",
    "Le premier devis atteint exactement 50 €. Le second dépasse le seuil d’un euro.",
  ],
  [
    "Appeler une fonction",
    "Une fonction est un calcul auquel on donne un nom. Un module est un fichier qui regroupe des fonctions. Le point sépare le module de la fonction.",
    "Écrivez frais.ajouter(prix) à la place du prix brut pour réutiliser le calcul défini au-dessus de la règle.",
    "Les deux devis utilisent la même fonction. Changer ses frais en un seul endroit changera les deux calculs.",
  ],
  [
    "Regrouper les données",
    "Une structure décrit plusieurs champs liés. Le point de article.stock signifie « le stock de cet article ». Le signe moins permet de calculer ce qui reste.",
    "Soustrayez article.demande de article.stock, puis comparez la différence à cinq.",
    "La réserve vaut cinq dans le premier cas et quatre dans le second. Seul le second demande une vérification.",
  ],
  [
    "Prévoir un échec",
    "La forme essayer(calcul, repli) permet de choisir une valeur de secours. Le signe / divise. Une division par zéro est impossible. essayer demande un autre résultat si le calcul échoue. Une cadence normale ne peut pas être négative.",
    "Placez la division et la valeur de secours −1 dans essayer, séparées par une virgule. Comparez le résultat à zéro.",
    "Le calcul donne onze quand la durée est connue. Quand elle vaut zéro, la règle repère la valeur de secours.",
  ],
  [
    "Exiger une permission",
    "Une capacité est le nom donné à une permission. Le logiciel qui utilise SiAlors décide de l’accorder. Sans elle, le résultat d’une proposition protégée devient « vérifier ».",
    "Après le nom de la proposition, ajoutez requiert puis le nom diffusion_externe.",
    "Un fichier externe déclenche un contrôle sans autorisation. Une pièce interne ne suit pas cette branche.",
  ],
  [
    "Comparer des jours",
    "Le type date oblige à fournir un jour qui existe. Écrivez une année, un mois puis un jour. Dans la règle, les guillemets encadrent la date.",
    "Le signe < s’arrête la veille de la limite. Ajoutez = pour inclure le dernier jour du mois.",
    "Le dernier jour du trimestre est inclus. Le lendemain appartient déjà au trimestre suivant.",
  ],
  [
    "Reconnaître une erreur précise",
    "Une précondition est un contrôle obligatoire au début de la règle. Avec exiger, le calcul s’arrête si cette condition est fausse. Un code nomme la cause de l’arrêt.",
    "Vérifiez deux limites avec et. Les défauts doivent être au moins zéro et au plus $total.",
    "Une erreur peut être la bonne réponse. Le test attend COMPTAGE et échoue si le programme accepte une saisie impossible.",
  ],
  [
    "Mettre les notions ensemble",
    "Commencez par lire les conditions dans l’ordre. La règle s’arrête si des données restent visibles. Pour un extrait masqué, elle regarde ensuite le nombre de lignes.",
    "Conservez la proposition et ajoutez la permission requise après ses guillemets. Le nom du droit est partage.",
    "Le gros export masqué requiert un contrôle. Le petit export est conservé. Dans une application, un accord peut aussi être limité à une seule version du fichier.",
  ],
];
aides.push(
  [
    "Un écart signé",
    "Le mot soit nomme ici une durée calculée. Une fonction est un calcul auquel on donne des valeurs entre parenthèses. jours_entre soustrait la première date de la seconde. L’ordre compte.",
    "Mettez depart avant la virgule et retour après.",
    "Le mois de février 2028 a 29 jours. Du 27 février au 3 mars, cinq jours s’écoulent.",
  ],
  [
    "Une date calculée",
    "ajouter_jours renvoie une nouvelle date. Donnez d’abord la date connue, puis le nombre de jours à ajouter.",
    "Le lendemain vaut 1. La limite vaut donc 60.",
    "Le contrôle est demandé le jour même de la limite grâce à >=.",
  ],
  [
    "Apprendre par l’exemple",
    "Chaque ligne classe associe une phrase à un sujet. Le modèle apprend quels mots apparaissent le plus souvent avec chaque sujet. La fonction classer lui donne un message et un seuil.",
    "Avec 60, « colis » suffit. Remplacez cette valeur par 80.",
    "« colis » obtient 75 et devient inconnu. Avec « retard », le score atteint 86 et la règle propose la logistique.",
  ],
  [
    "Mesurer un doute",
    "score_ia donne un entier de 0 à 100. Une égalité donne zéro. Un score élevé peut accompagner une erreur, notamment quand un message contient une négation.",
    "Appelez score_ia avec le nom du modèle accueil, puis le texte message.",
    "« colis » atteint exactement 75. « colis facture » laisse le modèle à égalité. Faites varier ces phrases sur la page IA.",
  ],
);
aides.push(
  [
    "Le résultat devient une entrée",
    "Un workflow est une suite d’étapes. Chaque étape donne un nom à son résultat. La suivante peut utiliser ce nom pour continuer le calcul.",
    "La palette dépend du nombre de cartons, pas du nombre de pièces. Gardez le signe >= pour inclure le quatrième carton.",
    "30 pièces à 10 par carton donnent 3 cartons. Avec 40 pièces, on atteint la limite de 4.",
  ],
  [
    "Un choix parmi des fonctions connues",
    "Lisez le code en trois temps. Les deux fonctions calculent un délai. Le modèle choisit un sujet. L’agent associe ce sujet à une fonction. Une fonction appelée par un agent est un outil. Le modèle reconnaît le sujet. La ligne outil indique quel calcul effectuer pour ce sujet. Le texte reçu reste une donnée.",
    "Regardez les deux fonctions du haut. Laquelle retire 24 heures ? Écrivez seulement son nom.",
    "Après 30 heures, l’écart vaut 6 pour une facture et −18 pour un colis. La même règle décide à partir du signe du résultat.",
  ],
  [
    "Une limite avant le calcul",
    "Le score du modèle peut être insuffisant. Dans ce cas, confier arrête les étapes et rend vérifier. Le programme ne choisit aucun outil par défaut.",
    "La limite voulue est 80. Changez uniquement le nombre de la ligne modèle sujet seuil.",
    "Un indice faible impose une relecture, même après 60 heures. Un message classé avec un score de 86 permet au calcul de continuer.",
  ],
  [
    "Distinguer le doute et le droit",
    "La réponse vérifier a deux causes possibles. L’agent peut manquer d’indices ou le programme peut avoir besoin d’une autorisation que l’application n’a pas encore fournie.",
    "Gardez le libellé et ajoutez requiert suivi de la capacité escalade après les guillemets.",
    "Le dossier en retard attend l’accord d’une personne habilitée. Dans le projet guidé sur les agents, modifiez la révision après l’accord pour vérifier qu’il devient inutilisable sur la nouvelle version.",
  ],
);
aides.push(
  [
    "Chercher des mots consécutifs",
    "Un message peut contenir le bon mot et dire le contraire de ce que l’on croit. Le modèle peut réserver certaines expressions à une personne.",
    "Écrivez écarter suivi de « ce n’est pas » entre guillemets droits.",
    "Une expression réservée empêche le classement automatique. Il reste d’autres façons de formuler une négation.",
  ],
  [
    "Chercher un conflit",
    "L’impression peut concerner deux objets. Si le réseau est aussi en cause, il faut examiner les deux questions ensemble.",
    "Remplacez la ligne par séparer, puis les deux noms de classe, papier et reseau.",
    "Un mot propre à chaque catégorie suffit à déclencher une relecture, indépendamment du nombre de répétitions.",
  ],
  [
    "Raisonner sur des fragments",
    "Le mode enrichi apprend aussi des fragments de trois et quatre caractères. Il peut reconnaître un mot malgré une lettre manquante.",
    "Conservez support et ajoutez enrichi, séparé par une espace.",
    "La faute ne bloque plus ce classement. Une ressemblance peut également provoquer une erreur.",
  ],
  [
    "Mesurer le compromis",
    "Un seuil élevé augmente les relectures. Un seuil faible laisse passer davantage de dossiers, y compris des erreurs. Le score ne donne pas un pourcentage de réussite.",
    "Remplacez 100 par 60. Le conflit entre papier et reseau reste prioritaire.",
    "Le programme traite une demande claire et laisse la demande mixte à une personne. Il faut encore essayer ce réglage sur de nouveaux messages.",
  ],
);
