// Captures complémentaires pour la relecture humaine des pages publiées.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { local } from "../serveur.mjs";
import { ouvrir, lancerNavigateur } from "./ouvrir.mjs";

mkdirSync("test-results", { recursive: true });
const server = process.env.PUBLIC_URL ? null : await local(0);
const url =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + server.address().port;
const b = await lancerNavigateur();
const erreurs = [];
let vues = 0;
try {
  for (const w of [1440, 390, 320, 768, 1080]) {
    const p = await b.newPage({
      viewport: { width: w, height: w > 1000 ? 935 : 850 },
      deviceScaleFactor: w > 500 ? 0.72 : 1,
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => erreurs.push(e.message));
    const theme = async (t) => {
      if ((await p.getAttribute("html", "data-theme")) !== t)
        await p.locator(`[data-palette="${t}"]:visible`).click();
      assert.equal(await p.getAttribute("html", "data-theme"), t);
    };
    const capture = async (nom) => {
      await p.evaluate(() => document.fonts.ready);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        nom,
      );
      await p.screenshot({ path: `test-results/${nom}${w}.png` });
      vues++;
    };
    await ouvrir(p, url + "/");
    await theme("clair");
    await capture("intro");
    await theme("sombre");
    await capture("nuit");
    if (w === 1440 || w === 390) {
      await theme("clair");
      for (const nom of [
        "comprendre",
        "principe",
        "exemples",
        "questions",
        "projet",
      ]) {
        await p
          .locator("#" + nom)
          .evaluate((el) =>
            el.scrollIntoView({ behavior: "instant", block: "center" }),
          );
        await capture(nom);
      }
      for (const [i, [nom, chemin]] of [
        ["cas-usage", "formation?exemple=liste"],
        ["cas-stock", "formation?exemple=stock"],
        ["pourquoi", "formation?aide=pourquoi"],
        ["automatisation", "formation?aide=automatisation#planning-ia"],
        ["securite", "formation?aide=securite#visa-perime"],
        ["performances", "comparer?mesures=performances#vigilance"],
        ["technique", "formation?aide=technique#supervision"],
        ["guide", "formation?aide=guide#vigilance-guide"],
        ["atelier", "formation?projet=atelier"],
        ["ia", "formation?aide=ia#deux-avis"],
        ["agents", "formation?projet=agents#visa-ia"],
        ["vigilance", "formation?projet=vigilance"],
        ["reclamation", "formation?projet=vigilance&activite=reclamation"],
        ["journal", "formation?aide=changelog"],
      ].entries()) {
        await ouvrir(p, url + "/" + chemin);
        await theme(i % 2 ? "sombre" : "clair");
        if (chemin.includes("projet=vigilance"))
          await p.waitForSelector("#vg-export:enabled");
        if (chemin.includes("#"))
          await p.waitForSelector("#" + chemin.split("#")[1] + ":visible");
        await capture(nom);
      }
    }
    await p.close();
  }
  assert.deepEqual(erreurs, []);
  console.log(vues, "captures sur cinq écrans, ancres et thèmes vérifiés.");
} finally {
  await b.close();
  server?.close();
}
