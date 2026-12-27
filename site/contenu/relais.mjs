import { readFileSync } from "node:fs";
import { e } from "./outils.mjs";

const lire = (chemin) =>
  readFileSync(new URL("../../" + chemin, import.meta.url), "utf8").trimEnd();
const banc = JSON.parse(lire("docs/mesures/relais-v2.json"));
const second = JSON.parse(
  lire("docs/mesures/dev.8-confirmation/relais-v2.json"),
);
const duree = (x) => x.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
const regles = ["depot", "reservation", "transmission"];
export const sourcesRelais = {
  service: lire("projets/services/relais/principal.sialors"),
  ...Object.fromEntries(
    regles.map((n) => [n, lire(`projets/controles/${n}.sialors`)]),
  ),
  csv: Object.fromEntries(
    regles.map((n) => [n, lire(`projets/controles/${n}.csv`)]),
  ),
};

// Les lignes de relief servent de repère de lieu. Les arêtes actives et
// les compteurs sont mis à jour ensemble. Le récit reste lisible sans SVG.
const serveur = (
  x,
  y,
  nom,
) => `<g transform="translate(${x} ${y})" class="rl-serveur rl-${nom.toLowerCase()}">
  <rect class="rl-fond" width="126" height="52" rx="10"/>
  <path d="M12 17h27m-27 9h27m-27 9h27" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  <circle class="rl-point" cx="15" cy="17" r="3"/><circle class="rl-point" cx="15" cy="35" r="3"/>
  <text x="52" y="32">${nom}</text>
  <path class="rl-barre" d="M10 13L40 39 M40 13L10 39" stroke="#ff8456" stroke-width="3" stroke-linecap="round"/>
</g>`;
const carte = `<svg class="rl-carte" viewBox="0 0 570 305" aria-hidden="true" focusable="false">
<defs>
 <pattern id="rl-trame" x="0" y="0" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".9" fill="#95d5be" opacity=".27"/></pattern>
 <g id="rl-versant"><path d="M-27 178Q-9 156 17 175T67 184Q101 170 114 197T156 237Q196 243 200 279T234 333" fill="none" stroke="#76b395" stroke-width="1.2"/></g>
</defs>
<rect width="570" height="305" fill="url(#rl-trame)"/>
<g opacity=".26">${Array.from({ length: 8 }, (_, i) => `<use href="#rl-versant" x="${-i * 10}" y="${i * 11}"/>`).join("")}</g>
<g class="rl-trait" fill="none" stroke-width="2.5" stroke-linecap="round">
 <path class="rl-branche rl-vers-atlas" d="M103 137h38q18 0 18-18V76q0-18 18-18h45"/>
 <path class="rl-branche rl-vers-orion" d="M103 137h38q18 0 18 18v76q0 18 18 18h45"/>
 <path class="rl-branche rl-lire-atlas" d="M285 84v37"/>
 <path class="rl-branche rl-lire-orion" d="M285 223v-39"/>
 <path class="rl-branche rl-de-atlas" d="M348 58h45q18 0 18 18v43q0 18 18 18h42"/>
 <path class="rl-branche rl-de-orion" d="M348 249h45q18 0 18-18v-76q0-18 18-18h42"/>
</g>
<g class="rl-coupure"><circle cx="159" cy="93" r="14" fill="#0d3028"/><path d="M152 86l14 14m0-14-14 14" stroke="#ff8456" stroke-width="4" stroke-linecap="round"/></g>
${serveur(222, 32, "Atlas")}${serveur(222, 223, "Orion")}
<g class="rl-base"><rect class="rl-fond" x="211" y="121" width="148" height="63" rx="10"/>
<g transform="translate(222 138)" fill="none" stroke="currentColor" stroke-width="2">
<path d="M0 4v20c0 9 28 9 28 0V4M0 14c0 9 28 9 28 0"/><ellipse cx="14" cy="4" rx="14" ry="6"/></g>
<text x="262" y="159">Registre</text></g>
<g transform="translate(37 72)" fill="none" stroke="#b8ead4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M10 21a9 9 0 0 1 0-18 14 14 0 0 1 26-2 10 10 0 1 1 4 20H10Z" fill="#184c3c"/>
  <path d="M13 28l-4 7m18-7-4 7m18-7-4 7" stroke="#9cdec8"/>
  <path d="M6 44h40L35 62v26H17V62Z" fill="#173b31"/>
  <path d="M18 75h16v12H18Z" stroke="none" fill="#ff905f"/><path d="M27 65h8m-5 7h5m-8 7h8m-9 10v10m-17 1h34"/>
</g>
<text x="63" y="201" text-anchor="middle">Station</text>
<g class="rl-arrivee" transform="translate(470 97)" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none">
 <path d="M8 56V37a25 25 0 0 1 50 0v19M3 39h60M2 56h62M31 56V45h8v11" fill="#173b31"/>
 <path d="M30 13v25m7-25v25M50 17l9-8m-4-3 7 7M14 65h38"/>
 <g class="rl-ok"><circle cx="58" cy="53" r="14" fill="#b3efd3"/><path d="m51 53 5 5 9-11" stroke="#10382f" stroke-width="3"/></g>
</g>
<text x="496" y="201" text-anchor="middle">Observatoire</text>
</svg>`;

const extraits = [
  [
    "Table privée",
    "table releves",
    "Le même code peut exister pour deux titulaires. Chacun lit ses propres mesures.",
  ],
  [
    "Ordre de livraison",
    "ordre par station",
    "Les bulletins d’une même station se suivent. Un bulletin incertain bloque les suivants de ce groupe.",
  ],
  [
    "Destination",
    "livrer ",
    "Le récepteur doit reconnaître la clé et restituer son accusé. Retirez dédupliquer s’il ne sait pas le faire.",
  ],
  [
    "Transaction",
    "route POST",
    "Le relevé, le message et le reçu sont validés ensemble. Une erreur annule les trois.",
  ],
  [
    "Suivi",
    "soit recu =",
    "Le reçu reprend la référence opaque du dépôt. Une nouvelle tentative avec le même contenu retrouve cette référence.",
  ],
  [
    "Écoute",
    "écouter https",
    "Le service écoute sur la machine locale. Une interface privée demande un accord explicite et un certificat correspondant.",
  ],
];
const lignes = sourcesRelais.service.split("\n");
export const pageRelais = `<article class="r2 wrap rl" id="relais-prive" data-edition-relais="${e(banc.version)}">
<div class="r2-intro"><div><p class="r2-sur">Services en réseau &nbsp; / &nbsp; Atelier</p>
<h1>Un relevé,<br>deux hôtes<span>.</span></h1></div>
<p>La station du Col a mesuré <strong>6,25&nbsp;mm de pluie</strong>. Sa connexion tombe au moment d’envoyer le bulletin. Comment éviter de compter deux fois la même pluie&nbsp;?</p></div>
<section class="rl-parcours" aria-label="Simuler une panne">
  <div class="rl-choix">
    <p class="r2-sur">Simulation locale</p>
    <fieldset><legend>Le destinataire reconnaît les doublons</legend>
    <div>${["Oui", "Non"].map((v, i) => `<label><input type="radio" name="rl-dedup" value="${i ? "non" : "oui"}" ${i ? "" : "checked"}><span>${v}</span></label>`).join("")}</div></fieldset>
  </div>
  <div class="rl-piste">
    <div class="rl-consigne">
      <div role="status" aria-atomic="true"><p class="r2-sur" id="rl-etape">01 &nbsp; / &nbsp; Station</p>
      <h2 id="rl-titre">Le bulletin est prêt</h2><p id="rl-texte">Atlas et Orion sont deux machines qui partagent un registre. Envoyez la mesure à Atlas avec une clé choisie par la station.</p></div>
      <div id="rl-gestes"><button id="rl-suivant" type="button">Déposer sur Atlas</button>
      <button id="rl-absent" type="button" hidden>Absence confirmée</button>
      <button type="button" class="rl-simple" id="rl-repartir" hidden>Recommencer</button></div>
      <p id="rl-erreur" role="alert" hidden></p>
    </div>
    <figure class="rl-plan" id="rl-plan" data-etat="pret">
      ${carte}
      <figcaption>
        <span><small>Reçu</small><strong id="rl-recu">En attente</strong></span>
        <span><small>Dépôts</small><strong id="rl-depots">0</strong></span>
        <span><small>Envois</small><strong id="rl-envois">0</strong></span>
        <span><small>Livraison</small><strong id="rl-livraison">En attente</strong></span>
      </figcaption>
    </figure>
  </div>
  <div class="rl-ligne" id="rl-ligne">
    <strong class="r2-sur" id="rl-fichier">Relevé du Col</strong>
    <code id="rl-source">{"code":"S17", "station":"Col", "pluie":6.25}</code>
    <button type="button" id="rl-rejouer" hidden>Essayer cette ligne ↓</button>
  </div>
  <details class="rl-journal"><summary>Relire les étapes</summary>
   <ol id="rl-journal"><li>La station prépare le relevé S17.</li></ol>
   <button type="button" class="rl-simple" id="rl-suivi">Télécharger le suivi simulé (JSON)</button>
   <p class="r2-note">Ce fichier contient le déroulement du scénario avec les règles d’origine. Les brouillons de l’éditeur restent sur cet appareil.</p>
  </details>
  <p class="r2-note">Les décisions s’exécutent dans votre navigateur. La panne, le registre et les envois sont simulés. Changer de destinataire recommence le parcours. La référence abrégée R17 est fictive.</p>
</section>
<section class="rl-labo" aria-labelledby="rl-labo" id="experience">
  <p class="r2-sur">Exercices &nbsp; / &nbsp; WebAssembly</p>
  <h2 id="rl-labo" tabindex="-1">Testez les trois règles<span>.</span></h2>
  <p>Modifiez les entrées ou écrivez votre propre condition. Chaque règle isole une étape. Le quatrième fichier est le service complet de la station.</p>
  <div class="rl-fichiers" role="group" aria-label="Fichier à modifier">
    ${[
      ["depot", "Dépôt"],
      ["reservation", "Réservation"],
      ["transmission", "Livraison"],
      ["service", "Service"],
    ]
      .map(
        ([n, nom], k) =>
          `<button data-rl-fichier="${n}" aria-pressed="${k === 0}" type="button">${nom}</button>`,
      )
      .join("")}
  </div>
  <div class="rl-atelier">
    <section class="r2-code" aria-label="Code SiAlors">
      <div class="rl-nom"><strong id="rl-nom">depot.sialors</strong></div>
      <div class="r2-ed"><div class="r2-lignes" aria-hidden="true"></div><div class="r2-miroir" aria-hidden="true"></div><textarea id="code-r2" aria-label="Code SiAlors à modifier" spellcheck="false" autocapitalize="off" autocorrect="off" maxlength="32768">${e(sourcesRelais.depot)}</textarea></div>
      <div class="r2-actions"><button id="run-r2" type="button">Exécuter</button><button id="export-r2" type="button">Télécharger</button><button id="reset-r2" type="button">Rétablir</button></div>
    </section>
    <section id="rl-exercice" aria-label="Entrées et décision">
      <h3 id="rl-question">Est-ce un nouveau dépôt&nbsp;?</h3>
      <div id="rl-champs"></div>
      <div id="rl-resultat" role="status" aria-atomic="true"><p id="rl-bilan" class="r2-sur">Moteur local</p><strong id="rl-decision">Chargement…</strong><p id="rl-detail"></p></div>
    </section>
  </div>
  <details class="rl-journal"><summary>Comprendre les entrées des trois règles</summary>
   <dl class="rl-dl">
    <dt>Dépôt</dt><dd>La clé désigne une demande dans le périmètre d’un titulaire et d’une route. Si la clé est connue, cochez «&nbsp;Même contenu&nbsp;» pour retrouver le reçu. Décochez cette case pour provoquer un conflit. Le code HTTP correspondant est 409.</dd>
    <dt>Réservation</dt><dd>La durée accordée s’appelle le bail. Comparez 1&nbsp;499 et 1&nbsp;500&nbsp;ms pour une échéance à 1&nbsp;500. À l’égalité, le bail a expiré. Même avant l’échéance, le numéro de génération doit être celui de la réservation courante.</dd>
    <dt>Livraison</dt><dd>Une confirmation ou une réservation en cours empêche un nouvel envoi. Après un contact sans réponse, une reprise automatique suppose des droits à jour, une tentative disponible et une clé reconnue par le destinataire. L’exercice suppose qu’il reste une tentative.</dd>
   </dl>
  </details>
</section>
<section class="rl-labo" id="station">
 <p class="r2-sur">Intégration &nbsp; / &nbsp; PostgreSQL</p>
 <h2>Du code à la station<span>.</span></h2>
 <p>Le moteur du service gère le dépôt et les réservations. Le fichier <code>principal.sialors</code> décrit ce que la station accepte, stocke et transmet.</p>
 <div class="rl-lecture">${extraits
   .map(([quoi, debut, explication]) => {
     const k = lignes.findIndex((l) => l.trim().startsWith(debut));
     if (k < 0) throw Error(debut);
     return `<details><summary><span class="r2-sur">${String(k + 1).padStart(2, "0")}</span> ${quoi}</summary><code>${e(lignes[k].trim())}</code><p>${explication}</p><button class="rl-simple" type="button" data-rl-lire="${k + 1}">Voir dans le service ↑</button></details>`;
   })
   .join("")}</div>
 <details class="rl-journal"><summary>Essayer avec deux machines privées</summary>
 <p>Créez le modèle avec <code>sialors creer station relais</code> puis vérifiez-le avec <code>sialors tester station</code>. Pour la suite, il faut des certificats, deux rôles de service, une base dédiée et un récepteur HTTPS à l’adresse déclarée. Utilisez le même lecteur sur les deux hôtes.</p>
 <p>Envoyez une requête <code>POST /releves</code> avec une clé <code>Idempotency-Key</code> et le relevé JSON. Retenez la référence de l’en-tête <code>X-SiAlors-Suivi</code>. Relisez-la sur l’autre hôte avec <code>GET /_suivi/{id}</code>, le même titulaire et le même rôle.</p>
 <p>En cas de doute, consultez <code>sialors administrer station incidents --base BASE_PRIVEE</code>. Attendez que l’ancien envoi soit bien arrêté et vérifiez le registre du destinataire. Sans preuve, gardez l’état incertain.</p></details>
</section>
<section class="rl-resultats" aria-labelledby="rl-essais">
 <p class="r2-sur">Essais mesurés &nbsp; / &nbsp; ${e(banc.version)}</p>
 <h2 id="rl-essais">Sur deux machines Linux<span>.</span></h2>
 <p>La station a transmis cinq mesures, du jour sec au millionième de millimètre. Un banc distinct a rejoué 10&nbsp;000 demandes fictives par série. Après la coupure, le deuxième hôte a retrouvé le reçu en <strong>${duree(banc.panne.recuApresArretMs)}&nbsp;ms</strong> avec sialors et <strong>${duree(second.panne.recuApresArretMs)}&nbsp;ms</strong> avec siac.</p>
 <p>Les deux machines virtuelles partagent un ordinateur et une base PostgreSQL. Si cette base s’arrête, aucun nouveau dépôt ne peut être confirmé. Un destinataire extérieur doit fournir sa propre garantie de déduplication.</p>
</section></article>`;
