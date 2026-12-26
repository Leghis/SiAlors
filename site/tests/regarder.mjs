import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { mkdirSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
const server = process.env.PUBLIC_URL ? null : await local(0);
const url =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + server.address().port;
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const w of [1440, 390, 320, 768, 1080]) {
    const p = await b.newPage({
      viewport: { width: w, height: w > 1000 ? 935 : 850 },
      deviceScaleFactor: w > 500 ? 0.72 : 1,
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    const snap = async (n) => {
      await p.screenshot({ path: "test-results/" + n + w + ".png" });
    };
    await snap("intro");
    await p.click('[data-palette="sombre"]');
    await snap("nuit");
    if (w === 1440 || w === 390) {
      await p.click('[data-palette="clair"]');
      for (const name of ["essai", "pourquoi", "principe", "exemples"]) {
        await p
          .locator("#" + name)
          .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
        await snap(name);
      }
      for (const [i, path] of [
        "cas-usage",
        "cas/stock",
        "automatisation",
        "securite",
        "performances",
        "technique",
        "guide",
        "atelier",
      ].entries()) {
        await p.goto(url + "/" + path);
        await p.evaluate(() => document.fonts.ready);
        await p.click('[data-palette="' + (i % 2 ? "sombre" : "clair") + '"]');
        await snap(path.replace("/", "-"));
      }
    }
    await p.close();
  }
} finally {
  await b.close();
  server?.close();
}
