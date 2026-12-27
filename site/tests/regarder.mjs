// Captures complémentaires pour la relecture humaine des pages publiées.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { local } from "../serveur.mjs";
import { bases } from "../src/bases.mjs";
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
      // Un saut à une ancre peut précéder le chargement de l’illustration.
      // Ne forcer que les images réellement visibles dans la fenêtre.
      await p.evaluate(async () => {
        await document.fonts.ready;
        const visibles = Array.from(document.images).filter((img) => {
          const r = img.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.height > 0 &&
            r.top < innerHeight &&
            r.bottom > 0 &&
            r.left < innerWidth &&
            r.right > 0
          );
        });
        await Promise.all(visibles.map((img) => img.decode()));
      });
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
        ["echeances", "formation?projet=echeances"],
        ["periode", "formation?projet=echeances#selection"],
        ["calendrier", "formation?projet=echeances#calendrier"],
        ["migration", "formation?aide=technique#migration"],
        ["donnees", "comparer?mesures=performances#donnees"],
        ["relais", "formation?projet=relais"],
        ["ligne-relais", "formation?projet=relais#experience"],
        ["reprise-reseau", "comparer?mesures=performances#relais"],
        ["service-relais", "formation?aide=technique#service-partage"],
        ["exercice-relais", "formation#etape-45"],
        ["journal", "formation?aide=changelog"],
      ].entries()) {
        // Cliquer le sélecteur après le saut à une ancre peut ramener la page en haut.
        const palette = i % 2 ? "sombre" : "clair";
        await theme(palette);
        await ouvrir(p, url + "/" + chemin);
        assert.equal(await p.getAttribute("html", "data-theme"), palette);
        if (chemin.includes("projet=relais"))
          await p.waitForFunction(
            () => document.querySelector("#rl-decision")?.textContent === "Enregistrer",
          );
        if (chemin.includes("projet=echeances"))
          await p.waitForSelector("#ech-choix button");
        if (chemin.includes("projet=vigilance"))
          await p.waitForSelector("#vg-export:enabled");
        // Le cours affiche l’étape dans un éditeur partagé entre les exercices.
        if (nom === "exercice-relais") {
          await p.waitForSelector('[href="#etape-45"][aria-current="step"]', {
            state: "attached",
          });
          assert.equal(await p.innerText("#but-base"), bases[44].titre);
          assert.equal(await p.inputValue("#essai-base"), bases[44].source);
        } else if (chemin.includes("#"))
          await p.waitForSelector("#" + chemin.split("#")[1] + ":visible");
        if (["periode", "calendrier"].includes(nom)) {
          const cible = p.locator("#" + chemin.split("#")[1] + " h2").first();
          const { y } = await cible.boundingBox();
          assert.ok(y >= 0 && y < p.viewportSize().height / 2, nom);
        }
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
