import { ouvrir } from "./ouvrir.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { lecons } from "../src/lecons.mjs";
import { comparables, mesures } from "../contenu/mesures.mjs";
mkdirSync("test-results", { recursive: true });
const serveur = process.env.PUBLIC_URL ? null : await local(0);
const base =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + serveur.address().port;
const b = await chromium.launch({ channel: "chrome" });
const erreurs = [];
try {
  for (const largeur of [1440, 390, 320, 960]) {
    const p = await b.newPage({
      viewport: { width: largeur, height: largeur > 1000 ? 960 : 870 },
      deviceScaleFactor: largeur > 1000 ? 0.65 : 1,
      hasTouch: largeur < 600,
      reducedMotion: largeur === 1440 ? "no-preference" : "reduce",
    });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) erreurs.push(r.url());
    });
    const voir = async (chemin) => {
      const r = await ouvrir(p, base + chemin);
      assert.equal(r.status(), 200);
      await p.evaluate(() => document.fonts.ready);
      const debord = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "body,main,.wrap,pre,.ouverture,header,.graphes,.piste,.aiguillage,.snippet,.lecture",
          ),
        ]
          .filter((n) => n.scrollWidth > n.clientWidth + 2)
          .map((n) => [n.nodeName, n.className, n.scrollWidth, n.clientWidth]),
      );
      if (debord.length) erreurs.push([chemin, largeur, debord]);
      assert.equal(await p.locator("h1:visible").count(), 1);
    };
    const capture = async (nom) => {
      if (process.env.CAPTURES)
        await p.screenshot({ path: `test-results/05-${nom}-${largeur}.png` });
    };
    await voir("/");
    const symbole = p.locator(".couverture .monogram .brand-art");
    assert.ok(await symbole.isVisible());
    assert.equal(await symbole.locator("g path").count(), 14);
    assert.equal(await symbole.locator("circle").count(), 1);
    assert.equal(await p.locator("#comprendre [data-essai]").count(), 4);
    assert.equal(await p.locator("#exemples article").count(),12);
    assert.equal(await p.locator("#principe img").count(),1);
    assert.equal(await p.locator("#navigation a:visible").count(),3);
    if (largeur === 1440) await p.waitForTimeout(1480);
    await capture("accueil");
    if (largeur === 1440) {
      await p.locator('header [data-index]').focus()
      await p.keyboard.press("Enter")
      assert.ok(await p.locator("#index-site").isVisible())
      await p.keyboard.press("Escape")
      await p.waitForSelector("#index-site",{state:"hidden"})
      await p.click('[data-palette="sombre"]');
      await p.waitForSelector("html[data-theme=sombre]");
      await p.waitForTimeout(620);
      await capture("nuit");
      await p.click('[data-palette="clair"]');
      await p.waitForSelector("html[data-theme=clair]");
      await p.waitForTimeout(610);
    } else {
      await capture("menu");
      await p.click('header a[href="/formation"]');
      await p.waitForURL("**/formation");
    }
    for (const nom of [
      "priorite",
      "pourquoi",
      "ia",
      "securite",
      "automatisation",
      "technique",
      "guide",
      "cas-usage",
      "cas/diffusion",
      "changelog",
      "performances",
      "formation",
    ]) {
      await voir("/" + nom);
      await capture(nom.replace("/", "-"));
      if (nom === "securite") {
        await p.click('[data-droit="oui"]');
        await p.waitForFunction(
          () =>
            document.querySelector(".etat-droit").innerText ===
            "Relecture externe",
        );
        await p.click('[data-droit="non"]');
        assert.equal(await p.locator(".etat-droit").innerText(), "Vérifier");
        await p.selectOption("#sujet-actif","accord");
        const geste = async (id, etat) => {
          await p.click('[data-geste="' + id + '"]');
          await p.waitForSelector('#accord[data-statut="' + etat + '"]', {
            timeout: 20000,
          });
        };
        await geste("approuver", "accord");
        await geste("utiliser", "utilise");
        await geste("utiliser", "refus");
        assert.match(
          await p.locator("#avis-accord").innerText(),
          /déjà utilisé/,
        );
        await geste("reset", "debut");
        await geste("approuver", "accord");
        await geste("modifier", "modifie");
        assert.equal(await p.locator("#lignes").innerText(), "121");
        await geste("utiliser", "refus");
        assert.match(await p.locator("#avis-accord").innerText(), /modifiée/);
        await capture("modification");
        await geste("reset", "debut");
        await geste("approuver", "accord");
        await geste("revoquer", "revoque");
        await geste("utiliser", "refus");
        assert.match(await p.locator("#avis-accord").innerText(), /révoqué/);
        await geste("reset", "debut");
      }
      if (nom === "changelog") {
        await p.selectOption("#edition", "0.2.0");
        assert.equal(await p.locator(".relecture-version:visible").count(), 1);
      }
      if (nom === "performances") {
        await p.selectOption("#sujet-actif","rejouer");
        for (const n of [1, 2, 5, 10, 50]) {
          await p.selectOption("#passages", String(n));
          assert.match(
            await p.locator("[data-passages]:visible strong").innerText(),
            n * mesures.tempsBrut < mesures.preparation + n * mesures.relecture
              ? /directe/
              : /Préparer/,
          );
        }
        await p.selectOption("#sujet-actif","comparatif");
        for (const c of comparables) {
          await p.selectOption("#banc", c.id);
          assert.equal(
            await p
              .locator(".graphes figure:visible")
              .getAttribute("data-graph"),
            c.id,
          );
          assert.equal(
            await p.locator(".graphes figure:visible .barre").count(),
            4,
          );
        }
        await p
          .locator("#comparatif")
          .evaluate((n) => n.scrollIntoView({ behavior: "instant" }));
        await p.waitForTimeout(580);
        await capture("graphes");
      }
    }
    if (largeur === 1440 || largeur === 390) {
      if(largeur<928)await p.click("#plan-mobile");
      await p.click('a[href="#depart"]');
      await p.click('[data-reponse="oui"]');
      assert.match(await p.locator("#raison-trajet").innerText(), /plus/);
      await p.click('[data-reponse="non"]');
      assert.match(await p.locator("#raison-trajet").innerText(), /Exact/);
      await p.click('.premier-pas a[href="#lecon-1"]');
      await p.click("#corriger");
      await p.waitForSelector("#retour[data-etat=erreur]");
      for (const [i, l] of lecons.entries()) {
        assert.equal(await p.locator("#objectif").innerText(), l.titre);
        await p.click("#lecture-regle summary");
        await p.waitForSelector("#pas-regle li");
        assert.ok((await p.innerText("#sens-regle")).length > 50);
        await p.click("#lecture-regle summary");
        await p.click(".exercice .indice summary");
        assert.ok(await p.locator("#indice").isVisible());
        if (i > 0) {
          await p.click("#corriger");
          await p.waitForSelector("#retour[data-etat=erreur]");
        }
        await p.click("#solution");
        assert.equal(await p.locator("#reponse").inputValue(), l.solution);
        await p.click("#corriger");
        await p.waitForSelector("#retour[data-etat=solution]");
        assert.ok(await p.locator("#suivant").isDisabled())
        await p.click("#solution");
        assert.equal(await p.inputValue("#reponse"),l.saisie)
        await p.fill("#reponse",l.solution);
        await p.click("#corriger");
        await p.waitForSelector("#retour[data-etat=ok]");
        assert.equal(await p.locator("#situations .bon").count(), 2);
        assert.ok(await p.locator("#acquis-explication").isVisible());
        if (i + 1 < lecons.length) {
          await p.click("#suivant");
          await p.waitForFunction(
            (n) => document.querySelector("#objectif").innerText === n,
            lecons[i + 1].titre,
          );
        }
      }
      await p.reload();
    await p.waitForSelector("html[data-pret]");
      await p.waitForSelector("#certitude:not([hidden])");
      assert.equal(
        await p.locator("#cours-index .acquis").count(),
        lecons.length,
      );
      await voir("/atelier?cas=diffusion");
      await p.waitForSelector("#status.ok");
      assert.match(await p.locator("#explication").innerText(), /refusée/);
      await p.selectOption("#autorisation", "diffusion_externe");
      await p.waitForSelector("#status.ok");
      assert.match(await p.locator("#explication").innerText(), /accordée/);
      await p.click("#compare");
      await p.waitForSelector("#status.ok");
      assert.equal(await p.locator("#sortie .ligne").count(), 1);
      await p.click("#journal summary");
      await p.click("#vider");
      assert.equal(await p.locator("#traces details").count(), 0);
      await p.reload();
    await p.waitForSelector("html[data-pret]");
      await p.waitForSelector("#status.ok");
      assert.equal(await p.locator("#autorisation").inputValue(), "");
      await capture("atelier");
    }
    await p.close();
    console.log("Édition", largeur, "OK");
  }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  serveur?.close();
}
