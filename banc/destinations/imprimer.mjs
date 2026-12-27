// Reproduire le bilan sans connexion à partir du comparatif autonome.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { lancerNavigateur } from "../../site/tests/ouvrir.mjs";

const [html, pdf] = process.argv.slice(2);
assert.ok(html?.endsWith(".html") && pdf?.endsWith(".pdf"));
const adresse = pathToFileURL(resolve(html)).href;
const navigateur = await lancerNavigateur("chrome");
const erreurs = [];
try {
  const page = await navigateur.newPage({
    offline: true,
    reducedMotion: "reduce",
  });
  page.on("request", (r) => {
    if (!r.url().startsWith("file:") && !r.url().startsWith("data:"))
      erreurs.push(r.url());
  });
  page.on("pageerror", (e) => erreurs.push(e.message));
  await page.goto(adresse);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 940 });
    for (const colorScheme of ["dark", "light"]) {
      await page.emulateMedia({ media: "screen", colorScheme });
      await page.evaluate(() => document.fonts.ready);
      const resultat = await page.evaluate(() => ({
        deborde: document.documentElement.scrollWidth > innerWidth + 1,
        liens: [...document.links].filter(
          (l) => !document.querySelector(l.hash),
        ).length,
        polices: [...document.fonts].filter((p) => p.status === "loaded")
          .length,
      }));
      assert.deepEqual(resultat, { deborde: false, liens: 0, polices: 3 });
    }
  }
  await page.locator("nav a").first().focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(adresse + "#p2");
  await page.evaluate(() => scrollTo(0, 0));
  await page.emulateMedia({ media: "print", colorScheme: "light" });
  const pages = await page.evaluate(() =>
    [...document.querySelectorAll("section")].map((s) => ({
      page: s.id,
      marge: Math.round(
        s.querySelector("footer").getBoundingClientRect().top -
          s.querySelector("article").getBoundingClientRect().bottom,
      ),
      bas: Math.round(
        s.getBoundingClientRect().bottom -
          s.querySelector("footer").getBoundingClientRect().bottom,
      ),
      tropLarge: [...s.querySelectorAll("table, pre, header, footer")].some(
        (e) => e.scrollWidth > s.querySelector("article").clientWidth + 1,
      ),
    })),
  );
  console.log(
    "Espace libre avant le pied en pixels",
    pages.map((p) => p.marge),
  );
  const tache = (await page.title()).match(/tâche (\d+)/);
  assert.ok(tache, "Numéro de tâche absent");
  assert.equal(pages.length, { 1: 15, 2: 18, 3: 20, 4: 21, 5: 18, 6: 24 }[tache[1]]);
  assert.deepEqual(
    pages.filter((p) => p.marge < 0 || p.bas < 40 || p.tropLarge),
    [],
  );
  assert.deepEqual(erreurs, []);
  await page.pdf({
    path: resolve(pdf),
    printBackground: true,
    preferCSSPageSize: true,
    format: "A4",
    outline: true,
    tagged: true,
  });
} finally {
  await navigateur.close();
}
