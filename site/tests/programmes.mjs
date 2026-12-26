import { ouvrir } from "./ouvrir.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { exercices } from "../contenu/programmes.mjs";
import { exemples, exemple } from "../src/langages.mjs";
mkdirSync("test-results", { recursive: true });
const srv = process.env.PUBLIC_URL ? null : await local(0),
  base = process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port;
const b = await chromium.launch({ channel: "chrome" });
const erreurs = [];
try {
  for (const w of [1440, 320, 390, 768, 1024]) {
    const p = await b.newPage({
      viewport: { width: w, height: 1050 },
      deviceScaleFactor: w >= 1024 ? 0.75 : 1,
      hasTouch: w < 500,
      reducedMotion: w < 500 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(14000);
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("request", (r) => {
      if (r.method() !== "GET") erreurs.push(r.url());
    });
    await ouvrir(p, base + "/programmes");
    await p.evaluate(() => document.fonts.ready);
    const run = async () => {
      await p.click("#lancer08");
      await p.waitForFunction(
        () => !document.querySelector("#lancer08").disabled,
      );
      return p.locator("#reponse08").innerText();
    };
    const check = async () => {
      const over = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.ok(over <= 1, "débordement " + w);
    };
    const capture = async (n) => {
      if (process.env.CAPTURES) {
        await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
        await p.waitForTimeout(350);
        await p.screenshot({ path: "test-results/08-" + n + "-" + w + ".png" });
      }
    };
    assert.equal(await run(), "Bonjour");
    if (await p.locator("#libre08").isVisible()) await p.click("#libre08");
    else await p.selectOption("#modele08", "-2");
    assert.equal(await p.inputValue("#source08"), "");
    await p.fill("#source08", "programme moi\n afficher 7\nfin");
    assert.equal(await run(), "7");
    await p.selectOption("#modele08", "0");
    assert.equal(await run(), "3000,00 EUR");
    await check();
    await capture("devis");
    await p.click("#modifier08");
    assert.equal(
      await p
        .locator("#source08")
        .evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd)),
      "500",
    );
    await p.keyboard.insertText("250");
    assert.equal(await run(), "1500,00 EUR");
    await p.click("#restaurer08");
    assert.equal(await run(), "3000,00 EUR");
    await p.click('[data-palette="sombre"]');
    await p.waitForTimeout(660);
    if (w < 1024) {
      await p.keyboard.press("Escape");
    }
    await capture("nuit");
    await check();
    await p.locator("#source08").fill("programme essai\n  afficher 1 / 0\nfin");
    await p.locator("#source08").press("Control+Enter");
    await p.waitForSelector("#erreur08:visible");
    assert.ok(
      (await p.locator("#etat08").innerText()).includes("division par zéro"),
    );
    await p.click("#erreur08");
    assert.equal(
      await p
        .locator("#source08")
        .evaluate((el) =>
          el.value.substring(el.selectionStart, el.selectionEnd).trim(),
        ),
      "afficher 1 / 0",
    );
    await p.fill(
      "#source08",
      'programme interdit\n  requiert lecture "x.csv"\nfin',
    );
    assert.equal(await run(), "Code valide");
    assert.match(await p.innerText("#titre08"), /Programme libre/);
    assert.ok((await p.locator("#etat08").innerText()).includes("Aucun droit"));
    await check();
    await p.click("#restaurer08");
    assert.equal(await run(), "3000,00 EUR");
    for (let i = 1; i < exercices.length; i++) {
      await p.selectOption("#modele08", String(i));
      if (i <= 4) {
        await run();
        assert.notEqual(
          await p.locator(".ticket08").getAttribute("data-etat"),
          "ok",
        );
        await p.click("#aide08 summary");
        await p.click("#solution08");
      }
      const valeur = await run();
      assert.equal(valeur, exercices[i].attendu);
      assert.equal(
        await p.locator(".ticket08").getAttribute("data-etat"),
        "ok",
      );
      await check();
    }
    assert.ok((await p.innerText("#suivi08")).includes("4 / 4"));
    await p.reload();
    await p.waitForSelector("html[data-pret]");
    await p.waitForFunction(() =>
      document.querySelector("#suivi08").textContent.startsWith("4 / 4"),
    );
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#export08"),
    ]);
    assert.equal(download.suggestedFilename(), "bonjour.sialors");
    await ouvrir(p, base + "/performances#mesures08");
    assert.equal(await p.locator("#mesures08 tbody tr").count(), 4);
    await check();
    await ouvrir(p, base + "/formation#projets");
    await p.click('a[href="/formation?projet=programmes#exercices"]');
    await p.waitForFunction(
      () => document.querySelector("#modele08")?.value === "1",
    );
    await check();
    if (w === 1440 || w === 320) {
      for (const [i, cas] of exemples.entries()) {
        const choix = w === 320 ? 0 : 1;
        await ouvrir(
          p,
          base + "/comparer?langage=go&exemple=" + cas.id + "&choix=" + choix,
        );
        const comparaison = await p
          .locator("#gauche .source-ligne")
          .allTextContents();
        await p.click("#modifier-comparaison");
        await p.waitForSelector("#source08");
        assert.equal(await p.inputValue("#source08"), comparaison.join("\n"));
        assert.equal(await run(), cas.resultats[choix]);
        assert.equal(await p.innerText("#etat08"), cas.explications[choix]);
        await p.fill("#source08", exemple("sialors", i, 1 - choix).code);
        assert.equal(await run(), cas.resultats[1 - choix]);
        await check();
        await p.click(".barre-outil a");
        await p.waitForSelector("#gauche .source-ligne");
        assert.equal(await p.inputValue("#autre-langue"), "go");
        assert.deepEqual(
          await p.locator("#gauche .source-ligne").allTextContents(),
          comparaison,
        );
      }
    }
    await p.close();
    console.log(
      w,
      "px · 7 programmes, exercices, refus, reprise et export vérifiés",
    );
  }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  srv?.close();
}
