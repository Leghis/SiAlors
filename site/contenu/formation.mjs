import {
  bases,
  chapitres,
  finsChapitres,
  parcoursProgrammes, parcoursRegles,
} from "../src/bases.mjs";
import { lecons } from "../src/lecons.mjs";
import { e } from "./outils.mjs";
import { icone } from "./cadre.mjs";
import { readFileSync } from "node:fs";

const nombres = (n) => String(n).padStart(2, "0");
const section = (nom, numero, debut, fin, regles = false) => {
  const cours = regles ? lecons : bases;
  const [, , niveau, objectif, avant] = (regles?parcoursRegles:parcoursProgrammes).find(x=>x[0]===fin);
  const lien=avant?avant.split("-"):null;
  const intitulé=lien?(lien[0]==="etape"?bases:lecons)[Number(lien[1])-1].titre:null;
  return `<details class="chapitre" name="chapitre" ${numero === 1 ? "open" : ""}>
 <summary><span>${nombres(numero)}</span>${nom}${icone("chevron", 17)}</summary>
 <div><p class="objectif-cours"><strong>${niveau}</strong><span class="reussites"></span><br>${objectif}${lien?` <a class="prerequis" href="#${avant}">Revoir « ${e(intitulé)} »</a>`:""}</p>${cours
   .slice(debut, fin)
   .map((x, k) => {
     const i = debut + k;
     const attr = regles
       ? `data-lecon="${i}" href="#lecon-${i + 1}"`
       : `data-base="${i}" href="#etape-${i + 1}"`;
     return `<a ${attr}><span>${e(x.titre)}</span><span class="acquis-cours" aria-hidden="true"></span></a>`;
   })
   .join("")}</div></details>`;
};

const sommaire = `<aside class="chemin" id="chapitres" aria-label="Plan du cours">
<div class="titre-plan"><h1>Formation</h1><button type="button" id="plan-mobile" aria-controls="plan-cours" aria-expanded="false">${icone("liste", 18)} Plan du cours</button></div>
<div class="progression-cours"><div><span>Exercices réussis</span><strong id="score-total">0 / ${bases.length + lecons.length}</strong></div><progress id="progression-cours" aria-label="Exercices réussis" max="${bases.length + lecons.length}" value="0"></progress>
<button id="continuer" hidden>Reprendre le cours ${icone("suivant", 17)}</button></div>
<nav id="plan-cours" aria-label="Chapitres">
<div class="etiquette-plan">Programmes <span id="score-bases">0 / ${bases.length}</span></div>
${finsChapitres
  .map((fin, i) => section(chapitres[i], i + 1, finsChapitres[i - 1] ?? 0, fin))
  .join("")}
<div id="cours-index">
<div class="etiquette-plan">Les règles <span id="avance">0 / ${lecons.length}</span></div>
<a class="passage" href="#depart">${icone("livre", 18)} Une question pour débuter</a>
${parcoursRegles.map(([fin,nom], i) => section(nom, chapitres.length + i + 1, parcoursRegles[i-1]?.[0]??0, fin, true)).join("")}
</div>
<div class="etiquette-plan">Mise en pratique</div>
<a class="passage" href="#exemple-libre">${icone("code", 18)} Écrire un test</a>
<a class="passage" href="#integration">${icone("fichier", 18)} Relier une application</a>
<a class="passage" href="#projets">${icone("liste", 18)} Tous les projets</a>
<details class="memoire-cours"><summary>Mes résultats sur cet appareil</summary><p>Le réglage Auto des suggestions est local. Les numéros des exercices réussis sont enregistrés ici. Vos réponses restent dans cet onglet jusqu’au rechargement.</p>
<button id="oublier-bases">Effacer mes résultats</button><button id="confirmer-bases" hidden>Confirmer la remise à zéro</button><button id="garder-bases" hidden>Annuler</button></details></nav>
</aside>`;

const suivant = (id, texte) =>
  `<button type="button" id="${id}" class="bouton">${texte} ${icone("suivant")}</button>`;
const premier = bases[0];
const ecrire = `<article class="lecon" data-seance="etape">
<p class="notation" id="chap-base">Les premières lignes</p>
<h2 tabindex="-1" id="but-base">${premier.titre}</h2>
<p class="explication" id="notion-base">${premier.notion}</p>
<details class="explication-code chemin-depart" id="parcours-intro"><summary>Choisir mon parcours</summary>
<p>Deux parcours partent de zéro. Dans « Programmes », commencez par afficher un message, puis apprenez à calculer, tester et construire une application. Dans « Les règles », partez d’une condition et examinez peu à peu les choix d’un modèle ou d’un agent. Vous pouvez suivre les deux dans l’ordre ou commencer par celui qui vous intéresse. Les exercices se font dans le navigateur. <a class="textlink" href="/formation.txt">Lire les ${parcoursRegles.length+chapitres.length} chapitres en texte simple</a></p>
<div><a href="#etape-1">Découvrir les bases</a><a href="#etape-11">Créer une fonction</a><a href="#etape-19">Traiter des textes</a><a href="#etape-24">Comprendre les types</a><a href="#etape-32">Tracer une figure</a><a href="#etape-34">Essayer l’IA locale</a><a href="#etape-38">Fichiers et réseau</a><a href="#etape-46">Simuler un trajet</a><a href="#etape-51">Compiler et distribuer</a><a href="#lecon-1">Écrire des règles</a><a href="#projets">Construire un projet</a></div>
<p>Les propositions apparaissent dès la première lettre ou après un point. Ctrl + Espace ouvre aussi la liste. Entrée insère le choix et Échap ferme la liste.</p></details>
<div class="consigne-cours"><h3>À vous</h3><p id="defi-base">${premier.consigne}</p></div>
<div class="carnet">
  <div class="commandes-cours"><label for="essai-base">${icone("code", 18)}<span id="nom-base">accueil.sialors</span></label><button id="reset-base" aria-label="Rétablir le programme initial">${icone("reset", 17)} Rétablir</button></div>
  <textarea id="essai-base" rows="4" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" maxlength="16384" aria-describedby="defi-base">${e(premier.source)}</textarea>
  <div class="lancer-cours"><span class="raccourci">Ctrl ou ⌘ + Entrée</span><button class="bouton soleil" id="lancer-base" aria-keyshortcuts="Control+Enter Meta+Enter">${icone("lecture", 18)} Exécuter</button></div>
</div>
<div class="retour-base" aria-live="polite" aria-atomic="true">
 <div><span class="libelle-sortie">Résultat</span><output id="resultat-base">À vous de lancer.</output></div>
 <p id="detail-base">Le programme s’exécute dans ce navigateur.</p>
 <button type="button" class="texte-action" id="modifier-message" hidden>Placer le curseur après Bonjour ${icone("suivant", 17)}</button>
 <button type="button" class="texte-action" id="ligne-base" hidden></button>
</div>
<div class="indices-cours"><details id="conseil-base"><summary>${icone("indice", 19)} Un indice</summary><p id="indice-base"></p></details>
<button id="corrige-base">Voir une solution</button></div>
<details class="explication-code" id="lecture-base"><summary>Lire mon code ligne par ligne</summary>
<p>Choisissez une ligne pour la retrouver dans l’éditeur. Les explications suivent votre saisie. Le moteur vérifie le programme entier à l’exécution.</p>
<ol id="pas-base"></ol></details>
<div class="cas-cours" id="variation-base" hidden><button id="autre-base" type="button">Simuler une autre entrée</button><p id="detail-variation" role="status"></p></div>
<a id="lien-base" class="texte-action" hidden></a>
<details class="explication-code chemin-depart" id="export-base" hidden>
 <summary>Construire le calcul sur mon ordinateur</summary>
 <p>Téléchargez le programme que vous venez de tester. Le navigateur peut aussi en produire le source C. Il n’installe rien et ne lance aucun exécutable sur votre poste.</p>
 <div><button type="button" id="export-si">Programme SiAlors</button><button type="button" id="export-c">Source C</button></div>
 <p id="etat-export" role="status"></p>
 <p>Sur votre poste, ouvrez le dossier du téléchargement dans un terminal. Avec SiAlors, lancez <code>siac natif calcul.sialors ./calcul</code>. Avec le source C seul, utilisez <code>cc -std=c11 -O2 calcul.c -o calcul</code>. Utilisez un nouveau dossier pour chaque essai.</p>
 <p>Sur Mac ou Linux, <code>./calcul --json</code> affiche le résultat, les opérations et la mémoire logique. Les services et les programmes avec permissions demandent la compilation SIA2. <a href="/formation?aide=technique#calcul-natif">Voir les limites et les prérequis</a></p>
</details>
<div class="suite-lecon"><button class="texte-action" id="avant-base">${icone("retour")} Précédent</button>${suivant("apres-base", "Étape suivante")}</div>
</article>`;

const prevoir = `<section data-seance="depart" class="lecon premier-pas" hidden>
<p class="notation">Avant d’écrire une règle</p><h2 tabindex="-1">Une heure pile</h2>
<p class="explication">Un train part à 9 h et arrive à 10 h. Il faut signaler les trajets de <strong>plus d’une heure</strong>. Faut-il signaler celui-ci ?</p>
<img src="/trajet-560.webp" srcset="/trajet-560.webp 560w, /trajet-1140.webp 1140w" alt="Un train à quai près d’une horloge." width="1140" height="760" loading="lazy">
<div class="prediction" role="group" aria-label="Faut-il signaler le trajet ?"><button type="button" data-reponse="oui" class="discret" aria-pressed="false">Oui</button><button type="button" data-reponse="non" class="discret" aria-pressed="false">Non</button></div>
<p class="retour-base" id="raison-trajet" aria-live="polite">Choisissez une réponse. Vous pouvez réessayer.</p>
<div class="suite-lecon"><a href="#etape-${bases.length}" class="texte-action">${icone("retour")} Précédent</a><a href="#lecon-1" class="bouton">Écrire la condition ${icone("suivant")}</a></div></section>`;

const decider = `<article class="lecon exercice" id="exercice" data-seance="lecon" hidden>
<p class="notation" id="rang"></p><h2 id="objectif" tabindex="-1"></h2>
<p id="notion" class="explication"></p><div class="consigne-cours"><h3>À vous</h3><p id="consigne"></p></div>
<div class="carnet editeur">
<div class="commandes-cours"><label for="reponse">${icone("code", 18)} Votre ligne</label><button id="retablir">${icone("reset", 17)} Rétablir</button></div>
<pre id="debut-code"></pre><input autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" id="reponse" maxlength="220" aria-describedby="consigne"><pre id="fin-code"></pre>
<div class="lancer-cours"><span class="raccourci">Entrée pour tester</span><button class="bouton soleil" id="corriger">${icone("lecture", 18)} Vérifier ma ligne</button></div></div>
<div class="bilan-lecon"><div id="retour" role="status"></div><div id="situations"></div><p id="acquis-explication" hidden></p></div>
<div class="indices-cours"><details class="indice"><summary>${icone("indice", 19)} Un indice</summary><p id="indice"></p></details><button id="solution">Voir une solution</button></div>
<details class="explication-code" id="lecture-regle"><summary>Comprendre cette règle</summary>
<p id="sens-regle"></p><ol id="pas-regle"></ol></details>
<div class="suite-lecon"><a class="texte-action" id="avant-regle">${icone("retour")} Précédent</a>${suivant("suivant", "Leçon suivante")}</div>
<a id="approfondir" class="texte-action">Voir l’exemple complet ${icone("suivant")}</a>
<div id="certitude" hidden><h3>Les ${lecons.length} règles sont validées.</h3><a class="texte-action" href="#integration">Passer à l’intégration ${icone("suivant")}</a></div>
</article>`;

const verifier = `<section data-seance="exemple-libre" class="lecon" hidden>
<p class="notation">Travail pratique</p><h2 tabindex="-1">Écrire son propre test</h2><p class="explication">Le train met exactement une heure. Cette règle doit laisser passer le trajet. Un test donne un exemple et la réponse que vous attendez.</p>
<pre><code>règle trajet_long
  entrée trajet : durée
  si trajet &gt; 1 h alors vérifier
  sinon conserver
fin</code></pre>
<div class="consigne-cours"><h3>À vous</h3><p>Écrivez quatre lignes. Nommez le test avec <code>exemple</code> et un titre entre guillemets. Donnez la durée avec <code>avec</code>. Ajoutez la décision attendue avec <code>alors</code>. Terminez par <code>fin</code>.</p></div>
<div class="carnet">
<div class="commandes-cours"><label for="bloc-libre">Votre exemple</label><button id="reset-libre">Effacer</button></div>
<textarea id="bloc-libre" rows="5" maxlength="2048" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="avis-libre"></textarea>
<div class="lancer-cours"><button class="bouton soleil" id="tester-libre">Vérifier mon exemple</button></div></div>
<p class="retour-base" id="avis-libre" role="status">Votre test doit détecter le passage de &gt; à &gt;=.</p>
<details class="aide-longue"><summary>Voir une solution</summary><pre><code>exemple "Une heure pile"
  avec trajet = 60 min
  alors conserver
fin</code></pre><p>À 59 minutes, les deux règles conservent la décision. À 61, elles demandent toutes deux une vérification. Seule la limite révèle le changement.</p></details>
<div class="suite-lecon"><a class="texte-action" href="#lecon-1">Revoir la règle</a><a href="#integration" class="bouton">Relier une application ${icone("suivant")}</a></div></section>`;

const lire = (nom) =>
  readFileSync(
    new URL("../../exemples/reservation/" + nom, import.meta.url),
    "utf8",
  );
const integration = `<section data-seance="integration" class="lecon" hidden>
<p class="notation">Projet d’intégration</p><h2 tabindex="-1">Du tableur à l’application</h2>
<p class="explication">L’équipe d’accueil gère trois réservations dans un tableur. Elle exporte un fichier CSV, un tableau où des virgules séparent les valeurs. Le logiciel attend une décision par dossier.</p>
<ol class="mini-etapes"><li>Lire le fichier</li><li>Appliquer la règle</li><li>Exporter en JSON</li></ol>
<details class="aide-longue"><summary>Relire la règle de la salle</summary><pre><code id="source-integration">${e(lire("regle.sialors").split("\n\n")[0])}</code></pre></details>
<div class="consigne-cours"><h3>À vous</h3><p>Cliquez sur « Simuler ». Le dossier D3 indique zéro invité. Remplacez ce zéro par 11 et relancez la simulation. Les deux autres réponses ont-elles changé ?</p></div>
<div class="carnet">
<div class="commandes-cours"><label for="csv-integration">salle.csv</label><button id="reset-integration">Rétablir</button></div>
<textarea spellcheck="false" autocomplete="off" id="csv-integration" rows="4" autocapitalize="off" maxlength="4096">${e(lire("lot.csv").trimEnd())}</textarea>
<div class="lancer-cours"><button class="bouton soleil" id="simuler-integration">${icone("lecture")} Simuler</button></div></div>
<div class="retour-base" role="status"><p id="message-integration">Utilisez uniquement des dossiers fictifs.</p><div id="resultats-integration"></div></div>
<div id="export-integration" hidden><p>Le fichier JSON regroupe les réponses dans un format que votre logiciel peut lire. Pour chaque dossier, vérifiez son numéro et la ligne de la règle qui a donné la décision. Votre logiciel reste responsable des droits et de la réservation.</p>
<details class="aide-longue"><summary>Voir ce que reçoit l’application</summary><pre data-titre="JSON"><code id="json-integration"></code></pre></details>
<button class="discret" id="telecharger-integration">Télécharger les décisions</button></div>
<div class="suite-lecon"><a class="texte-action" href="/formation?aide=technique#api">Raccorder un logiciel</a><a href="#projets" class="bouton">Voir les projets ${icone("suivant")}</a></div>
</section>`;

const ateliers = [
  [
    "priorite",
    "Changer un délai",
    "Pourquoi la demande 44 change-t-elle de file quand le délai passe de quatre heures à trois ?",
  ],
  [
    "atelier&cas=qualite",
    "Repérer une erreur",
    "Remplacez la dernière ligne par Q4,250,251. Cherchez pourquoi le comptage est refusé. Corrigez avec cinq défauts.",
  ],
  [
    "programmes#exercices",
    "Écrire un programme",
    "Calculez une distance, additionnez les observations du ciel et programmez un témoin de température.",
    "programmes.08",
  ],
  [
    "types",
    "Distinguer deux unités",
    "Calculez un tarif en centimes puis transmettez-le en JSON.",
  ],
  [
    "projet-achats",
    "Assembler deux fichiers",
    "Écrivez deux fichiers puis vérifiez huit cas.",
  ],
  [
    "retours",
    "Appeler une règle depuis une fonction",
    "Reliez une règle au programme qui l’utilise.",
  ],
  [
    "services#apprendre",
    "Tester deux accès concurrents",
    "Simulez deux réservations et une coupure réseau.",
    "services.09",
  ],
  [
    "decision",
    "Combiner une prévision et un budget",
    "Comparez les offres puis vérifiez le budget et les accords.",
    "10.decision",
  ],
  [
    "agents#essai",
    "Vérifier un accord",
    "Faites approuver la facture de 30 heures. Modifiez-la, puis essayez de reprendre le traitement.",
  ],
  [
    "compilateur",
    "Compiler et diagnostiquer",
    "Vérifiez comment une instruction est traduite, puis testez un accès refusé.",
    "10.compilateur",
  ],
  [
    "avis",
    "Expliquer un changement de règle",
    "Relisez le reçu à 100 €, simulez un autre seuil et vérifiez les dossiers inchangés.",
  ],
  [
    "vigilance",
    "Comparer des modèles locaux",
    "Changez le dernier relevé, puis retirez un droit à un agent avant de reprendre une réclamation.",
  ],
  [
    "echeances",
    "Reprendre après une coupure",
    "Ajoutez une échéance, retrouvez les écritures tardives puis filtrez cinq retours par date et par montant.",
  ],
  [
    "relais",
    "Un relevé, deux hôtes",
    "Coupez la liaison d’une station météo, retrouvez le reçu et décidez quand renvoyer le bulletin.",
  ],
];
const niveaux = [
  ["Pour débuter", 0, 3],
  ["Pour aller plus loin", 3, 6],
  ["Projets avancés", 6, ateliers.length],
];
const projet = ([url, nom, t, cle], i) =>
  `<a href="/formation?projet=${e(url)}"><span>${nombres(i + 1)}</span><div><strong>${nom}</strong><p>${t}</p>${cle ? `<b data-progres="${cle}">0 / 4</b>` : ""}</div>${icone("suivant")}</a>`;
const pratiquer = `<section class="lecon" data-seance="projets" hidden>
<p class="notation">Mise en pratique</p><h2 tabindex="-1">Choisissez un projet</h2><p class="explication">Démarrez par un exemple court ou assemblez plusieurs fichiers dans un atelier. Tout se fait ici avec des données fictives.</p>
<details class="explication-code chemin-depart" open><summary>Explorer par domaine</summary>
<div><a href="/?programme=conduite#comprendre">Simuler la conduite autonome</a><a href="#etape-54">Fabriquer une application</a><a href="/?programme=rosace#comprendre">Dessiner par le calcul</a><a href="#etape-18">Compter des pixels</a><a href="#etape-23">Compresser un texte</a><a href="#etape-33">Répartir un calcul</a><a href="#etape-35">Détecter une anomalie</a><a href="#etape-36">Classer des messages</a><a href="#etape-39">Préparer un client TCP</a><a href="#etape-41">Déclarer une API HTTP</a><a href="#etape-42">Stocker des données</a><a href="#etape-43">Retrouver un reçu</a><a href="#etape-45">Livrer un bulletin</a></div>
<p>Les exercices de réseau et de stockage vérifient les déclarations et les permissions. Pour démarrer un serveur, passez dans le terminal.</p></details>
<div class="liste-projets">${niveaux
  .map(
    (
      [nom, debut, fin],
      i,
    ) => `<details name="niveau-projet" ${i === 0 ? "open" : ""}><summary>${nom} <small>${fin - debut} projets</small>${icone("chevron", 18)}</summary>
  ${ateliers
    .slice(debut, fin)
    .map((activite, j) => projet(activite, j + debut))
    .join("")}
</details>`,
  )
  .join("")}</div>
<details class="aide-longue"><summary>Solutions des deux premiers défis et de l’accord</summary><p>La demande 44 attend depuis 3 h 10. La 45 était déjà prioritaire et la 46 a reçu une réponse humaine.</p><p>METIER.COMPTAGE signale 251 pièces défectueuses sur 250. Avec cinq défauts, on atteint les 2 % et SiAlors propose une inspection.</p><p>L’accord de la facture ne vaut que pour la version A. Il faut faire relire la version B. Reprenez ensuite A deux fois, seule la première reprise enregistre la proposition.</p></details>
<button data-index="aide" class="texte-action">Rechercher dans la référence ${icone("chercher")}</button>
</section>`;

export const formation = `<div class="large formation">${sommaire}<div id="travail">${ecrire}${prevoir}${decider}${verifier}${integration}${pratiquer}
</div></div>`;
