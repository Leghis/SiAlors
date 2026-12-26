import { ouvrir } from "./ouvrir.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { readFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const serveur = process.env.PUBLIC_URL ? null : await local(0);
const base =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + serveur.address().port;
const calculs = JSON.parse(
  readFileSync("../docs/mesures/duel-v2.json", "utf8"),
).cas;
for (const d of JSON.parse(readFileSync("../docs/mesures/deux-v2.json", "utf8"))
  .cas)
  Object.assign(calculs.find((c) => c.id === d.id).stats, d.stats);
const langues = JSON.parse(
  readFileSync("../docs/mesures/massive.json", "utf8"),
).langues;
const b = await chromium.launch({ channel: "chrome" });
const erreurs = [];
mkdirSync("test-results", { recursive: true });
const nombre = (n) =>
  n.toLocaleString("fr-FR", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  });
try {
  for (const w of [1440, 320, 390, 768, 1024]) {
    const p = await b.newPage({
      viewport: { width: w, height: w >= 1024 ? 1120 : 900 },
      reducedMotion: "reduce",
      deviceScaleFactor: w >= 1024 ? 0.66 : 1,
    });
    p.on("request", (r) => {
      if (
        r.method() !== "GET" ||
        !r.url().startsWith(base + "/") ||
        r.url().includes("PRIVEE")
      )
        erreurs.push(r.method() + " " + r.url().slice(0, 70));
    });
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) erreurs.push(r.url());
    });
    const capture = async (id) => {
      await p.evaluate(() => document.fonts.ready);
      await p
        .locator("#" + id)
        .evaluate((x) =>
          x.scrollIntoView({ block: "start", behavior: "instant" }),
        );
      await p.waitForTimeout(80);
      const trop = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "body,.instrument,.resultat-defi,.instrument>div,main,.experience,details[open]",
          ),
        ]
          .filter((n) => n.scrollWidth > n.clientWidth + 2)
          .map((n) => [n.className, n.clientWidth, n.scrollWidth]),
      );
      assert.deepEqual(trop, []);
      await p.screenshot({ path: "test-results/071-" + id + w + ".png" });
    };
    await ouvrir(p, base + "/performances#duel");
    if (w === 390 || w === 768) await p.click('[data-palette="sombre"]');
    await p.waitForFunction(() =>
      document.querySelector("#ecart-duel").textContent.includes("SiAlors"),
    );
    await capture("duel");
    await p.click("#duel summary");
    assert.equal(await p.locator("[data-ligne-duel]").count(), 16);
    for (const n of ["1", "2", "4"]) {
      await p.selectOption("#coeurs-duel", n);
      for (const m of ["p50", "p95"]) {
        await p.selectOption("#mesure-duel", m);
        const donnees = await p
          .locator("[data-ligne-duel]")
          .evaluateAll((rs) =>
            rs.map((r) => [r.cells[1].textContent, r.cells[2].textContent]),
          );
        assert.deepEqual(
          donnees,
          calculs.map((c) => [
            nombre(c.stats["SiAlors" + n][m]),
            nombre(c.stats["Go" + n][m]),
          ]),
        );
      }
    }
    await p.selectOption("#choix-duel", "uniques");
    assert.match(await p.textContent("#nom-duel"), /distincts/);
    await ouvrir(p, base + "/ia#enrichi");
    await p.click("#essayer-it");
    await p.waitForFunction(() =>
      document.querySelector("#enrichi-it").textContent.includes("85/100"),
    );
    assert.match(await p.textContent("#simple-it"), /relire/);
    await capture("enrichi");
    await p.click("[data-it]:nth-child(2)");
    await p.waitForFunction(() =>
      document
        .querySelector("#explication-it")
        .textContent.includes("incompatibles"),
    );
    await p.click("[data-it]:nth-child(3)");
    await p.waitForFunction(() =>
      document.querySelector("#enrichi-it").textContent.includes("62/100"),
    );
    await p.locator("#seuil-it").evaluate((s) => {
      s.value = "70";
      for (const type of ["input", "change"]) s.dispatchEvent(new Event(type));
    });
    await p.waitForFunction(() =>
      document.querySelector("#enrichi-it").textContent.includes("À relire"),
    );
    await p.fill("#message-it", 'PRIVEE, "essai"');
    await p.click("#essayer-it");
    await p.waitForFunction(() =>
      document.querySelector("#enrichi-it").textContent.includes("/100"),
    );
    await p.selectOption("#sujet-actif","langues");
    await capture("langues");
    for (const [nom, d] of Object.entries(langues)) {
      await p.selectOption("#langue-defi", nom);
      await p.locator("#seuil-defi").evaluate((s) => {
        s.value = "60";
        s.dispatchEvent(new Event("input"));
      });
      const pct = ((100 * d.Mesures.seuil60.Justes) / 2974).toLocaleString(
        "fr-FR",
        { minimumFractionDigits: 2, maximumFractionDigits: 2 },
      );
      assert.ok((await p.textContent("#chiffre-nouveau")).includes(pct));
    }
    await p.close();
    console.log(w, "duel, 6 langues, faute, conflit et seuil vérifiés");
  }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  serveur?.close();
}
