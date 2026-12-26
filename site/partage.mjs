// Rendu ponctuel de la couverture du site au format destiné aux liens partagés.
// Le site utilise le PNG fourni. Chrome n’est pas nécessaire à sa construction.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { grandS } from "./contenu/outils.mjs";

const lire = (fichier) =>
  readFileSync(new URL("public/" + fichier, import.meta.url));
const police = (fichier) =>
  "url(data:font/woff2;base64," +
  lire("polices/" + fichier + ".woff2").toString("base64") +
  ")";
const navigateur = await chromium.launch({ channel: "chrome" });
try {
  const p = await navigateur.newPage({
    viewport: { width: 1200, height: 630 },
    reducedMotion: "reduce",
  });
  await p.setContent(`<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><style>
 @font-face{font-family:DM;src:${police("dm-sans")};font-weight:100 1000}
 @font-face{font-family:News;src:${police("newsreader")};font-style:italic;font-weight:200 800}
 body{--orange:#ff5b2b;color:#10382f;background:#faf9f3;margin:0;display:grid;grid-template-columns:1.25fr 1fr;align-items:center;height:630px;padding:0 76px;font-family:DM}
 header svg{display:block;width:196px;height:auto}
 h1{font-size:118px;line-height:.97;letter-spacing:-.077em;font-weight:665;margin:52px 0 44px -6px}
 em{font:italic 510 1.07em/.93 News;letter-spacing:-.05em}
 span{color:var(--orange)}
 p{margin:0;font-size:30px;letter-spacing:-.035em;font-weight:510}
 aside{height:469px;position:relative;display:flex;justify-content:center;background:radial-gradient(#10382f3b .9px,transparent 1.1px) 0 0/18px 18px}
 aside:before,aside:after{content:"+";position:absolute;font-size:25px;line-height:1}
 aside:before{left:-4px;top:-7px}aside:after{right:-4px;bottom:-7px}
 .brand-art{width:94%;height:100%}
 </style><header>${lire("logo.svg")}<h1>Du code<br><em>en français</em><span>.</span></h1><p>Voir ce qu’une règle change.</p></header>
 <aside>${grandS()}</aside></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: process.argv[2] || "public/partage.png" });
} finally {
  await navigateur.close();
}
