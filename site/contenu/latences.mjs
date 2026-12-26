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
const campagne = lire("latences");
const totalMesures = campagne.cas.reduce(
  (n, c) =>
    n + Object.values(c.mesures).reduce((total, v) => total + v.length, 0),
  0,
);
const disque = lire("alternance");
const nombre = (n, d = 0) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: d });
const milieux = (v) => (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
export const situations = {
  cartons: [
    "Cartons",
    "Combien de pièces restent sur la table ?",
    "Une boîte contient douze pièces. Avec 23 pièces, on ferme une boîte et il en reste onze. Avec 24, il n’en reste aucune. Le symbole % calcule ce reste.",
  ],
  thermostat: [
    "Thermostat",
    "De combien faut-il corriger la température ?",
    "Le capteur mesure des dixièmes de degré. Entre 20 et 80 inclus, il ne faut rien changer. Pour une valeur de 18, le chauffage doit gagner deux dixièmes.",
  ],
  equipes: [
    "Postes",
    "Combien de postes ouvrir ?",
    "Le magasin n’ouvre aucun poste sans commande. Il en ouvre un jusqu’à 20 commandes, deux jusqu’à 60 et quatre au-delà. Le test calcule une recommandation pour chaque magasin.",
  ],
  report: [
    "Colis en attente",
    "Que reste-t-il après le départ du camion ?",
    "Le camion accepte 128 colis. Pour 127 ou 128 colis, tout part. À 129, un colis attendra le camion suivant. Les fichiers contiennent des volumes proches de la limite et des journées très chargées.",
  ],
  attente: [
    "File d’attente",
    "Quand appeler du renfort ?",
    "Le nombre de messages en attente détermine l’alerte. À 32 on surveille, à 80 on appelle du renfort et à 128 on signale la saturation. Ce calcul simule un tableau de bord sans écrire en base.",
  ],
  stock: [
    "Stock",
    "Combien de lampes proposer à l’achat ?",
    "La boutique veut 36 lampes en rayon. Avec moins de 12, elle remonte exceptionnellement à 48. À 11, on propose donc d’en commander 37. À 12, on propose seulement 24.",
  ],
  retards: [
    "Retards",
    "À quelle minute changer de priorité ?",
    "La livraison a 14 minutes de retard, on poursuit le suivi. À 15 minutes, on le signale. Le niveau change à nouveau à 60 et 180 minutes. Les valeurs proches des limites sont testées.",
  ],
  energie: [
    "Énergie",
    "Quelle tranche appliquer à la dernière unité ?",
    "L’abonnement vaut 500 centimes. Dans cet exercice, les unités consommées coûtent 12 centimes jusqu’à 100, puis 18 jusqu’à 600. Seules celles qui dépassent 600 coûtent 25 centimes.",
  ],
  capteurs: [
    "Capteurs",
    "Faut-il prévenir l’atelier ?",
    "La pression habituelle est de 101. À 116, on reste dans la marge de 15 unités. À 117, on signale un écart.",
  ],
  commandes: [
    "Commandes",
    "Combien facturer pour chaque commande ?",
    "Le tarif change à 20 puis à 200 pièces. Une commande de 19 pièces garde les frais du premier tarif. Pour 20, on applique le deuxième à toute la commande.",
  ],
  froid: [
    "Chaîne du froid",
    "Quel colis faut-il contrôler ?",
    "Dans cet exercice fictif, de 2 à 8 °C inclus, on continue. En dessous de 2, on signale le froid. Au-dessus de 8, on signale la chaleur. Dès 25, le colis passe en contrôle prioritaire.",
  ],
  expeditions: [
    "Expéditions",
    "Quel supplément pour un gramme de plus ?",
    "Ici, seules les unités au-delà du seuil coûtent davantage. Jusqu’à 50 g, un envoi coûte 290 centimes. À 51 g, il coûte 291 centimes. Le tarif par gramme augmente à nouveau après 500 g puis 3 000 g.",
  ],
};
const seuils = [
  [
    "p50",
    "Médiane",
    "La moitié des fichiers est traitée en ce temps ou moins.",
  ],
  [
    "p95",
    "P95",
    "1 140 fichiers sur 1 200 ont pris au plus ce temps. Soixante peuvent avoir pris plus longtemps.",
  ],
  [
    "p99",
    "P99",
    "1 188 fichiers sur 1 200 ont pris au plus ce temps. Douze peuvent avoir pris plus longtemps.",
  ],
  [
    "maximum",
    "Maximum",
    "Le fichier le plus lent de chaque série. Un seul incident sur la machine peut déplacer ce chiffre.",
  ],
];
const moteurs = [
  ["RC8", "SiAlors RC8"],
  ["RC7", "SiAlors RC7"],
  ["GoCompact", "Go optimisé"],
];
if (campagne.version !== "SiAlors " + version || campagne.cas.length !== 12)
  throw Error("Campagne de latence incomplète");
for (const c of campagne.cas) {
  for (const [k] of moteurs) {
    const v = [...c.mesures[k]].sort((a, b) => a - b),
      m = c.stats[k];
    if (
      v.length !== 1200 ||
      v[0] <= 0 ||
      m.p50 !== milieux(v) ||
      m.p95 !== v[1139] ||
      m.p99 !== v[1187] ||
      m.maximum !== v[v.length - 1]
    )
      throw Error("Rangs de latence incohérents");
  }
}

function panneau(c, cle) {
  const borne = Math.max(...moteurs.map(([id]) => c.stats[id][cle]));
  return `<article><h3>${situations[c.id][0]}</h3>${moteurs
    .map(([id, nom]) => {
      const temps = c.stats[id][cle];
      return `<div class="rang10"><span>${nom}</span><svg viewBox="0 0 100 5" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="5"/><rect width="${(100 * temps) / borne}" height="5"/></svg><strong>${nombre(temps / 1000, 1)}&nbsp;µs</strong></div>`;
    })
    .join("")}</article>`;
}

export const delais = `<section class="bande-texte qualif10" id="latences">
<p class="eyebrow">1 200 fichiers par situation · Apple M3</p>
<h2>Et les fichiers les plus lents&nbsp;?</h2>
<p>Un entrepôt envoie 10&nbsp;000 poids à la fois. La plupart des lots arrivent à temps, mais quelques retards peuvent immobiliser le quai. Choisissez la part des lots que vous voulez servir dans les délais.</p>
<div class="choix09" role="group" aria-label="Durée à comparer">${seuils.map(([cle, label]) => `<button type="button" aria-pressed="${cle === "p99"}" data-rang10="${cle}" aria-controls="rang-${cle}">${label}</button>`).join("")}</div>
<div aria-live="polite">${seuils.map(([cle, label, aide]) => `<div id="rang-${cle}" data-delai ${cle === "p99" ? "" : "hidden"}><p><b>${label}.</b> ${aide}</p><div class="delais10">${campagne.cas.map((c) => panneau(c, cle)).join("")}</div></div>`).join("")}</div>
<p>Une microseconde (µs) vaut un millième de milliseconde. Une barre courte indique un traitement rapide. Chaque situation a sa propre échelle.</p>
<details class="explication09"><summary>Comment avons-nous mesuré les délais ?</summary><p>Chaque moteur lit les mêmes données en mémoire, calcule et écrit les 10&nbsp;000 réponses en mémoire. Nous contrôlons le résultat complet après l’arrêt du chronomètre. Chaque série commence par cinq essais de préparation puis vingt fichiers mesurés. Les six ordres de passage sont joués dix fois, sur un processeur logique.</p><p>Les trois moteurs utilisent des programmes déjà compilés. Ces délais excluent le lancement, le transfert réseau et le disque. Le P99 est sensible aux variations de charge. Nous publions aussi le maximum observé.</p></details>
<div class="actions">${action("/latences.json", `Consulter les ${nombre(totalMesures)} mesures`, "textlink")}${action("/guide#tarif-envoi", "Calculer le tarif à la main", "textlink")}</div></section>`;

const depot = [
  ["RC8", "SiAlors RC8"],
  ["RC7", "SiAlors RC7"],
  ["GoLots", "Go par lots"],
];
const seconde = lire("ecritures");
if (seconde.version !== campagne.version)
  throw Error("Version du témoin disque inattendue");
function mesure(k, champ, serie = disque) {
  const v = serie.cas[k].map((x) => x[champ]).sort((a, b) => a - b);
  if (
    v.length !== (serie === seconde ? 24 : 12) ||
    !v.every((x) => Number.isFinite(x) && x > 0)
  )
    throw Error("Mesures sur disque absentes");
  return milieux(v);
}
const reprises = lire("rejeux");
function bilan(serie, cle) {
  const a = mesure(cle, "debit", serie),
    b = mesure("GoMultiple", "debit", serie);
  const avance = serie.cas[cle].filter(
    (v, i) => v.debit > serie.cas.GoMultiple[i].debit,
  ).length;
  return `Sur ${serie.cas[cle].length} passages, SiAlors termine devant Go optimisé ${avance} fois en débit. Sa médiane est ${a > b ? "supérieure" : "inférieure"} de ${nombre(100 * Math.abs(a / b - 1), 1)}&nbsp;%. Au P99, SiAlors prend ${nombre(mesure(cle, "p99Ns", serie) / 1e6, 3)}&nbsp;ms, contre ${nombre(mesure("GoMultiple", "p99Ns", serie) / 1e6, 3)}&nbsp;ms pour Go.`;
}
export const journal = `<section class="bande-texte qualif10" id="confirmer">
<p class="eyebrow">SQLite · 100 connexions locales</p>
<h2>Quand le client peut-il oublier son message&nbsp;?</h2>
<p>Le serveur dit «&nbsp;OK&nbsp;» après validation de l’écriture sur disque. Si la connexion se coupe avant la réponse, le client peut renvoyer la même clé et le même contenu. Un contenu différent sous cette clé déclenche un refus.</p>
<div class="table10"><table><caption>Médiane de douze passages de 10&nbsp;000 messages par moteur</caption>
<thead><tr><th scope="col">Serveur</th><th scope="col">Reçus/s</th><th scope="col">P95 (ms)</th><th scope="col">P99 (ms)</th></tr></thead>
<tbody>${depot.map(([k, nom]) => `<tr><th scope="row">${nom}</th><td>${nombre(mesure(k, "debit"))}</td><td>${nombre(mesure(k, "p95Ns") / 1e6, 3)}</td><td>${nombre(mesure(k, "p99Ns") / 1e6, 3)}</td></tr>`).join("")}</tbody></table></div>
<p>Un débit élevé et des délais faibles sont préférables. Le tableau donne la médiane des débits et des seuils de chaque passage. Nous avons alterné les trois serveurs dans les six ordres possibles, deux fois.</p>
<p>Go par lots écrit la clé et le contenu. Dans cet essai, SiAlors RC8 enregistre aussi le résultat et son état dans la même transaction. La RC7 le faisait déjà. La RC8 évite de transférer deux fois le texte à SQLite quand il est restitué tel quel et ne nécessite aucun échappement JSON. Si aucun autre client n’est prêt, le serveur peut écrire le message tout de suite. Les trois utilisent le journal SQLite WAL et la synchronisation FULL.</p>
<details class="explication09"><summary>Pourquoi surveiller aussi le retour au calme&nbsp;?</summary><p>Les données validées sont dans le journal de SQLite. Périodiquement, SQLite recopie des pages de ce journal dans le fichier principal. Un de ces points de contrôle peut tomber juste après une pointe. La RC8 en demande un à partir de 128 pages pour les files locales concernées. Le nombre de pages ne correspond ni à un nombre de messages ni à un délai garanti.</p><p>Les mesures de <a href="#rafales" class="textlink">la phase de retour</a> isolent les huit clients qui restent actifs après la pointe. Une baisse du délai global peut masquer une attente plus longue pour ces clients.</p></details>
<h3>Et si Go regroupe aussi les lignes dans une requête&nbsp;?</h3>
<p>Le témoin précédent envoie une requête par message dans une transaction commune. Ce second essai lui permet de regrouper jusqu’à 128 lignes dans une requête. Les deux compilateurs de SiAlors exécutent exactement le même service, sur la même machine d’exécution.</p>
<div class="table10"><table><caption>Essai distinct · 24 passages par serveur avec insertions multiples</caption>
<thead><tr><th scope="col">Serveur</th><th scope="col">Reçus/s</th><th scope="col">P95 (ms)</th><th scope="col">P99 (ms)</th></tr></thead>
<tbody>${[
  ["SIA2", "SiAlors · siac"],
  ["SiAlors", "SiAlors · lecteur Go"],
  ["GoMultiple", "Go optimisé"],
]
  .map(
    ([k, nom]) =>
      `<tr><th scope="row">${nom}</th><td>${nombre(mesure(k, "debit", seconde))}</td><td>${nombre(mesure(k, "p95Ns", seconde) / 1e6, 3)}</td><td>${nombre(mesure(k, "p99Ns", seconde) / 1e6, 3)}</td></tr>`,
  )
  .join("")}</tbody></table></div>
<p>${bilan(seconde, "SIA2")} La tâche du témoin Go se concentre sur l’enregistrement unique de la clé et du texte. Il n’exécute aucun traitement. Ce résultat porte sur le service testé et varie avec la charge de la machine.</p>
<h3>Et si le client renvoie les 10&nbsp;000 messages&nbsp;?</h3>
<p>Le client a perdu les reçus d’un premier envoi. Il soumet à nouveau 9&nbsp;000 messages identiques et 1&nbsp;000 demandes dont le contenu a changé. Un succès identique et un conflit correctement signalé comptent chacun pour une réponse. Les mêmes 10&nbsp;000 enregistrements doivent subsister sans modification.</p>
<div class="table10"><table><caption>Rejeux et conflits · douze passages par serveur</caption><thead><tr><th scope="col">Serveur</th><th scope="col">Réponses/s</th><th scope="col">P95 (ms)</th><th scope="col">P99 (ms)</th></tr></thead>
<tbody>${[
  ["RC8", "SiAlors RC8"],
  ["RC7", "SiAlors RC7"],
  ["GoMultiple", "Go optimisé"],
]
  .map(
    ([k, nom]) =>
      `<tr><th scope="row">${nom}</th><td>${nombre(mesure(k, "debit", reprises))}</td><td>${nombre(mesure(k, "p95Ns", reprises) / 1e6, 3)}</td><td>${nombre(mesure(k, "p99Ns", reprises) / 1e6, 3)}</td></tr>`,
  )
  .join("")}</tbody></table></div>
<p>Lorsque les rejeux dominent, la RC8, comme la RC7, vérifie le contenu dans SQLite avant d’essayer d’insérer des lignes. ${bilan(reprises, "RC8")}</p><p>Après un arrêt forcé du processus, les 64 messages déjà confirmés étaient présents et intacts. Cette vérification ne simule ni une coupure électrique ni une panne matérielle.</p>
<div class="actions">${action("/services#reseau", "Essayer la reprise", "textlink")}${action("/alternance.json", "Premier essai", "textlink")}${action("/ecritures.json", "Insertions multiples", "textlink")}${action("/rejeux.json", "Rejeux et conflits", "textlink")}</div></section>`;
