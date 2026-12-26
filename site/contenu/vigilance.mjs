import { readFileSync } from "node:fs";
import { e } from "./outils.mjs";

const lire = (nom) =>
  readFileSync(
    new URL("../../projets/" + nom + ".sialors", import.meta.url),
    "utf8",
  );
const retours = lire("intelligence/retours/principal");
const second = lire("intelligence/reclamation/second");
// Cas de panne volontaire, comme dans TestAvisIAEnConflit. L'inversion
// touche uniquement les exemples du deuxième avis de cette simulation.
const lignes = second.split("\n");
const debut = lignes.findIndex((l) => l.includes("classe livraison "));
for (let i = debut; i < debut + 4; i++) {
  const a = lignes[i],
    b = lignes[i + 4];
  if (!a.includes("classe livraison ") || !b.includes("classe facture "))
    throw Error("Vérifier la simulation de désaccord");
  lignes[i] = b.replace("classe facture ", "classe livraison ");
  lignes[i + 4] = a.replace("classe livraison ", "classe facture ");
}
const messages = [
  [
    "Suivi",
    "suivi du colis",
    "Le client attend son colis. Testez ce qui se passe après le visa.",
  ],
  [
    "Deux sujets",
    "livraison colis suivi facture",
    "La livraison et la facture demandent deux traitements différents. Demandez au client de préciser sa priorité.",
  ],
  [
    "Exclusion",
    "ne concerne pas la facture",
    "Le mot « facture » figure dans un refus explicite. La règle d’exclusion passe avant le score.",
  ],
  [
    "Cas rare",
    "fumée batterie surchauffe",
    "Le sujet est rare dans le lot. Une personne doit confirmer la procédure adaptée.",
  ],
  [
    "Hors sujet",
    "Une livraison de romans est le thème du spectacle",
    "Cas C062. Cette personne parle d’un spectacle. Avec le second avis élargi, les deux classements se trompent. Refusez le visa.",
  ],
  [
    "Doute",
    "Je ne sais pas si ma facture est concernée",
    "Cas C067. Le client hésite. Comparez les deux réglages puis demandez une précision.",
  ],
];
const base = JSON.parse(retours.match(/soit volumes = (\[.+\])/)[1]);
if (base.length !== 23 || base.at(-1) !== 200)
  throw Error("Revoir les relevés de départ");
export const sourcesVigilance = {
  retours,
  base,
  messages,
  regle: lire("controles/vigilance"),
  local: lire("intelligence/reclamation/local"),
  second,
  equilibre: lire("intelligence/reclamation/equilibre"),
  inverse: lignes.join("\n"),
};

const boutons = (nom, choix) =>
  choix
    .map(
      (t, i) =>
        `<button type="button" data-vg-${nom}="${i}" aria-pressed="${i === 0}">${e(t)}</button>`,
    )
    .join("");
export const pageVigilance = `<section class="wrap vg" aria-labelledby="vg-titre">
  <div class="vg-intro">
    <div><p class="vg-repere">Atelier · IA locale</p>
    <h1 id="vg-titre">Les retours ont doublé<span>.</span><br>Et demain ?</h1></div>
    <div><p id="vg-contexte">Une boutique reçoit environ 100 demandes par jour. Aujourd’hui, elle en compte 200. Faut-il prévoir une deuxième équipe ?</p>
      <div class="vg-choix vg-modes" role="group" aria-label="Activité">
        ${boutons("mode", ["Prévoir les retours", "Relire une réclamation"])}
      </div></div>
  </div>
  <div class="vg-plan">
    <div id="vg-observer">
      <div class="vg-entete"><h2>Les 23 derniers jours</h2><span>Demandes par jour</span></div>
      <div class="vg-choix" role="group" aria-label="Historique des demandes">
        ${boutons("serie", ["Jour 1", "Jour 2", "Jour 4", "Pointe passée"])}
      </div>
      <figure class="vg-courbe">
        <svg id="vg-svg" role="img" aria-label="Historique des retours" aria-describedby="vg-description"></svg>
        <figcaption id="vg-description"></figcaption>
      </figure>
      <form id="vg-form" novalidate>
        <label for="vg-nombre">Dernier relevé</label>
        <input type="text" inputmode="numeric" id="vg-nombre" maxlength="11" value="200" autocomplete="off" aria-describedby="vg-erreur">
        <button type="submit">Recalculer</button>
      </form>
      <p role="alert" id="vg-erreur"></p>
      <details><summary>Lire les 23 valeurs</summary><p id="vg-jours"></p></details>
    </div>
    <div id="vg-lettre" hidden>
      <div class="vg-entete"><h2>La réclamation</h2><span>Dossier fictif R14</span></div>
      <div class="vg-choix" role="group" aria-label="Message client">
        ${boutons(
          "cas",
          messages.map(([titre]) => titre),
        )}
      </div>
      <blockquote id="vg-message"></blockquote>
      <h3>Quel second avis comparer ?</h3>
      <div class="vg-choix" role="group" aria-label="Second avis">
        ${boutons("politique", ["Prudent", "Élargi", "Inversé pour le test"])}
      </div>
      <p id="vg-precaution"></p>
      <div class="vg-scores">
        <div>Modèle enrichi<strong id="vg-local"></strong></div>
        <div>Second avis<strong id="vg-second"></strong></div>
      </div>
      <p class="vg-aide">Le score sur 100 mesure l’écart entre les premiers choix. Il ne donne aucune probabilité de réussite. Une exclusion reste prioritaire.</p>
    </div>
    <section class="vg-carnet" aria-labelledby="vg-verdict">
      <div class="vg-bande"><span>Carnet de décision</span><span id="vg-ligne"></span></div>
      <div role="status" aria-atomic="true"><h2 id="vg-verdict">Calcul en cours…</h2><p id="vg-conseil"></p></div>
      <dl id="vg-chiffres"></dl>
      <p id="vg-explication"></p>
      <div id="vg-actions" hidden>
        <button type="button" data-vg-action="valider">Donner le visa</button>
        <button type="button" data-vg-action="refuser">Refuser</button>
        <button type="button" data-vg-action="reprendre">Reprendre</button>
        <button type="button" data-vg-action="retirer">Retirer le droit et reprendre</button>
        <button type="button" data-vg-action="expirer">Avancer de 5 min et reprendre</button>
        <button type="button" data-vg-action="revoquer">Révoquer le visa</button>
        <button type="button" data-vg-action="etat">Relire le résultat</button>
        <button type="button" data-vg-action="lancer">Recommencer</button>
      </div>
      <details id="vg-justification" hidden><summary>Voir la ligne et les versions</summary><pre id="vg-source"></pre><p id="vg-versions"></p></details>
      <button type="button" id="vg-export" disabled>Exporter le résultat en JSON</button>
    </section>
  </div>
  <p class="vg-info">Exécution locale sur des données fictives. Chaque changement de scénario ouvre un nouvel essai. Un visa d’exercice n’envoie rien et ne modifie aucun dossier réel.</p>
  <section class="vg-defis"><h2>À vous de vérifier</h2>
    <details><summary>Pourquoi attendre après le premier pic ?</summary>
      <p>Comparez « Jour 1 » et « Pointe passée ». Les deux histoires commencent par 200 demandes. Le premier jour, aucun calcul ne sait encore laquelle va se produire. Vérifiez les doublons et le relevé du jour suivant avant de changer le planning.</p></details>
    <details><summary>Deux avis d’accord peuvent-ils se tromper ?</summary>
      <p>Choisissez « Relire une réclamation », puis « Hors sujet » et « Élargi ». Le mot « livraison » attire les deux modèles sur une mauvaise piste. Refusez le visa. Avec « Suivi », validez puis retirez le droit. Le contrôle a lieu une nouvelle fois avant le calcul de l’outil.</p></details>
  </section>
</section>`;
