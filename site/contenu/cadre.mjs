import { version } from "./edition.mjs";
import { e, arrow } from "./outils.mjs";
export const base = "https://sialors.ayinamaerik.workers.dev";

const glyphes = {
  galerie: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  agrandir: '<path d="M3 10V3h7m4 0h7v7m0 4v7h-7m-4 0H3v-7"/>',
  lien: '<path d="M10 6l2-2a5.6 5.6 0 0 1 8 8l-2 2M6 10l-2 2a5.6 5.6 0 0 0 8 8l2-2M8 16l8-8"/>',
  chercher: '<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',
  clair:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  sombre: '<path d="M21 14A9.24 9.24 0 0 1 10 3a9.28 9.28 0 1 0 11 11Z"/>',
  lecture:
    '<path d="M6 4a.8.8 0 0 1 1.25-.66l12.3 8a.79.79 0 0 1 0 1.32l-12.3 8A.8.8 0 0 1 6 20Z" fill="currentColor" stroke="none"/>',
  fermer: '<path d="m6 6 12 12M6 18 18 6"/>',
  liste: '<path d="M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13"/>',
  retour: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  suivant: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  bas: '<path d="M12 3v18m-7-7 7 7 7-7"/>',
  code: '<path d="m7 6-5 6 5 6m10 0 5-6-5-6M14 3l-4 18"/>',
  livre:
    '<path d="M12 6C9 4 5 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-3-1-7-1-10 1Zm0 0v14"/>',
  reset: '<path d="M4 11a8 8 0 1 1 1 5M4 4v7h7"/>',
  coche: '<path d="m4 12 5 5L20 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  fichier: '<path d="M14 3H5v18h14V8Zm0 0v5h5M9 13h6m-6 4h6"/>',
  indice: '<path d="M9 17h6c0-4 3-3 3-9a6 6 0 0 0-12 0c0 6 3 5 3 9Zm1 4h4"/>',
};
export function icone(nom, taille = 20) {
  if (!glyphes[nom]) throw Error(nom);
  return `<svg class="picto" width="${taille}" height="${taille}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${glyphes[nom]}</svg>`;
}
const marque = `<a class="signature" href="/" aria-label="SiAlors, accueil"><img src="/logo.svg" width="142" height="30" alt="SiAlors"><img src="/logo-inverse.svg" width="142" height="30" alt="SiAlors"></a>`;
const onglets = [
  ["/", "Accueil"],
  ["/formation", "Formation"],
  ["/comparer", "Comparer"],
];
function header(path) {
  return `<a class="saut" href="#contenu">Aller au contenu</a>
<header class="entete"><div class="large grille-nav">${marque}
<nav id="navigation" aria-label="Navigation principale">${onglets.map(([url, nom]) => `<a href="${url}" ${path === url ? 'aria-current="page"' : ""}>${nom}</a>`).join("")}</nav>
<div class="acces"><button class="rond" type="button" aria-label="Rechercher dans SiAlors" title="Rechercher" data-index="tout">${icone("chercher", 21)}</button>
${["clair", "sombre"].map((t) => `<button type="button" class="rond" data-palette="${t}" aria-label="Activer le thème ${t}" title="Thème ${t}">${icone(t, 21)}</button>`).join("")}
<a class="bouton essai-rapide" href="/formation?projet=programmes" aria-label="Essayer SiAlors">${icone("lecture", 18)}<span>Essayer<span> SiAlors</span></span></a></div></div></header>`;
}
const pied = `<footer class="pied"><div class="large">
<div class="bas-marque">${marque}<a href="/formation?aide=changelog">Version d’essai ${version}</a></div>
<div class="complements"><a href="/formation?exemple=liste">Exemples</a><button data-index="aide">Référence</button><a href="/formation?aide=installer">Installation</a><a href="/llms.txt">Pour les IA</a><a href="https://github.com/Leghis/SiAlors" rel="noopener">GitHub</a><a class="rond" aria-label="Retour en haut" href="#haut">${arrow("up")}</a></div>
</div></footer>`;

const recherche = `<dialog id="index-site" aria-labelledby="titre-index">
<div class="sommet-index"><h2 id="titre-index">Rechercher</h2><button type="button" class="rond" aria-label="Fermer la recherche" data-fermer>${icone("fermer")}</button></div>
<label class="chercher">${icone("chercher")}<input type="search" id="requete" autocomplete="off" placeholder="Une notion, un exemple…" aria-label="Termes de recherche"></label>
<div id="groupes-index" role="group" aria-label="Filtrer les résultats"></div>
<p id="taille-index" role="status"></p>
<div id="reponses-index"></div></dialog>`;

export function cadre(name, title, body, description) {
  const path = name === "index" ? "/" : "/" + name;
  return `<!doctype html><html lang="fr" id="haut" data-theme="clair"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)}</title>
 <meta name="description" content="${e(description)}"><meta name="theme-color" content="#faf9f3"><script src="/theme.js"></script>
 <meta property="og:type" content="website"><meta property="og:locale" content="fr_FR"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:image" content="${base}/partage.png">
 <meta property="og:site_name" content="SiAlors"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="SiAlors · Du code en français. Voir ce qu’une règle change."><meta name="twitter:card" content="summary_large_image">
 ${name !== "404" ? `<link rel="canonical" href="${base}${path}"><link rel="help" type="text/plain" href="/llms.txt"><link rel="describedby" type="application/json" href="/llms.json"><link rel="help" type="text/plain" href="/langage.txt">` : '<meta name="robots" content="noindex">'}
 <link rel="icon" href="/signe.svg" type="image/svg+xml"><link rel="preload" href="/polices/dm-sans.woff2" as="font" type="font/woff2" crossorigin>
 <link rel="stylesheet" href="/site.css">${name === "formation" || name === "comparer" ? '<link rel="stylesheet" href="/lecture.css">' : ""}
 <script type="module" src="/navigation.mjs"></script></head>
 <body data-page="${name}">${header(path)}<main id="contenu" tabindex="-1">
 <noscript><p class="large sans-script">Pour modifier les exemples et les exécuter ici, activez JavaScript. Vous pouvez aussi <a href="/langage.txt">lire la référence du langage</a> ou <a href="/exemples/bonjour.sialors">ouvrir le premier programme</a>.</p></noscript>
 ${body}</main>${pied}${recherche}</body></html>`;
}
