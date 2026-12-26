import { readFileSync } from "node:fs";
import { version } from "./edition.mjs";
import { e, action } from "./outils.mjs";
import { situations } from "./latences.mjs";
const lire = (nom) =>
  JSON.parse(
    readFileSync(
      new URL("../../docs/mesures/" + nom + "-v2.json", import.meta.url),
      "utf8",
    ),
  );
const destinations = lire("destinations"),
  editeurs = lire("editeurs");
function confirmer(nom, premier) {
  const second = lire("dev.7-confirmation/" + nom);
  // Entrées, sorties, positions et protocole restent les mêmes aux deux passages.
  const protocole = (serie) =>
    JSON.stringify(serie, (k, v) =>
      k === "mesures" || k === "stats" ? undefined : v,
    );
  if (protocole(premier) !== protocole(second))
    throw Error("Les deux séries ne sont pas comparables pour " + nom);
  return second;
}
const autresTris = confirmer("destinations", destinations);
const autresSessions = confirmer("editeurs", editeurs);
const essais = lire("latences"),
  flux = lire("flux"),
  quais = lire("quais"),
  profils = lire("variations"),
  compilation = lire("mediane160").B.autonomie,
  repetition = lire("seconde").B.autonomie,
  previsions = lire("previsions");
const continu = lire("continu"),
  vagues = lire("rafales"),
  continuBis = lire("dev.7-confirmation/continu"),
  vaguesBis = lire("dev.7-confirmation/rafales"),
  controleContinu = lire("dev.7-controle/continu"),
  controleVagues = lire("dev.7-controle/rafales");
for (const [a, b] of [
  [continu, continuBis],
  [vagues, vaguesBis],
  [continu, controleContinu],
  [vagues, controleVagues],
]) {
  if (
    a.tours !== b.tours ||
    a.connexions !== b.connexions ||
    a.demandes !== b.demandes ||
    JSON.stringify(a.ordre) !== JSON.stringify(b.ordre) ||
    Object.values(b.cas).some(
      (serie) =>
        serie.length !== a.tours ||
        serie.some((x) => x.verifies !== a.demandes || x.conflits !== 0),
    )
  )
    throw Error("La répétition du stockage est incomplète");
}
const delaisBis = confirmer("latences", essais);
const p99PlusLent = (c) => c.stats.Dev7.p99 > c.stats.Dev6.p99;
const ralentissements = essais.cas.filter(
  (c, i) => p99PlusLent(c) && p99PlusLent(delaisBis.cas[i]),
);
const delaiRetards = (serie, voie) =>
  fmt(serie.cas.find((c) => c.id === "retards").stats[voie].p99 / 1000, 1);
const fichiers = compilation.cas.filter((x) => x.Phase === "compilation");
const seconds = repetition.cas.filter((x) => x.Phase === "compilation");
if (
  destinations.version !== quais.version ||
  editeurs.versions[1] !== version ||
  repetition.version !== version ||
  seconds.length !== fichiers.length ||
  seconds.some(
    (c, i) =>
      c.Nom !== fichiers[i].Nom || c.Empreinte !== fichiers[i].Empreinte,
  ) ||
  compilation.version !== version ||
  [essais, flux, continu, vagues, continuBis, vaguesBis, controleContinu, controleVagues].some(
    (t) => t.version !== "SiAlors " + version,
  ) ||
  quais.version !== "SiAlors " + version + " · SIA2" ||
  quais.lots !== 180 ||
  ["decalage", "disperses", "pointe"].some(
    (k) => profils[k]?.lots !== 90 || profils[k].version !== quais.version,
  ) ||
  previsions.version !== "SiAlors " + version + " · SIA2" ||
  fichiers.length !== 9 ||
  flux.cas.length !== 18 ||
  essais.cas.length !== 18 ||
  previsions.cas.length !== 6
)
  throw Error("Résultats incomplets pour l’aperçu 2.0");
const gagne = (k) =>
  essais.cas.filter((x) => x.stats.Dev7[k] < x.stats.GoCompact[k]).length;
const fmt = (v, n = 2) =>
  v.toLocaleString("fr-FR", {
    minimumFractionDigits: n,
    maximumFractionDigits: n,
  });
const noms = {
  tarifs: "Tarif avec unité et variante",
  plafond: "Plafond de 24 places",
  franchise: "Masse facturable",
  alerte: "Retard de 45 min",
  palettes: "Palettes de 24",
  garantie: "Jours restants",
};
function tableau(titre, entetes, lignes) {
  return `<table class="r2-table"><caption>${e(titre)}</caption><thead><tr><th scope="col">Situation</th>${entetes.map((t) => `<th scope="col">${e(t)}</th>`).join("")}</tr></thead><tbody>${lignes.map(([nom, ...v]) => `<tr><th scope="row">${e(nom)}</th>${v.map((x, i) => `<td data-col="${e(entetes[i])}">${e(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
const titre = (id) => noms[id] || situations[id][0];
const mediane = (t, k, col) => {
  const l = t.cas[k].map((x) => x[col]).sort((a, b) => a - b);
  return (l[l.length / 2 - 1] + l[l.length / 2]) / 2;
};
const ecartDebit = (t) => {
  const n =
    100 * (mediane(t, "Dev7", "debit") / mediane(t, "Dev6", "debit") - 1);
  return (n > 0 ? "+" : "") + fmt(n, 1) + " %";
};
export const prevoirV2 = `<section class="bande-texte r2-mesures" id="previsions-v2">
<p class="eyebrow">Aperçu 2.0 · Prévision locale</p>
<h2>Si la demande change demain&nbsp;?</h2>
<p>Une boutique connaît les 23 derniers relevés. <code>ia.tendance</code> compare la dernière valeur, la médiane, une pente et des cycles. Les six dernières périodes servent à mesurer l’erreur. Avec <code>ia.surveiller</code>, un premier écart atypique peut déjà déclencher une relecture. Au deuxième relevé, une nouvelle estimation reste provisoire. Au quatrième, un niveau cohérent peut être retenu.</p>
<p>Nous avons caché le 24ᵉ relevé de 3&nbsp;000 séries fictives. Chaque colonne indique de combien d’unités la prévision se trompe en moyenne, y compris lorsqu’elle demande une relecture. Plus le nombre est petit, plus la prévision est proche.</p>
${tableau(
  "Erreur absolue moyenne · 500 séries par situation",
  ["Dernière valeur", "Médiane sur 12", "ia.tendance", "À relire"],
  previsions.cas.map((c) => [
    c.nom,
    fmt(c.naif),
    fmt(c.stable),
    fmt(c.tendance),
    c.incertains + " / 500",
  ]),
)}
<p>Sur les ruptures, le dernier relevé garde ici le plus petit écart. <a href="/vigilance">Modifier les demandes du jour</a> · <a href="/performances#vigilance">Comparer sur 6 000 séries inédites</a></p>
<p>La demande de relecture laisse la décision à la personne responsable. Vérifiez ces méthodes sur vos propres historiques avant d’automatiser une commande.</p>
<div class="actions">${action("/exemples/suivi.sialors", "Lire le programme", "textlink")}${action("/previsions-v2.json", "Voir les résultats", "textlink")}</div>
</section>`;
export const mesuresV2 = `<section class="bande-texte r2-mesures" id="mesures-v2"><p class="eyebrow">Développement · ${version}</p><h2>Combien coûte un contrôle de tarif&nbsp;?</h2>
<p>Le premier programme applique un tarif selon la masse d’un colis. Le second limite le nombre de places à 24. En SiAlors, le premier utilise un poids typé et une variante, le second compare les valeurs avec une fonction générique.</p>
<p>Go optimisé lit, calcule et écrit en un passage. Les sorties complètes sont comparées hors chronomètre. <a href="/exemples/tarifs.sialors">Lire le tarif</a> · <a href="/exemples/plafond.sialors">Lire le calcul du plafond</a> · <a href="/types">Essayer les six exercices ↗</a></p>
${tableau(
  "Durée médiane en µs pour 10 000 valeurs · 40 fichiers",
  ["SiAlors", "Go optimisé", "JavaScript", "Python"],
  flux.cas
    .slice(-2)
    .map((c) => [
      titre(c.id),
      ...["SiAlors", "GoCompact", "JavaScript", "Python"].map((m) =>
        fmt(c.stats[m].p50 / 1000),
      ),
    ]),
)}
<p>Sur la série longue de 1&nbsp;200 fichiers par cas, SiAlors devance Go optimisé sur ${gagne("p50")} des 18 médianes, ${gagne("p95")} P95 et ${gagne("p99")} P99. Les deux programmes lisent et écrivent en mémoire. Un P99 de 200 µs signifie que 99 % des fichiers ont été traités en 200 µs ou moins.</p>
<details class="explication09"><summary>Comparer les 18 situations et les réponses lentes</summary>
${tableau(
  "Microsecondes par fichier · plus court est préférable",
  ["SiAlors", "Go optimisé", "P99 SiAlors", "P99 Go"],
  essais.cas.map((c) => [
    titre(c.id),
    ...["p50", "p99"].flatMap((k) =>
      ["Dev7", "GoCompact"].map((m) => fmt(c.stats[m][k] / 1000)),
    ),
  ]),
)}
</details>
<p>Par rapport à la dev.6 réévaluée, ${essais.cas.filter((c) => c.stats.Dev7.p50 > c.stats.Dev6.p50).length} médianes sont plus lentes. Les deux versions reçoivent les mêmes sources et les mêmes données. Les petites différences peuvent varier d’un essai à l’autre.</p>
<details class="explication09"><summary>Les délais les plus longs se répètent-ils&nbsp;?</summary>
<p>Le P99 correspond au fichier classé 1&nbsp;188ᵉ sur 1&nbsp;200, du plus rapide au plus lent. Sur les retards, il passe de ${delaiRetards(essais, "Dev6")} à ${delaiRetards(essais, "Dev7")} µs entre les deux versions. Une deuxième campagne reprend les 18 situations avec les mêmes fichiers et les mêmes programmes. Sur les retards, elle donne ${delaiRetards(delaisBis, "Dev6")} puis ${delaiRetards(delaisBis, "Dev7")} µs.</p>
<p>${ralentissements.length === 1 && ralentissements[0].id === "retards" ? "Les retards sont le seul cas où le P99 augmente dans les deux séries." : "Le P99 augmente dans les deux séries pour " + ralentissements.length + " des 18 situations."} Ces délais sont sensibles à la charge de la machine.</p>
${tableau(
  "P99 en µs pour 10 000 valeurs · deux campagnes séparées",
  ["Dev.6 · 1", "Dev.7 · 1", "Dev.6 · 2", "Dev.7 · 2"],
  essais.cas.map((c, i) => [
    titre(c.id),
    ...[c, delaisBis.cas[i]].flatMap((jeu) =>
      ["Dev6", "Dev7"].map((k) => fmt(jeu.stats[k].p99 / 1000, 1)),
    ),
  ]),
)}
<p><a href="/latences-v2.json" download>Première série de fichiers</a> · <a href="/latences-confirmation-v2.json" download>Seconde série de fichiers</a></p>
</details>
<h3>Que se passe-t-il quand on garde les colis en mémoire&nbsp;?</h3>
<p>Une plateforme doit répartir 10&nbsp;000 colis entre huit quais. Le programme crée une fiche par colis, refuse les numéros en double, regroupe les fiches et additionne les poids. Pour vérifier le résultat, on contrôle les huit totaux et chaque ligne par numéro.</p>
${tableau(
  "Temps en millisecondes par lot · 180 lots de 10 000 colis",
  ["Médiane", "P95", "P99"],
  [
    ["SiAlors", "SiAlors · fiches"],
    ["SiAlorsDirect", "SiAlors · numéros"],
    ["Dev6", "Dev.6 · fiches"],
    ["Dev6Direct", "Dev.6 · numéros"],
    ["Reference", "Dev.7 · lecteur Go"],
    ["Go", "Go · table de hachage"],
    ["GoDense", "Go · clés denses"],
    ["JavaScript", "JavaScript"],
    ["Python", "Python"],
  ].map(([m, nom]) => [
    nom,
    ...["p50", "p95", "p99"].map((k) => fmt(quais.stats[m][k] / 1e6, 3)),
  ]),
)}
<p>À source identique, la durée médiane avec fiches passe de ${fmt(quais.stats.Dev6.p50 / 1000, 2)} à ${fmt(quais.stats.SiAlors.p50 / 1000, 2)} µs entre la dev.6 et la dev.7. Le moteur reconnaît le calcul complet et conserve la position des lignes d’origine. Les identifiants denses permettent de repérer les doublons avec un bit par numéro. Le second témoin Go emploie aussi cette technique.</p>
<p>Sur ces données, le temps SiAlors avec fiches représente ${fmt((100 * quais.stats.SiAlors.p50) / quais.stats.GoDense.p50, 1)} % de la médiane du témoin Go à clés denses. Le lecteur Go de SiAlors prépare le même programme pour la même machine. Les identifiants atypiques et les groupes manquants peuvent réactiver le chemin général. Ce gain est propre au travail mesuré.</p>
<h3>Et si presque tout arrive au même quai&nbsp;?</h3>
<p>On garde les mêmes programmes et les mêmes vérifications. On déplace les numéros au-dessus de neuf millions, puis on les choisit au hasard parmi près d’un milliard de valeurs. Enfin, on dirige 9&nbsp;300 colis sur 10&nbsp;000 au même quai. Un numéro en double doit toujours interrompre le calcul.</p>
${tableau(
  "Médiane en ms par lot de 10 000 colis · 90 lots par situation",
  ["Dev.6", "Dev.7", "Go · table", "Go · fenêtre"],
  [
    ["decalage", "Numéros décalés"],
    ["disperses", "Numéros dispersés"],
    ["pointe", "93 % au même quai"],
  ].map(([k, nom]) => [
    nom,
    ...["Dev6", "SiAlors", "Go", "GoDense"].map((m) =>
      fmt(profils[k].stats[m].p50 / 1e6, 3),
    ),
  ]),
)}
<p>Le premier témoin Go utilise une table de hachage. Le second place une plage de numéros autour du premier grand identifiant puis garde les autres dans un dictionnaire. SiAlors compare les numéros entiers même lorsqu’ils tombent au même emplacement.</p>
<div class="actions">${action("/exemples/quais.sialors", "Version avec fiches", "textlink")}${action("/exemples/quais-direct.sialors", "Version avec numéros", "textlink")}${action("/quais-v2.json", "Consulter les 180 mesures", "textlink")}${action("/variations-v2.json", "Voir les trois variantes", "textlink")}</div>
<h3>Que coûte le tri par ville&nbsp;?</h3>
<p>Dix mille colis ont chacun un identifiant en texte. En plus des totaux, chaque lot restitue les décisions de vérification et toutes les lignes conservées, dans l’ordre de chaque destination. Pour les tarifs en JSON, le contrôle porte sur chaque réponse relue.</p>
${tableau(
  "Médiane en ms · 60 lots par situation",
  ["Dev.6", "Dev.7", "Sans optimisation", "Go"],
  destinations.cas.map((c, i) => [
    ["Huit groupes", "Cinq villes absentes", "Pointe sur Lyon", "Tarifs JSON"][
      i
    ],
    ...["Dev6", "SiAlors", "Reference", "Go"].map((k) =>
      c.stats[k] ? fmt(c.stats[k].p50 / 1e6, 3) : "Indisponible",
    ),
  ]),
)}
<p>Lors du second passage, le tri des colis quand cinq villes sont absentes prend ${fmt(autresTris.cas.find((c) => c.id === "absentes").stats.SiAlors.p50 / 1e6, 3)} ms en médiane. Go est plus rapide en médiane dans les deux séries pour ${destinations.cas.filter((c,i)=>[c,autresTris.cas[i]].every(t=>t.stats.Go.p50<t.stats.SiAlors.p50)).length} des quatre situations.</p>
<p><a href="/comparer?mesure=colis-absentes#mesures">Comparer les quatre langages</a> · <a href="/destinations-v2.json" download>Première série</a> · <a href="/destinations-confirmation-v2.json" download>Seconde série</a></p>
<h3>Quand l’éditeur répond-il&nbsp;?</h3>
<p>Sur une session déjà ouverte, le premier message signale un nom inconnu. Le suivant confirme la correction. La mesure inclut l’échange avec l’éditeur. Les lignes et les colonnes sont vérifiées séparément.</p>
${tableau(
  "Médianes en µs sur 40 sessions · éditeur siac",
  ["Erreur dev.6", "Erreur dev.7", "Correction dev.6", "Correction dev.7"],
  editeurs.cas.map((c) => [
    c.nom,
    ...["diagnostic", "correction"].flatMap((k) =>
      ["siac-dev6", "siac-dev7"].map((m) => fmt(c.stats[m][k].p50 / 1000, 1)),
    ),
  ]),
)}
<p>À la seconde série, le premier diagnostic de <code>siac</code> est plus lent qu’en dev.6 sur ${autresSessions.cas.filter((c) => c.stats["siac-dev7"].diagnostic.p50 > c.stats["siac-dev6"].diagnostic.p50).length} des ${autresSessions.cas.length} programmes. Les relevés donnent les positions et les temps des deux éditeurs.</p>
<p><a href="/editeurs-v2.json" download>Première série des éditeurs</a> · <a href="/editeurs-confirmation-v2.json" download>Seconde série des éditeurs</a></p>
<h3>Et pour compiler un fichier ou conserver un message&nbsp;?</h3>
<p>Deux compilateurs reçoivent exactement le même texte SiAlors. Le premier est écrit en SiAlors, le second en Go. Les deux vérifient le programme et le préparent pour la même machine d’exécution. Le tableau compte les fichiers sur lesquels le premier met moins de temps.</p>
${tableau(
  "Compilation · 160 mesures par fichier et par série",
  ["Médiane", "P95"],
  [fichiers, seconds].map((lots, i) => [
    i ? "Deuxième série" : "Première série",
    ...["P50", "P95"].map(
      (k) =>
        lots.filter((c) => c.SiAlors[k] < c.Go[k]).length + " / " + lots.length,
    ),
  ]),
)}
<p>Le Mac sert aussi à d’autres tâches. Sur les petites règles, le classement varie entre les séries. Ces durées excluent la création d’un exécutable signé et la compilation d’un programme écrit en Go.</p>
${tableau(
  "Stockage SQLite · 100 connexions, 10 000 demandes par passage",
  ["SiAlors / s", "Go / s", "P99 SiAlors", "P99 Go"],
  [continu, vagues, continuBis, vaguesBis].map((t, j) => [
    ["Continu · 1", "Rafales · 1", "Continu · 2", "Rafales · 2"][j],
    ...["Dev7", "GoMultiple"].map((k) => fmt(mediane(t, k, "debit"), 0)),
    ...["Dev7", "GoMultiple"].map(
      (k) => fmt(mediane(t, k, "p99Ns") / 1e6, 3) + " ms",
    ),
  ]),
)}
<p>Pour le stockage, un débit plus haut et un délai plus bas sont préférables. Chaque P99 est la médiane des P99 de 24 passages en continu ou 12 en rafales. Go conserve la clé et le message. SiAlors conserve aussi l’état et le résultat. Ces essais historiques sur un seul Mac ne sollicitent pas la consignation des avis.</p>
<details class="explication09"><summary>Le débit change-t-il par rapport à la dev.6&nbsp;?</summary>
${tableau(
  "Reçus par seconde et médianes des P99 · éditions testées dans les mêmes conditions",
  ["Dev.6 / s", "Dev.7 / s", "P99 dev.6", "P99 dev.7"],
  [continu, vagues, continuBis, vaguesBis].map((t, j) => [
    ["Continu · 1", "Rafales · 1", "Continu · 2", "Rafales · 2"][j],
    ...["Dev6", "Dev7"].map((k) => fmt(mediane(t, k, "debit"), 0)),
    ...["Dev6", "Dev7"].map(
      (k) => fmt(mediane(t, k, "p99Ns") / 1e6, 3) + " ms",
    ),
  ]),
)}
<p>En continu, le débit de la dev.7 varie de ${ecartDebit(continu)} puis de ${ecartDebit(continuBis)} par rapport à la dev.6. En rafales, la variation atteint ${ecartDebit(vagues)} puis ${ecartDebit(vaguesBis)}. Chaque campagne garde aussi les valeurs pour chaque passage. La charge du poste varie et ces durées ne garantissent aucun délai en production.</p>
<p>Un troisième essai sans autre banc en parallèle donne ${ecartDebit(controleContinu)} en continu et ${ecartDebit(controleVagues)} en rafales. La baisse en rafales ne se répète donc pas à chaque série. Les résultats ne permettent pas d’en attribuer la cause au seul moteur.</p>
<p><a href="/continu-controle-v2.json" download>Contrôle en continu</a> · <a href="/rafales-controle-v2.json" download>Contrôle en rafales</a></p>
<p><a href="/continu-confirmation-v2.json" download>Seconde série continue</a> · <a href="/rafales-confirmation-v2.json" download>Seconde série en rafales</a></p>
</details>
<div class="actions">${[
  ["latences", "Fichiers"],
  ["mediane160", "Compilation 1"],
  ["seconde", "Compilation 2"],
  ["continu", "Continu"],
  ["rafales", "Rafales"],
]
  .map(([id, nom]) => action("/" + id + "-v2.json", nom, "textlink"))
  .join("")}</div></section>`;

const avis = lire("avis");
const confirmationAvis = confirmer("avis", avis);
if (
  avis.moteur !== version ||
  avis.cas.length !== 6 ||
  avis.passages !== 15 ||
  avis.chauffe !== 2 ||
  avis.ordre.length !== 8
)
  throw Error("Protocole des avis incomplet");
const casAvis = (c) =>
  (c.id.startsWith("retours") ? "Retours" : "Support") +
  " · " +
  fmt(c.dossiers, 0);
const entiers = avis.cas.filter((c) => c.dossiers === 10000);
const lignesAvis = (source, phase) =>
  source.cas
    .filter((c) => c.dossiers === 10000)
    .flatMap((c) =>
      ["SiAlors", "Go", "JavaScript", "Python"].map((k) => {
        const s = c.stats[k];
        return [
          casAvis(c).split(" · ")[0] + " · " + k,
          fmt(
            s[phase === "calcul" ? "premierCalcul" : "premierRapport"].p50 /
              1e6,
            3,
          ),
          ...["p50", "p95", "p99"].map((q) => fmt(s[phase][q] / 1e6, 3)),
          fmt(s.memoireMax.maximum / (1024 * 1024), 1),
        ];
      }),
    );
export const mesuresAvis = `<section class="bande-texte r2-mesures" id="avis-v2">
<p class="eyebrow">Historique · ${version}</p><h2>Combien de décisions changeraient ?</h2>
<p>Pour les retours, le magasin envisage de vérifier aussi les dossiers de 100 €. Pour le support, le délai de priorité passerait de quatre heures à deux. Le tableau compte chaque dossier une fois. Une vérification humaine demandée par une règle est une décision, pas une erreur de calcul.</p>
${tableau(
  "Deux règles par dossier · faits fictifs",
  [
    "Avis",
    "Action différente",
    "Identiques",
    "À vérifier avant",
    "À vérifier après",
  ],
  avis.cas.map((c) => [
    casAvis(c),
    ...[
      c.avis,
      c.categories.action,
      c.categories.identique,
      ...c.relectures,
    ].map((n) => fmt(n, 0)),
  ]),
)}
<p>Chaque lot de 10 000 dossiers contient 20 000 avis. L’attente a été calculée séparément. Les quatre programmes ont produit le même rapport complet, sans écart avec cette attente, y compris après le 200ᵉ changement et jusqu’au dernier dossier.</p>
<div class="actions">${action("/avis", "Essayer les trois situations")}${action("/comparer?mesure=avis-retours-calcul#mesures", "Voir le graphique", "textlink")}</div>
<h3>Pourquoi séparer le rapport du calcul ?</h3>
<p>La première opération compare les deux décisions sur des valeurs préparées. La deuxième écrit les paires et les totaux en JSON UTF-8 en mémoire. Pour les retours, ce rapport pèse ${fmt(entiers[0].octets, 0)} octets. Les temps excluent la compilation, la préparation du CSV, le disque et le contrôle des sorties.</p>
${tableau(
  "SiAlors · temps médians en µs par lot",
  ["Premier calcul", "Calcul", "Premier JSON", "JSON"],
  avis.cas.map((c) => [
    casAvis(c),
    ...["premierCalcul", "calcul", "premierRapport", "rapport"].map((k) =>
      fmt(c.stats.SiAlors[k].p50 / 1000, 3),
    ),
  ]),
)}
<p>Le premier temps est la médiane des premières opérations de huit processus. Chaque processus effectue ensuite deux passages de chauffe et quinze mesures. Les médianes, P95 et P99 portent sur les 120 mesures. L’ordre des langages change entre les huit groupes. La mémoire indique le pic du processus complet en Mio, avec son environnement. Les durées les plus courtes sont sensibles à la précision de l’horloge.</p>
${["calcul", "rapport"]
  .map((k) =>
    tableau(
      (k === "calcul" ? "Calcul des avis" : "Écriture du JSON") +
        " · 10 000 dossiers · ms",
      ["Premier", "Médiane", "P95", "P99", "Pic en Mio"],
      lignesAvis(avis, k),
    ),
  )
  .join("")}
<h3>La mesure se répète-t-elle ?</h3>
${tableau(
  "SiAlors · deux séries sur les mêmes dossiers · médianes en ms",
  ["Calcul 1", "Calcul 2", "JSON 1", "JSON 2"],
  entiers.map((c) => [
    casAvis(c),
    ...["calcul", "rapport"].flatMap((k) =>
      [c, confirmationAvis.cas.find((t) => t.id === c.id)].map((t) =>
        fmt(t.stats.SiAlors[k].p50 / 1e6, 3),
      ),
    ),
  ]),
)}
<p>Ces temps locaux dépendent du programme et de la charge du Mac. Les deux séries utilisent les mêmes fichiers. L’<a href="/avis#expliquer">exercice à 100 €</a> mesure séparément le temps pour expliquer un écart. Le chronomètre reste sur l’appareil. Aucune durée humaine n’a été recueillie pour cette édition.</p>
<p><a href="/avis-v2.json" download>Relevés complets</a> · <a href="/avis-confirmation-v2.json" download>Deuxième campagne</a></p>
</section>`;

// Comparer les alertes sur leurs vrais dénominateurs, puis sur un groupe
// fixe. La réduction sur deux sous-ensembles ne décrit pas chaque dossier.
const suivi = lire("vigilance");
const classement = lire("classement");
const autreClassement = lire("dev.7-confirmation/classement");
const tempsIA = lire("vigilance-temps");
const autreTemps = lire("dev.7-confirmation/vigilance-temps");
const { calculs, global: totalIA } = suivi.controle;
const rupture = calculs.Rupture;
const fixe = rupture.sansAlerteDev3;
const recentes = rupture.parDuree;
const cl = classement.confirmation;
const labels = {livraison:"Livraison",facture:"Facture",securite:"Sécurité", "hors-sujet":"Hors sujet", ambigu:"Ambigu",contradiction:"Contradiction",exclusion:"Exclusion",tous:"Ensemble"};
const scenarios = { volume:"Prévision", vigilance:"Relecture", messages:"Classement", concordance:"Accord" };
const equipes = ["SiAlors","Go","JavaScript","Python"];
const confirmationIA = cl.second.comptes.tous.supervision;
const erreurs = cl.equilibre.details.filter(c=>c.supervision.classe!=="inconnu" && c.supervision.classe!==c.attendu);
if ([suivi, classement, autreClassement, tempsIA, autreTemps].some(v=>v.version!==version) ||
    totalIA.tous.n!==6000 || rupture.tous.n!==1000 || erreurs.length!==3 ||
    confirmationIA.graves || confirmationIA.autres || confirmationIA.relectures!==94 ||
    [classement, autreClassement].some(c=>["controle","confirmation"].some(l=>["second","equilibre"].some(p=>["exclusion","contradiction"].some(n=>c[l][p].comptes[n].supervision.graves)))))
  throw Error("Vérifier les textes et la qualification des avis");
const bilanTri = (cas,titre) => {
  const c = cas.comptes.tous.supervision;
  return [titre,c.justes,c.graves,c.autres,c.relectures,fmt(c.mediane/1000,2)];
};
const charges = (cas) => Object.entries(cas.comptes).map(([n,ligne])=>{
  const c=ligne.supervision;
  return [labels[n],c.n,c.justes,c.graves,c.relectures,fmt(c.mediane/1000),fmt(c.p95/1000)];
});
const perimetre = (r,edition) => {
  const x = r["sansAlerteDev"+edition];
  return [fmt(x.n,0),x.n ? fmt(edition===3?x.reference:x.erreur,3):"—"];
};
const tempsScenario=(nom,t)=>{
  const v=t.cas[nom];
  return [scenarios[nom],fmt(v.dossiers,0),...equipes.map(k=>fmt(v.stats[k].p50/1e6,3))];
};
export const mesuresIA = `<section class="bande-texte r2-mesures" id="vigilance">
<p class="eyebrow">IA locale · ${version}</p>
<h2>Quelles erreurs passent sans alerte ?</h2>
<p>Sur 1 000 ruptures inédites, l’erreur moyenne des prévisions sans alerte passe de <strong>${fmt(fixe.reference)} à ${fmt(rupture.sansAlerteDev6.erreur)} unité</strong>. Les demandes de relecture passent de ${rupture.aRelireDev3} à ${rupture.aRelireDev6}. Sur les 6 000 séries, elles passent de ${fmt(totalIA.aRelireDev3,0)} à ${totalIA.aRelireDev6}.</p>
<p>La baisse de ${fmt(suivi.objectif.reduction)} % dépasse l’objectif de 50 % défini avant le tirage. Les groupes changent. La dev.3 laisse passer ${fixe.n} ruptures et la dev.7 en laisse passer ${rupture.sansAlerteDev6.n}. Un seul dossier appartient aux deux groupes. Si l’on reprend exactement les ${fixe.n} de la dev.3, l’erreur descend à ${fmt(fixe.erreur)} unités, soit ${fmt(100*(1-fixe.erreur/fixe.reference),1)} % de moins. La dev.7 demande de relire ${rupture.nouvellesAlertes} de ces dossiers.</p>
<p><strong>En cas de rupture déjà confirmée, le dernier relevé reste le meilleur repère sur ce lot.</strong> Toutes ruptures confondues, son erreur vaut ${fmt(rupture.tous.dernier,3)} unités, contre ${fmt(rupture.tous.erreur,3)} pour SiAlors. Au premier écart, vérifiez le comptage et attendez une confirmation avant toute conséquence. <a href="/vigilance">Essayer avec les demandes de retour</a></p>
${tableau("Erreur absolue moyenne sur toutes les cibles · 1 000 par profil",["Dev.3","Dev.7","Dernier","Médiane","À relire dev.7"],Object.entries(calculs).map(([n,r])=>[n,...["reference","erreur","dernier","mediane"].map(k=>fmt(r.tous[k],3)),r.aRelireDev6]))}
<details class="explication09"><summary>Combien de séries passent sans alerte ?</summary>
${tableau("Effectifs et erreur moyenne sur les seuls cas sans alerte",["Cas dev.3","Erreur dev.3","Cas dev.7","Erreur dev.7"],Object.entries(calculs).map(([n,r])=>[n,...perimetre(r,3),...perimetre(r,6)]))}
<p>Les cycles gardent une erreur de ${fmt(calculs.Cycle.tous.erreur,3)} sans relecture. Pour les pointes isolées, la médiane est meilleure. La dev.7 fait vérifier ${calculs["Pointes isolées"].aRelireDev6} pointes, une de plus que la dev.3. Le lot historique de 3 000 séries reste <a href="/ia#previsions-v2">consultable à part</a>.</p>
${tableau("Ruptures · durée connue seulement après le test",["Effectif","Dev.3","Dev.7","Dernier","À relire dev.7"],recentes.map((r,i)=>[(i+1)+(i?" relevés":" relevé"),r.tous.n,fmt(r.tous.reference,3),fmt(r.tous.erreur,3),fmt(r.tous.dernier,3),r.aRelireDev6]))}
<p>Au premier relevé, l’erreur augmente et chaque dossier est signalé. Des histoires identiques peuvent avoir deux suites. Sur 1 000 paires supplémentaires, le pic retombe une fois et le volume reste doublé l’autre fois. La dev.7 alerte sur les 2 000 séries, dont les 1 000 pointes sans rupture durable.</p>
<p>Chaque série présente 23 relevés et cache le 24ᵉ. Les réglages ont été figés avant le tirage de la graine ${suivi.graine}. Ces données sont fictives. <a href="/vigilance-v2.json" download>Toutes les cibles, méthodes et alertes</a></p></details>
<h3>Que laisse passer le classement ?</h3>
<p>Sur 100 nouvelles réclamations, le réglage prudent propose ${confirmationIA.justes} destinations correctes et laisse ${confirmationIA.relectures} messages à relire. Le second modèle prudent obtient seul les mêmes comptes. Le contrôle supplémentaire permet de vérifier la concordance, les versions et le visa. Les deux modèles partagent des exemples, leurs erreurs peuvent donc se ressembler.</p>
${tableau("Supervision · 100 messages par lot · durées en µs par message",["Justes","Graves","Autres erreurs","À relire","Médiane"],[bilanTri(classement.controle.second,"Prudent · réglage"),bilanTri(classement.controle.equilibre,"Élargi · réglage"),bilanTri(cl.second,"Prudent · confirmation"),bilanTri(cl.equilibre,"Élargi · confirmation")])}
<p>Le réglage élargi laisse passer trois dossiers de trop sur le lot réservé. Une orientation est grave si le dossier devait rester sans destination ou si l’erreur implique la sécurité. Les autres erreurs confondent facture et livraison. Une orientation ne valide aucun outil.</p>
<ul>${erreurs.map(c=>`<li>${c.id} · « ${e(c.message)} » a reçu la destination « ${e(c.supervision.classe)} ».</li>`).join("")}</ul>
<details class="explication09"><summary>Erreurs et délais par catégorie de message</summary>
${["second","equilibre"].map(p=>tableau((p==="second"?"Prudent":"Élargi")+" · confirmation · µs par message",["Cas","Justes","Graves","À relire","Médiane","P95"],charges(cl[p]))).join("")}
<p>Le modèle enrichi seul laisse passer ${cl.second.comptes.tous.enrichi.graves} erreurs graves. Aucune exclusion ni contradiction ne passe dans les deux lots, quel que soit le réglage testé. Le cas rare de sécurité ne compte que huit messages par lot.</p>
<p>Pour chaque dossier, quatre essais de chauffe précèdent quarante mesures. Le temps de supervision inclut la création du dossier en mémoire. Sur les 100 messages de confirmation répétés quarante fois, le réglage prudent prend au total ${fmt(confirmationIA.totalNS/1e6)} ms puis ${fmt(autreClassement.confirmation.second.comptes.tous.supervision.totalNS/1e6)} ms. Le visa et le travail humain restent à ajouter. Nous comptons les dossiers à relire. Aucune durée humaine n’a été relevée.</p>
<p><a href="/classement-v2.json" download>Messages fictifs et scores</a> · <a href="/classement-confirmation-v2.json" download>Deuxième chronométrage</a></p></details>
<h3>Combien de temps prend chaque calcul ?</h3>
${tableau("Médianes par lot en millisecondes · première campagne",["Entrées",...equipes],Object.keys(scenarios).map(n=>tempsScenario(n,tempsIA)))}
<p>Go appelle directement la primitive de prévision. SiAlors l’appelle depuis une fonction typée. Les deux règles de décision prennent des indicateurs déjà calculés. Le classement chronométré ici est celui du modèle classique, avant supervision. SiAlors produit aussi une trace. Les quatre langages lisent les mêmes entrées en mémoire et toutes les réponses sont vérifiées hors chronomètre.</p>
<details class="explication09"><summary>Seconde campagne et temps les plus longs</summary>
${tableau("Médianes par lot en millisecondes · deuxième campagne",["Entrées",...equipes],Object.keys(scenarios).map(n=>tempsScenario(n,autreTemps)))}
${tableau("SiAlors · millisecondes par lot",["P95 · 1","P95 · 2","P99 · 1","P99 · 2"],Object.entries(scenarios).map(([k,v])=>[v,...["p95","p99"].flatMap(q=>[tempsIA,autreTemps].map(a=>fmt(a.cas[k].stats.SiAlors[q]/1e6,3)))]))}
<p>Huit ordres de passage, trois tours de chauffe puis quinze passages mesurés par ordre donnent 120 durées par opération. Les relevés indiquent aussi les premiers calculs et le pic de mémoire du processus. Les valeurs varient avec la machine et sa charge.</p>
<p><a href="/vigilance-temps-v2.json" download>Campagne 1</a> · <a href="/vigilance-temps-confirmation-v2.json" download>Campagne 2</a></p></details>
<div class="actions">${action("/comparer?mesure=ia-volume#mesures","Comparer les quatre langages","textlink")}${action("/vigilance","Tester la prévision et les avis","textlink")}</div>
</section>`;

// Les trois scénarios purs, les requêtes SQL et les restaurations ont des
// unités et des périmètres différents. Ne jamais les additionner.
const seriesDonnees = ["", "dev.7-confirmation/"].map(prefixe=>({
 calcul:lire(prefixe+"donnees"),
 requetes:lire(prefixe+"requetes"),
 copies:lire(prefixe+"restauration"),
 invites:lire(prefixe+"reprise-linux")
}))
const pilotesDonnees=["SQLite","PostgreSQL"]
const nomsDonnees={echeancier:"Délai de retour",periode:"Filtre par période",rapprochement:"Écriture tardive"}
const [debutDonnees,finDonnees]=seriesDonnees
for (const jeu of seriesDonnees){
 const {calcul,requetes,copies,invites}=jeu
 if(calcul.version!==version||requetes.lignes!==48000||requetes.page!==50||requetes.profondeur!==18000||
   copies.length!==4||copies.some(c=>c.version!==version||c.ecritures!==56||c.lignes.sa_avis!==28||c.lignes.sa_requetes!==60)||
   invites.length!==2||invites.some(x=>x.dossiers!==28||x.recus!==60||x.ecritures!==56))
   throw Error("Relevé de restauration incomplet")
 for(const [id,cas] of Object.entries(calcul.cas)){
   const initial=debutDonnees.calcul.cas[id]
   if(!nomsDonnees[id]||cas.dossiers!==10000||cas.reponses!==initial.reponses||cas.entrees!==initial.entrees)throw Error("Corpus de données différent")
 }
 for(const n of pilotesDonnees){
   const {mesures}=requetes.pilotes[n]
   for(const [k,v] of Object.entries(mesures)){
     const brut=[...v.brutsNS].sort((a,b)=>a-b)
     const modele=debutDonnees.requetes.pilotes.SQLite.mesures[k.split("-")[0]+"-avec"]
     if(brut.length!==60||brut[0]<=0||Math.floor((brut[29]+brut[30])/2)!==v.p50||brut[56]!==v.p95||brut[59]!==v.p99||modele.empreinte!==v.empreinte)
       throw Error("Mesure SQL ou ordre des retours incohérent")
   }
 }
}
const tempsSQL=(jeu,n,k,stat="p50")=>fmt(jeu.requetes.pilotes[n].mesures[k][stat]/1e6,3)
const bornesCopie=(mesures,prop)=>[Math.min,Math.max].map(fn=>fmt(fn(...mesures.map(x=>x[prop]))/1e6,2)).join(" à ")
const autresReprises=Object.values(lire("dev.7-controle/reprises"))
if(autresReprises.length!==2 || autresReprises.some(serie=>serie.restauration.length!==4 || serie["reprise-linux"].length!==2))
  throw Error("Contrôle des reprises incomplet")
const autresTemps=pilote=>bornesCopie(autresReprises.flatMap(s=>pilote?s.restauration.filter(c=>c.pilote===pilote):s["reprise-linux"]),"restaurationNS")
const tableSQL=(stat,sousTitre)=>tableau(sousTitre,["Début","Après 18 000","Sens inverse","SQL OFFSET"],seriesDonnees.flatMap((jeu,i)=>pilotesDonnees.flatMap(n=>["sans","avec"].map(index=>[
 n+" "+index+" index · "+(i+1),...["debut","profonde","inverse","decalage"].map(c=>tempsSQL(jeu,n,c+"-"+index,stat))
]))))
export const mesuresDonnees=`<section class="bande-texte r2-mesures" id="donnees">
<p class="eyebrow">Aperçu 2.0 · Données et migrations</p>
<h2>Filtrer 48 000 lignes et restaurer une base<span>.</span></h2>
<p>Deux clients peuvent utiliser les mêmes codes. Chaque client a 24&nbsp;000 lignes fictives, dont 20&nbsp;308 satisfont le filtre. Nous demandons 50 résultats par page, triés par échéance puis par code. Le moteur compare chaque champ, y compris le montant au millionième et les valeurs nulles, après la mesure.</p>
<p>Sur SQLite, la page après le 18&nbsp;000ᵉ résultat prend <strong>${tempsSQL(finDonnees,"SQLite","profonde-avec")} ms</strong> en médiane avec l’index et ${tempsSQL(finDonnees,"SQLite","profonde-sans")} ms sans cet index au second passage. Sur PostgreSQL, les deux temps sont de <strong>${tempsSQL(finDonnees,"PostgreSQL","profonde-avec")} ms</strong> et ${tempsSQL(finDonnees,"PostgreSQL","profonde-sans")} ms.</p>
${tableSQL("p50","Recherche · médiane en ms sur 60 lectures par case")}
<details class="explication09"><summary>Voir les lectures lentes et la méthode</summary>
${tableSQL("p95","Recherche · P95 en ms sur 60 lectures par case")}
<p>Les trois premières colonnes incluent l’action SiAlors, les permissions, la transaction, la lecture et la mise en forme JSON. Le témoin SQL direct parcourt les résultats avec OFFSET, hors de l’API, et renvoie le même contenu que la page profonde. Le sens inverse part de l’autre extrémité. Seul l’index sur le titulaire, la date et la clé est retiré lors du passage sans index. La clé primaire et les autres index restent en place.</p>
<p>SQLite ${e(debutDonnees.requetes.pilotes.SQLite.version)} et PostgreSQL ${e(debutDonnees.requetes.pilotes.PostgreSQL.version)} sur le même Mac, sans réseau distant, un seul lecteur à la fois. Les deux campagnes inversent l’ordre de passage. Chaque série ignore les trois premières lectures de chauffe. Le P95 est la 57ᵉ durée sur 60 après tri.</p></details>
<h3>Quatre programmes, les mêmes décisions</h3>
<p>Chaque scénario évalue 10&nbsp;000 lignes déjà en mémoire. Les quatre langages doivent rendre les mêmes actions, propositions et numéros de ligne, même lorsqu’il n’y a aucun changement. Les entrées, la base et les échanges HTTP sont hors chronomètre.</p>
${tableau("Médianes en ms sur 120 passages par langage et par campagne",equipes,seriesDonnees.flatMap(({calcul},i)=>Object.entries(nomsDonnees).map(([id,nom])=>[nom+" · "+(i+1),...equipes.map(n=>fmt(calcul.cas[id].stats[n].p50/1e6,3))])))}
<p>Le témoin Go direct est plus rapide que SiAlors dans ${Object.keys(nomsDonnees).filter(id=>seriesDonnees.every(({calcul})=>calcul.cas[id].stats.Go.p50<calcul.cas[id].stats.SiAlors.p50)).length} des trois scénarios sur les deux campagnes. <a href="/comparer?mesure=donnees-periode#mesures">Comparer médiane et P95</a></p>
<h3>Que retrouve-t-on après une interruption&nbsp;?</h3>
<p>Une base de la dev.6 reçoit deux dossiers. Après la migration, 56 écritures viennent les compléter. Sur la copie restaurée, les deux outils relisent 28 dossiers, 28 décisions, 28 événements et 60 reçus. Le retour à la dev.6 préserve les lignes et met les valeurs des trois champs retirés à part.</p>
${tableau("Copie locale · plage observée en ms sur quatre essais par pilote",["Essai","Application","Restauration","Retour"],pilotesDonnees.map(n=>[n,...["essaiNS","applicationNS","restaurationNS","retourNS"].map(k=>bornesCopie(seriesDonnees.flatMap(s=>s.copies.filter(v=>v.pilote===n)),k))]))}
<p>La restauration va de la copie SQLite ou de l’import PostgreSQL dans une base vide à la première lecture HTTP vérifiée. Elle inclut le contrôle des empreintes et le démarrage. Le temps de créer la sauvegarde, de la transférer et de décider du retour est exclu.</p>
<p>La copie SQLite du Mac a aussi été relue par deux machines virtuelles Linux hors réseau. Entre la copie en mémoire et la première action vérifiée, nous avons relevé ${bornesCopie(seriesDonnees.flatMap(s=>s.invites),"restaurationNS")} ms sur les quatre redémarrages. Cette mesure exclut le démarrage de la machine virtuelle et le transport HTTP. Ces petits lots ne prédisent pas le délai sur une base de production.</p>
<p>Deux passages supplémentaires pendant les tests du site ont donné de ${autresTemps("SQLite")} ms sur SQLite, de ${autresTemps("PostgreSQL")} ms sur PostgreSQL et de ${autresTemps()} ms dans les machines virtuelles. Le contenu attendu est identique. Nous gardons <a href="/reprises-controle-v2.json" download>ces relevés sous charge</a> à part pour rendre la dispersion visible.</p>
<details class="explication09"><summary>Télécharger les relevés des deux campagnes</summary>
${Object.entries({donnees:"Calcul des règles",requetes:"Requêtes SQL",restauration:"Restauration HTTP","reprise-linux":"Reprise sous Linux"}).map(([id,nom])=>`<p>${nom} · <a href="/${id}-v2.json" download>Campagne 1</a> · <a href="/${id}-confirmation-v2.json" download>Campagne 2</a></p>`).join("")}
</details>
<div class="actions">${action("/echeances","Simuler une coupure")}${action("/exemples/echeances-openapi.json","Contrat OpenAPI","textlink")}</div></section>`;
