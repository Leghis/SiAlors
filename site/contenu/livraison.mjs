import { readFileSync } from "node:fs";
import { action } from "./outils.mjs";
import { documentOuvert } from "./rafales.mjs";
import { versionMesures as version } from "./edition.mjs";

const lire = (nom) =>
  JSON.parse(
    readFileSync(
      new URL("../../docs/mesures/" + nom + ".json", import.meta.url),
      "utf8",
    ),
  );
const commandes = lire("livraison"),
  regles = lire("courtes"),
  compilations = lire("mediane160");
if (
  commandes.outils.RC8.version !== version ||
  regles.version !== version ||
  regles.tours !== 40 ||
  commandes.echauffements !== 2
)
  throw Error("Éditions de compilation différentes");
const sujets = [
  [
    "colisage",
    "Cartons",
    "Un entrepôt vérifie combien de cartons il doit préparer.",
  ],
  [
    "achats",
    "Achats",
    "L’équipe veut distribuer son service de validation des achats.",
  ],
  [
    "compilateur",
    "Compilateur",
    "SiAlors lit son propre code pour fabriquer une nouvelle copie de son compilateur.",
  ],
];
const format = (n, k = 2) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: k });
function graphique(titre, ligne, unite, echelle) {
  const maxi = Math.max(...ligne);
  if (!(maxi > 0)) throw Error("Durée invalide");
  return `<article><h3>${titre}</h3>${[...ligne]
    .reverse()
    .map(
      (v, i) =>
        `<div class="rang10"><span>RC${8 - i}</span><svg viewBox="0 0 100 5" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="5"/><rect width="${(v * 100) / maxi}" height="5"/></svg><strong>${format(v / echelle)}&nbsp;${unite}</strong></div>`,
    )
    .join("")}</article>`;
}
function panneau([nom, titre, explication], i) {
  const interne = ["A", "B"].map(
    (k) =>
      compilations[k].autonomie.cas.find(
        (x) => x.Phase === "compilation" && x.Nom === nom,
      ).SiAlors.P50,
  );
  const valeurs = ["RC7", "RC8"].map((k) => {
    const v = commandes.cas[nom].mesures[k],
      t = v.ns.filter((_, j) => j % 22 >= 2).sort((a, b) => a - b);
    if (
      t.length !== 60 ||
      t[0] <= 0 ||
      v.p50 !== (t[29] + t[30]) / 2 ||
      v.p95 !== t[56]
    )
      throw Error("Commande incomplète");
    return v.p50;
  });
  return `<div data-delai id="commande-${nom}" ${i ? "hidden" : ""}><p><b>${titre}.</b> ${explication}</p>
 <div class="delais10">${graphique("Traduire le code", interne, "µs", 1000)}${graphique("Obtenir le fichier signé", valeurs, "ms", 1000000)}</div>
 <p>Avec la RC8, la traduction seule prend environ ${format(interne[1] / 1e6, 4)}&nbsp;ms. Depuis le terminal, le fichier est prêt en ${format(valeurs[1] / 1e6)}&nbsp;ms en médiane. Ce deuxième temps inclut aussi le démarrage, les tests, la copie de la machine et la signature locale.</p></div>`;
}
const labels = {
  colisage: "Cartons",
  tri: "Routage",
  relais: "Relais d’agents",
};
export const livraison = `<section class="bande-texte qualif10" id="livraison">
<p class="eyebrow">Apple M3 · Deux chronomètres</p>
<h2>Quand le fichier est-il prêt&nbsp;?</h2>
<p>Le premier chronomètre s’arrête dès que les instructions sont vérifiées en mémoire. Le second mesure la commande entière. Choisissez un exemple pour voir la différence.</p>
<div class="choix09" role="group" aria-label="Exécutable à comparer">${sujets.map(([k, lib], i) => `<button type="button" data-commande10="${k}" aria-pressed="${i === 0}" aria-controls="commande-${k}">${lib}</button>`).join("")}</div>
<div aria-live="polite">${sujets.map(panneau).join("")}</div>
<p>Chaque graphique a sa propre échelle. Une milliseconde (ms) vaut mille microsecondes (µs). Les deux éditions de <code>siac</code> produisent un fichier autonome. Le lecteur Go historique n’a pas de commande équivalente.</p>
<details class="explication09"><summary>Que se passe-t-il quand la règle change&nbsp;?</summary>
<p>À chaque essai, on modifie un seuil de colisage, un nom de destination ou le délai d’un agent. Les deux lecteurs prennent les mêmes 40 variantes par situation. Chaque fichier contient trois exemples dont les réponses doivent coïncider.</p>
<div class="table10"><table><caption>Autre essai · traduction complète en mémoire, médiane en µs</caption>
<thead><tr><th scope="col">Règle</th><th scope="col">SiAlors</th><th scope="col">Lecteur Go</th></tr></thead><tbody>${regles.cas.map((c) => `<tr><th scope="row">${labels[c.Nom]}</th><td>${format(c.Mesures.SIA2.P50 / 1000)}</td><td>${format(c.Mesures.Go.P50 / 1000)}</td></tr>`).join("")}</tbody></table></div>
<p>Les variantes sont compilées sans document déjà ouvert. La commande Mac est mesurée séparément sur trois séries de 20 passages par édition, chacune après deux échauffements. La vérification externe des signatures a lieu après chaque mesure.</p>${documentOuvert}</details>
<div class="actions">${action("/livraison.json", "Mesures du terminal", "textlink")}${action("/courtes.json", "Variantes de règles", "textlink")}${action("/guide#stock-lampes", "Tester un seuil", "textlink")}</div></section>`;
