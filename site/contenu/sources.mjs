import { readFileSync } from "node:fs";
import { versionMesures as version } from "./edition.mjs";
import { action } from "./outils.mjs";

const donnees = JSON.parse(
  readFileSync(
    new URL("../../docs/mesures/sources.json", import.meta.url),
    "utf8",
  ),
);
if (
  donnees.version !== version ||
  donnees.tours !== 40 ||
  donnees.cas.map((x) => x.Nom).join(",") !== "1,16,128"
)
  throw Error("Sources manquantes");
const affichage = (n) =>
  (n / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
function comparer({ Nom, Mesures }, i) {
  const modes = [
    ["SIA2", "SiAlors"],
    ["Go", "Lecteur Go"],
  ];
  const maxi = Math.max(...modes.map(([m]) => Mesures[m].P50));
  const delta = 100 * (Mesures.SIA2.P50 / Mesures.Go.P50 - 1);
  const lecture =
    Math.abs(delta) < 5
      ? "Les médianes se tiennent à moins de 5 %."
      : `SiAlors met ${Math.abs(delta).toLocaleString("fr-FR", { maximumFractionDigits: 1 })}&nbsp;% de temps en ${delta > 0 ? "plus" : "moins"} que le lecteur Go.`;
  return `<div data-delai id="source-${Nom}" ${i === 1 ? "" : "hidden"}><div class="delais10">
    <article><h3>Durée médiane</h3>${modes
      .map(([m, label]) => {
        const a = Mesures[m],
          v = [...a.NS].sort((a, b) => a - b);
        if (
          v.length !== 40 ||
          v[0] <= 0 ||
          a.P50 !== Math.floor((v[19] + v[20]) / 2) ||
          a.P95 !== v[37]
        )
          throw Error("Série de compilation incohérente");
        return `<div class="rang10"><span>${label}</span><svg viewBox="0 0 100 5" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="5"/><rect width="${(a.P50 * 100) / maxi}" height="5"/></svg><strong>${affichage(a.P50)}&nbsp;µs</strong></div>`;
      })
      .join("")}</article>
    <article><h3>${Nom} ${i === 0 ? "tarif" : "tarifs"} à compiler</h3><p>${lecture} Au P95, SiAlors prend ${affichage(Mesures.SIA2.P95)}&nbsp;µs et le lecteur Go ${affichage(Mesures.Go.P95)}&nbsp;µs.</p></article>
    </div></div>`;
}
export const sourcesInedites = `<section class="bande-texte qualif10" id="sources">
<p class="eyebrow">Compilation complète · 120 sources inédites</p>
<h2>Quand la grille de prix change.</h2>
<p>Chaque atelier fixe un seuil et un tarif. Une fonction calcule son prix. Pour chaque essai, le programme reçoit de nouveaux tarifs et de nouvelles commandes. Les deux compilateurs repartent du fichier entier en mémoire.</p>
<div class="choix09" role="group" aria-label="Nombre de fonctions à compiler">${donnees.cas.map(({ Nom }, j) => `<button type="button" data-source10="${Nom}" aria-pressed="${j === 1}" aria-controls="source-${Nom}">${Nom} ${j ? "fonctions" : "fonction"}</button>`).join("")}</div>
<div aria-live="polite">${donnees.cas.map(comparer).join("")}</div>
<p>Une barre courte indique une compilation rapide. Les temps, en microsecondes (µs), incluent la lecture du code et les vérifications. Les deux chemins reçoivent les mêmes 40 sources par taille et passent à tour de rôle en premier. Chaque programme est ensuite exécuté et ses prix sont vérifiés hors chronomètre.</p>
<p>Ce test compare deux compilateurs du langage SiAlors. Le lecteur Go est écrit en Go et lit la syntaxe SiAlors. Une compilation du langage Go aurait une autre chaîne d’outils.</p>
<div class="actions">${action("/sources.json", "Voir les mesures", "textlink")}${action("/compilateur", "Essayer le compilateur", "textlink")}</div></section>`;
