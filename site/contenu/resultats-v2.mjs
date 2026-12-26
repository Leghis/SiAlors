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
  const second = lire("dev.5-confirmation/" + nom);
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
  continuBis = lire("dev.5-confirmation/continu"),
  vaguesBis = lire("dev.5-confirmation/rafales");
for (const [a, b] of [
  [continu, continuBis],
  [vagues, vaguesBis],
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
const p99PlusLent = (c) => c.stats.Dev5.p99 > c.stats.Dev4.p99;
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
  [essais, flux, continu, vagues, continuBis, vaguesBis].some(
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
  essais.cas.filter((x) => x.stats.Dev5[k] < x.stats.GoCompact[k]).length;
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
    100 * (mediane(t, "Dev5", "debit") / mediane(t, "Dev4", "debit") - 1);
  return (n > 0 ? "+" : "") + fmt(n, 1) + " %";
};
export const prevoirV2 = `<section class="bande-texte r2-mesures" id="previsions-v2">
<p class="eyebrow">Aperçu 2.0 · Prévision locale</p>
<h2>Si la demande change demain&nbsp;?</h2>
<p>Une boutique connaît les 23 derniers relevés. <code>ia.tendance</code> compare la dernière valeur, la médiane, une pente et des cycles. Les six dernières périodes servent à mesurer l’erreur. Trois écarts consécutifs assez forts du même côté peuvent signaler un changement de niveau et déclencher une relecture.</p>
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
      ["Dev5", "GoCompact"].map((m) => fmt(c.stats[m][k] / 1000)),
    ),
  ]),
)}
</details>
<p>Par rapport à la dev.4 réévaluée, ${essais.cas.filter((c) => c.stats.Dev5.p50 > c.stats.Dev4.p50).length} médianes sont plus lentes. Les deux versions reçoivent les mêmes sources et les mêmes données. Les petites différences peuvent varier d’un essai à l’autre.</p>
<details class="explication09"><summary>Les délais les plus longs se répètent-ils&nbsp;?</summary>
<p>Le P99 correspond au fichier classé 1&nbsp;188ᵉ sur 1&nbsp;200, du plus rapide au plus lent. Sur les retards, il passe de ${delaiRetards(essais, "Dev4")} à ${delaiRetards(essais, "Dev5")} µs entre les deux versions. Une deuxième campagne reprend les 18 situations avec les mêmes fichiers et les mêmes programmes. Sur les retards, elle donne ${delaiRetards(delaisBis, "Dev4")} puis ${delaiRetards(delaisBis, "Dev5")} µs.</p>
<p>${ralentissements.length === 1 && ralentissements[0].id === "retards" ? "Les retards sont le seul cas où le P99 augmente dans les deux séries." : "Le P99 augmente dans les deux séries pour " + ralentissements.length + " des 18 situations."} Ces délais sont sensibles à la charge de la machine.</p>
${tableau(
  "P99 en µs pour 10 000 valeurs · deux campagnes séparées",
  ["Dev.4 · 1", "Dev.5 · 1", "Dev.4 · 2", "Dev.5 · 2"],
  essais.cas.map((c, i) => [
    titre(c.id),
    ...[c, delaisBis.cas[i]].flatMap((jeu) =>
      ["Dev4", "Dev5"].map((k) => fmt(jeu.stats[k].p99 / 1000, 1)),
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
    ["Dev4", "Dev.4 · fiches"],
    ["Dev4Direct", "Dev.4 · numéros"],
    ["Reference", "Dev.5 · lecteur Go"],
    ["Go", "Go · table de hachage"],
    ["GoDense", "Go · clés denses"],
    ["JavaScript", "JavaScript"],
    ["Python", "Python"],
  ].map(([m, nom]) => [
    nom,
    ...["p50", "p95", "p99"].map((k) => fmt(quais.stats[m][k] / 1e6, 3)),
  ]),
)}
<p>À source identique, la durée médiane avec fiches passe de ${fmt(quais.stats.Dev4.p50 / 1000, 2)} à ${fmt(quais.stats.SiAlors.p50 / 1000, 2)} µs entre la dev.4 et la dev.5. Le moteur reconnaît le calcul complet et conserve la position des lignes d’origine. Les identifiants denses permettent de repérer les doublons avec un bit par numéro. Le second témoin Go emploie aussi cette technique.</p>
<p>Sur ces données, le temps SiAlors avec fiches représente ${fmt((100 * quais.stats.SiAlors.p50) / quais.stats.GoDense.p50, 1)} % de la médiane du témoin Go à clés denses. Le lecteur Go de SiAlors prépare le même programme pour la même machine. Les identifiants atypiques et les groupes manquants peuvent réactiver le chemin général. Ce gain est propre au travail mesuré.</p>
<h3>Et si presque tout arrive au même quai&nbsp;?</h3>
<p>On garde les mêmes programmes et les mêmes vérifications. On déplace les numéros au-dessus de neuf millions, puis on les choisit au hasard parmi près d’un milliard de valeurs. Enfin, on dirige 9&nbsp;300 colis sur 10&nbsp;000 au même quai. Un numéro en double doit toujours interrompre le calcul.</p>
${tableau(
  "Médiane en ms par lot de 10 000 colis · 90 lots par situation",
  ["Dev.4", "Dev.5", "Go · table", "Go · fenêtre"],
  [
    ["decalage", "Numéros décalés"],
    ["disperses", "Numéros dispersés"],
    ["pointe", "93 % au même quai"],
  ].map(([k, nom]) => [
    nom,
    ...["Dev4", "SiAlors", "Go", "GoDense"].map((m) =>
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
  ["Dev.4", "Dev.5", "Sans optimisation", "Go"],
  destinations.cas.map((c, i) => [
    ["Huit groupes", "Cinq villes absentes", "Pointe sur Lyon", "Tarifs JSON"][
      i
    ],
    ...["Dev4", "SiAlors", "Reference", "Go"].map((k) =>
      c.stats[k] ? fmt(c.stats[k].p50 / 1e6, 3) : "Indisponible",
    ),
  ]),
)}
<p>Lors du second passage, le tri des colis quand cinq villes sont absentes prend ${fmt(autresTris.cas.find((c) => c.id === "absentes").stats.SiAlors.p50 / 1e6, 3)} ms en médiane. Go reste plus rapide sur les quatre situations dans les deux séries.</p>
<p><a href="/comparer?mesure=colis-absentes#mesures">Comparer les quatre langages</a> · <a href="/destinations-v2.json" download>Première série</a> · <a href="/destinations-confirmation-v2.json" download>Seconde série</a></p>
<h3>Quand l’éditeur répond-il&nbsp;?</h3>
<p>Sur une session déjà ouverte, le premier message signale un nom inconnu. Le suivant confirme la correction. La mesure inclut l’échange avec l’éditeur. Les lignes et les colonnes sont vérifiées séparément.</p>
${tableau(
  "Médianes en µs sur 40 sessions · éditeur siac",
  ["Erreur dev.4", "Erreur dev.5", "Correction dev.4", "Correction dev.5"],
  editeurs.cas.map((c) => [
    c.nom,
    ...["diagnostic", "correction"].flatMap((k) =>
      ["siac-dev4", "siac-dev5"].map((m) => fmt(c.stats[m][k].p50 / 1000, 1)),
    ),
  ]),
)}
<p>À la seconde série, le premier diagnostic de <code>siac</code> est plus lent qu’en dev.4 sur ${autresSessions.cas.filter((c) => c.stats["siac-dev5"].diagnostic.p50 > c.stats["siac-dev4"].diagnostic.p50).length} des ${autresSessions.cas.length} programmes. Les relevés donnent les positions et les temps des deux éditeurs.</p>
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
    ...["Dev5", "GoMultiple"].map((k) => fmt(mediane(t, k, "debit"), 0)),
    ...["Dev5", "GoMultiple"].map(
      (k) => fmt(mediane(t, k, "p99Ns") / 1e6, 3) + " ms",
    ),
  ]),
)}
<p>Pour le stockage, un débit plus haut et un délai plus bas sont préférables. Chaque P99 est la médiane des P99 de 24 passages en continu ou 12 en rafales. Go conserve la clé et le message. SiAlors conserve aussi l’état et le résultat. Ces essais historiques sur un seul Mac ne sollicitent pas la consignation des avis.</p>
<details class="explication09"><summary>Le débit change-t-il par rapport à la dev.4&nbsp;?</summary>
${tableau(
  "Reçus par seconde et médianes des P99 · éditions testées dans les mêmes conditions",
  ["Dev.4 / s", "Dev.5 / s", "P99 dev.4", "P99 dev.5"],
  [continu, vagues, continuBis, vaguesBis].map((t, j) => [
    ["Continu · 1", "Rafales · 1", "Continu · 2", "Rafales · 2"][j],
    ...["Dev4", "Dev5"].map((k) => fmt(mediane(t, k, "debit"), 0)),
    ...["Dev4", "Dev5"].map(
      (k) => fmt(mediane(t, k, "p99Ns") / 1e6, 3) + " ms",
    ),
  ]),
)}
<p>En continu, le débit de la dev.5 varie de ${ecartDebit(continu)} puis de ${ecartDebit(continuBis)} par rapport à la dev.4. En rafales, la variation atteint ${ecartDebit(vagues)} puis ${ecartDebit(vaguesBis)}. Le débit en rafales baisse dans les deux séries. En continu, la baisse du premier essai ne se répète pas. La charge du poste varie et ces durées ne garantissent aucun délai en production.</p>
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
