import { ouvrir } from "./ouvrir.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
const srv = process.env.PUBLIC_URL ? null : await local(0);
const base = process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port;
const b = await chromium.launch({ channel: "chrome" });
const erreurs = [];
try {
  for (const w of [1440, 320, 390, 768, 1024]) {
    const p = await b.newPage({
      viewport: { width: w, height: 1020 },
      reducedMotion: w <= 768 ? "reduce" : "no-preference",
      deviceScaleFactor: w >= 1024 ? 0.72 : 1,
      hasTouch: w < 500,
      colorScheme: w <= 390 ? "dark" : "light",
    });
    p.setDefaultTimeout(18000);
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) erreurs.push(r.url());
    });
    p.on("request", (r) => {
      if (r.method() !== "GET") erreurs.push(r.url());
    });
    const capture = async (nom) => {
      if (process.env.CAPTURES)
        await p.screenshot({
          path: "test-results/09-" + nom + "-" + w + ".png",
        });
    };
    const largeurs = async () => {
      const trop = await p.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            "body,main,.ateliers09,.recu09,.compteurs09,.apprendre09 article,.lecture09,.score09,#reseau09",
          ),
        )
          .filter((x) => x.scrollWidth > x.clientWidth + 2)
          .map((x) => [x.className, x.clientWidth, x.scrollWidth]),
      );
      if (trop.length) erreurs.push([w, trop]);
    };
    const version = p.waitForResponse(
      (r) => r.url() === base + "/services.mjs",
    );
    await ouvrir(p, base + "/services");
    const contenu = await (await version).body();
    assert.ok(
      contenu.equals(readFileSync("dist/services.mjs")),
      "Version du script à vérifier, " +
        contenu.length +
        " octets à " +
        w +
        " px",
    );
    if (w === 320 || w === 768) {
      await p.click('[data-palette="sombre"]');
      await p.waitForSelector("html[data-theme=sombre]");
    }
    await p.evaluate(() => document.fonts.ready);
    await largeurs();
    const contrastes = await p.evaluate(() => {
      function luminance(c) {
        const [r, g, b] = c
          .match(/[0-9]+/g)
          .slice(0, 3)
          .map((x) => {
            const n = Number(x) / 255;
            return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
          });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      return [".produit09 figcaption", "#ordre09"].map((n) => {
        const el = getComputedStyle(document.querySelector(n));
        const a = luminance(el.color),
          b = luminance(el.backgroundColor);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
    });
    assert.ok(
      contrastes.every((c) => c >= 4.5),
      JSON.stringify([w, contrastes]),
    );
    await capture("haut");
    if (srv && w === 320) {
      await p.route("**/moteur/langage.bin", (route) => route.abort(), {
        times: 1,
      });
      await p.click("#simuler09");
      await p.waitForFunction(() =>
        document.querySelector("#bilan09").textContent.includes("interrompu"),
      );
      assert.ok(await p.isEnabled("#simuler09"));
    }
    let moteurs = 0;
    p.on("worker", (worker) => {
      if (worker.url().endsWith("/calcul.mjs")) moteurs++;
    });
    for (const [mode, nom] of [
      ["course", "lea"],
      ["course", "noe"],
      ["rejeu", "lea"],
      ["pleine", "noe"],
    ]) {
      await p.check('[name="mode09"][value="' + mode + '"]');
      await p.selectOption("#ordre09", nom);
      await p.focus("#simuler09");
      await p.keyboard.press("Enter");
      await p.waitForFunction(
        () =>
          document.querySelector("#recu09").dataset.actif === "oui" ||
          document.querySelector("#bilan09").textContent.includes("interrompu"),
      );
      assert.equal(
        await p.getAttribute("#recu09", "data-actif"),
        "oui",
        JSON.stringify([w, mode, nom, await p.innerText("#bilan09"), erreurs]),
      );
      assert.match(await p.innerText("#a09"), nom === "lea" ? /^Léa/ : /^Noé/);
      assert.match(
        await p.innerText("#b09"),
        mode === "rejeu"
          ? /Même reçu/
          : mode === "pleine"
            ? /File pleine/
            : /Stock épuisé/,
      );
      assert.deepEqual(
        await p.locator("#stock09,#cmd09,#msg09").allInnerTexts(),
        mode === "pleine" ? ["1", "0", "0"] : ["0", "1", "1"],
      );
      if (mode === "course" && nom === "lea") {
        await p
          .locator(w <= 880 ? "#recu09" : "#simulation")
          .evaluate((x) =>
            x.scrollIntoView({ block: "start", behavior: "instant" }),
          );
        await p.waitForTimeout(330);
        await capture("cas");
      }
      await largeurs();
    }
    assert.equal(
      moteurs,
      1,
      "Un seul chargement est nécessaire pour les quatre essais",
    );
    const ex = p.locator("[data-bonne]");
    assert.equal(await ex.count(), 4);
    for (let i = 0; i < 4; i++) {
      const a = ex.nth(i),
        indice = Number(await a.getAttribute("data-bonne"));
      await a
        .locator("button")
        .nth(1 - indice)
        .click();
      assert.match(await a.locator('[role="status"]').innerText(), /Essayez/);
      await a.locator("button").nth(indice).click();
      assert.match(await a.locator('[role="status"]').innerText(), /Bonne/);
    }
    await largeurs();
    await p.reload();
    await p.waitForSelector("html[data-pret]");
    await p.waitForFunction(() =>
      document.querySelector("#progres09").innerText.startsWith("4 / 4"),
    );
    await ouvrir(p, base + "/performances#reseau09");
    await p.waitForSelector('[data-reseau-panel="echo"]:visible');
    assert.equal(await p.locator(".score09:visible").count(), 4);
    await p.click('[data-reseau="file"]');
    assert.equal(await p.locator(".score09:visible").count(), 5);
    await p
      .locator("#reseau09")
      .evaluate((x) =>
        x.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await p.waitForTimeout(400);
    await largeurs();
    await capture("mesures");
    await p.click("#reseau09 .explication09 summary");
    await largeurs();
    await p.close();
    console.log(
      w +
        " px · 4 simulations, 4 réponses à corriger, progression et les deux comparaisons vérifiées.",
    );
  }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  srv?.close();
}
