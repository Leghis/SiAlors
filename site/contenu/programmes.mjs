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
export const libre={nom:"Page blanche",fichier:"mon-programme",titre:"Programme libre",objectif:"Tapez p puis Entrée pour commencer un programme. Avec Tab, passez du nom au message à afficher. Le code reste dans votre navigateur.",indice:"Dans une page vide, tapez cale puis choisissez calendrier. Avec Ctrl + Espace ou Compléter, explorez les fonctions de temps. Échap ferme la liste. Le bouton Auto permet de garder seulement les suggestions à la demande.",source:""};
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
    fichier: "vitesse",
    titre: "Combien de mètres en trois minutes ?",
    objectif:
      "Un train miniature parcourt 250 mètres par minute. Modifiez la durée pour obtenir la distance parcourue en trois minutes.",
    indice:
      "Le mot soit donne un nom à une valeur. Remplacez le 1 de la durée par 3. La ligne 4 multiplie les deux entiers.",
    source: `programme vitesse
  soit metres = 250
  soit minutes = 1
  afficher metres * minutes
fin`,
    avant: "minutes = 1",
    apres: "minutes = 3",
    attendu: "750",
  },
  {
    nom: "02 · Une boucle",
    fichier: "observatoire",
    titre: "Combien d’étoiles filantes ?",
    objectif:
      "Trois observateurs comptent 2, 5 et 7 étoiles dans trois zones du ciel. Le programme ne retient que le dernier relevé. Corrigez le calcul pour obtenir le total de 14.",
    indice:
      "À chaque passage, ajoutez le relevé au total précédent. Le mot devient change la valeur d’une variable.",
    source: `programme observatoire
  variable total = 0
  pour chaque releve dans [2, 5, 7]
    total devient releve
  fin
  afficher total
fin`,
    avant: "devient releve",
    apres: "devient total + releve",
    attendu: "14",
  },
  {
    nom: "03 · Une fonction",
    fichier: "grille",
    titre: "Compter les pixels d’une grille",
    objectif:
      "Une grille contient 12 pixels par ligne. Comptez les pixels de quatre lignes. La fonction doit aussi marcher avec deux lignes.",
    indice:
      "La fonction reçoit le nombre de lignes. Multipliez ce nombre par la largeur. Le test vérifie une autre hauteur.",
    source: `fonction pixels(lignes : entier) : entier
  retourner 12
fin
programme grille
  afficher pixels(4)
fin
test "Deux lignes"
  vérifier pixels(2) = 24
fin`,
    avant: "retourner 12",
    apres: "retourner 12 * lignes",
    attendu: "48",
  },
  {
    nom: "04 · Un test",
    fichier: "sonde",
    titre: "Quand allumer le témoin ?",
    objectif:
      "Une sonde allume un témoin dès 50 degrés inclus. Le test à la limite échoue. Corrigez la condition sans changer les tests.",
    indice:
      "Le signe > exclut la valeur exacte. Ajoutez le signe = pour inclure 50.",
    source: `fonction allumer(degres : entier) : booléen = degres > 50
programme sonde
  afficher allumer(50)
fin
test "La limite compte"
  vérifier allumer(50)
  vérifier non allumer(49)
fin`,
    avant: "degres > 50",
    apres: "degres >= 50",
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
export const programmes = `<section class="wrap code08" id="libre">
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
<details class="aide-longue" id="completer"><summary>Compléter au clavier et sur écran tactile</summary>
<p>Les suggestions s’ouvrent dès la première lettre ou après le point d’un module importé. La liste explique les mots disponibles ici. Choisissez avec les flèches et Entrée, ou touchez la proposition. Dans un bloc, Tab et Maj + Tab changent de champ. Avec Échap, reprenez la saisie sans insérer de texte.</p>
<p>Sur une page blanche, essayez <code>parallèle</code>, <code>prévision</code>, <code>calendrier</code> ou <code>service</code>. Les premiers modèles affichent un résultat. Le dernier déclare une route HTTP. Son démarrage demande un terminal.</p>
<p>Essayez <code>fonc</code> sur une ligne vide. Validez la fonction et passez au paramètre avec Tab. Remplacez <code>x</code> par <code>distance</code> et appuyez à nouveau sur Tab. Le calcul reprend le nom que vous venez de choisir. Le même principe s’applique à une boucle et à l’entrée d’une règle.</p>
<p>Dans un programme, la liste peut reprendre une collection déjà déclarée ou proposer les champs d’une structure lue en JSON. Après <code>réseau.</code>, les opérations proposées dépendent des connexions déclarées. Une suggestion ne donne aucune permission.</p>
<p>La liste ignore les commentaires et les chaînes. Le bouton <strong>Compléter</strong> et Ctrl + Espace fonctionnent aussi quand Auto est désactivé. L’aide s’appuie sur les lignes précédentes et les autres fichiers du projet ouverts dans l’atelier. Elle peut se tromper si une déclaration est incomplète. Exécutez toujours le programme pour vérifier les types et les résultats.</p>
<div class="actions">${action("/echeances#calendrier","Essayer avec une date","textlink")}</div>
</details>
<details class="aide-longue" id="ordinateur"><summary>Continuer sur mon ordinateur</summary><section class="local08"><div><p class="eyebrow">Sur votre ordinateur</p><h2>Du fichier à l’application.</h2><p>Créez un dossier, ouvrez <code>principal.sialors</code> et lisez la fonction <code>saluer</code>. Le test lui donne le nom « Ada ». Le programme, lui, affiche « Bonjour SiAlors ». Changez le nom dans le programme et recommencez.</p><p>La dernière commande construit un exécutable local. Pas besoin d’ouvrir un fichier de données ni d’accéder au réseau pour cet exercice.</p><p>Vous pouvez aussi travailler hors connexion. Le fichier <code>Editeur.html</code> de l’archive du site contient le moteur et les 25 exemples. Ouvrez vos fichiers ensemble, puis téléchargez chaque fichier modifié avant de fermer la page. <a class="textlink" href="https://github.com/Leghis/SiAlors#écrire-du-code-hors-connexion">Construire l’éditeur depuis les sources</a></p>
${action("/technique#projet08", "Explorer les modèles de projet", "textlink")}</div>
<div class="console08"><p>Terminal · Premier projet</p><pre><code>sialors creer mon-projet
sialors tester mon-projet
sialors executer mon-projet
sialors construire mon-projet ./bonjour</code></pre><p>Les commandes supposent que le terminal trouve <code>sialors</code>. Depuis le dossier du dépôt, utilisez <code>./bin/sialors</code>.</p></div></section></details></section>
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
