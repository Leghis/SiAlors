import { readFileSync } from "node:fs";
import { action, arrow, e } from "./outils.mjs";
const lire = (nom) =>
  readFileSync(
    new URL(
      "../../projets/programmes/" + nom + "/principal.sialors",
      import.meta.url,
    ),
    "utf8",
  );
export const bonjour={nom:"Bonjour",fichier:"bonjour",titre:"Dire bonjour",objectif:"Exécutez ces trois lignes. Remplacez ensuite le mot Bonjour entre les guillemets par un message de votre choix.",indice:"programme ouvre votre fichier. Le mot afficher envoie le texte à l’écran. Le mot fin ferme le programme.",source:'programme accueil\n  afficher "Bonjour"\nfin'};
export const libre={nom:"Page blanche",fichier:"mon-programme",titre:"Programme libre",objectif:"Écrivez ici votre propre programme. Testez chaque petite modification. Le navigateur ne lit ni les fichiers de votre ordinateur ni le réseau.",indice:"Commencez par programme suivi d’un nom. Sur la ligne suivante, écrivez afficher 2 + 3. Terminez par fin.",source:""};
export const exercices = [
  {
    nom: "Le devis",
    fichier: "panier",
    titre: "500 lignes à additionner",
    objectif:
      "Chaque ligne contient deux articles à 3 €. Lancez le programme, puis remplacez 500 par 250 pour voir le total changer.",
    indice:
      "Le montant est calculé en centimes. La fonction total additionne prix × quantité. La commande afficher présente le montant en euros.",
    source: lire("panier"),
    attendu: "3000,00 EUR",
  },
  {
    nom: "01 · Une valeur",
    fichier: "prix",
    titre: "Combien coûtent trois cahiers ?",
    objectif:
      "Un cahier coûte 250 centimes. Modifiez la quantité pour en acheter trois. Le résultat attendu est 7,50 EUR.",
    indice:
      "Le mot soit donne un nom à une valeur. Ici, remplacez uniquement le 1 de la quantité par 3.",
    source: `programme cahiers
  soit prix = 250
  soit quantite = 1
  afficher monnaie(prix * quantite, "EUR")
fin`,
    avant: "quantite = 1",
    apres: "quantite = 3",
    attendu: "7,50 EUR",
  },
  {
    nom: "02 · Une boucle",
    fichier: "colis",
    titre: "Combien de colis au total ?",
    objectif:
      "Trois arrivages apportent 2, 5 et 7 colis. Le programme ne retient que le dernier. Corrigez le calcul pour en compter 14.",
    indice:
      "À chaque passage, ajoutez l’arrivage au total précédent. Le mot devient change la valeur d’une variable.",
    source: `programme colis
  variable total = 0
  pour chaque arrivage dans [2, 5, 7]
    total devient arrivage
  fin
  afficher total
fin`,
    avant: "devient arrivage",
    apres: "devient total + arrivage",
    attendu: "14",
  },
  {
    nom: "03 · Une fonction",
    fichier: "billets",
    titre: "Réutiliser le prix d’une place",
    objectif:
      "Une place vaut 12 €. La fonction doit calculer le prix de quatre places, soit 48 €. Elle doit aussi savoir calculer le prix de deux places.",
    indice:
      "La fonction reçoit le nombre de places. Multipliez ce nombre par le prix unitaire. Le test vérifie une autre quantité.",
    source: `fonction prix(places : entier) : entier
  retourner 12
fin
programme billets
  afficher prix(4)
fin
test "Deux places"
  vérifier prix(2) = 24
fin`,
    avant: "retourner 12",
    apres: "retourner 12 * places",
    attendu: "48",
  },
  {
    nom: "04 · Un test",
    fichier: "livraison",
    titre: "Dès 50 € ou au-delà ?",
    objectif:
      "La livraison est gratuite dès 50 € inclus. Le test à la limite échoue. Corrigez la condition sans changer les tests.",
    indice:
      "Le signe > exclut la valeur exacte. Ajoutez le signe = pour inclure 50.",
    source: `fonction gratuit(montant : entier) : booléen = montant > 50
programme livraison
  afficher gratuit(50)
fin
test "La limite compte"
  vérifier gratuit(50)
  vérifier non gratuit(49)
fin`,
    avant: "montant > 50",
    apres: "montant >= 50",
    attendu: "vrai",
  },
  {
    nom: "Trier",
    fichier: "tri",
    titre: "Trier un catalogue",
    objectif:
      "Écartez les prix nuls, rangez les autres dans l’ordre et comptez combien de fois revient le prix de 3,15 €. Essayez un troisième exemplaire.",
    indice:
      "Le module series filtre les prix. Une boucle décale les éléments pour les ranger. Un dictionnaire associe chaque prix au nombre de fois où il apparaît.",
    source: lire("tri"),
    attendu: "1,12 EUR\n2,10 EUR\n3,15 EUR\n3,15 EUR\n2",
  },
  {
    nom: "Parcourir",
    fichier: "trajet",
    titre: "Trouver son chemin",
    objectif:
      "La route A mène à B, puis B ramène à A. Peut-on atteindre C ? Et D ? Ajoutez un lien de C à D et comparez les deux réponses.",
    indice:
      "L’ensemble vus mémorise les lieux déjà visités. On évite ainsi de tourner en rond. La liste file conserve les lieux à explorer.",
    source: lire("trajet"),
    attendu: "vrai\nfaux",
  },
];
export const programmes = `<section class="wrap code08">
<div class="titre08"><h1>Éditeur libre</h1><a class="textlink" href="/formation">Me guider pas à pas ${arrow()}</a></div>
<div id="exercices" class="choix-code">
<label>Programme<select id="modele08">
<option value="-1">Bonjour</option><option value="-2">Page blanche</option>
${exercices.map((x,i)=>`<option data-prog="${i}" value="${i}">${e(x.nom)}</option>`).join("")}
</select></label>
<button id="libre08" class="discret" aria-pressed="false">Page blanche</button>
</div>
<div class="plan08"><div class="source08"><div class="fichier08"><label for="source08">bonjour.sialors</label><button id="restaurer08">Rétablir</button></div>
<textarea spellcheck="false" id="source08" autocapitalize="off" autocomplete="off" autocorrect="off" maxlength="65536" rows="7" aria-describedby="consigne08">${e(bonjour.source)}</textarea>
<div class="barre08"><button id="lancer08">Exécuter <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path fill="currentColor" d="M3 1l11 7-11 7Z"/></svg></button><button id="export08">Télécharger le fichier</button></div></div>
<div class="marge08"><div class="fiche08">
<p class="eyebrow" id="position08">Exemple libre</p><h2 id="titre08">${e(bonjour.titre)}</h2><p id="consigne08">${e(bonjour.objectif)}</p>
<button id="modifier08" hidden>Sélectionner 500 dans le code</button><details id="aide08"><summary>Comprendre le programme</summary><p>${e(bonjour.indice)}</p><button id="solution08" hidden>Voir la correction</button></details></div>
<section class="ticket08" aria-label="Résultat du programme" aria-live="polite"><p class="eyebrow">Résultat</p><output id="reponse08">À calculer</output><p id="etat08">Choisissez « Exécuter » pour voir le résultat.</p><button id="erreur08" hidden>Revenir à la ligne</button><button id="suite08" hidden>Exercice suivant</button></section></div></div>
<p class="bas08"><span id="suivi08">0 / 4 exercices réussis</span><a href="/guide#programmes">Lire la syntaxe</a><a href="/compilateur">Comprendre la compilation</a><a href="/installer">Installer SiAlors</a></p>
<details class="aide-longue" id="ordinateur"><summary>Continuer sur mon ordinateur</summary><section class="local08"><div><p class="eyebrow">Sur votre ordinateur</p><h2>Du fichier à l’application.</h2><p>Avec la commande SiAlors installée, créez un devis en deux fichiers. Le premier lit une commande, le second additionne les prix. Deux tests vérifient le calcul avant la distribution.</p><p>La dernière commande crée un exécutable pour votre système. Lancez-le dans le dossier qui contient <code>commandes.csv</code> avec l’autorisation <code>--lire commandes.csv</code>.</p>
${action("/technique#projet08", "Découvrir les commandes", "textlink")}</div>
<div class="console08"><p>Terminal · Projet de démonstration</p><pre><code>sialors creer boutique
sialors tester boutique
sialors executer boutique --lire commandes.csv
sialors construire boutique devis</code></pre><p>Les deux lignes du fichier fourni donnent 24,00 EUR. Un autre fichier reste inaccessible sans droit explicite.</p></div></section></details></section>
<div class="wrap r2-bande"><span>Étape suivante</span><a href="/types">Transformer une liste et comprendre les types ↗</a></div>
<script type="module" src="/editeur.mjs"></script>`;
const mesures = JSON.parse(
  readFileSync(
    new URL("../../docs/mesures/programmes.json", import.meta.url),
    "utf8",
  ),
);
const titres = {
  cumul: "Additionner les numéros",
  energie: "Sommer les carrés",
  inventaire: "Compter 97 références",
  remises: "Appliquer une remise",
};
const colonnes = ["SiAlors", "Reference", "Go", "JavaScript", "Python"];
export const mesuresProgrammes = `<section class="bande-texte" id="mesures08"><p class="eyebrow">1.0 · Programmes autonomes</p><h2>Et pour un calcul écrit de zéro ?</h2><p>Quatre programmes parcourent 10 000 valeurs. Chaque calcul repart de zéro. Les médianes ci-dessous sont en microsecondes, soit des millionièmes de seconde. Plus la valeur est petite, plus le calcul est rapide.</p><div class="mesure08" tabindex="0" role="region" aria-label="Durées des programmes"><table><thead><tr><th>Calcul</th><th>SiAlors</th><th>Sans optimisation</th><th>Go</th><th>JavaScript</th><th>Python</th></tr></thead><tbody>${mesures.cas
  .map(
    (c) =>
      `<tr><th scope="row">${titres[c.id]}</th>${colonnes
        .map((k) => {
          const t = c.mesures[k].slice().sort((a, b) => a - b);
          if (
            t.length !== 100 ||
            (t[49] + t[50]) / 2 !== c.stats[k].p50 ||
            t[94] !== c.stats[k].p95
          )
            throw Error("Mesures incorrectes");
          return `<td>${(c.stats[k].p50 / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}</td>`;
        })
        .join("")}</tr>`,
  )
  .join("")}</tbody></table></div>
<p>La colonne « Sans optimisation » utilise le même langage avec l’exécution de référence. SiAlors reconnaît les deux sommes et le comptage périodique. Une formule ou un décompte par période remplace alors des milliers de tours. Le témoin Go historique parcourt toujours les valeurs. Le gain vient de cette différence d’algorithme. Pour les remises, la machine additionne aussi chaque tranche dont le prix reste du même côté du seuil.</p><p>Cent essais après échauffement sur le Mac M3. La compilation et le lancement sont exclus. Les versions comparées vérifient toutes les sorties, dont les 97 compteurs, hors chronomètre. Le dernier cas déduit 2 € par achat à partir de 50 €. Un indice de départ négatif ou un risque de dépassement fait reprendre le calcul ligne par ligne. Les contrôles de dépassement et les budgets du moteur restent actifs.</p><a href="/programmes.json" class="textlink">Consulter les mesures et les résultats</a></section>`;
