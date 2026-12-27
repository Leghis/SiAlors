import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { ouvrir } from "./ouvrir.mjs";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const server = process.env.PUBLIC_URL ? null : await local(0);
const url =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + server.address().port;
const b = await chromium.launch({ channel: "chrome" });
const report = {};
mkdirSync("test-results", { recursive: true });
const analyse = readFileSync(
  new URL(import.meta.resolve("axe-core/axe.min.js")),
  "utf8",
);
try {
  for (const [w, theme] of [
    [1440, "clair"],
    [320, "sombre"],
    [390, "clair"],
    [800, "sombre"],
  ]) {
    const p = await b.newPage({
      viewport: { width: w, height: 900 },
      reducedMotion: "reduce",
    });
    await p.addInitScript(
      (t) => localStorage.setItem("sialors.theme", t),
      theme,
    );
    for (const route of [
      "/",
      "/?programme=meteo#comprendre",
      "/?programme=relief#comprendre",
      "/?programme=canopee#comprendre",
      "/?programme=tri#comprendre",
      "/formation",
      "/formation#etape-34",
      "/formation#etape-41",
      "/formation#projets",
      "/formation#lecon-1",
      "/formation#integration",
      "/comparer",
      "/formation?exemple=ia",
      "/formation?projet=programmes",
      "/formation?projet=atelier",
      "/formation?projet=types&etape=6",
      "/formation?projet=retours",
      "/formation?projet=vigilance",
      "/formation?projet=vigilance&activite=reclamation",
      "/formation?exemple=concordance",
      "/formation?exemple=vigilance",
      "/formation?aide=guide#vigilance-guide",
      "/formation?aide=ia#deux-avis",
      "/formation?aide=technique#supervision",
      "/formation?aide=securite#visa-perime",
      "/formation?aide=automatisation#planning-ia",
      "/comparer?mesure=ia-volume#mesures",
      "/comparer?mesures=performances#vigilance",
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
      "/formation?projet=echeances#calendrier",
      "/formation?projet=programmes#libre",
      "/formation?aide=guide#dates-guide",
      "/formation?exemple=echeancier",
      "/formation?exemple=periode",
      "/formation?exemple=rapprochement",
      "/comparer?mesures=performances#donnees",
      "/formation?projet=avis",
      "/formation?projet=avis&metier=support",
      "/formation?projet=avis&metier=achats",
      "/comparer?mesure=colis-absentes#mesures",
      "/formation?aide=guide",
      "/formation?aide=changelog",
      "/formation?aide=changelog#feuille",
      "/comparer?mesures=performances#mesures-v2",
      "/comparer?mesures=performances#avis-v2",
      "/comparer?mesures=performances#duel",
      "/recherche",
    ]) {
      await ouvrir(p, url + (route === "/recherche" ? "/" : route));
      if (route === "/recherche") {
        await p.click("header [data-index]");
        await p.waitForSelector("#reponses-index a");
      }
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
        } else if (route.includes("metier=achats")) {
          await p.locator("#av-masquer").press("Space");
          await p.waitForSelector("#av-export:enabled");
          await p.locator(".av-preuve summary").press("Enter");
        }
      }
      if(route.includes("projet=echeances"))await p.waitForSelector("#ech-choix button")
      if(route.includes("projet=relais")) await p.waitForFunction(()=>document.querySelector("#rl-decision")?.textContent==="Enregistrer")
      if(route.endsWith("#calendrier")||route.endsWith("#libre")){
        const ed=p.locator(route.endsWith("#libre")?"#source08":"#code-r2")
        await ed.fill("utiliser temps\nprogramme monjour\n  afficher temps")
        await ed.evaluate(el=>el.scrollIntoView({block:"center"}))
        await ed.pressSequentially(".")
        await p.waitForSelector(".sa-completion [aria-selected=true]")
      }
      if(route.includes("?programme=")){
        await p.waitForSelector("#direct-graphe svg")
        if(route.includes("meteo"))await p.locator("#voir-galerie").press("Enter")
        if(route.includes("relief"))await p.locator("#direct-grand").press("Enter")
      }
      if(route==="/formation#etape-34")await p.locator("#lecture-base summary").first().press("Enter")
      await p.evaluate(analyse);
      const reponse = await p.evaluate(async () =>
        (
          await axe.run({
            runOnly: {
              type: "tag",
              values: [
                "wcag2a",
                "wcag2aa",
                "wcag21a",
                "wcag21aa",
                "wcag22aa",
                "best-practice",
              ],
            },
          })
        ).violations.map((v) => [
          v.id,
          v.nodes.length,
          v.nodes.slice(0, 5).map((x) => [x.target, x.failureSummary]),
        ]),
      );
      report[w + route] = reponse;
      console.log(
        w,
        route,
        reponse.map((x) => x[0] + "(" + x[1] + ")").join(","),
      );
      writeFileSync(
        "test-results/accessibilite.json",
        JSON.stringify(report, null, 2),
      );
    }
    await p.close();
  }
  const erreurs = Object.values(report).filter((x) => x.length);
  if (erreurs.length)
    throw Error(
      erreurs.length +
        " vues à contrôler. Voir test-results/accessibilite.json",
    );
  console.log(
    Object.keys(report).length,
    "vues, aucune violation détectée par axe-core",
  );
} finally {
  await b.close();
  server?.close();
}
