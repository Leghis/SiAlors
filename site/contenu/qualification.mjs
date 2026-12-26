import { rafales } from "./rafales.mjs";
import { situations, delais, journal } from "./latences.mjs";
import { readFileSync } from "node:fs";
import { action } from "./outils.mjs";
import { versionMesures as version } from "./edition.mjs";

const lire = (n) =>
  JSON.parse(
    readFileSync(
      new URL("../../docs/mesures/" + n + ".json", import.meta.url),
      "utf8",
    ),
  );
const series = lire("mediane160");
const essais = series.B.autonomie,
  precedent = series.A.autonomie;
const phases = series.B.phases;
const brutes = lire("repetitions").series.filter((x) => x.edition === "B");
const flux = lire("flux");
import { livraison } from "./livraison.mjs";
import { sourcesInedites } from "./sources.mjs";
if (flux.version !== "SiAlors " + version || flux.cas.length !== 12)
  throw Error("Flux absents");
const edition = phases.cas.find((c) => c.Nom === "achats");
const mesureC = (banc) =>
  banc.cas.find((c) => c.Nom === "compilateur").SiAlors.P50;
if (
  phases.version !== version ||
  phases.cas.length !== 9 ||
  precedent.version !== "1.0.1-rc.7"
)
  throw Error("Séries manquantes");
const { sms, ventes, partition } = lire("terrain-test");
const format = (x, d = 0) =>
  x.toLocaleString("fr-FR", { maximumFractionDigits: d });
const titre = {
  colisage: "Préparer les cartons",
  tri: "Orienter un message",
  relais: "Relier deux agents",
  remises: "Appliquer les remises",
  anomalies: "Détecter les écarts",
  stable: "Prévoir la demande",
  boutique: "Boutique",
  achats: "Achats et accords",
  compilateur: "Le compilateur lui-même",
  colis: "Choisir un emballage",
  previsions: "Calculer une médiane",
};
if (
  essais.version !== version ||
  essais.cas.length !== 17 ||
  partition !== "test"
)
  throw Error("Qualification incomplète");
for (const [j, c] of essais.cas.entries()) {
  for (const k of ["Go", "SiAlors"]) {
    const r = c[k],
      t = brutes.flatMap((v) => v.autonomie.cas[j][k].NS).sort((x, y) => x - y);
    if (
      !titre[c.Nom] ||
      t.length !== 160 ||
      t[0] <= 0 ||
      r.P50 !== (t[79] + t[80]) / 2 ||
      r.P95 !== t[151]
    )
      throw Error("Mesure interne incorrecte");
  }
}
const groupes = [
  [
    "execution",
    "Exécuter",
    "Les mêmes instructions métier, après compilation.",
    "Une commande arrive. Son programme a déjà été traduit. Les deux chemins partagent le même moteur d’exécution. Des écarts de quelques pour cent peuvent venir du bruit de mesure.",
  ],
  [
    "compilation",
    "Compiler",
    "Du fichier en mémoire au programme vérifié.",
    "Le compilateur Go lit directement le code. SiAlors traduit d’abord le programme en instructions SIA2. Le temps inclut la liaison et les vérifications. La machine de départ est déjà chargée.",
  ],
  [
    "algorithme",
    "Écrire le calcul",
    "Deux façons de programmer le même calcul.",
    "Après échauffement, le programme SiAlors a déjà préparé ses combinaisons. La boucle Go historique recalcule chaque réponse. Le graphique suivant ajoute trois témoins optimisés et le coût du premier lot. Chaque version produit les 10 000 résultats dans le même ordre. Les deux utilisent les primitives de leur bibliothèque.",
  ],
];
const courbes = [
  ["SiAlors", "SIA2Premier", "SIA2Suivant"],
  ["Go direct", "GoDirect", "GoDirect"],
  ["Go avec table", "GoPremier", "GoSuivant"],
  ["Go compact", "GoCompactPremier", "GoCompact"],
];
const mesuresLots = phases.cas
  .slice(0, 2)
  .map((c) => courbes.map(([, a, b]) => [c.Mesures[a].P50, c.Mesures[b].P50]));
const suivant = (m, id) => format(m.Mesures[id].P50 / 1e6, 3);
const lots = `<section class="bande-texte qualif10" id="lots-repetes">
<p class="eyebrow">40 lots différents · 4 séries</p>
<h2>Combien de fois allez-vous refaire ce calcul&nbsp;?</h2>
<p>Pour un colis, on connaît le nombre de pièces et la capacité du carton. Les mêmes combinaisons reviennent souvent. SiAlors peut calculer toutes leurs réponses au premier lot. Chaque nouveau colis doit encore être lu et recevoir sa réponse.</p>
<div class="lots10" data-series10='${JSON.stringify(mesuresLots)}'>
<div class="options-lots10">
<div><span>Calcul</span><div class="choix09" role="group" aria-label="Calcul à comparer"><button type="button" data-cas10="0" aria-pressed="true">Colis</button><button type="button" data-cas10="1" aria-pressed="false">Médianes</button></div></div>
<div><span>Lots de 10 000 dossiers</span><div class="choix09" role="group" aria-label="Nombre de lots">${[1, 10, 100].map((n) => `<button type="button" data-lots10="${n}" aria-pressed="${n === 1}">${n}</button>`).join("")}</div></div></div>
<div class="resultats-lots10" aria-live="polite" aria-atomic="true">
<p data-sujet10>Colis · Premier lot · Durée médiane</p>
${courbes.map(([label], j) => `<div class="trait10"><span>${label}</span><svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="4"/><rect width="${(100 * mesuresLots[0][j][0]) / Math.max(...mesuresLots[0].map((x) => x[0]))}" height="4"/></svg><strong>${format(mesuresLots[0][j][0] / 1e6, 3)} ms</strong></div>`).join("")}
<p data-lecture10>La préparation du premier lot est comprise. Une barre plus courte signifie un temps plus court.</p>
</div></div>
<p>Go direct recommence le calcul pour chaque dossier. Go avec table prépare les combinaisons à la main. Go compact prépare aussi les nombres à afficher et écrit les réponses par blocs, comme la machine SiAlors. Les temps du premier lot et des suivants sont séparés pour voir à quel moment la préparation devient intéressante. Quelques pour cent d’écart peuvent venir de la charge de la machine.</p>
<p>Le premier lot et les suivants sont mesurés séparément sur un processeur logique, après compilation. Les totaux de 10 et 100 lots sont des estimations. Ils additionnent le premier passage et les passages suivants à leur durée médiane. Le point de départ change à chaque mesure dans une série de 40. Chaque version passe quatre fois, en alternant leur ordre. Les 10 000 réponses sont comparées une à une.</p>
<div class="actions">${action("/repetitions.json", "Examiner les mesures", "textlink")}${action("/guide", "Comprendre les calculs", "textlink")}</div></section>`;
const nomsFlux = {
  SiAlors: "SiAlors",
  Go: "Go direct",
  GoPrepare: "Go avec seuil préparé",
  GoCompact: "Go optimisé",
  JavaScript: "JavaScript",
  Python: "Python",
};
const melanges = `<section class="bande-texte qualif10" id="valeurs-melangees">
<p class="eyebrow">40 fichiers par situation · Lecture comprise</p>
<h2>Quand les valeurs arrivent dans le désordre.</h2>
<p>Chaque fichier contient 10 000 nombres reçus dans un ordre différent. Le chronomètre démarre avant de lire la première ligne en mémoire et s’arrête une fois les 10 000 réponses écrites en mémoire.</p>
<div class="choix09" role="group" aria-label="Fichier à comparer">${flux.cas.map(({ id }, j) => `<button type="button" aria-pressed="${j === 0}" data-flux10="${id}" aria-controls="flux10-${id}">${situations[id][0]}</button>`).join("")}</div>
${flux.cas
  .map((c) => {
    const capteurs = c.id === "capteurs";
    const t = c.stats.SiAlors;
    return `<div id="flux10-${c.id}" data-table-flux ${capteurs ? "" : "hidden"}>
<h3>${situations[c.id][1]}</h3>
<p>${situations[c.id][2]}</p>
<div class="table10"><table><caption>Durée en millisecondes par fichier · Plus court est préférable</caption>
<thead><tr><th scope="col">Moteur</th><th scope="col">Médiane</th><th scope="col">P95</th><th scope="col">Temps relatif</th></tr></thead>
<tbody>${Object.keys(nomsFlux)
      .filter((k) => c.stats[k])
      .map(
        (k) =>
          `<tr><th scope="row">${nomsFlux[k]}</th><td>${format(c.stats[k].p50 / 1e6, 3)}</td><td>${format(c.stats[k].p95 / 1e6, 3)}</td><td>${format(c.stats[k].p50 / t.p50, 2)} ×</td></tr>`,
      )
      .join("")}</tbody></table></div>
<p>Sur ces 40 fichiers, le P95 de SiAlors atteint ${format(t.p95 / 1000, 1)} µs, contre ${format(c.stats.GoCompact.p95 / 1000, 1)} µs pour Go optimisé. Sans les optimisations de la machine, le même programme SiAlors prend ${format(c.stats.Reference.p50 / 1e6, 3)} ms en médiane.</p></div>`;
  })
  .join("")}
<p>Le P95 est la durée que 95 % des passages ne dépassent pas. Le rapport divise la durée médiane de chaque moteur par celle de SiAlors. Go optimisé accélère aussi la lecture des petits nombres. Pour les capteurs, il prépare le seuil. Chaque réponse a été comparée hors chronomètre. Ces fichiers sont fictifs, avec cinq passages d’échauffement par série.</p>
<div class="actions">${action("/guide#mesures-fichier", "Faire l’exercice des capteurs", "textlink")}${action("/flux.json", "Consulter les séries", "textlink")}</div>
</section>`;
export const interne = `<section class="bande-texte qualif10" id="duel-interne">
<p class="eyebrow">Le compilateur · 160 mesures par version</p>
<h2>Où passe le temps&nbsp;?</h2>
<p>Traduire un programme et l’exécuter sont deux tâches différentes. Sélectionnez une étape pour comparer la chaîne SiAlors à celle écrite en Go.</p>
<div class="choix09" role="group" aria-label="Étape à comparer">${groupes.map(([id, nom], i) => `<button type="button" data-phase10="${id}" aria-controls="phase-${id}" aria-pressed="${i === 0}">${nom}</button>`).join("")}</div>
${groupes
  .map(
    (
      [id, , nom, intro],
      i,
    ) => `<div id="phase-${id}" data-table10 ${i ? "hidden" : ""}><h3>${nom}</h3><p>${intro}</p>
<div class="table10"><table><caption>Médiane en millisecondes · ${id === "compilation" ? "un fichier" : "10 000 dossiers"}</caption>
<thead><tr><th scope="col">Cas</th><th scope="col">Go</th><th scope="col">SiAlors</th><th scope="col">Rapport</th></tr></thead>
<tbody>${essais.cas
      .filter((c) => c.Phase === id)
      .map(
        (c) =>
          `<tr><th scope="row">${titre[c.Nom]}</th><td>${format(c.Go.P50 / 1e6, 4)}</td><td>${format(c.SiAlors.P50 / 1e6, 4)}</td><td>${format(c.Rapport, 3)}&nbsp;×</td></tr>`,
      )
      .join("")}</tbody></table></div></div>`,
  )
  .join("")}
<p>Le rapport divise le temps de SiAlors par celui de Go. Un rapport de 2 indique un temps deux fois plus long. Essais sur un Mac M3 avec un seul processeur logique pour le moteur, sans accès disque ni démarrage du terminal.</p>
<h3>Quand on retouche une seule ligne</h3>
<p>Modifier le port du service d’achats permet de réutiliser ${edition.Lignes} traductions de lignes. L’éditeur vérifie le fichier en ${suivant(edition, "Edition")} ms, contre ${suivant(edition, "SIA2")} ms pour une traduction complète et ${suivant(edition, "Go")} ms avec le lecteur historique. Modifier les permissions impose toujours de vérifier chaque accès.</p>
<p>Pour se reconstruire en mémoire, le compilateur SiAlors passe de ${format(mesureC(precedent) / 1e6, 2)} à ${format(mesureC(essais) / 1e6, 2)} ms entre les deux éditions. Les deux versions traduisent exactement le même fichier SiAlors. Les neuf compilations complètes ont une médiane plus basse avec SiAlors. Pour le relais entre agents, l’écart est proche de 1 %. Au P95, le lecteur Go prend moins de temps sur le relais et les remises. Le lecteur Go traduit lui aussi du SiAlors. Le détail des deux chronomètres ci-dessous sépare les deux essais. Le chemin natif de la RC8 est produit par un générateur du socle en Go. Il intervient uniquement si les instructions du compilateur correspondent à la grammaire officielle.</p>
<div class="actions">${action("/mediane160.json", "Les médianes des deux éditions", "textlink")}${action("/repetitions.json", "Toutes les durées et les allocations", "textlink")}${action("/compilateur", "Essayer le compilateur", "textlink")}</div></section>${livraison}${sourcesInedites}${lots}${melanges}${delais}${rafales}${journal}`;

const politiques = [
  [
    "apprendre",
    "Modèle initial",
    "Le moteur classe chaque message automatiquement.",
  ],
  [
    "apprendreFormes",
    "Avec les formes",
    "Le moteur tient aussi compte de la longueur des nombres, des majuscules et de la ponctuation.",
  ],
  [
    "politique",
    "Avec relecture",
    "Sous le seuil de 70, une personne vérifie le message avant toute action. Le score mesure un écart entre deux classes, sans donner une probabilité.",
  ],
];
export const terrain = `<section class="bande-texte qualif10" id="terrain">
<p class="eyebrow">Données publiques · Tests réservés</p><h2>Et sur de vrais messages&nbsp;?</h2>
<p>Une boîte de réception reçoit ${sms.politique.cas} SMS en anglais, dont ${sms.politique.indesirables} indésirables. Un faux signalement peut cacher un message utile. Voyez ce qui change quand le programme peut demander de l’aide.</p>
<div class="choix09" role="group" aria-label="Politique de classement">${politiques.map(([id, nom], i) => `<button type="button" data-sms10="${id}" aria-controls="sms-${id}" aria-pressed="${i === 2}">${nom}</button>`).join("")}</div>
${politiques
  .map(([id, , intro], i) => {
    const b = sms[id];
    if (b.justes + b.manques + b.faussesAlertes + b.relectures !== b.cas)
      throw Error("Bilan SMS incomplet");
    return `<div id="sms-${id}" data-bilan10 ${i !== 2 ? "hidden" : ""}><div class="compteurs10">${[
      [b.justes, "Bien classés"],
      [b.faussesAlertes, "Fausses alertes"],
      [b.manques, "Indésirables manqués"],
      [b.relectures, "À vérifier"],
    ]
      .map(([n, t]) => `<div><strong>${n}</strong><span>${t}</span></div>`)
      .join("")}</div><p>${intro}</p></div>`;
  })
  .join("")}
<h3>Une boutique peut-elle commander automatiquement&nbsp;?</h3><p>Sur ${format(ventes.prevoirStable.cas)} prévisions à une semaine, l’erreur moyenne passe de ${format(ventes.prevoir.mae, 2)} à ${format(ventes.prevoirStable.mae, 2)} unités par article. La moyenne des quatre semaines précédentes arrive à ${format(ventes.moyenne4.mae, 2)}. La nouvelle méthode signale ${format(ventes.prevoirStable.incertains)} prévisions incertaines. Pour cette boutique, gardez une validation humaine avant la commande.</p>
<p>Sources UCI sous licence <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Les données <a href="https://archive.ics.uci.edu/dataset/228/sms+spam+collection">SMS Spam Collection</a> d’Almeida et Hidalgo ont été dédupliquées. Les ventes <a href="https://archive.ics.uci.edu/dataset/352/online+retail">Online Retail</a> de Daqing Chen ont été regroupées par semaine. Seuls des totaux sont publiés.</p>
<div class="actions">${action("/terrain-test.json", "Lire les résultats", "textlink")}${action("/guide#version-10", "Utiliser ces fonctions", "textlink")}</div></section>`;
