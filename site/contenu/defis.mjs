import { readFileSync } from "node:fs";
import { action, e, ref } from "./outils.mjs";
import { comparables, temps } from "./mesures.mjs";
const mesures = (nom) =>
  JSON.parse(
    readFileSync(
      new URL("../../docs/mesures/" + nom + ".json", import.meta.url),
      "utf-8",
    ),
  );
const donnees = mesures("duel-v2"),
  massif = mesures("massive"),
  essai = mesures("assistance");
const deux = mesures("deux-v2");
if (deux.version !== donnees.version || deux.cas.length !== donnees.cas.length)
  throw Error("Mesures à deux processeurs manquantes");
for (const c of donnees.cas) {
  const d = deux.cas.find((x) => x.id === c.id);
  if (!d || d.changements !== c.changements || d.dossiers !== c.dossiers)
    throw Error("Échantillon multicœur incohérent");
  Object.assign(c.stats, d.stats);
  Object.assign(c.mesures, d.mesures);
}
const langues = {
  "fr-FR": "Français",
  "en-US": "Anglais",
  "es-ES": "Espagnol",
  "sw-KE": "Swahili",
  "ar-SA": "Arabe",
  "hi-IN": "Hindi",
};
const cas = donnees.cas.map(({ id, nom, stats, mesures, changements }) => {
  if (!comparables.some((c) => c.id === id && c.changements === changements))
    throw Error("Duel incompatible avec les témoins");
  for (const k of ["SiAlors1", "SiAlors2", "SiAlors4", "Go1", "Go2", "Go4"]) {
    const v = mesures[k].slice().sort((a, b) => a - b);
    if (
      v.length !== 100 ||
      !v.every((t) => t > 0 && Number.isFinite(t)) ||
      v[94] !== stats[k].p95 ||
      (v[49] + v[50]) / 2 !== stats[k].p50
    )
      throw Error("Série invalide " + k);
  }
  return { id, nom, stats };
});
if (
  cas.length !== comparables.length ||
  new Set(cas.map((c) => c.id)).size !== cas.length
)
  throw Error("Scénario absent");
export const victoires = (n) =>
  cas.filter((c) => c.stats["SiAlors" + n].p50 < c.stats["Go" + n].p50).length;
export const supportRC = cas.find((c) => c.id === "site").stats;
const noms = Object.entries(langues);
const series = noms.map(([id, nom]) => {
  const m = massif.langues[id].Mesures;
  const valeurs = [
    "bayes60",
    "enrichi60",
    "seuil20",
    "seuil40",
    "seuil60",
    "seuil80",
  ].map((k) => {
    const { Dossiers: n, Justes: j, Erreurs: f, Relectures: r } = m[k];
    if (n !== j + f + r || n !== 2974) throw Error("Série IA incomplète");
    return [j, f, r];
  });
  return { id, nom, valeurs };
});
series.unshift({
  id: "toutes",
  nom: "Les six langues",
  valeurs: series[0].valeurs.map((v, i) =>
    v.map((_, j) => series.reduce((a, d) => a + d.valeurs[i][j], 0)),
  ),
});
function barre(id, nom, n) {
  return `<div class="ligne-duel"><p><b>${nom}</b><strong id="chiffre-${id}">${n}</strong></p><div aria-hidden="true"><i id="bande-${id}"></i></div></div>`;
}
const premier = cas.find((c) => c.id === "relais").stats;
export const duel = `<section class="bande-texte experience" id="duel" data-duel="${e(JSON.stringify(cas))}">
<p class="eyebrow">Test à ressources égales · Apple M3</p><h2>À travail égal, qui finit en premier ?</h2>
<p>Deux programmes appliquent deux versions d’une règle aux mêmes 10 000 dossiers. Le premier lit les règles en SiAlors. Le second est écrit directement en Go pour chaque situation, avec un index compact et un traitement parallèle. Ils disposent du même nombre de processeurs logiques.</p>
<div class="instrument"><div>
<label for="choix-duel">Situation</label><select id="choix-duel">${cas.map((c) => `<option value="${c.id}" ${c.id === "relais" ? "selected" : ""}>${e(c.nom)}</option>`).join("")}</select>
<label for="coeurs-duel">Processeurs logiques disponibles</label><select id="coeurs-duel"><option value="1">Un seul</option><option value="2">Deux</option><option value="4" selected>Quatre</option></select>
<label for="mesure-duel">Temps affiché</label><select id="mesure-duel"><option value="p50">Médiane · passage du milieu</option><option value="p95">95ᵉ percentile · passages lents</option></select>
</div><div class="resultat-defi" aria-live="polite"><span class="eyebrow" id="nom-duel">Relais entre deux agents</span>
${barre("sa", "SiAlors", temps(premier.SiAlors4.p50) + " ms")}${barre("go", "Go optimisé", temps(premier.Go4.p50) + " ms")}
<p class="lecture-defi" id="ecart-duel">Le temps le plus court est le plus rapide.</p></div></div>
<p>Avec quatre processeurs logiques, la médiane de SiAlors est plus basse sur <strong>${victoires(4)} des ${cas.length} scénarios</strong>. Avec deux, elle est plus basse sur <strong>${victoires(2)} sur ${cas.length}</strong>. Avec un seul, elle est plus basse sur <strong>${victoires(1)} sur ${cas.length}</strong>. Un écart de quelques pour cent peut s’inverser au prochain essai. Le résultat vaut pour ces programmes sur cette machine.</p>
<details class="details-ia"><summary>Voir les ${cas.length} situations côte à côte</summary>
<table class="releve"><caption id="legende-duel">Médianes en ms · 4 processeurs logiques</caption><thead><tr><th scope="col">Situation</th><th scope="col">SiAlors</th><th scope="col">Go optimisé</th></tr></thead>
<tbody>${cas.map((c) => `<tr data-ligne-duel="${c.id}"><th scope="row">${e(c.nom)}</th><td data-label="SiAlors">${temps(c.stats.SiAlors4.p50)}</td><td data-label="Go optimisé">${temps(c.stats.Go4.p50)}</td></tr>`).join("")}</tbody></table></details>
<p>Le 95ᵉ percentile est le 95ᵉ temps parmi les 100 passages classés du plus court au plus long. Le temps comprend la lecture du CSV déjà en mémoire et la construction du bilan. Les contrôles complets des réponses suivent le chronométrage.</p>
<div class="actions">${action("/duel-v2.json", "1 et 4 processeurs · 6 400 mesures", "textlink")}${action("/deux-v2.json", "2 processeurs · 3 200 mesures", "textlink")}${action("#comparatif", "Comparer aussi Python et JavaScript", "textlink")}</div></section><script type="module" src="/defis.mjs"></script>`;
export const enrichi = `<section class="bande-texte experience" id="enrichi">
<p class="eyebrow">SiAlors 0.7.1 · Assistance informatique</p>
<h2>« Imprimnte » arrive au support.</h2>
<p>Il manque une lettre. Le mode classique cherche le mot entier. Le mode enrichi reconnaît aussi des fragments voisins, comme « impr », et apprend quels indices distinguent les équipes. Testez les deux modes sur la même demande.</p>
<div class="instrument"><div>
<label for="message-it">Message fictif</label>
<input id="message-it" maxlength="220" value="imprimnte" autocomplete="off" spellcheck="false">
<div class="raccourcis">${[
  ["Faute de frappe", "imprimnte"],
  ["Deux sujets", "Imprimante et wifi"],
  ["Erreur réelle du test", "Mon écran est cassé"],
]
  .map(([nom, v]) => `<button type="button" data-it="${v}">${nom}</button>`)
  .join("")}</div>
<label for="seuil-it">Seuil demandé <output id="valeur-it" for="seuil-it">60 / 100</output></label>
<input id="seuil-it" type="range" min="0" max="100" value="60">
<button type="button" class="button dark" id="essayer-it">Comparer dans cet onglet</button>
</div><div class="resultat-defi" role="status"><span class="eyebrow" id="texte-it">Exemple · imprimnte</span>
<div class="choix-it"><span>Classique</span><b id="simple-it">À relire</b></div><div class="choix-it"><span>Enrichi</span><b id="enrichi-it">Impression</b></div>
<p class="lecture-defi" id="explication-it">Le mode enrichi reconnaît assez d’indices pour proposer l’équipe qui s’occupe des imprimantes.</p></div></div>
<p>Une ressemblance peut aussi tromper le moteur. À 60, « Mon écran est cassé » reçoit la proposition Accès avec un score de 62. Passez le seuil à 70 pour demander une relecture. Un score indique la force du choix selon la méthode utilisée. Il ne prédit pas le pourcentage de bonnes réponses.</p>
<p>Sur 36 demandes fictives, le mode enrichi donne ${essai.enrichi.justes} orientations justes, ${essai.enrichi.erreurs} erronées et ${essai.enrichi.relire} relectures. Au même seuil numérique, le mode classique en donne respectivement ${essai.classique.justes}, ${essai.classique.erreurs} et ${essai.classique.relire}. Les deux scores sont calculés différemment.</p>
<div class="actions">${action("/assistance.sialors", "Lire les 18 phrases apprises", "textlink")}${action("/assistance.json", "Consulter les 36 résultats", "textlink")}${action("/formation#lecon-21", "Apprendre à le régler", "textlink")}</div></section>
<section class="bande-texte experience" id="langues" data-langues="${e(JSON.stringify(series))}">
<p class="eyebrow">Contrôle externe · 17 844 formulations</p><h2>Comment le moteur s’en sort-il en six langues ?</h2>
<p>Programmer une alarme, l’annuler ou demander son heure sont trois intentions différentes. Le test demande d’en reconnaître une parmi 60. Cette expérience historique utilise la bibliothèque sur 11 514 exemples par langue. La version 1.0 permet de définir jusqu’à 64 catégories et de <a href="#intentions" class="textlink">refaire le test dans un programme SiAlors</a>. Le formulaire ci-dessus utilise uniquement le vocabulaire du support informatique.</p>
<div class="instrument"><div>
<label for="langue-defi">Langue du test</label><select id="langue-defi">${series.map((c) => `<option value="${c.id}">${c.nom}</option>`).join("")}</select>
<label for="seuil-defi">Seuil du mode enrichi <output id="valeur-defi" for="seuil-defi">0 / 100</output></label><input id="seuil-defi" type="range" min="0" max="80" step="20" value="0">
<p class="conseil-defi">Montez le seuil. Le moteur laisse plus de demandes à une personne. Les relectures restent dans le total.</p>
</div><div class="resultat-defi" role="status">
<span id="nom-langue" class="eyebrow">17 844 formulations</span>
${barre("base", "Référence bayésienne", "70,33 %")}${barre("nouveau", "Mode enrichi", "83,06 %")}
<p class="lecture-defi" id="qualite-defi">14 822 réponses justes, 2 992 erreurs et 30 relectures avec le mode enrichi.</p></div></div>
<p>Les barres montrent la part de bonnes réponses sur toutes les demandes. La référence étend le calcul classique à 60 intentions. Avec le seuil minimum, le mode enrichi corrige 2 846 cas et perd 573 réponses auparavant justes. Après retrait des formulations déjà vues à l’apprentissage, le résultat passe de 69,44 % à 82,50 % sur 16 959 demandes.</p>
<p>Le corpus ${ref("https://github.com/alexa/massive", "MASSIVE 1.0 d’Amazon Science")} contient des formulations des mêmes demandes dans plusieurs langues. Ces résultats ne mesurent ni la compréhension de tous les métiers, ni la sécurité d’une action. Les paramètres ont été choisis sur le développement français avant l’évaluation. Une formulation hindi trop longue a été comptée comme une relecture.</p>
<div class="actions">${action("/massive.json", "Télécharger les résultats par langue", "textlink")}</div></section><script type="module" src="/defis.mjs"></script>`;
