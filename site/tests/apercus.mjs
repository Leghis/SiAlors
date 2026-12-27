// Contrôler l'album privé reconstruit avec npm run apercus -- --versionner.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { version } from "../contenu/edition.mjs";
import { lancerNavigateur } from "./ouvrir.mjs";

const fichier = pathToFileURL(
  resolve("../bin/Apercu-SiAlors-" + version + ".html"),
).href;
const dossier = resolve("../bin/apercus-" + version);
const noms = readdirSync(dossier)
  .filter((n) => n.endsWith(".png"))
  .sort();
const b = await lancerNavigateur(),
  incidents = [];
try {
  const p = await b.newPage({
    offline: true,
    viewport: { width: 1440, height: 940 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", (e) => incidents.push(e.message));
  p.on("request", (r) => {
    if (r.url() !== fichier && !r.url().startsWith("data:"))
      incidents.push(r.url().slice(0, 100));
  });
  await p.goto(fichier);
  const choix = await p.evaluate(() =>
    [...document.querySelectorAll("#vue option")].map((o) => o.value),
  );
  const formats = await p.evaluate(() =>
    [...document.querySelectorAll("#taille option")].map((o) => o.value),
  );
  assert.equal(choix.length, 34);
  for (const nom of ["conduite","travaux","vert","calcul","panne", "orion", "reservation", "incertitude"])
    assert.ok(choix.includes(nom), nom);
  assert.equal(formats.length, 5);
  const verifiees = [];
  for (const theme of ["clair", "sombre"]) {
    if (theme === "sombre") await p.locator("#palette").press("Enter");
    for (const taille of formats) {
      await p.selectOption("#taille", taille);
      for (const vue of choix) {
        const nom = [vue, taille, theme].join("-") + ".png";
        const image = await p.evaluate(async (v) => {
          const q = (id) => document.getElementById(id);
          q("vue").value = v;
          q("vue").dispatchEvent(new Event("change"));
          const img = q("image");
          // Firefox peut encore décoder le choix précédent dans le même tour.
          await new Promise((ok) => requestAnimationFrame(ok));
          if (!img.complete) {
            await new Promise((ok, rejet) => {
              img.onload = ok;
              img.onerror = () => rejet(new Error("Image absente · " + v));
            });
          }
          if (!img.naturalWidth || img.currentSrc !== img.src)
            throw Error("Image non chargée · " + v);
          await img.decode().catch(() => {
            throw Error("Décodage de " + v + " impossible");
          });
          const lien = q("fichier");
          return {
            texte: q("image").alt,
            largeur: q("image").naturalWidth,
            nom: lien.download,
            identique: lien.href === q("image").src,
            source: lien.href,
          };
        }, vue);
        assert.ok(
          image.texte.trim().length > 0 && image.largeur > 0 && image.identique,
          nom,
        );
        assert.equal(image.nom, "SiAlors-" + nom);
        assert.ok(image.source.startsWith("data:image/png;base64,"));
        assert.ok(
          Buffer.from(image.source.split(",")[1], "base64").equals(
            readFileSync(resolve(dossier, nom)),
          ),
          nom,
        );
        verifiees.push(nom);
      }
    }
  }
  assert.deepEqual(verifiees.sort(), noms);
  await p.selectOption("#vue", "galerie");
  await p.selectOption("#taille", "compact");
  await p.locator("#zoom").press("Enter");
  assert.equal(await p.locator("main").getAttribute("class"), "grand");
  const [copie] = await Promise.all([
    p.waitForEvent("download"),
    p.locator("#fichier").click(),
  ]);
  assert.ok(
    readFileSync(await copie.path()).equals(
      readFileSync(resolve(dossier, "galerie-compact-sombre.png")),
    ),
  );
  for (const width of [320, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    await p.locator("#suivant").press("Enter");
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
      "Largeur de l’album · " + width,
    );
    if (process.env.CAPTURES)
      await p.screenshot({ path: "test-results/apercu-" + width + ".png" });
    await p.locator("#precedent").press("Enter");
    assert.equal(await p.locator("#vue").inputValue(), "galerie");
  }
  assert.deepEqual(incidents, []);
  console.log(
    noms.length,
    "PNG et liens de téléchargement identiques hors ligne. Commandes, zoom et copie vérifiés.",
  );
} finally {
  await b.close();
}
