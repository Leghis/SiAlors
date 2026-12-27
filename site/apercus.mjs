// Remettre les mêmes captures au relecteur, y compris hors connexion. Ce
// document ne fait jamais partie des fichiers servis par le site de SiAlors.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { local } from "./serveur.mjs";
import { ouvrir } from "./tests/ouvrir.mjs";
import { icone } from "./contenu/cadre.mjs";
import { version, historique } from "./contenu/edition.mjs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const tailles = [
  ["ordinateur", "Ordinateur", 1440, 972],
  ["tablette", "Tablette", 820, 1100],
  ["mobile", "Mobile", 390, 844],
  ["compact", "Petit mobile", 320, 720],
  ["large", "Grand écran", 1920, 1080],
];
const vues = {
  accueil: ["Accueil", "Définition du langage et premier exemple."],
  conduite: ["Conduite", "Sur la piste fictive, la voiture blanche laisse sa voisine passer."],
  travaux: ["Travaux", "Le ruban vert suit les positions calculées avant le retour à droite."],
  vert: ["Départ au vert", "Sans arrêt au feu, la voiture aborde le chantier plus tôt."],
  exemple: [
    "Programmer une rosace",
    "La ligne 4 relie 160 points du cercle. Remplacer le facteur 5 par 3 change le tracé.",
  ],
  galerie: [
    "Galerie",
    "Les 25 exemples modifiables, classés par domaine et niveau.",
  ],
  ile: [
    "Paysage",
    "Le programme calcule 361 hauteurs. Les terres visibles dépendent du niveau de la mer.",
  ],
  arbre: [
    "Géométrie",
    "Huit niveaux forment 255 branches, que l’on peut lire une à une par niveau.",
  ],
  reseau: [
    "Réseau",
    "Le navigateur vérifie les permissions du service HTTP sans l’exposer.",
  ],
  formation: ["Formation", "Le premier programme affiche Bonjour."],
  calcul: ["Compilation", "L’étape 54 permet d’exporter la source SiAlors et le C du calcul testé."],
  resultat: ["Exercice réussi", "Le programme modifié affiche Bonjour Léa."],
  comparer: ["Comparer", "La même condition en SiAlors et en Python."],
  mesures: ["Performances", "Mesures sur des fichiers de 10 000 valeurs."],
  destinations: [
    "Destinations",
    "Cinq des huit destinations ne reçoivent aucun colis. Leur total doit rester visible.",
  ],
  tarif: [
    "Tarif JSON",
    "Un tarif de 290 centimes et une pesée à vérifier. La réponse conserve les unités.",
  ],
  avis: [
    "Reçu à 100 €",
    "La ligne 6 resterait sur le reçu. La nouvelle règle conduirait à la vérification en ligne 5.",
  ],
  ecarts: [
    "Dossiers inchangés",
    "Une seule action changerait sur les cinq retours de la boutique.",
  ],
  support: [
    "File de support",
    "Les tickets 43 et 44 deviendraient prioritaires si le délai tombait à deux heures.",
  ],
  vigilance: [
    "Prévision",
    "Le pic de 200 demandes laisse le planning en attente d’une vérification.",
  ],
  visa: [
    "Visa",
    "L’accord des deux classements reste soumis au visa et aux droits en vigueur.",
  ],
  retrait: [
    "Droit retiré",
    "La reprise s’arrête avant l’outil quand le relecteur perd son droit.",
  ],
  erreurs: [
    "Limites de l’IA",
    "Les ruptures sans alerte et celles qui nécessitent une relecture sont mesurées séparément.",
  ],
  coupure: [
    "Coupure",
    "Le service est interrompu. L’opérateur doit vérifier quel état a été validé.",
  ],
  historique: [
    "Retour arrière",
    "Trois lignes restent lisibles. L’échéance du premier dossier est conservée séparément.",
  ],
  periode: [
    "Filtrer par période",
    "Un millionième sépare P2 et P5. La ligne 7 vérifie le montant.",
  ],
  completion: [
    "Autocomplétion",
    "Après temps. les fonctions disponibles apparaissent avec leurs signatures.",
  ],
  donnees: [
    "Performances SQL",
    "L’index et la pagination par date puis par code sur 48 000 lignes.",
  ],
  panne: [
    "Coupure sur Atlas",
    "La réponse est perdue. Le registre conserve un seul dépôt.",
  ],
  orion: [
    "Reprise sur Orion",
    "Le destinataire reconnaît le doublon. Une réponse tardive d’Atlas ne modifie plus la livraison.",
  ],
  reservation: [
    "Vérifier la réservation",
    "La règle écarte la réponse de l’ancien hôte et montre la ligne exécutée.",
  ],
  incertitude: [
    "Livraison incertaine",
    "Sans reconnaissance des doublons, Orion attend la vérification du registre distant.",
  ],
  journal: ["Journal des versions", version + " · " + historique[0].titre],
  module: [
    "Erreur de type",
    "Le module exprime un prix en grammes. La ligne 14 doit employer Centimes.",
  ],
};
const images = {};
const suffixe = process.argv.includes("--versionner") ? "-" + version : "";
const dossier = "../bin/apercus" + suffixe;
mkdirSync(dossier, { recursive: true });
if (process.argv.includes("--assembler")) {
  for (const [taille] of tailles)
    for (const theme of ["clair", "sombre"])
      for (const vue of Object.keys(vues)) {
        const nom = [vue, taille, theme].join("-");
        const png = readFileSync(dossier + "/" + nom + ".png");
        if (!png.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))
          throw Error("Fichier PNG attendu · " + nom);
        images[nom] = "data:image/png;base64," + png.toString("base64");
      }
} else await capturer();

async function capturer() {
  const s = process.env.PUBLIC_URL ? null : await local(0);
  const url = process.env.PUBLIC_URL || "http://127.0.0.1:" + s.address().port;
  const navigateur = await chromium.launch({ channel: "chrome" });
  try {
    for (const [taille, , width, height] of tailles)
      for (const theme of ["clair", "sombre"]) {
        const p = await navigateur.newPage({
          viewport: { width, height },
          hasTouch: width <= 820,
          isMobile: width <= 450,
          reducedMotion: "reduce",
        });
        await p.addInitScript(
          (t) => localStorage.setItem("sialors.theme", t),
          theme,
        );
        const capture = async (vue, options = {}) => {
          const nom = [vue, taille, theme].join("-");
          await p.evaluate(
            () =>
              new Promise((ok) =>
                requestAnimationFrame(() => requestAnimationFrame(ok)),
              ),
          );
          if (
            await p.evaluate(
              () => document.documentElement.scrollWidth > innerWidth + 1,
            )
          )
            throw Error(nom);
          const png = await p.screenshot({
            ...options,
            path: dossier + "/" + nom + ".png",
            animations: "disabled",
            caret: "hide",
          });
          images[nom] = "data:image/png;base64," + png.toString("base64");
        };
        await ouvrir(p, url + "/");
        await capture("accueil");
        await p.click('a[href="#comprendre"]');
        await p.click("#direct-executer");
        await p.waitForSelector("#comprendre[data-etat=execute]");
        await p.click("#direct-grand");
        await p.waitForSelector("#agrandi-sa[open]");
        await p.click('[data-moment="1"]');
        await capture("conduite");
        await p.click('[data-moment="3"]');
        await capture("travaux");
        await p.keyboard.press("Escape");
        await p.waitForSelector("#direct-graphe svg");
        await p.click("#direct-variante");
        await p.waitForSelector("#comprendre[data-etat=execute]");
        await p.click("#direct-grand");
        await p.waitForSelector("#agrandi-sa[open]");
        await p.click('[data-moment="1"]');
        await capture("vert");
        await p.keyboard.press("Escape");
        await p.waitForSelector("#direct-graphe svg");
        await p.click('[data-essai="rosace"]');
        await p.click("#direct-variante");
        await p.waitForSelector("#comprendre[data-etat=execute]");
        await p.evaluate(() =>
          document
            .getElementById("comprendre")
            .scrollIntoView({ block: "center" }),
        );
        await capture("exemple");
        await p.click("#voir-galerie");
        await p.waitForSelector("#galerie-sa[open] [data-programme]");
        await capture("galerie");
        await p.locator('[data-programme="relief"]').click();
        await p.click("#direct-executer");
        await p.waitForSelector("#comprendre[data-etat=execute]");
        await p
          .locator("#direct-graphe")
          .evaluate((el) => el.scrollIntoView({ block: "center" }));
        await capture("ile");
        await ouvrir(p, url + "/?programme=canopee#comprendre");
        await p.waitForSelector("#direct-graphe svg");
        await p
          .locator("#direct-graphe")
          .evaluate((el) => el.scrollIntoView({ block: "center" }));
        await capture("arbre");
        await ouvrir(p, url + "/formation#etape-41");
        await p.locator("#lecture-base summary").press("Enter");
        await p
          .locator("#lecture-base")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await capture("reseau");
        await ouvrir(p, url + "/formation");
        await capture("formation");
        await p.click("#lancer-base");
        await p.waitForSelector(".retour-base[data-etat=essai]");
        await p.click("#modifier-message");
        await p.keyboard.insertText(" Léa");
        await p.click("#lancer-base");
        await p.waitForSelector(".retour-base[data-etat=ok]");
        await p.evaluate(() =>
          document.querySelector(".carnet").scrollIntoView({ block: "center" }),
        );
        await capture("resultat");
        await ouvrir(p,url+"/formation#etape-54");
        await p.click("#corrige-base");
        await p.click("#lancer-base");
        await p.waitForSelector(".retour-base[data-etat=solution]");
        await p.click("#export-base summary");
        await p.locator("#export-base").evaluate(el=>el.scrollIntoView({block:"center"}));
        await capture("calcul");
        await ouvrir(p, url + "/comparer");
        await capture("comparer");
        await p.click('a[href="#mesures"]');
        await capture("mesures");
        const centrer = (sel) =>
          p
            .locator(sel)
            .evaluate((el) => el.scrollIntoView({ block: "center" }));
        await p.selectOption("#scenario-mesure", "colis-absentes");
        await centrer(".essai-mesure");
        await capture("destinations");
        await ouvrir(p, url + "/formation?projet=types&etape=6");
        await p.waitForSelector("#export-json:visible");
        await centrer(".typ-colis");
        await capture("tarif");
        await p.click("#provoquer");
        await p.waitForSelector("#ligne-types:visible");
        await p.locator("#ligne-types").press("Enter");
        await centrer(".r2-ed");
        await capture("module");
        for (const metier of ["retours", "support"]) {
          await ouvrir(p, url + "/formation?projet=avis&metier=" + metier);
          await p.waitForSelector("#av-export:enabled");
          await p.locator("#av-simuler").press("Enter");
          await p.waitForSelector("#av-lignes .av-ecart");
          // Conserver les deux décisions et toutes les lignes du lot, même si le
          // téléphone empile les panneaux sur plusieurs hauteurs d’écran.
          const cadres = await p.evaluate(async () => {
            scrollTo({ top: 0, behavior: "instant" });
            await document.fonts.ready;
            await new Promise((ok) =>
              requestAnimationFrame(() => requestAnimationFrame(ok)),
            );
            const option = document
              .querySelector(".av-option")
              .getBoundingClientRect();
            const rapport = document
              .getElementById("av-rapport")
              .getBoundingClientRect();
            const haut = Math.floor(rapport.top) - 12;
            return {
              avis: {
                x: 0,
                y: 0,
                width: innerWidth,
                height: Math.ceil(option.bottom) + 12,
              },
              revue: {
                x: 0,
                y: haut,
                width: innerWidth,
                height: Math.ceil(rapport.bottom) + 22 - haut,
              },
            };
          });
          if (metier === "retours")
            await capture("avis", { fullPage: true, clip: cadres.avis });
          await capture(metier === "retours" ? "ecarts" : "support", {
            fullPage: true,
            clip: cadres.revue,
          });
        }
        await ouvrir(p, url + "/formation?projet=vigilance");
        await p.waitForSelector("#vg-export:enabled");
        await capture("vigilance", { fullPage: true });
        await p.click('[data-vg-mode="1"]');
        await p.waitForSelector('[data-vg-action="valider"]:enabled');
        await p.click('[data-vg-action="valider"]');
        await p.waitForSelector('[data-vg-action="retirer"]:enabled');
        await capture("visa", { fullPage: true });
        await p.click('[data-vg-action="retirer"]');
        await p.getByText("Droit retiré", { exact: true }).waitFor();
        await capture("retrait", { fullPage: true });
        await ouvrir(p, url + "/comparer?mesures=performances#vigilance");
        await p.waitForSelector("#vigilance:visible");
        await capture("erreurs");
        await ouvrir(p, url + "/formation?projet=echeances");
        await p.waitForSelector("#ech-choix button");
        for (let i = 0; i < 2; i++) await p.click("#ech-suite");
        await p
          .locator(".ech-simu")
          .evaluate((el) => el.scrollIntoView({ block: "center" }));
        await capture("coupure");
        for (let i = 0; i < 4; i++) await p.click("#ech-suite");
        await p
          .locator(".ech-action")
          .evaluate((el) => el.scrollIntoView({ block: "center" }));
        await capture("historique");
        await p
          .locator("#selection .ech-lecture")
          .evaluate((el) => el.scrollIntoView({ block: "center" }));
        await capture("periode");
        const ed = p.locator("#code-r2");
        await ed.fill(
          'utiliser temps\n\nprogramme calendrier\n  soit achat = valeur(temps.lireDate("2028-01-30"))\n  afficher temps',
        );
        await ed.evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
        await ed.pressSequentially(".");
        await p.waitForSelector(".sa-completion [aria-selected=true]");
        await ed.press("ArrowDown");
        await capture("completion");
        await ouvrir(p, url + "/comparer?mesures=performances#donnees");
        await p.waitForSelector("#donnees:visible");
        await capture("donnees");
        await ouvrir(p, url + "/formation?projet=relais");
        await p.waitForFunction(
          () => document.querySelector("#rl-decision")?.textContent === "Enregistrer",
        );
        const avancer = async (etats) => {
          for (const etat of etats) {
            await p.click("#rl-suivant");
            await p.waitForSelector(`#rl-plan[data-etat="${etat}"]`);
          }
        };
        // Conserver ensemble les compteurs, la ligne exécutée et les gestes
        // proposés, même lorsque le plan dépasse la hauteur d'un téléphone.
        const extrait = async (nom, cible = ".rl-parcours") => {
          const clip = await p.locator(cible).evaluate(async (bloc) => {
            await document.fonts.ready;
            const rect = bloc.getBoundingClientRect();
            const y = Math.max(0, Math.floor(rect.top + scrollY) - 8);
            return {
              x: 0,
              y,
              width: innerWidth,
              height: Math.ceil(rect.bottom + scrollY) + 8 - y,
            };
          });
          await capture(nom, { fullPage: true, clip });
        };
        await avancer(["depot", "coupe"]);
        await extrait("panne");
        await avancer(["retrouve", "expire", "confirme", "tardif"]);
        await extrait("orion");
        await p.click("#rl-rejouer");
        await p.waitForFunction(
          () => document.querySelector("#rl-decision")?.textContent === "Écarter la réponse",
        );
        await extrait("reservation", "#experience");
        await p.click("#rl-repartir");
        await p.locator('input[name="rl-dedup"][value="non"]').check();
        await avancer(["depot", "coupe", "retrouve", "expire", "doute"]);
        await extrait("incertitude");
        await ouvrir(p, url + "/formation?aide=changelog");
        await p.locator('[data-edition="' + version + '"]:visible').waitFor();
        await capture("journal", { fullPage: true });
        await p.close();
      }
  } finally {
    await navigateur.close();
    s?.close();
  }
}
const police = readFileSync("public/polices/dm-sans.woff2").toString("base64");
const logo = readFileSync("public/logo.svg", "utf8");
const html = `<!doctype html><html lang="fr"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>SiAlors ${version} · Aperçus hors ligne</title>
<style>
@font-face{font-family:DM;src:url(data:font/woff2;base64,${police});font-weight:100 1000}
*{box-sizing:border-box}
body{margin:0;background:#e4eae4;color:#10382f;font:500 16px/1.44 DM,sans-serif;height:100dvh;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(250px,1fr) auto}
body.nuit{background:#112f26}
header,footer,header>div,button,a,h1{display:flex;align-items:center}
header,footer{background:#faf9f3;justify-content:space-between;padding:12px 2.2vw;gap:8px 16px;flex-wrap:wrap}
header{border-bottom:1px solid #c3cec5}
h1{font-size:1rem;font-weight:550;gap:12px;margin:0}
h1 svg{width:115px;height:auto}
h1 span{border-left:1px solid #bbc7bd;padding:3px 0 3px 12px}
header>div{gap:8px;min-width:0;max-width:100%}
header>div button{flex:none}
header select{flex:1 1 auto;min-width:0;text-overflow:ellipsis}
button,a,select{border:1px solid #abbdb1;color:inherit;background:transparent;font:600 .94rem/1.1 DM,sans-serif;min-height:44px;padding:5px 13px;cursor:pointer;border-radius:99px;gap:7px;text-decoration:none}
button:hover,a:hover,select:hover{background:#d8ecde}
:focus-visible{outline:3px solid #ad3714;outline-offset:2px}
#precedent,#suivant{width:44px;justify-content:center;padding:0}
#palette{color:#faf9f3;background:#10382f}
main{overflow:auto;display:flex;padding:1.5vw;overscroll-behavior:contain}
#image{margin:auto;max-width:100%;max-height:100%;aspect-ratio:auto;object-fit:contain;box-shadow:0 8px 40px #0c322515;cursor:zoom-in;outline:1px solid #0c32251a;flex:none}
main.grand #image{max-width:none;max-height:none;cursor:zoom-out}
footer{border-top:1px solid #c3cec5;padding-block:8px;font-size:.94rem}
footer p{margin:0;margin-right:auto}
footer button,footer a{border:none;font-size:.92rem;padding-inline:6px}
@media(max-width:965px){header{justify-content:center}h1{width:100%;justify-content:center}footer p{width:100%;text-align:center}footer{justify-content:center}}
@media(max-width:620px){h1{display:none}header{padding:.5rem;gap:6px}header>div{gap:6px;width:100%}select,button,a{font-size:.85rem;min-height:42px;padding-inline:9px}footer{font-size:.83rem;gap:4px 12px;padding:6px 15px}footer button,footer a{font-size:.83rem}main{padding:.75rem}}
</style>
<header><h1>${logo}<span>Aperçus</span></h1>
<div><button id="precedent" aria-label="Vue précédente">${icone("retour")}</button>
<select aria-label="Écran" id="vue">${Object.entries(vues)
  .map(([id, [nom]], i) => `<option value="${id}">${i + 1}. ${nom}</option>`)
  .join("")}</select>
<button id="suivant" aria-label="Vue suivante">${icone("suivant")}</button></div>
<div><select id="taille" aria-label="Largeur de l’écran">${tailles.map(([id, label, w]) => `<option value="${id}">${label} · ${w} px</option>`).join("")}</select>
<button id="palette" aria-pressed="false">${icone("sombre", 17)} Sombre</button></div></header>
<main><img id="image" alt=""></main>
<footer><p role="status" id="description"></p><button id="zoom">Taille réelle</button><a id="fichier" download>${icone("bas", 17)} Enregistrer le PNG</a></footer>
<script>
const images=${JSON.stringify(images)},vues=${JSON.stringify(vues)}
const q=id=>document.getElementById(id)
const vue=q("vue"),taille=q("taille"),cadre=document.querySelector("main")
let nuit=false
function zoom(actif){
 cadre.classList.toggle("grand",actif)
 q("zoom").textContent=actif?"Ajuster à l’écran":"Taille réelle"
 cadre.scrollTo(0,0)
}
function afficher(){
  zoom(false)
  const id=[vue.value,taille.value,nuit?"sombre":"clair"].join("-")
  q("image").alt=vues[vue.value][1]
  q("fichier").href=q("image").src=images[id]
  q("fichier").download="SiAlors-"+id+".png"
  q("description").textContent=vues[vue.value][1]
  document.body.classList.toggle("nuit",nuit)
  q("palette").setAttribute("aria-pressed",String(nuit))
  q("palette").innerHTML=nuit?'${icone("clair", 17)} Clair':'${icone("sombre", 17)} Sombre'
}
function tourner(n){
 vue.selectedIndex=(vue.selectedIndex+n+vue.length)%vue.length
 afficher()
}
q("suivant").onclick=()=>tourner(1)
q("precedent").onclick=()=>tourner(-1)
q("zoom").onclick=q("image").onclick=()=>zoom(!cadre.classList.contains("grand"))
q("palette").onclick=()=>{nuit=!nuit;afficher()}
vue.onchange=taille.onchange=afficher
if(innerWidth<620)taille.value="mobile"
else if(innerWidth<960)taille.value="tablette"
afficher()
</script></html>`;
const sortie = "bin/Apercu-SiAlors" + suffixe + ".html";
writeFileSync("../" + sortie, html);
console.log(Object.keys(images).length, "captures réunies dans " + sortie);
