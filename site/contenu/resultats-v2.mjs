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
const destinations = lire("destinations"), editeurs = lire("editeurs");
function confirmer(nom, premier) {
  const second = lire("dev.4-confirmation/" + nom);
  // Entrées, sorties, positions et protocole restent les mêmes aux deux passages.
  const protocole = (serie) =>
    JSON.stringify(serie, (k, v) => k === "mesures" || k === "stats" ? undefined : v);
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
  vagues = lire("rafales");
const fichiers = compilation.cas.filter((x) => x.Phase === "compilation");
const seconds = repetition.cas.filter((x) => x.Phase === "compilation");
if (
  destinations.version !== quais.version || editeurs.versions[1] !== version ||
  repetition.version !== version ||
  seconds.length !== fichiers.length ||
  seconds.some(
    (c, i) =>
      c.Nom !== fichiers[i].Nom || c.Empreinte !== fichiers[i].Empreinte,
  ) ||
  compilation.version !== version ||
  [essais, flux, continu, vagues].some(
    (t) => t.version !== "SiAlors " + version,
  ) ||
  quais.version !== "SiAlors " + version + " · SIA2" ||
  quais.lots !== 180 ||
  ["decalage","disperses","pointe"].some(k=>profils[k]?.lots!==90 || profils[k].version!==quais.version) ||
  previsions.version !== "SiAlors " + version + " · SIA2" ||
  fichiers.length !== 9 ||
  flux.cas.length !== 18 ||
  essais.cas.length !== 18 ||
  previsions.cas.length !== 6
)
  throw Error("Résultats incomplets pour l’aperçu 2.0");
const gagne = (k) =>
  essais.cas.filter((x) => x.stats.Dev4[k] < x.stats.GoCompact[k]).length;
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
      ["Dev4", "GoCompact"].map((m) => fmt(c.stats[m][k] / 1000)),
    ),
  ]),
)}
</details>
<p>Par rapport à la dev.3 réévaluée, ${essais.cas.filter((c) => c.stats.Dev4.p50 > c.stats.Dev3.p50).length} médianes sont plus lentes. Les deux versions reçoivent les mêmes sources et les mêmes données. Les petites différences peuvent varier d’un essai à l’autre.</p>
<h3>Que se passe-t-il quand on garde les colis en mémoire&nbsp;?</h3>
<p>Une plateforme doit répartir 10&nbsp;000 colis entre huit quais. Le programme crée une fiche par colis, refuse les numéros en double, regroupe les fiches et additionne les poids. Pour vérifier le résultat, on contrôle les huit totaux et chaque ligne par numéro.</p>
${tableau(
  "Temps en millisecondes par lot · 180 lots de 10 000 colis",
  ["Médiane", "P95", "P99"],
  [
    ["SiAlors", "SiAlors · fiches"],
    ["SiAlorsDirect", "SiAlors · numéros"],
    ["Dev3", "Dev.3 · fiches"],
    ["Dev3Direct", "Dev.3 · numéros"],
    ["Reference", "Dev.4 · lecteur Go"],
    ["Go", "Go · table de hachage"],
    ["GoDense", "Go · clés denses"],
    ["JavaScript", "JavaScript"],
    ["Python", "Python"],
  ].map(([m, nom]) => [
    nom,
    ...["p50", "p95", "p99"].map((k) => fmt(quais.stats[m][k] / 1e6, 3)),
  ]),
)}
<p>À source identique, la durée médiane avec fiches passe de ${fmt(quais.stats.Dev3.p50/1000,2)} à ${fmt(quais.stats.SiAlors.p50/1000,2)} µs entre la dev.3 et la dev.4. Le moteur reconnaît le calcul complet et conserve la position des lignes d’origine. Les identifiants denses permettent de repérer les doublons avec un bit par numéro. Le second témoin Go emploie aussi cette technique.</p>
<p>Sur ces données, le temps SiAlors avec fiches représente ${fmt(100 * quais.stats.SiAlors.p50 / quais.stats.GoDense.p50, 1)} % de la médiane du témoin Go à clés denses. Le lecteur Go de SiAlors prépare le même programme pour la même machine. Les identifiants atypiques et les groupes manquants peuvent réactiver le chemin général. Ce gain est propre au travail mesuré.</p>
<h3>Et si presque tout arrive au même quai&nbsp;?</h3>
<p>On garde les mêmes programmes et les mêmes vérifications. On déplace les numéros au-dessus de neuf millions, puis on les choisit au hasard parmi près d’un milliard de valeurs. Enfin, on dirige 9&nbsp;300 colis sur 10&nbsp;000 au même quai. Un numéro en double doit toujours interrompre le calcul.</p>
${tableau("Médiane en ms par lot de 10 000 colis · 90 lots par situation",
  ["Dev.3", "Dev.4", "Go · table", "Go · fenêtre"],
  [["decalage","Numéros décalés"],["disperses","Numéros dispersés"],["pointe","93 % au même quai"]].map(([k,nom])=>[nom,...["Dev3","SiAlors","Go","GoDense"].map(m=>fmt(profils[k].stats[m].p50/1e6,3))]),
)}
<p>Le premier témoin Go utilise une table de hachage. Le second place une plage de numéros autour du premier grand identifiant puis garde les autres dans un dictionnaire. SiAlors compare les numéros entiers même lorsqu’ils tombent au même emplacement.</p>
<div class="actions">${action("/exemples/quais.sialors", "Version avec fiches", "textlink")}${action("/exemples/quais-direct.sialors", "Version avec numéros", "textlink")}${action("/quais-v2.json", "Consulter les 180 mesures", "textlink")}${action("/variations-v2.json", "Voir les trois variantes", "textlink")}</div>
<h3>Que coûte le tri par ville&nbsp;?</h3>
<p>Dix mille colis ont chacun un identifiant en texte. En plus des totaux, chaque lot restitue les décisions de vérification et toutes les lignes conservées, dans l’ordre de chaque destination. Pour les tarifs en JSON, le contrôle porte sur chaque réponse relue.</p>
${tableau("Médiane en ms · 60 lots pour le tri, 50 pour les tarifs",["Dev.3","Dev.4","Sans optimisation","Go"],
destinations.cas.map((c,i)=>[["Huit groupes","Cinq villes absentes","Pointe sur Lyon","Tarifs JSON"][i],...["Dev3","SiAlors","Reference","Go"].map(k=>c.stats[k]?fmt(c.stats[k].p50/1e6,3):"Indisponible")]))}
<p>Lors du second passage, le tri des colis quand cinq villes sont absentes prend ${fmt(autresTris.cas.find(c=>c.id==="absentes").stats.SiAlors.p50/1e6,3)} ms en médiane. Go reste plus rapide sur les quatre situations dans les deux séries.</p>
<p><a href="/comparer?mesure=colis-absentes#mesures">Comparer les quatre langages</a> · <a href="/destinations-v2.json" download>Première série</a> · <a href="/destinations-confirmation-v2.json" download>Seconde série</a></p>
<h3>Quand l’éditeur répond-il&nbsp;?</h3>
<p>Sur une session déjà ouverte, le premier message signale un nom inconnu. Le suivant confirme la correction. La mesure inclut l’échange avec l’éditeur. Les lignes et les colonnes sont vérifiées séparément.</p>
${tableau("Médianes en µs sur 40 sessions · éditeur siac",["Erreur dev.3","Erreur dev.4","Correction dev.3","Correction dev.4"],editeurs.cas.map(c=>[c.nom,...["diagnostic","correction"].flatMap(k=>["siac-dev3","siac-dev4"].map(m=>fmt(c.stats[m][k].p50/1000,1)))]))}
<p>À la seconde série, le premier diagnostic de <code>siac</code> est plus lent qu’en dev.3 sur ${autresSessions.cas.filter(c=>c.stats["siac-dev4"].diagnostic.p50>c.stats["siac-dev3"].diagnostic.p50).length} des ${autresSessions.cas.length} programmes. Les relevés donnent les positions et les temps des deux éditeurs.</p>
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
  [continu, vagues].map((t, j) => [
    j ? "En rafales" : "En continu",
    ...["Dev4", "GoMultiple"].map((k) => fmt(mediane(t, k, "debit"), 0)),
    ...["Dev4", "GoMultiple"].map(
      (k) => fmt(mediane(t, k, "p99Ns") / 1e6, 3) + " ms",
    ),
  ]),
)}
<p>Pour le stockage, un débit plus haut et un délai plus bas sont préférables. Chaque P99 est la médiane des P99 de 24 passages en continu ou 12 en rafales. Go conserve la clé et le message. SiAlors conserve aussi l’état et le résultat. Ces essais sur un seul Mac ne garantissent aucun délai en production.</p>
<div class="actions">${[
  ["latences", "Fichiers"],
  ["mediane160", "Compilation 1"],
  ["seconde", "Compilation 2"],
  ["continu", "Continu"],
  ["rafales", "Rafales"],
]
  .map(([id, nom]) => action("/" + id + "-v2.json", nom, "textlink"))
  .join("")}</div></section>`;
