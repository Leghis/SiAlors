// L’atelier hors ligne réutilise l’éditeur, les exemples et la machine du site.
import { readFileSync, writeFileSync } from "node:fs";
import { lexique } from "./vocabulaire.mjs";
import { editeurLocal } from "./contenu/local.mjs";
import { panorama } from "./contenu/panorama.mjs";
import {pageEssai,supportEssai} from "./contenu/essai.mjs";
const kit=process.argv[3]==="--essai";
const libre = process.argv[3] === "--editeur";
import { gzipSync } from "node:zlib";
import { essai, garantie, retour } from "./contenu/retours.mjs";
import { coursTypes, atelierTypes } from "./contenu/types.mjs";
import { pageAvis, situationsAvis } from "./contenu/avis.mjs";
import { pageEcheances, sourcesEcheances } from "./contenu/echeances.mjs";
import { pageVigilance, sourcesVigilance } from "./contenu/vigilance.mjs";
import { pageRelais,sourcesRelais } from "./contenu/relais.mjs";
const relais=process.argv[3]==="--relais";
const echeances = process.argv[3] === "--echeances";
const vigilance = process.argv[3] === "--vigilance";
const avis = process.argv[3] === "--avis";
const types = process.argv[3] === "--types";
import { version } from "./contenu/edition.mjs";
const texte = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const base64 = (p) =>
  readFileSync(new URL(p, import.meta.url)).toString("base64");
const font = (nom, fichier) =>
  `@font-face{font-family:${nom};src:url(data:font/woff2;base64,${base64("public/polices/" + fichier + ".woff2")});font-weight:100 1000}/* ${texte("public/polices/" + fichier + ".txt").replaceAll("*/", "* /")} */`;
// Sous WebKit sans réseau, Blob.stream() peut tenter une lecture via blob:null.
// Fournir directement les octets de la machine au décompresseur.
const worker =
  texte("compilation/wasm_exec.js") +
  "\n" +
  `
const go=new Go()
const data=Uint8Array.from(atob("${gzipSync(readFileSync(new URL("compilation/sialors.wasm", import.meta.url)), { level: 9 }).toString("base64")}"),c=>c.charCodeAt(0))
const pret=(async()=>{
 const brut=await new Response(new Response(data).body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
 const wasm=await WebAssembly.instantiate(brut,go.importObject)
 go.run(wasm.instance).catch(()=>self.close())
})()
self.onmessage=async({data})=>{
 try{await pret;self.postMessage({id:data.id,resultat:JSON.parse(typeof data.source==='string'?self.sialors(data.source,data.csv,data.base||'',''):data.vigilance?self.sialorsVigilance(JSON.stringify(data.vigilance)):data.avis?self.sialorsAvis(JSON.stringify(data.avis)):data.natif===true?self.sialorsProgramme(data.programme,data.modules??{},false,"emettre-c"):data.modules!==undefined||data.verifier===true?self.sialorsProgramme(data.programme,data.modules??{},data.verifier===true):typeof data.regle==="string"?self.sialorsProgramme(data.programme,data.regle):self.sialorsProgramme(data.programme))})}
 catch{self.postMessage({id:data.id,resultat:{erreur:"Chargement local impossible."}})}
}`;
const pilote = texte(kit ? "src/essai.mjs" : libre ? "src/local.mjs" : relais ? "src/relais.mjs" : echeances ? "src/echeances.mjs" : vigilance ? "src/vigilance.mjs" : avis ? "src/avis.mjs" : types ? "src/types.mjs" : "src/retours.mjs")
  .replace(/^import .*$/gm, "")
  .replace('new Worker("/calcul.mjs")', "new Worker(adresse)");
if (!pilote.includes("new Worker(adresse)"))
  throw Error("Worker autonome absent");
const code = `const versionEssai=${JSON.stringify(version)},supportEssai=${JSON.stringify(kit?supportEssai:{})}
const sourcesRelais=${JSON.stringify(relais ? sourcesRelais : {})}
const sourcesEcheances=${JSON.stringify(echeances ? sourcesEcheances : {})}
const sourcesVigilance=${JSON.stringify(vigilance ? sourcesVigilance : {})}
const situationsAvis=${JSON.stringify(avis ? situationsAvis : {})}
const coursTypes=${JSON.stringify(coursTypes)}
const essai=${JSON.stringify(essai)},garantie=${JSON.stringify(garantie)}
const adresse=URL.createObjectURL(new Blob([${JSON.stringify(worker)}],{type:"text/javascript"}))
window.addEventListener("unload",()=>URL.revokeObjectURL(adresse))
${texte("src/coloration.mjs").replace(/^export /gm, "")}
${lexique}
${["suggestions","completion"].map(nom=>texte("src/"+nom+".mjs").replace(/^import .*$/gm, "").replace(/^export /gm,"")).join("\n")}
${texte("src/edition-code.mjs")
  .replace(/^import .*$/gm, "")
  .replace(/^export /gm, "")}
${libre?`const modelesLocaux=${JSON.stringify(panorama)};
const departLocal=${JSON.stringify(texte("../projets/programmes/demarrage/principal.sialors").trimEnd())};
const dessinerLocal=(()=>{
${[texte("src/conduite.mjs"), texte("src/dessins.mjs")].map(s=>s.replace(/^import .*$/gm, "").replace(/^export /gm,"")).join("\n")}
return illustrer;
})();`:""}
${pilote}`;
const css = texte("src/lecture.css");
const couleurs = css.slice(
  css.indexOf("body .sa-mot"),
  css.indexOf("}", css.indexOf("body .sa-note")) + 1,
);
const html = `<!doctype html><html lang="fr" data-theme="clair"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob:; font-src data:; img-src data:; base-uri 'none'; form-action 'none'">
<title>${kit?"Essai personnel":libre?"Éditeur local":relais?"Un relevé, deux hôtes":echeances ? "Après la coupure" : vigilance ? "Prévoir les retours et superviser un agent" : avis ? "Expliquer un changement de règle" : types ? "Du colis au tarif" : "Un centime de plus"} · SiAlors ${version}</title>
<style>
${font("DM", "dm-sans")}${font("Plex", "plex-mono")}
*{box-sizing:border-box}
:root{--paper:#f8f6ed;--ink:#10382f;--rust:#a73313;--mute:#47645b;--line:#bccabf;--pale:#def0e5;--mono:Plex,monospace}
:root[data-theme=sombre]{--paper:#061913;--ink:#f5f3e8;--rust:#ff9873;--mute:#b1c8bc;--line:#45685b;--pale:#12362d;color-scheme:dark}
body{margin:0;background:var(--paper);color:var(--ink);font:400 1.1rem/1.5 DM,Arial,sans-serif;letter-spacing:-.018em}
@media(prefers-reduced-motion:no-preference){body{transition:color .24s,background-color .24s}}
.wrap{width:min(89%,1220px);margin:auto}header{display:flex;align-items:center;flex-wrap:wrap;gap:1rem;justify-content:space-between;padding:1.25rem 0;border-bottom:1px solid var(--line)}header strong{font-weight:600;font-size:1.45rem;letter-spacing:-.06em}header em{font: .78rem var(--mono);margin-right:auto}
header button{font: 500 1rem DM;color:var(--ink);background:var(--pale);border:1px solid var(--line);border-radius:30px;padding:.65rem 1rem;cursor:pointer}
button:focus-visible,summary:focus-visible{outline:3px solid var(--rust);outline-offset:4px}
h2{font-size:2.2rem;letter-spacing:-.05em}summary{cursor:pointer}button[hidden]{display:none}
@media(max-width:640px){header em{display:none}.wrap{width:92%}}
${couleurs}
${texte("src/retours.css")}
${texte("src/completion.css")}
${libre ? texte("src/local.css") : ""}
${types ? texte("src/types.css") : ""}
${avis ? texte("src/avis.css") : ""}
${vigilance ? texte("src/vigilance.css") : ""}
${echeances ? texte("src/echeances.css") : ""}
${relais ? texte("src/relais.css") : ""}
${kit ? texte("src/essai.css") : ""}
</style></head>
<body><header class="wrap"><strong>SiAlors<span style="color:#ff5b2b">.</span></strong><em>Aperçu hors ligne · ${version}</em><button type="button" id="theme">Thème sombre</button></header>
<main>${kit ? pageEssai : libre ? editeurLocal : relais ? pageRelais : echeances ? pageEcheances : vigilance ? pageVigilance : avis ? pageAvis : types ? atelierTypes : retour}</main>
<script>document.getElementById("theme").onclick=function(){const sombre=document.documentElement.dataset.theme==="clair";document.documentElement.dataset.theme=sombre?"sombre":"clair";this.textContent=sombre?"Thème clair":"Thème sombre"}</script>
<script type="module">${code.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
writeFileSync(process.argv[2] || "../bin/atelier.html", html);
