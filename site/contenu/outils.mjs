export const e = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const arrow = (cl = "") =>
  `<svg class="arrow ${cl}" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>`;
export const action = (url, name, style = "button dark") =>
  `<a class="${style}" href="${url}">${name} ${arrow(url.startsWith("#") ? "down" : "ne")}</a>`;
export const intro = (sur, titre, texte, cta = "") =>
  `<div class="intro"><p class="eyebrow">${sur}</p><h1>${titre}</h1><p class="description">${texte}</p>${cta ? '<div class="actions">' + cta + "</div>" : ""}</div>`;
export const question = (titre, texte) =>
  `<details><summary>${titre}</summary><div class="answer">${texte}</div></details>`;
export const ref = (url, nom) =>
  `<a href="${url}" class="ref" target="_blank" rel="noopener">${nom} ↗</a>`;
export const alternatives = [
  ["Go", "Votre service a besoin d’un protocole sur mesure, de nombreuses bibliothèques ou de boucles rapides sur chaque élément.", "Les règles de prix et d’accord changent souvent. Une équipe peut relire les conditions en français, tester le cas limite et comparer deux versions sur le même historique."],
  ["JavaScript", "Vous concevez une interface graphique sur mesure dans le navigateur.", "Pour une application interne avec quelques formulaires, déclarez les champs et les actions en SiAlors. Le service vérifie le prix, les droits et le stock au même endroit."],
  [
    "Un tableur",
    "Une seule personne suit une liste et peut vérifier sa formule cellule par cellule.",
    "Plusieurs équipes copient la même formule dans leurs fichiers. Avec SiAlors, elles peuvent partager une règle et ses exemples, puis comparer les résultats sur un export.",
  ],
  [
    "Une automatisation existante",
    "Votre outil sait déjà classer un dossier et envoyer une notification. Il couvre toutes vos exceptions.",
    "La décision se répète dans plusieurs outils. Un programme distinct permet de vérifier les mêmes cas avant de modifier chaque automatisation. L’API locale et le relais HTTP permettent de la raccorder à une application.",
  ],
  [
    "Un programme Python",
    "Le traitement demande des calculs complexes, des bibliothèques spécialisées ou un accès direct à plusieurs services.",
    "Le désaccord porte sur un seuil ou une exception. Une règle courte et ses tests en français permettent à la personne qui l’a demandée de vérifier le comportement avec le développeur.",
  ],
  [
    "Une instruction donnée à une IA",
    "Vous avez besoin de résumer un texte, de le reformuler ou de préparer un brouillon.",
    "Vous devez expliquer pourquoi un envoi requiert une relecture. Une règle fixe appliquée aux mêmes faits rend la même décision. La qualité des faits fournis par l’IA reste à vérifier.",
  ],
];
export const comparer = `<div class="alternatives"><div class="thead"><span>Solution</span><span>Quand elle suffit</span><span>Quand SiAlors peut aider</span></div>${alternatives.map(([t, b, c]) => `<div><h3>${t}</h3><p><strong>Quand elle suffit</strong>${b}</p><p><strong>Apport de SiAlors</strong>${c}</p></div>`).join("")}</div>`;
export function grandS() {
  let traits = "";
  for (let i = 0; i < 14; i++) {
    const d = -52 + 8 * i;
    traits += `<path pathLength="1" d="M-70 ${460 + d}H180a${94 + d} ${94 + d} 0 0 0 0 ${-188 - 2 * d}H116a${94 - d} ${94 - d} 0 0 1 0 ${-188 + 2 * d}H220"/>`;
  }
  return `<svg viewBox="-70 0 478 536" class="brand-art" aria-hidden="true" fill="none"><g stroke="currentColor" stroke-width="4.1">${traits}</g><path pathLength="1" d="M116 272H158Q197 272 226 243L300 169" stroke="var(--orange)" stroke-width="108"/><circle cx="345" cy="80" r="58" fill="var(--orange)"/></svg>`;
}
