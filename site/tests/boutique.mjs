import { attendreService } from "./demarrage.mjs";
import { chromium } from "playwright-core";
import { spawn, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:net";
import {
  mkdtempSync,
  rmSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { once } from "node:events";
import assert from "node:assert/strict";
const ici = mkdtempSync(join(tmpdir(), "boutique-si-")),
  bin = resolve("../bin/sialors"),
  comptes = ["Lina", "Théo"].map((n, j) => ({
    nom: "client" + j,
    role: "vente",
    jeton: randomBytes(32).toString("hex"),
  }));
mkdirSync("test-results", { recursive: true });
const libre = createServer();
libre.listen(0, "127.0.0.1");
await once(libre, "listening");
const port = libre.address().port;
libre.close();
await once(libre, "close");
const url = "http://127.0.0.1:" + port;
writeFileSync(
  join(ici, "principal.sialors"),
  readFileSync(
    "../projets/services/boutique/principal.sialors",
    "utf8",
  ).replace(":9080", ":" + port),
);
const app = join(ici, "ma-boutique");
execFileSync(bin, ["construire", ici, app]);
const proc = spawn(app, ["--ecouter", url, "--base", "boutique.db"], {
  cwd: ici,
  env: { SIALORS_COMPTES: JSON.stringify(comptes) },
});
const b = await chromium.launch({ channel: "chrome" });
const erreurs = [];
try {
  await attendreService(proc, url);
  const pages = await Promise.all(
    [1440, 320].map(async (w, i) => {
      const p = await b.newPage({
        viewport: { width: w, height: 1000 },
        hasTouch: w === 320,
        reducedMotion: "reduce",
        deviceScaleFactor: w === 320 ? 1 : 0.8,
      });
      p.on("pageerror", (e) => erreurs.push(e.message));
      p.on("request", (r) => {
        if (!r.url().startsWith(url + "/")) erreurs.push(r.url());
      });
      p.setDefaultTimeout(10000);
      await p.goto(url);
      assert.equal(await p.locator("h1").innerText(), "La réserve");
      assert.equal(await p.locator("tbody").first().locator("tr").count(), 2);
      if (i) await p.click("#theme");
      await p.focus('input[name="cle"]');
      await p.keyboard.type(comptes[i].jeton);
      await p.keyboard.press("Enter");
      await p.waitForSelector("[data-post] button:enabled");
      assert.equal(await p.locator("#connexion").isVisible(), false);
      await p.waitForFunction(() =>
        document.querySelector("tbody").innerText.includes("€"),
      );
      await p.fill('input[name="reference"]', "A");
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      return p;
    }),
  );
  const observe = pages.map((p) =>
    p.waitForResponse((r) => r.url().endsWith("langage.bin")),
  );
  const reponses = pages.map((p) =>
    p.waitForResponse((r) => r.url().endsWith("/reservations")),
  );
  await Promise.all(
    pages.map(async (p) => {
      await p.focus("[data-post] button");
      await p.keyboard.press("Enter");
    }),
  );
  assert.deepEqual(
    (await Promise.all(reponses)).map((r) => r.status()).sort(),
    [200, 409],
  );
  for (const r of await Promise.all(observe)) assert.equal(r.status(), 200);
  for (const [i, p] of pages.entries()) {
    await p.waitForFunction(() =>
      document.querySelector("tbody").innerText.includes("Épuisé"),
    );
    await p.waitForFunction(() =>
      document.querySelector(".barres").innerText.includes("Épuisé"),
    );
    await p.waitForFunction(() =>
      document
        .querySelector("output")
        .innerText.match(/Enregistré|Stock insuffisant/),
    );
    assert.equal(
      await p.evaluate(
        () =>
          Object.keys(localStorage).length + Object.keys(sessionStorage).length,
      ),
      0,
    );
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await p.screenshot({
      fullPage: true,
      path: "test-results/boutique-" + i + ".png",
    });
  }
  assert.equal(
    (await pages[0].locator("tbody").last().locator("tr").count()) +
      (await pages[1].locator("tbody").last().locator("tr").count()),
    1,
  );
  for (const p of pages) {
    await p.click("#sortir");
    await p.waitForSelector("#connexion:visible");
    assert.equal(await p.locator("tbody").last().locator("tr").count(), 0);
  }
  assert.deepEqual(erreurs, []);
  console.log(
    "Deux sessions, 200 + 409, les deux clients voient Épuisé, 1 ligne privée. Clavier, WebAssembly, déconnexion et thèmes OK.",
  );
} finally {
  await b.close();
  proc.kill("SIGTERM");
  if (proc.exitCode === null && proc.signalCode === null)
    await once(proc, "exit");
  rmSync(ici, { recursive: true, force: true });
}
