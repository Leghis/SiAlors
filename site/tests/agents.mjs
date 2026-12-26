import "./relecture.mjs";
import { ouvrir } from "./ouvrir.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const serveur = process.env.PUBLIC_URL ? null : await local(0);
const base =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + serveur.address().port;
const b = await chromium.launch({ channel: "chrome" }),
  erreurs = [];
mkdirSync("test-results", { recursive: true });
try {
  for (const w of [1440, 320, 390, 768, 1024]) {
    const p = await b.newPage({
      viewport: { width: w, height: w > 1000 ? 1000 : 900 },
      hasTouch: w < 500,
      reducedMotion: w === 1440 ? "no-preference" : "reduce",
      deviceScaleFactor: w > 1000 ? 0.65 : 1,
    });
    p.setDefaultTimeout(14000);
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("request", (r) => {
      if (
        r.method() !== "GET" ||
        r.url().includes("DOSSIERPRIVE") ||
        !r.url().startsWith(base)
      )
        erreurs.push(r.method() + " " + r.url().slice(0, 90));
    });
    p.on("response", (r) => {
      if (r.status() >= 400) erreurs.push(r.url());
    });
    const phase = async (n) =>
      p.waitForSelector('#essai[data-phase="' + n + '"]');
    const clic = async (op, n) => {
      await p.click('[data-flux="' + op + '"]');
      await phase(n);
    };
    const lancer = async (n) => {
      await p.click("#lancer-flux");
      await phase(n);
    };
    const photo = async (n, sel) => {
      await p.evaluate(() => document.fonts.ready);
      if (sel)
        await p
          .locator(sel)
          .evaluate((n) =>
            n.scrollIntoView({ block: "start", behavior: "instant" }),
          );
      await p.waitForTimeout(w === 1440 ? 550 : 80);
      const hors = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "body,.wrap,.ouverture,pre,.fiche-flux,.dossier-flux,main,.paliers,fieldset,.releve",
          ),
        ]
          .filter((n) => n.scrollWidth > n.clientWidth + 2)
          .map((n) => [n.nodeName, n.className, n.scrollWidth, n.clientWidth]),
      );
      assert.deepEqual(
        hors,
        [],
        n + " à " + w + " px · " + JSON.stringify(hors),
      );
      await p.screenshot({ path: "test-results/07-" + n + w + ".png" });
    };
    await ouvrir(p, base + "/agents");
    await p.locator(".scene img").evaluate((e) => e.decode());
    if ([390, 768].includes(w)) await p.click("[data-palette=sombre]");
    await photo("entete");
    await p.click('a[href="#essai"]');
    await p.fill("#texte-flux", "DOSSIERPRIVE montant du paiement");
    await p.locator("#lancer-flux").focus();
    await p.keyboard.press("Enter");
    await phase("accord");
    assert.match(await p.innerText("#fil-flux"), /comptes/);
    await photo("visa", w < 861 ? ".fiche-flux" : "#essai");
    await p.click("#trace-flux summary");
    assert.match(await p.innerText("#trace-flux"), /L18.*agent/);
    assert.ok(!(await p.innerText("#trace-flux")).includes("DOSSIERPRIVE"));
    await clic("valider", "valide");
    await clic("modifier", "modifie");
    await clic("reprendre", "bloque");
    assert.match(await p.innerText("#retour-flux"), /modifié/);
    await clic("reset", "pret");
    await p.click('[data-modele="1"]');
    await lancer("conserve");
    assert.match(await p.innerText("#retour-flux"), /18 h/);
    await clic("reset", "pret");
    await p.click('[data-modele="2"]');
    await lancer("relecture");
    assert.equal(await p.locator("[data-flux=valider]:visible").count(), 0);
    await clic("reset", "pret");
    await p.click('[data-modele="0"]');
    await p.fill("#heure-flux", "24");
    await lancer("accord");
    await clic("valider", "valide");
    await clic("reprendre", "termine");
    await clic("rejouer", "doublon");
    if ([1440, 390].includes(w)) {
      for (const op of ["refuser", "retirer", "revoquer"]) {
        await clic("reset", "pret");
        await lancer("accord");
        if (op !== "refuser") await clic("valider", "valide");
        await clic(
          op,
          { refuser: "refuse", retirer: "retrait", revoquer: "revoque" }[op],
        );
        await clic("reprendre", "bloque");
      }
    }
    await photo("extrait", "#lecture");
    await ouvrir(p, base + "/formation#lecon-20");
    await p.waitForFunction(() =>
      document.querySelector("#rang").innerText.includes("20 / 24"),
    );
    await photo("lecons", ".exercice");
    await ouvrir(p, base + "/guide#version-07");
    await photo("guide", "#version-07");
    await ouvrir(p, base + "/ia#prudence");
    await photo("prudence", "#prudence");
    const nb = await p.locator("#exemple78 option").count();
    assert.equal(nb, 78);
    const raccourcis = p.locator("[data-cas78]");
    assert.equal(await raccourcis.count(), 3);
    for (const [i, cas, ligne, motif] of [
      [0, "0", 35, /retard/],
      [1, "19", 37, /ligne 26/],
      [2, "51", 37, /ligne 28/],
    ]) {
      const bouton = raccourcis.nth(i);
      await bouton.focus();
      await bouton.press(i === 2 ? "Space" : "Enter");
      assert.equal(await bouton.getAttribute("aria-pressed"), "true");
      assert.equal(await p.inputValue("#exemple78"), cas);
      assert.equal(
        await p.innerText("#exemple78-choix"),
        `Message ${Number(cas) + 1} sur 78`,
      );
      const suite = await p.innerText("#comparaison78 .suite78:visible");
      assert.match(suite, new RegExp("Ligne " + ligne + "\\b"));
      assert.match(suite, motif);
    }
    await p.selectOption("#exemple78", "3");
    assert.equal(
      await p.locator('[data-cas78][aria-pressed="true"]').count(),
      0,
    );
    await p.selectOption("#exemple78", "0");
    await p.click("#avant78");
    assert.equal(await p.inputValue("#exemple78"), "77");
    await p.click("#apres78");
    assert.equal(await p.inputValue("#exemple78"), "0");
    assert.match(await p.innerText("#question78"), /commande/);
    await photo("modele", "#demandes78");
    await ouvrir(p, base + "/technique#pilote");
    await photo("terminal", "#pilote");
    await ouvrir(p, base + "/performances?cas=relais#comparatif");
    await p.waitForSelector("[data-graph=relais]:visible");
    await photo("comparaison", "#comparatif");
    await ouvrir(p, base + "/atelier?cas=relais");
    await p.waitForSelector("#status.ok");
    assert.equal(
      await p
        .locator(".decision-trace[open] li")
        .filter({ hasText: "agent" })
        .count(),
      2,
    );
    await ouvrir(p, base + "/atelier?cas=recours");
    await p.waitForSelector("#status.ok");
    await p.selectOption("#autorisation", "escalade");
    await p.waitForSelector("#status.ok");
    assert.match(await p.innerText("#sortie"), /Ouvrir un dossier/);
    await p.close();
    console.log("Workflow", w, "OK");
  }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  serveur?.close();
}
