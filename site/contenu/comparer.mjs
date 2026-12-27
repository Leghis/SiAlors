import { readFileSync } from "node:fs";
import { exemples, exemple, langages, noms } from "../src/langages.mjs";
import { icone } from "./cadre.mjs";
import { situations } from "./latences.mjs";
import { version } from "./edition.mjs";
import { e } from "./outils.mjs";

const mesures = (nom) =>
  JSON.parse(
    readFileSync(
      new URL("../../docs/mesures/" + nom + "-v2.json", import.meta.url),
      "utf8",
    ),
  );
const flux = mesures("flux"),
  long = mesures("latences");
const nomsEssais = {
  ...situations,
  palettes: [
    "Palettes de 24",
    "On range les unités par 24. Avec 50 unités, on remplit 2 palettes.",
  ],
  garantie: [
    "Garantie",
    "On décompte les jours restants sur une garantie de 30 jours. Après 20 jours, il en reste 10.",
  ],
  franchise: [
    "Masse facturable",
    "Seule la masse au-delà du premier kilo est facturée. Pour 1 300 g, on facture 300 g.",
  ],
  alerte: [
    "Retard de 45 minutes",
    "Le programme signale tout retard de 45 minutes ou plus. À 44 minutes, il ne signale rien.",
  ],
  tarifs: [
    "Tarif d’envoi",
    "Le programme applique un tarif par tranche. À 500 g, le prix est de 2,90 €. À 501 g, il passe à 4,90 €.",
  ],
  plafond: [
    "Réservation de 24 places",
    "Une autre salle dispose de 24 places. Le programme limite chaque réservation à 24, même si le groupe en demande 30.",
  ],
};
const selection = ["SiAlors", "GoCompact", "JavaScript", "Python"];
if (
  [flux, long].some(
    (s) => s.version !== "SiAlors " + version || s.unite !== "ns",
  ) ||
  flux.cas.length !== long.cas.length
)
  throw Error(
    "Les deux séries doivent décrire la même version et les mêmes situations",
  );
// Chaque temps du graphique provient des observations de la même série.
// Le rapprochement avec la dev.8 est issu d’une autre campagne, séparée.
const series = flux.cas.map((c) => {
  if (
    c.dossiers !== 10000 ||
    flux.unite !== "ns" ||
    flux.tours !== 40 ||
    !c.entrees ||
    !c.decisions
  )
    throw Error(c.id);
  const chiffres = selection.map((id) => {
    const brut = [...c.mesures[id]].sort((a, b) => a - b);
    if (
      brut.length !== 40 ||
      brut.some((n) => !Number.isFinite(n) || n <= 0) ||
      c.stats[id].p50 !== (brut[19] + brut[20]) / 2 ||
      c.stats[id].p95 !== brut[37]
    )
      throw Error("Relevé incohérent " + c.id + " " + id);
    return [c.stats[id].p50, c.stats[id].p95];
  });
  const avant = long.cas.find((x) => x.id === c.id);
  for (const chemin of ["Dev8", "Dev9"]) {
    const valeurs = [...avant.mesures[chemin]].sort((a, b) => a - b);
    if (
      avant.dossiers !== c.dossiers ||
      valeurs.length !== 1200 ||
      valeurs.some((n) => !Number.isFinite(n) || n <= 0) ||
      (valeurs[599] + valeurs[600]) / 2 !== avant.stats[chemin].p50
    )
      throw Error("Série longue incohérente " + c.id + " " + chemin);
  }
  const evolution = (avant.stats.Dev9.p50 / avant.stats.Dev8.p50 - 1) * 100;
  return {
    id: c.id,
    titre: nomsEssais[c.id][0],
    explication: nomsEssais[c.id][2] || nomsEssais[c.id][1],
    chiffres,
    evolution,
  };
});
const colis = mesures("destinations");
const envois = {
  equilibre: ["Colis par ville", "Le guichet répartit les colis selon huit destinations, dont une pour les adresses manquantes. Il conserve l’ordre des colis dans chaque groupe."],
  absentes: ["Cinq villes sans colis", "Seules deux villes et le groupe sans adresse reçoivent des colis. Les cinq autres villes doivent afficher un total de zéro."],
  pointe: ["Une ville très demandée", "Plus de 99 % des colis vont à Lyon. Le programme vérifie les identifiants, les poids et les totaux, même pour les villes sans colis."],
  tarifs: ["Tarifs en JSON", "Après la pesée, chaque colis reçoit un prix, un refus ou une demande de vérification. Le programme écrit la liste en JSON, la relit et la réécrit."],
};
if (colis.version !== "SiAlors " + version + " · SIA2" || colis.reference!=="2.0.0-dev.8" || colis.dossiers!==10000 || colis.cas.length!==4)
  throw Error("Relevés de colis incomplets");
for(const c of colis.cas) {
  const [titre,explication] = envois[c.id];
  if (c.lots !== 60) throw Error("Nombre de lots de colis");
  for(const k of ["SiAlors","Go","JavaScript","Python","Reference","Dev8"]) {
    const brut = [...c.mesures[k]].sort((a,b)=>a-b);
    if (brut.length!==c.lots || brut.some(v=>!Number.isFinite(v)||v<=0) ||
      (brut[c.lots/2-1]+brut[c.lots/2])/2!==c.stats[k].p50 ||
      brut[Math.ceil(c.lots*.95)-1]!==c.stats[k].p95) throw Error("Relevé de colis incohérent "+k);
  }
  series.push({
    id: "colis-" + c.id, titre, explication, lots: c.lots,
    chiffres: ["SiAlors","Go","JavaScript","Python"].map(k=>[c.stats[k].p50,c.stats[k].p95]),
    evolution: (c.stats.SiAlors.p50/c.stats.Dev8.p50-1)*100,
    general: c.stats.Reference.p50,
  });
}
const avis = mesures("avis");
if (avis.moteur !== version || avis.unite!=="ns" || avis.ordre.length!==8 || avis.passages!==15 || avis.cas.length!==6)
  throw Error("Série des avis incomplète");
for(const c of avis.cas.filter(c=>c.dossiers===10000)){
  const metier = c.id.split("-")[0];
  const titre = {retours:"Retours",support:"Support"}[metier];
  const nb = c.categories.action;
  if(!titre || nb + c.categories.identique!==c.dossiers || c.erreurs!==0 || c.avis!==20000)throw Error("Décisions manquantes");
  for(const phase of ["calcul","rapport"]) {
    const chiffres = ["SiAlors","Go","JavaScript","Python"].map(k=>{
      const brut=c.mesures[k].flatMap(g=>g.slice(1+avis.chauffe).map(x=>x[phase==="calcul"?0:1])).sort((x,y)=>x-y);
      const s=c.stats[k][phase];
      if(brut.length!==120 || brut.some(n=>!Number.isFinite(n)||n<=0) || (brut[59]+brut[60])/2!==s.p50 || brut[113]!==s.p95)
        throw Error("Mesures incohérentes pour "+k+" · "+phase);
      return [s.p50,s.p95];
    });
    series.push({
      id:"avis-"+metier+"-"+phase,titre:titre+" · "+(phase==="calcul"?"calcul des avis":"rapport JSON"),
      explication:phase==="calcul"?
        (metier==="retours"?"La vérification inclut désormais les 100 €.":"La priorité passe de quatre à deux heures.")+
        " Les quatre programmes comparent 20 000 avis sur 10 000 dossiers déjà lus.":
        "Le calcul est terminé. Chaque programme produit le même rapport JSON en mémoire, avec les 10 000 paires, même inchangées.",
      lots:120, chiffres, phase, nb, identiques:c.categories.identique, octets:c.octets
    });
  }
}
const exercicesIA = {
  volume: ["Prévoir les retours", "Le programme SiAlors appelle ia.surveiller sur 23 journées par série. Go appelle directement la même primitive. Les treize champs du diagnostic sont comparés.",6000],
  vigilance: ["Demander une relecture", "La règle décide si le planning doit être relu à partir des indicateurs déjà calculés. La prévision elle-même est mesurée séparément.",6000],
  messages: ["Classer une réclamation", "Le modèle classique lit chaque message avant tout outil. SiAlors produit aussi la trace de l’agent. Le second avis, le visa et le temps humain sont exclus.",200],
  concordance: ["Vérifier un accord", "La règle contrôle cinq faits déjà préparés. Elle peut seulement proposer de demander un visa. Le registre et le calcul des modèles sont exclus.",10000],
};
const exercicesDonnees={
  echeancier:["Calculer un délai de retour","La règle compare deux jours civils et une durée. Le 29 février, une date antérieure et deux heures exactement font partie des cas.",10000],
  periode:["Filtrer les dossiers par période","Chaque retour appartient ou non au titulaire. La règle vérifie la date et le montant au millionième, bornes incluses.",10000],
  rapprochement:["Rapprocher les écritures","Le programme contrôle la présence du reçu et de l’événement, l’égalité du montant et les valeurs conservées à examiner.",10000],
}
const exercicesRelais={
  depot:["Retrouver un reçu","Une station envoie un relevé. Le service a-t-il déjà reçu cette clé avec le même contenu pour ce titulaire ?",10000],
  reservation:["Écarter une réponse tardive","Une machine termine son calcul. Le numéro de génération et l’heure indiquent si elle peut encore le valider.",10000],
  transmission:["Renvoyer un bulletin","Une réponse manque. La règle examine le bail, le contact précédent, les droits et la garantie de déduplication.",10000]
};
const exercicesDistribution={
  piste:["Changer de voie","Le feu, le chantier et la présence d’un autre véhicule déterminent une manœuvre dans un circuit fictif.",10000],
  cible:["Choisir une cible","Les tests, les accès et les outils disponibles déterminent si le projet peut produire une application native.",10000],
  restaurer:["Relire les observations","Après une sauvegarde, un observatoire contrôle si tous ses relevés sont présents.",10000],
};
for(const [groupe,ia,exercices] of [["ia",mesures("vigilance-temps"),exercicesIA],["donnees",mesures("donnees"),exercicesDonnees],["relais",mesures("decisions-relais"),exercicesRelais],["distribution",mesures("decisions-distribution"),exercicesDistribution]]){
if(ia.version!==version || ia.unite!=="ns" || ia.ordres.length!==8 || ia.chauffe!==3 || ia.mesures!==15)
  throw Error("Mesures incomplètes · "+groupe);
for (const [id, [titre,explication,dossiers]] of Object.entries(exercices)) {
  const c=ia.cas[id];
  if(c.dossiers!==dossiers || !c.reponses || !c.entrees) throw Error("Entrées manquantes · "+groupe);
  const chiffres=["SiAlors","Go","JavaScript","Python"].map(k=>{
    const brut=c.bruts[k].flatMap(p=>p.ns.slice(ia.chauffe)).sort((a,b)=>a-b);
    const s=c.stats[k];
    if(brut.length!==120||brut.some(n=>!Number.isFinite(n)||n<=0)||(brut[59]+brut[60])/2!==s.p50||brut[113]!==s.p95||brut[118]!==s.p99)
      throw Error("Chronométrage incohérent "+k+" · "+id);
    return [s.p50,s.p95];
  });
  series.push({id:groupe+"-"+id,titre,explication,dossiers,lots:120,chiffres,[groupe]:true});
}
}
const langues = Object.keys(noms).filter((x) => x !== "sialors");
const panneau = (id) => {
  const modele = exemple(id, 0, 1);
  return `<section class="lecture-double" id="${id === "sialors" ? "gauche" : "droite"}">
  <div class="entete-code"><h2>${noms[id]}</h2>${id === "sialors" ? '<a id="modifier-comparaison" href="/formation?projet=programmes&amp;modele=salle&amp;choix=1&amp;langage=python" aria-label="Essayer cet exemple dans SiAlors">Essayer</a>' : ""}<button class="copie-sa" type="button" aria-label="Copier le code ${noms[id]}">Copier</button></div>
  <pre class="lecture-sa"><code>${e(modele.code)}</code></pre>
  <div class="sortie-double"><span>Ligne ${modele.ligne}</span>${icone("suivant", 17)} <strong>${modele.sortie}</strong></div></section>`;
};
const option = (v, nom, choisi = false) =>
  `<option value="${v}" ${choisi ? "selected" : ""}>${e(nom)}</option>`;
export const comparaison = `<section class="large comparaison" id="langages">
<p class="notation">Comparer · ${langues.length} langages au choix</p>
<div class="titre-comparaison"><h1>SiAlors <em>et</em><span class="sr-only" id="langue-titre"> Python</span></h1>
<label class="select-langue"><span class="sr-only">Langage à comparer</span><select id="autre-langue" aria-label="Langage à comparer">${langues.map((id) => option(id, noms[id])).join("")}</select></label>
<a href="#mesures" class="texte-action">Voir les temps mesurés ${icone("bas")}</a></div>
<p class="principe-comparaison">Changez le nombre ou le langage. La ligne en surbrillance affiche la réponse.</p>
<div class="exercices-compare" role="group" aria-label="Exemple à comparer">${exemples.map((x, i) => `<button data-tache="${x.id}" aria-pressed="${i === 0}">${x.nom}</button>`).join("")}</div>
<div class="demande"><p id="question-comparaison">${exemples[0].question}</p><div role="group" aria-label="Données du programme" class="valeurs-compare"><button data-entree="0" aria-pressed="false">12 invités</button><button data-entree="1" aria-pressed="true">13 invités</button></div></div>
<div class="double">${panneau("sialors")}${panneau("python")}</div>
<div class="lecture-resultat"><div aria-live="polite" aria-atomic="true"><strong id="reponse-commune">Même résultat · Changer</strong><p id="explication-commune">${exemples[0].explications[1]}</p></div><a class="texte-action" id="exercer" href="/formation#etape-4">Faire l’exercice ${icone("suivant")}</a></div>
<section class="quand-choisir" aria-label="Pour choisir">
<h2>Lequel choisir ?</h2>
<div><h3>SiAlors</h3><p>${langages.sialors.choix}</p><p>Le langage est encore en développement.</p></div>
<div aria-live="polite"><h3 id="nom-choix">Python</h3><p id="conseil-choix">${langages.python.choix}</p><p id="detail-choix">${langages.python.detail}</p></div>
</section>
</section>
<section class="large mesures-site" id="mesures" aria-labelledby="titre-mesures" data-series="${e(JSON.stringify(series))}">
<p class="notation">Performances · ${version}</p><h2 id="titre-mesures">Combien de temps ?</h2>
<p>Les quatre programmes traitent les mêmes <strong id="taille-mesure">10 000 entrées</strong>. Plus la barre est courte, moins le programme a pris de temps.</p>
<div class="essai-mesure"><div class="mesure-config">
<label>Travail à réaliser<select id="scenario-mesure">${series.map((x) => option(x.id, x.titre, x.id === "plafond")).join("")}</select></label>
<p id="expliquer-mesure"></p>
<div class="statistique" role="group" aria-label="Durée à lire"><button aria-pressed="true" data-stat="0">Médiane</button><button aria-pressed="false" data-stat="1">95ᵉ centile</button></div>
<p id="unite-mesure"></p></div>
<div class="releve" aria-live="polite" aria-atomic="true">
<p>Durée pour un lot</p>
${["SiAlors", "Go optimisé", "JavaScript", "Python"].map((n) => `<div class="mesure-ligne"><div><strong>${n}</strong><span></span></div><div class="piste-temps" aria-hidden="true"><i></i></div></div>`).join("")}</div>
</div>
<p class="portee" id="limite-chrono"></p>
<details class="aide-longue"><summary>Comment lire ces mesures ?</summary>
<p>Les temps excluent le disque, la compilation et la vérification des réponses. Pour les séries de nombres, les colis et les tarifs, le programme lit les données, calcule les réponses et les écrit en mémoire. Chaque exercice utilise 40 fichiers fictifs pour les nombres, 60 pour les colis et les tarifs sur un Mac Apple M3.</p>
<p>Pour les retours et le support, 120 passages sur les mêmes entrées préparées isolent le calcul et l’écriture du JSON. Chaque rapport est vérifié en entier. Le chronomètre du programme ne mesure pas le temps nécessaire à une personne pour expliquer la décision. <a href="/formation?projet=avis">Essayer les reçus</a> · <a href="/comparer?mesures=performances#avis-v2">Petits dossiers et lots</a></p>
<p>Pour les séries de nombres, Go combine lecture et calcul. Pour les colis, les quatre langages reçoivent le même CSV et produisent aussi les groupes vides ou chaque tarif. JavaScript et Python utilisent des solutions directes. Un autre programme ou une autre machine peut changer l’ordre. Les petits exemples de code ci-dessus servent à apprendre, ils ne sont pas chronométrés.</p>
<p>Le circuit, la construction et la sauvegarde isolent trois décisions. Le coût de la compilation et celui du démarrage d’une application sont mesurés <a class="textlink" href="/comparer?mesures=performances#autonomie">sur trois programmes complets</a>.</p>
<p>Les trois règles du relais comparent le dépôt, la réservation et la livraison en mémoire. Pour connaître les délais réseau, consultez <a class="textlink" href="/comparer?mesures=performances#relais">les essais sur deux hôtes</a>.</p>
<p>Les trois règles de données traitent chacune 10 000 lignes préparées en mémoire. Chaque décision est comparée hors chronomètre, y compris les lignes inchangées. Les requêtes en base et les copies sont mesurées à part. <a href="/comparer?mesures=performances#donnees">Lire les résultats SQL</a></p>
<p>Les quatre scénarios d’IA partent de données fictives chargées en mémoire. Le nombre de messages, de séries ou de dossiers dépend de la question choisie. Les témoins Go, Python et JavaScript implémentent directement le calcul. <a href="/formation?projet=vigilance">Tester les avis</a> · <a href="/comparer?mesures=performances#vigilance">Erreurs et relectures</a> · <a href="/vigilance-temps-v2.json" download>Relevés bruts</a></p>
<p id="evolution-mesure"></p>
<p><a href="/flux-v2.json" download>Séries de nombres</a> · <a href="/destinations-v2.json" download>Colis et tarifs</a> · <a href="/avis-v2.json" download>Décisions et rapports</a> · <a href="/latences-v2.json" download>Série longue et versions antérieures</a></p>
</details>
<div class="liens-mesures"><button class="texte-action" data-index="mesures">Tous les relevés ${icone("liste")}</button><a class="texte-action" href="/comparer?mesures=performances#duel">Comparer à Go à ressources égales ${icone("suivant")}</a></div></section>`;
