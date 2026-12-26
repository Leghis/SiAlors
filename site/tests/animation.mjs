import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import assert from "node:assert/strict";
const server = process.env.PUBLIC_URL ? null : await local(0);
const url =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + server.address().port;
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1400, height: 850 } });
  await p.goto(url);
  await p.waitForTimeout(1550);
  assert.equal(await p.locator("video").getAttribute("poster"), null);
  assert.equal(await p.locator("video").getAttribute("src"), null);
  await p.screenshot({ path: "test-results/ouverture.png" });
  await p
    .locator("#projet")
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await p.waitForFunction(
    () => document.querySelector("video")?.currentTime > 0.45,
    null,
    { timeout: 15000 },
  );
  await p.locator(".motion").click();
  assert.equal(await p.locator("video").evaluate((v) => v.paused), true);
  await p.screenshot({ path: "test-results/motion.png" });
  await p.locator(".motion").click();
  await p.waitForFunction(() => !document.querySelector("video").paused);
  await p.evaluate(() =>
    document.querySelector("#principe").scrollIntoView({ behavior: "instant" }),
  );
  await p.waitForFunction(() => document.querySelector("video").paused);
  await p.waitForTimeout(380);
  await p.screenshot({ path: "test-results/principe.png" });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.reload();
  await p.locator("video").scrollIntoViewIfNeeded();
  await p.waitForSelector('video[poster="/ruban.webp"]');
  assert.equal(await p.locator("video").getAttribute("src"), null);
  console.log(
    "Lecture, pause, reprise, arrêt hors champ et réduction du mouvement OK",
  );
} finally {
  await b.close();
  server?.close();
}
