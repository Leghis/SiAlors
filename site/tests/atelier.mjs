import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { tous as cas } from "../contenu/bibliotheque.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
const server = process.env.PUBLIC_URL ? null : await local(0);
const url =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + server.address().port;
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 390, 320]) {
    const p = await b.newPage({
      viewport: { width, height: 950 },
      hasTouch: width < 500,
      isMobile: width < 500,
    });
    const erreurs = [];
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 200));
    });
    p.on("requestfailed", (r) =>
      console.log("Requête annulée", r.url(), r.failure()?.errorText),
    );
    p.on("response", (r) => {
      if (r.status() >= 400) console.log("HTTP", r.status(), r.url());
    });
    p.on("request", (r) => {
      if (r.method() !== "GET" || !r.url().startsWith(url))
        erreurs.push(r.url());
    });
    const wait = async () => {
      await p.waitForSelector("#status.ok,#status.erreur", { timeout: 19000 });
      return p.locator("#status").innerText();
    };
    await p.goto(url + "/formation?projet=atelier&cas=reservation&libre=1");
    assert.equal(await wait(), "3/3 tests réussis");
    assert.match(await p.locator("#sortie").innerText(), /1 changement sur 3/);
    assert.deepEqual(await p.locator("#sortie .ligne code").allTextContents(), [
      "#G12",
    ]);
    await p.click("#run");
    await wait();
    assert.deepEqual(await p.locator("#sortie .ligne code").allTextContents(), [
      "#G11",
      "#G12",
      "#G13",
    ]);
    await p.goto(url + "/atelier");
    assert.equal(await wait(), "3/3 tests réussis");
    await p.click("#compare");
    await wait();
    assert.match(await p.locator("#sortie").innerText(), /2 changements sur 6/);
    assert.deepEqual(await p.locator("#sortie .ligne code").allTextContents(), [
      "#43",
      "#44",
    ]);
    await p.screenshot({
      path: "test-results/atelier" + width + ".png",
      fullPage: width < 500,
    });
    const zone = p.locator("#programme");
    const original = await zone.inputValue();
    await zone.fill(original.replace(">=", ">"));
    await p.keyboard.press("Control+Enter");
    assert.match(await wait(), /2\/3/);
    await zone.fill(original.replace(">= 2 h", ">= 2"));
    await p.click("#run");
    assert.match(await wait(), /durée invalide/);
    await zone.fill(original);
    await p.click("#run");
    assert.match(await wait(), /3\/3/);
    for (const c of cas.slice(1)) {
      await p.selectOption("#scenario", c.id);
      assert.equal(await wait(), "3/3 tests réussis");
      const w = await p.evaluate(() => [document.body.scrollWidth, innerWidth]);
      assert.equal(w[0], w[1]);
    }
    // Modifier uniquement les faits. Le verdict dépend du moteur embarqué.
    const csv = p.locator("#lot");
    const chargerCas = async (id) => {
      await p.selectOption("#scenario", id);
      assert.equal(await wait(), "3/3 tests réussis");
    };
    const simuler = async (data) => {
      await csv.fill(data);
      await p.click("#run");
      return wait();
    };
    const avis = p.locator("#sortie .ligne");
    await chargerCas("echeance");
    assert.match(
      await simuler("id,expiration,renouvele\nC1,2027-02-29,faux"),
      /date civile/,
    );
    assert.match(
      await simuler("id,expiration,renouvele\nC2,2028-02-29,faux"),
      /3\/3/,
    );
    await chargerCas("qualite");
    assert.match(
      await simuler("id,controlees,defauts\nQ1,200,4\nQ2,200,201"),
      /METIER.COMPTAGE/,
    );
    assert.equal(await avis.count(), 0);
    await chargerCas("export");
    await p.selectOption("#autorisation", "partage");
    assert.match(await wait(), /3\/3/);
    assert.match(await p.locator("#explication").innerText(), /accordée/);
    await csv.fill("id,masque,lignes\nE5,vrai,121");
    assert.equal(await p.locator("#autorisation").inputValue(), "");
    await p.click("#run");
    await wait();
    assert.match(await p.locator("#explication").innerText(), /refusée/);
    const trafic = [];
    p.context().on("request", (r) => {
      // Chrome peut relire l’icône quand le scénario change l'adresse.
      if (
        r.method() === "GET" &&
        r.url() === url + "/signe.svg" &&
        !r.postData()
      )
        return;
      trafic.push(r.url());
    });
    await chargerCas("reservation");
    assert.match(await zone.inputValue(), /invités > \$capacité/);
    assert.match(await avis.nth(1).innerText(), /Chercher une autre salle/);
    assert.equal(
      await simuler("id,capacité,invités\nD2,14,13"),
      "3/3 tests réussis",
    );
    assert.match(await avis.first().innerText(), /conserver/);
    await chargerCas("assistant");
    assert.equal(
      await simuler('id,opération\n"test,1",suppression'),
      "3/3 tests réussis",
    );
    assert.match(await avis.first().innerText(), /Demander un accord/);
    await chargerCas("devis");
    const entete = "id,remise,sur_mesure\n";
    assert.equal(
      await simuler(entete + "1,14.999999,faux\n2,15,faux\n3,100.01,faux"),
      "3/3 tests réussis",
    );
    assert.match(await avis.nth(0).innerText(), /conserver/);
    assert.match(await avis.nth(1).innerText(), /Relecture commerciale/);
    assert.match(await avis.nth(2).innerText(), /vérifier/);
    assert.match(
      await simuler(entete + "1,15,faux\n2,15.0000001,faux"),
      /décimal/,
    );
    assert.equal(await avis.count(), 0);
    assert.match(
      await simuler(entete + "1,15,faux\n1,12,vrai"),
      /identifiant répété/,
    );
    assert.equal(await avis.count(), 0);
    await chargerCas("reparation");
    const devis = await zone.inputValue();
    assert.match(devis, /module atelier/);
    assert.match(await avis.nth(0).innerText(), /conserver/);
    assert.match(await avis.nth(1).innerText(), /Demander un accord/);
    assert.match(await avis.nth(2).innerText(), /vérifier/);
    await zone.fill(devis.replace("> $plafond", ">= $plafond"));
    await p.click("#compare");
    assert.match(await wait(), /2\/3/);
    assert.equal(await avis.count(), 1);
    assert.match(await avis.first().innerText(), /#D1/);
    await zone.fill(devis.replace("montant + 2.50", "montant / 0"));
    await p.click("#run");
    assert.match(await wait(), /division par zéro/);
    assert.match(await p.locator("#sortie").innerText(), /module atelier/);
    assert.equal(await avis.count(), 0);
    await zone.fill(devis.replace("utiliser atelier", "utiliser absent"));
    await p.click("#run");
    assert.match(await wait(), /absent/);
    await zone.fill(devis);
    assert.equal(
      await simuler('id,montants,plafond\nD2,"[20.00,0.00,30.00]",55.00'),
      "3/3 tests réussis",
    );
    assert.match(await avis.first().innerText(), /conserver/);
    assert.deepEqual(trafic, []);
    assert.deepEqual(erreurs, []);
    console.log("Atelier", width, "OK");
    await p.close();
  }
} finally {
  await b.close();
  server?.close();
}
