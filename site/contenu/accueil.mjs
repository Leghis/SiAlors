import { grandS, e } from "./outils.mjs";
import { icone } from "./cadre.mjs";
import { tous } from "./bibliotheque.mjs";
import { source } from "../src/cas.mjs";
import { situations } from "./situations.mjs";
import { readFileSync } from "node:fs";

const couverture = `<section class="large couverture" aria-labelledby="promesse">
<div class="pitch"><p class="notation">Langage de programmation</p>
<h1 id="promesse">Du code<br><em>en français</em><span>.</span></h1>
<p class="description"><strong>SiAlors</strong> est un langage pour apprendre à coder et créer des applications. Avec « si », « alors » et « sinon », vous dites à l’ordinateur quoi faire dans chaque situation.</p>
<div class="premiers-liens"><a class="bouton" href="#comprendre">Voir un exemple ${icone("bas")}</a>
<a class="texte-action" href="/formation">Apprendre à coder ${icone("suivant")}</a></div></div>
<div class="monogram" aria-hidden="true">${grandS()}</div></section>`;

// Douze sièges à demeure. Le treizième invité n’a pas de chaise.
function salle(avis) {
  const regle = readFileSync(
    new URL("../../exemples/reservation/regle.sialors", import.meta.url),
    "utf8",
  ).split("\n");
  const places = Array.from(
    { length: 12 },
    (
      _,
      i,
    ) => `<g class="place" transform="translate(${17 + (i % 6) * 45} ${i < 6 ? 15 : 60})">
 <rect width="32" height="24" rx="7"/><path d="M4 25v3q0 3 4 3h16q4 0 4-3v-3" fill="none" stroke="currentColor" stroke-width="2.4"/>
 <circle cx="16" cy="12" r="5.3"/></g>`,
  ).join("");
  return `<section class="large salle" id="comprendre" aria-labelledby="places">
  <div class="question-salle"><p class="notation">À vous d’essayer</p><h2 id="places">Assez de places ?</h2>
  <p>La salle a <strong>12 places</strong>. Changez le nombre d’invités pour voir la décision.</p>
  <div class="capacite" role="group" aria-label="Nombre d’invités">${avis.map(({ n }, i) => `<button data-invites="${n}" aria-pressed="${i === 1}" disabled>${n} invités</button>`).join("")}</div>
  <svg class="sieges" viewBox="0 0 365 110" aria-hidden="true">${places}<path d="M303 12v82" stroke="currentColor" stroke-dasharray="3 4" opacity=".45"/><g class="sans-place"><circle cx="335" cy="53" r="18" fill="var(--orange)"/><circle cx="335" cy="53" r="5.5" fill="#10382f"/></g></svg></div>
  <div class="billet">
   <div class="titres-billet" role="group" aria-label="Lire la règle"><button data-lire="phrase" aria-pressed="true">En mots</button><button data-lire="code" aria-pressed="false">${icone("code", 18)}En code</button></div>
   <div class="traduction" data-langue="phrase">
     <div><b>si</b> le nombre d’invités dépasse 12,</div>
     <div data-branche="5"><b>alors</b> on cherche une autre salle.</div>
     <div data-branche="6" class="retenue"><b>sinon</b> on garde celle-ci.</div>
   </div>
   <div class="traduction extrait" data-langue="code" hidden>
     ${[5, 6].map((n) => `<div data-branche="${n}"><small>${n}</small><code>${e(regle[n - 1].trim()).replace(/\b(si|alors|proposer|sinon|conserver)\b/g, "<b>$1</b>")}</code></div>`).join("")}
     <p><code>&gt;</code> veut dire « plus grand que ». <code>$capacité</code> reprend le nombre de places de la salle.</p>
   </div>
   <div class="reponse-salle" aria-live="polite" aria-atomic="true">${avis
     .map(
       (
         { n, ligne, proposition },
         i,
       ) => `<div data-lecture="${n}" data-ligne="${ligne}" ${i === 1 ? "" : "hidden"}>
    <strong>${e(proposition || "Garder la salle")}</strong>
    <p>Ligne ${ligne} · ${n === 13 ? "Il manque une place." : n === 12 ? "Chaque invité a sa place." : "Il reste une place libre."}</p></div>`,
     )
     .join("")}</div>
  </div>
  <div class="pied-salle"><span>SiAlors donne une réponse. La réservation reste entre vos mains.</span><a class="texte-action" href="/formation?projet=atelier&amp;cas=reservation">Modifier la règle ${icone("suivant")}</a></div>
 </section>`;
}

const casAccueil = [
  [
    "support",
    "Service client",
    "Qui passe en priorité ?",
    "reclamation",
    "Dès deux heures sans réponse humaine, la demande passe en priorité. Un message automatique ne suffit pas.",
  ],
  [
    "ia",
    "Messagerie",
    "Qui doit relire l’e-mail ?",
    "courrier",
    "Une pièce jointe peut contenir une information sensible. S’il y en a une, le responsable doit relire la réponse.",
  ],
  [
    "qualite",
    "Fabrication",
    "Faut-il inspecter le lot ?",
    "controle",
    "L’équipe inspecte un lot dès que 2 % des pièces sont défectueuses. Sur 200 pièces, la quatrième change la décision.",
  ],
];
function usage([id, label, titre, img, texte], i) {
  const c = tous.find((x) => x.id === id),
    lignes = source(c).split("\n");
  const premiere =
    c.premiereBranche ??
    lignes.findIndex((l) => l.startsWith("règle ")) + 2 + c.schema.length;
  const ligne = premiere + c.resultats[1][2];
  return `<article data-usage="${id}" ${i ? "hidden" : ""}>
  <div class="objet"><img src="/${img}-560.webp" srcset="/${img}-560.webp 560w, /${img}-1140.webp 1140w" sizes="(max-width: 770px) 85vw, 37vw" loading="lazy" alt="" width="560" height="448"></div>
  <div><h3>${titre}</h3><p>${texte}</p>
  <div class="utile"><p>${e(situations[id][1])}</p>
  <strong>${icone("suivant")} ${id === "ia" ? "Relecture par le responsable" : id === "support" ? "Demande prioritaire" : "Inspection du lot"}</strong>
  <details><summary>Lire la ligne ${ligne}</summary><code>${e(lignes[ligne - 1].trim())}</code></details></div>
  <a href="/formation?exemple=${id}" class="texte-action">Essayer les trois situations ${icone("suivant")}</a></div></article>`;
}
const exemples = `<section class="large usages" id="exemples" aria-labelledby="titre-exemples">
  <p class="notation">En pratique</p><div class="tete-usages"><h2 id="titre-exemples">À quoi ça sert ?</h2>
  <a class="texte-action" href="/formation?exemple=liste">Les ${tous.length} exemples ${icone("liste")}</a></div>
  <div role="group" aria-label="Choisir un exemple" class="domaines">${casAccueil.map(([id, nom], i) => `<button data-cas="${id}" aria-pressed="${i === 0}">${nom}</button>`).join("")}</div>
  ${casAccueil.map(usage).join("")}</section>`;

const questions = [
  [
    "À qui s’adresse SiAlors ?",
    `Pour apprendre à programmer, commencez avec trois lignes et voyez tout de suite leur effet. Dans une équipe, la personne qui connaît la règle et celle qui développe peuvent relire les mêmes exemples. <a href="/formation">Commencer la première leçon</a>.`,
  ],
  [
    "Peut-on écrire n’importe quelle phrase ?",
    `SiAlors reconnaît des mots précis dans un ordre précis. Par exemple, <code>afficher "Bonjour"</code> écrit Bonjour à l’écran. Les guillemets délimitent le texte. <a href="/formation?aide=guide#debut">Découvrir les mots du langage</a>.`,
  ],
  [
    "Comment l’utiliser avec un logiciel existant ?",
    `Exportez un petit tableau fictif depuis votre tableur au format CSV. Dans cet exemple, une virgule sépare chaque valeur. SiAlors lit chaque ligne et renvoie sa décision à votre logiciel. Avant toute action, votre logiciel doit vérifier les droits de la personne. <a href="/formation#integration">Essayer le passage d’un fichier à une réponse</a>.`,
  ],
  [
    "A-t-on besoin d’une intelligence artificielle ?",
    `Pour les calculs et les règles, non. Pour trier des messages, un outil intégré peut apprendre à partir d’exemples, sur votre machine. Il peut se tromper. Une réclamation qui parle à la fois de livraison et de facture doit être relue. <a href="/formation?projet=vigilance">Tester la prévision et le classement</a> ou <a href="/formation?aide=ia#essai-ia">essayer un premier modèle</a>.`,
  ],
  [
    "Peut-on déjà l’utiliser en entreprise ?",
    `SiAlors est en développement. Vous pouvez <a href="/formation?projet=avis">comparer deux règles sur des retours fictifs</a> et retrouver la ligne qui change la décision. L’audit indépendant et les essais en entreprise restent à faire. Dans les exercices, utilisez uniquement des données fictives. <a href="/formation?aide=securite">Consulter les limites et les permissions</a>.`,
  ],
];
const verbe = (avis) => (avis.action === "conserver" ? "Garder" : "Changer");
const pourquoi = (avis) => `<section class="large valeur" id="principe">
  <div><p class="notation">Pourquoi SiAlors ?</p><h2>Une règle que chacun peut <em>relire.</em></h2>
  <p>L’équipe d’accueil veut garder une place libre. La développeuse remplace « plus de 12 invités » par « 12 invités ou plus ». Ensemble, elles vérifient quelles réservations seraient touchées.</p>
  <a class="texte-action" href="/comparer">Comparer avec d’autres langages ${icone("suivant")}</a></div>
  <div class="rejouer-salle"><table><caption>Faut-il changer de salle ?</caption><thead><tr><th scope="col">Invités</th><th scope="col">Avant</th><th scope="col">Avec une place libre</th></tr></thead>
  <tbody>${avis.map((a) => `<tr ${a.action !== a.marge.action ? 'class="ecart"' : ""}><th scope="row">${a.n}</th><td>${verbe(a)}</td><td>${a.action !== a.marge.action ? "→ " : ""}${verbe(a.marge)}</td></tr>`).join("")}</tbody></table>
  <p>Seule la réponse pour 12 invités change.</p>
  <a class="texte-action" href="/formation?projet=atelier&amp;cas=reservation&amp;libre=1">Tester les deux versions ${icone("suivant")}</a></div></section>`;
const suite = `<section class="large questions-courtes" id="questions"><h2>Avant de commencer</h2>
<div>${questions.map(([t, p]) => `<details><summary>${t}</summary><p>${p}</p></details>`).join("")}</div></section>
<section id="projet" class="large invitation"><p class="notation">Formation interactive</p><h2>Votre premier<br><em>programme.</em></h2><p>Trois lignes, directement dans votre navigateur.<br>Vous n’avez rien à installer.</p><a href="/formation" class="bouton">Commencer la formation ${icone("suivant")}</a>
<div class="sculpture"><video aria-hidden="true" muted playsinline loop preload="none" data-poster="/ruban.webp" width="800" height="800" data-src="/ruban.mp4"></video>
<button class="motion rond" type="button" aria-label="Lire l’animation"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="play" d="M7 4v16l13-8z"/><path class="pause" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg></button></div></section>`;
export const accueil = (avis) =>
  couverture + salle(avis) + pourquoi(avis) + exemples + suite;
