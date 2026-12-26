import { readFileSync } from "node:fs";
import { action } from "./outils.mjs";
import { versionMesures as version } from "./edition.mjs";

const lire = (nom) =>
  JSON.parse(
    readFileSync(
      new URL("../../docs/mesures/" + nom + ".json", import.meta.url),
      "utf8",
    ),
  );
const charge = lire("rafales");
const editions = lire("editions");
const noms = ["Départ", "Montée", "Affluence", "Pointe", "Retour", "Fin"];
const moteurs = [
  ["RC8", "SiAlors RC8"],
  ["RC7", "SiAlors RC7"],
  ["GoMultiple", "Go optimisé"],
];
if (charge.version !== "SiAlors " + version || editions.version !== version)
  throw Error("La campagne ne correspond pas au moteur");
const fmt = (n, k = 3) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: k });
function mediane(liste) {
  const t = liste.toSorted((a, b) => a - b);
  if (t.length !== 12 || !t.every((n) => Number.isFinite(n) && n > 0))
    throw Error("Passages manquants");
  return (t[5] + t[6]) / 2;
}
const phases = noms.map((nom, i) => {
  const { clients, demandes } = charge.cas.RC8[0].phases[i];
  const temps = moteurs.map(
    ([moteur]) =>
      mediane(charge.cas[moteur].map((c) => c.phases[i].p99Ns)) / 1e6,
  );
  return { nom, clients, demandes, temps };
});
const maxi = Math.max(...phases.flatMap((p) => p.temps));
const etiquette = (n) => (n === 1 ? "1 client actif" : n + " clients actifs");
function panneau({ nom, clients, demandes, temps }, i) {
  const seuil = Math.ceil(0.99 * demandes);
  return `<div id="vague-${i}" data-delai ${i === 3 ? "" : "hidden"}>
    <h3>${nom} · ${etiquette(clients)}</h3>
    ${moteurs
      .map(
        ([, lib], j) => `<div class="rang10"><span>${lib}</span>
    <svg aria-hidden="true" viewBox="0 0 100 5" preserveAspectRatio="none"><rect width="100" height="5"/><rect width="${(100 * temps[j]) / maxi}" height="5"/></svg>
    <strong>${fmt(temps[j])} ms</strong></div>`,
      )
      .join("")}
    <p>À chaque passage, on classe les ${fmt(demandes)} délais. ${seuil === demandes ? "Avec si peu de messages, le P99 correspond au plus lent." : "Le P99 correspond au délai de rang " + fmt(seuil) + "."} Le graphique donne la médiane de ces douze P99.</p>
  </div>`;
}
const continu = lire("continu");
if (continu.version !== charge.version || continu.tours !== 24)
  throw Error("Comparaison sur disque incomplète");
const stable = moteurs.map(([cle, nom]) => {
  const colonne = (champ) =>
    continu.cas[cle].map((c) => c[champ]).sort((a, b) => a - b);
  const milieu = (v) => (v[11] + v[12]) / 2;
  const p99 = colonne("p99Ns");
  const quartiles = [(p99[5] + p99[6]) / 2, (p99[17] + p99[18]) / 2];
  return { nom, debit: milieu(colonne("debit")), p99: milieu(p99), quartiles };
});
const duree = (v) => fmt(v / 1e6);
export const rafales = `<section class="bande-texte qualif10" id="rafales">
<p class="eyebrow">Stockage · 10 000 messages en six étapes</p>
<h2>Après la pointe, les délais redescendent-ils&nbsp;?</h2>
<p>Le magasin ouvre avec un seul client. D’autres arrivent, puis la file se vide. Sélectionnez une étape pour comparer le délai des reçus les plus lents. Plus la barre est courte, plus la réponse arrive vite.</p>
<div class="vagues7">
<div class="profil7"><b>Nombre de clients actifs</b>
<div role="group" aria-label="Étapes de la journée">${phases.map(({ clients, nom }, i) => `<button type="button" aria-pressed="${i === 3}" data-vague7="${i}" aria-controls="vague-${i}" aria-label="${nom}, ${etiquette(clients)}"><strong>${clients}</strong><svg aria-hidden="true" viewBox="0 0 16 100" preserveAspectRatio="none"><rect x="0" y="${100 - clients}" width="16" height="${clients}"/></svg><span>0${i + 1}</span></button>`).join("")}</div>
</div><div class="detail7" aria-live="polite">${phases.map(panneau).join("")}</div>
</div>
<p>Le test utilise cent connexions ouvertes. Seul le nombre de clients qui envoient des messages varie. Chaque phase attend les reçus de la précédente. Les deux versions de SiAlors utilisent <code>siac</code>. Le témoin Go regroupe aussi les écritures.</p>
<h3 id="regularite">Et si les 100 clients restent actifs&nbsp;?</h3>
<p>Dans ce second essai, le trafic reste soutenu du début à la fin. Le P99 indique le délai que 99&nbsp;% des messages ne dépassent pas pendant un passage. Sur 24 passages, un intervalle resserré indique des résultats plus réguliers.</p>
<div class="table10"><table><caption>Même charge · 24 passages de 10&nbsp;000 messages par serveur</caption>
<thead><tr><th scope="col">Serveur</th><th scope="col">Reçus/s</th><th scope="col">P99 médian (ms)</th><th scope="col">P99 de Q1 à Q3 (ms)</th></tr></thead>
<tbody>${stable.map((v) => `<tr><th scope="row">${v.nom}</th><td>${fmt(v.debit, 0)}</td><td>${duree(v.p99)}</td><td>${v.quartiles.map(duree).join(" à ")}</td></tr>`).join("")}</tbody></table></div>
<p>Les bornes de la dernière colonne sont les deux quartiles qui encadrent la médiane. Un serveur peut répondre plus vite en général tout en étant moins régulier d’un passage à l’autre.</p>
<div class="actions">${action("/continu.json", "Charge constante", "textlink")}${action("/rafales.json", "Vérifier les 360 000 délais", "textlink")}${action("#confirmer", "Comparer le débit soutenu", "textlink")}</div></section>`;

const nomsRegles = {
  colisage: "Cartons",
  tri: "Routage",
  relais: "Relais d’agents",
};
export const documentOuvert = `<h3>Si le fichier est déjà ouvert</h3>
<p>Dans l’éditeur, changez par exemple le nombre de cartons nécessaires pour former une palette. SiAlors peut reprendre la traduction des lignes identiques à la même position. Il vérifie à nouveau toutes les valeurs, tous les types et toutes les permissions. Fermer le document efface cette mémoire.</p>
<div class="table10"><table><caption>Autre série de 40 variantes par règle · médiane en µs</caption>
<thead><tr><th scope="col">Règle</th><th scope="col">SiAlors ouvert</th><th scope="col">Go complet</th></tr></thead><tbody>${editions.cas.map((c) => `<tr><th scope="row">${nomsRegles[c.Nom]}</th><td>${fmt(c.Mesures.SIA2.P50 / 1000, 2)}</td><td>${fmt(c.Mesures.Go.P50 / 1000, 2)}</td></tr>`).join("")}</tbody></table></div>
<p>Le lecteur historique en Go repart du début. Cette comparaison porte sur l’usage de l’éditeur. La traduction complète reste mesurée séparément.</p>${action("/editions.json", "Mesures du document ouvert", "textlink")}`;
