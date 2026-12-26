import { action, arrow, e } from "./outils.mjs";
import { comparables, temps } from "./mesures.mjs";

export function aiguillage(legende, entree, choisie, autre, numero = "01") {
  const ruban = Array.from(
    { length: 9 },
    (_, i) =>
      `<path d="M-5 ${75 + i * 6}H112C174 ${75 + i * 6} 175 ${190 + i * 6} 250 ${190 + i * 6}H468"/>`,
  ).join("");
  const virage = Array.from(
    { length: 9 },
    (_, i) =>
      `<path d="M-5 ${75 + i * 6}H110C184 ${75 + i * 6} 235 ${48 + i * 6} 278 ${48 + i * 6}H468"/>`,
  ).join("");
  return `<figure class="aiguillage"><figcaption><span>${e(legende)}</span><b>${numero}</b></figcaption><svg viewBox="0 0 460 275" aria-hidden="true" fill="none"><g stroke="currentColor" stroke-width="1.45" opacity=".36">${ruban}</g><g stroke="currentColor" stroke-width="1.7">${virage}</g><path class="fil" pathLength="1" d="M0 99H110C184 99 235 72 278 72H448" stroke="#ff693b" stroke-width="4"/><circle cx="112" cy="99" r="12" fill="#ff693b" stroke="#071e18" stroke-width="3"/><circle cx="377" cy="72" r="9" fill="#ff693b"/><circle cx="377" cy="214" r="8" fill="#071e18" stroke="currentColor" stroke-width="2"/></svg><span class="entree">${e(entree)}</span><b class="arrivee">${e(choisie)}</b><span class="alternative">${e(autre)}</span></figure>`;
}

export function ouverture(sur, titre, texte, liens, visuel) {
  return `<div class="ouverture"><div><p class="eyebrow">${sur}</p><h1>${titre}</h1><p class="description">${texte}</p><div class="actions">${liens}</div></div>${visuel}</div>`;
}
export function preuves(items) {
  return `<div class="preuves">${items.map(([titre, texte], i) => `<div><span class="numero">0${i + 1}</span><h3>${titre}</h3><p>${texte}</p></div>`).join("")}</div>`;
}
export function suite(url, label) {
  return `<a class="following" href="${url}"><span>À découvrir</span><strong>${label}</strong>${arrow()}</a>`;
}
export function comparateur() {
  const aide = {
    uniques:
      "Chaque texte porte une référence différente. Les seuils de 60 et 80 sont appliqués à 10 000 messages distincts.",
    recours:
      "Un agent choisit le délai de livraison ou de facturation. L’escalade passe de 24 heures après la limite à la limite exacte. Les droits restent fermés.",
    colisage:
      "Une palette est préparée à partir de quatre cartons pleins au lieu de six. Les étapes calculent d’abord le reste puis le nombre de cartons complets.",
    relais:
      "Les deux agents déterminent le délai de rappel. La règle passe de six heures de retard à un rappel dès l’échéance.",

    tri: "Le seuil de classement du message passe de 60 à 80. Les deux catégories sont apprises avant le chronométrage. Le calcul des scores fait partie du test.",
    location:
      "Le prêt inclus dans le contrat passe de sept à cinq jours. Les jours écoulés sont calculés pour chaque paire de dates.",
    entretien:
      "Le délai de contrôle après une révision passe de 90 à 60 jours. Le jour de la limite compte.",
    achats:
      "Le seuil d’examen des achats passe de 5 000 à 2 500 euros. Aucune autorisation n’est donnée au programme.",

    echeance:
      "La clôture passe du 31 janvier au 31 mars 2027. Les contrats déjà renouvelés restent écartés.",
    export:
      "La relecture des exports masqués passe de 200 à 100 lignes. Aucun droit n’est accordé pendant la mesure.",
    qualite:
      "Le taux de défauts qui déclenche une inspection passe de 3 à 2 %. Les deux produits sont comparés sans arrondi.",
    site: "Deux seuils de priorité, les mêmes accusés automatiques et des attentes de 0 à 239 minutes.",
    varie:
      "Même règle avec quatre types de réponses et des attentes de 0 à 719 minutes.",
    reserve:
      "La réserve minimale après une commande passe de deux à cinq unités. Un stock insuffisant exige une vérification.",
    diffusion:
      "Le contrôle passe de deux fichiers à un seul pour les messages externes. Aucune capacité n’est accordée.",
    rendement:
      "Le seuil de renfort passe de dix à douze pièces par heure. Les quotients non entiers et les durées nulles sont à vérifier.",
  };
  return `<section class="chronos" id="comparatif"><div class="chrono-texte"><p class="eyebrow">Témoins historiques · 10 000 dossiers</p><h2>Changez de scénario.</h2><p>Chaque solution traite le même CSV. SiAlors peut utiliser quatre tâches. Les programmes historiques Go, JavaScript et Python traitent les dossiers en série. Le graphique montre la médiane de 100 passages. Une barre plus courte indique un temps plus faible.</p><label for="banc">Situation à mesurer</label><select id="banc">${comparables.map((c) => `<option value="${c.id}">${e(c.nom)}</option>`).join("")}</select></div>
<div class="graphes" aria-live="polite">${comparables
    .map((c, i) => {
      const m = c.medianes,
        haut = Math.max(...Object.values(m));
      return `<figure data-graph="${c.id}" ${i ? "hidden" : ""}><figcaption>${e(c.nom)}<small>Millisecondes</small></figcaption>
 ${["SiAlors", "Go", "JavaScript", "Python"].map((n) => `<div class="barre ${n === "SiAlors" ? "signature" : ""}"><b>${n}</b><svg viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true"><rect width="300" height="12" rx="4" fill="currentColor" opacity=".09"/><rect class="longueur" width="${((300 * m[n]) / haut).toFixed(3)}" height="12" rx="4" fill="currentColor"/></svg><span>${temps(m[n])} ms</span></div>`).join("")}
 <p>${aide[c.id]}</p><strong>${c.changements.toLocaleString("fr-FR")} décisions différentes</strong></figure>`;
    })
    .join("")}</div></section>`;
}
export function reperes() {
  return `<aside class="boussole"><span class="eyebrow">Pour continuer</span>${[
    ["/formation", "Apprendre en pratiquant"],
    ["/guide", "Retrouver une syntaxe"],
    ["/technique", "Intégrer le moteur"],
    ["/changelog", "Suivre les versions"],
  ]
    .map(([url, label]) => action(url, label, "textlink"))
    .join("")}</aside>`;
}
