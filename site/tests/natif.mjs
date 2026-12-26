import { ouvrir } from "./ouvrir.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
const serveur = process.env.PUBLIC_URL ? null : await local(0);
const base =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + serveur.address().port;
const b = await chromium.launch({ channel: "chrome" });
const erreurs = [];
mkdirSync("test-results", { recursive: true });
try {
  for (const largeur of [1440, 320, 768, 390]) {
    const p = await b.newPage({
      viewport: { width: largeur, height: 950 },
      deviceScaleFactor: largeur > 1100 ? 0.65 : 1,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("request", (r) => {
      if (r.method() !== "GET" || r.url().includes("PRIVEE"))
        erreurs.push(r.method() + " " + r.url().split("?")[0]);
    });
    const capture = async (nom, selecteur) => {
      await p.evaluate(() => document.fonts.ready);
      await p
        .locator(selecteur)
        .evaluate((e) => e.scrollIntoView({ block: "start" }));
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        nom + " " + largeur,
      );
      await p.screenshot({ path: "test-results/" + nom + largeur + ".png" });
    };
    await ouvrir(p, base + "/ia#essai-ia");
    if ([768, 390].includes(largeur)) await p.click('[data-palette="sombre"]');
    const voir = (score, service) =>
      p.waitForFunction(
        ([s, v]) =>
          document.querySelector("#score").textContent === String(s) &&
          document.querySelector("#service").textContent === v,
        [score, service],
      );
    await voir(86, "Logistique");
    await capture("message", "#essai-ia");
    await p.click("[data-phrase]:nth-child(4)");
    await voir(0, "À relire");
    assert.match(await p.innerText("#motif-ia"), /incompatibles/);
    await p.click("[data-phrase]:last-child");
    await p.waitForFunction(() =>
      document.querySelector("#motif-ia").textContent.includes("signalée"),
    );
    await p.click("[data-phrase]:first-child");
    await voir(86, "Logistique");
    await p.click('[data-profil="initial"]');
    assert.equal(await p.inputValue("#seuil-ia"), "80");
    await p.click("[data-phrase]:nth-child(2)");
    await voir(75, "À relire");
    const seuil = (n) =>
      p.locator("#seuil-ia").evaluate((e, n) => {
        e.value = n;
        e.dispatchEvent(new Event("input"));
      }, n);
    await seuil(60);
    await voir(75, "Logistique");
    await p.click("[data-phrase]:nth-child(4)");
    await voir(0, "À relire");
    await seuil(0);
    await p.fill("#phrase", 'PRIVEE, "commande"');
    await voir(67, "Logistique");
    await p.fill("#phrase", "colis facture");
    await voir(0, "À relire");
    await seuil(80);
    await p.click("[data-phrase]:last-child");
    await p.waitForFunction(() =>
      document.querySelector("#cause").textContent.includes("négation"),
    );
    await p.fill("#phrase", "");
    await voir("—", "En attente");
    await p.selectOption("#sujet-actif","qualite");
    await p.click("#qualite details summary");
    await capture("corpus", "#qualite details");
    await p.selectOption("#sujet-actif","essai-ia");
    if (largeur === 1440) {
      const donnees = JSON.parse(
        readFileSync("../docs/mesures/ia.json", "utf8"),
      );
      for (const { seuil: n, details } of donnees) {
        await seuil(n);
        for (const { message, motif, score } of details) {
          await p.fill("#phrase", message);
          await p.waitForFunction(
            ([message, motif, score]) =>
              document.querySelector("#phrase").value === message &&
              document.querySelector(".lecture-ia").dataset.etat === motif &&
              document.querySelector("#score").textContent === String(score),
            [message, motif, score],
          );
        }
      }
    }
    await ouvrir(p, base + "/projet-achats");
    const ed = p.locator("#source-projet");
    await p.waitForFunction(
      () => !document.querySelector("#source-projet").disabled,
    );
    await capture("projet", "#travail");
    const valider = async () => {
      await p.click("#tester-projet");
      await p.waitForFunction(
        () => !document.querySelector("#tester-projet").disabled,
      );
    };
    await valider();
    assert.equal(await p.locator("#controles li").count(), 8);
    assert.ok(await p.locator("#controles [data-ok=false]").count());
    await p.click("#solution-projet");
    assert.equal(await p.locator("#corrige-projet pre").count(), 2);
    await p.click("#blanc");
    await valider();
    assert.match(await p.innerText("#retour-projet"), /corriger/);
    await p.click("[data-fichier=tarif]");
    await ed.fill(readFileSync("../projets/achats/tarif.sialors", "utf8"));
    await p.click("[data-fichier=commande]");
    await ed.fill(readFileSync("../projets/achats/commande.sialors", "utf8"));
    await valider();
    assert.equal(await p.locator("#controles [data-ok=true]").count(), 8);
    await capture("corrige", "#resultat-projet");
    for (const f of ["commande", "tarif"]) {
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        p.click("[data-export=" + f + "]"),
      ]);
      assert.equal(d.suggestedFilename(), f + ".sialors");
      assert.equal(
        readFileSync(await d.path(), "utf8"),
        readFileSync("../projets/achats/" + f + ".sialors", "utf8"),
      );
    }
    await ouvrir(p, base + "/atelier?cas=tri");
    await p.waitForSelector("#status.ok");
    assert.match(await p.innerText("#explication"), /classification/);
    for (const url of [
      "/technique#api",
      "/performances#evolution",
      "/changelog#feuille",
      "/formation#lecon-15",
    ]) {
      await ouvrir(p, base + url);
      await capture(
        url.split("#")[1],
        url.includes("lecon") ? "#exercice" : "#" + url.split("#")[1],
      );
    }
    await p.close();
    console.log("Classement, projet et mesures", largeur, "OK");
  }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  serveur?.close();
}
