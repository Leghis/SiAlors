import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { ouvrir } from "./ouvrir.mjs";
const srv = process.env.PUBLIC_URL ? null : await local(0),
  url = process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port;
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
p.setDefaultTimeout(10000);
const qRoutes = process.argv.slice(2);
let nb = 0,
  alertes = 0;
p.on("pageerror", (erreur) => {
  console.error(p.url(), erreur.message);
  alertes++;
});
// Encadrer les ruptures de grille. Tester aussi la taille des caractères
// séparément de celle de la fenêtre et la rencontre du texte avec le S.
try {
  for (const route of qRoutes.length
    ? qRoutes
    : [
        "/",
        "/?programme=relief#comprendre",
        "/?programme=robot#comprendre",
        "/formation",
        "/formation#etape-41",
        "/formation#projets",
        "/formation#lecon-1",
        "/formation#integration",
        "/comparer?langage=typescript",
        "/formation?projet=programmes",
        "/formation?exemple=support",
        "/formation?projet=atelier",
        "/formation?aide=guide",
        "/formation?aide=changelog",
        "/formation?aide=changelog#feuille",
        "/comparer?mesures=performances#mesures-v2",
        "/formation?projet=types",
        "/formation?projet=types&etape=6",
        "/comparer?mesure=colis-absentes#mesures",
        "/formation?projet=retours",
        "/formation?projet=echeances",
        "/formation#etape-45",
        "/?programme=conduite#comprendre",
        "/?programme=sonar#comprendre",
        "/formation#etape-46",
        "/formation#etape-54",
        "/formation#lecon-21",
        "/formation?aide=technique#calcul-natif",
        "/comparer?mesure=distribution-piste#mesures",
        "/comparer?mesures=performances#autonomie",
        "/formation?projet=relais",
        "/formation?aide=technique#service-partage",
        "/comparer?mesure=relais-transmission#mesures",
        "/comparer?mesures=performances#relais",
        "/comparer?mesures=performances#donnees",
        "/formation?aide=guide#dates-guide",
        "/formation?projet=vigilance",
        "/formation?projet=vigilance&activite=reclamation",
        "/comparer?mesures=performances#vigilance",
        "/formation?projet=avis",
        "/formation?projet=avis&metier=support",
        "/comparer?mesure=avis-retours-rapport#mesures",
        "/comparer?mesures=performances#avis-v2",
        "/formation?projet=agents",
        "/formation?projet=priorite",
      ]) {
    await ouvrir(p, url + route);
    if(route.includes("?projet=echeances"))await p.waitForSelector("#ech-choix button")
    if(route.includes("projet=relais")) await p.waitForFunction(()=>document.querySelector("#rl-decision")?.textContent==="Enregistrer")
    if(route.includes("?projet=vigilance")) {
      await p.waitForSelector("#vg-export:enabled");
      if(route.includes("activite=reclamation")) {
        await p.locator('[data-vg-action="valider"]').press("Enter");
        await p.waitForSelector('[data-vg-action="retirer"]:enabled');
        await p.locator("#vg-justification summary").press("Enter");
      }
    }
    if (route.includes("?projet=avis")) {
      await p.waitForSelector("#av-export:enabled");
      if (route.includes("metier=support")) {
        await p.selectOption("#av-variante", "libre");
        await p.waitForSelector("#av-export:enabled");
        await p.locator("#av-simuler").press("Enter");
        await p.waitForSelector(".r2-lignes .r2-active");
        await p.locator(".av-preuve summary").press("Enter");
      }
    }
    await p.evaluate(() => (document.documentElement.style.fontSize = "100%"));
    for (const niveau of [100, 125, 200])
      for (const w of niveau === 100
        ? [
            320, 340, 348, 350, 374, 375, 376, 380, 390, 393, 412, 428, 480,
            535, 568, 600, 667, 720, 750, 751, 752, 753, 768, 800, 820, 834,
            854, 875, 900, 920, 927, 928, 929, 953, 980, 1000, 1024, 1080, 1152,
            1280, 1366, 1440, 1536, 1920, 2560,
          ]
        : [320, 390, 768, 1024, 1440]) {
        await p.setViewportSize({ width: w, height: 900 });
        const erreurs = await p.evaluate(async (pct) => {
          document.documentElement.style.fontSize = pct + "%";
          await new Promise((ok) =>
            requestAnimationFrame(() => requestAnimationFrame(ok)),
          );
          let erreurs = [];
          const art = document.querySelector(".monogram");
          if (art) {
            const { left, top, right, bottom } = art.getBoundingClientRect();
            for (const el of [
              ...document.querySelectorAll(
                ".pitch .notation,.pitch h1,.pitch p.description,.premiers-liens a",
              ),
            ]) {
              const range = document.createRange();
              range.selectNodeContents(el);
              if (
                [...range.getClientRects()].some(
                  (r) =>
                    r.left < right &&
                    r.right > left &&
                    r.top < bottom &&
                    r.bottom > top,
                )
              )
                erreurs.push("collision S");
            }
          }
          if (document.documentElement.scrollWidth > innerWidth + 1)
            erreurs.push("page " + document.documentElement.scrollWidth);
          const elem = [...document.querySelectorAll("body *")].filter(
            (e) =>
              e.clientWidth > 0 &&
              e.getBoundingClientRect().right > innerWidth + 1 &&
              !e.closest(".etat-sa,.marge-sa,.miroir-sa, .options-sa"),
          );
          if (elem.length)
            erreurs.push(
              ...elem
                .slice(0, 5)
                .map(
                  (e) =>
                    e.id || e.className?.toString()?.slice(0, 25) || e.tagName,
                ),
            );
          return erreurs;
        }, niveau);
        nb++;
        if (erreurs.length) {
          console.log(route, niveau, w, ...erreurs);
          alertes++;
        }
      }
    console.log(route, nb, "vues au total,", alertes, "alertes");
  }
  if (alertes) throw Error("Rendus à corriger");
} finally {
  await b.close();
  srv?.close();
}
