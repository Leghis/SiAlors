import { ouvrir } from "./ouvrir.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { mesures, temps } from "../contenu/mesures.mjs";
import { supportRC, victoires } from "../contenu/defis.mjs";
import { tous } from "../contenu/bibliotheque.mjs";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("test-results", { recursive: true });
const server = process.env.PUBLIC_URL ? null : await local(0);
const url =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + server.address().port;
const b = await chromium.launch({ channel: "chrome" });
try {
  const erreurs = [];
  for (const width of [1440, 390, 320]) {
    const p = await b.newPage({
      viewport: { width, height: 900 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(13000);
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") erreurs.push(m.text().slice(0, 160));
    });
    async function voir(path) {
      const response = await ouvrir(p, url + path, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(response.status(), 200, path);
      await p.evaluate(() => document.fonts.ready);
      assert.equal(await p.locator("h1:visible").count(), 1, path);
      const large = await p.evaluate(
        () => document.body.scrollWidth > innerWidth + 2,
      );
      if (large) erreurs.push([path, width, "débordement"]);
    }
    await voir("/");
    const theme = () => p.locator("html").getAttribute("data-theme");
    assert.equal(await theme(), "clair");
    await p.locator("[data-palette=sombre]").focus();
    await p.keyboard.press("Enter");
    assert.equal(await theme(), "sombre");
    await p.reload();
    await p.waitForSelector("html[data-pret]");
    assert.equal(await theme(), "sombre");
    await voir("/cas-usage");
    assert.equal(await theme(), "sombre");
    await p.fill("#recherche", "equipe");
    assert.ok((await p.locator(".directory a:visible").count()) > 0);
    await p.fill("#recherche", "aucunexempleici");
    assert.ok(await p.locator("#vide").isVisible());
    await p.click("#effacer");
    const liens = p.locator(".directory a:visible");
    const trouves = [];
    for (let i = 0; i < Math.ceil(tous.length / 8); i++) {
      if (i) await p.click("#cas-apres");
      assert.ok((await liens.count()) <= 8);
      trouves.push(
        ...(await liens.evaluateAll((liste) =>
          liste.map((a) => new URL(a.href).searchParams.get("exemple")),
        )),
      );
    }
    assert.deepEqual(
      trouves,
      tous.map((c) => c.id),
    );
    assert.ok(await p.isDisabled("#cas-apres"));
    await p.click("#cas-avant");
    await p.fill("#recherche", "salle");
    assert.ok(
      await p
        .locator('.directory a[href="/formation?exemple=reservation"]')
        .isVisible(),
    );
    await p.click("#effacer");
    assert.ok(await p.isDisabled("#cas-avant"));
    await p.selectOption("#famille", "IA et contenu");
    assert.equal(
      await p.locator(".directory a:visible").count(),
      tous.filter((c) =>
        [
          "ia",
          "assistant",
          "synthese",
          "publication",
          "diffusion",
          "tri",
          "recours",
          "relais",
        ].includes(c.id),
      ).length,
    );
    await p.click(".directory a:visible");
    await p.waitForURL("**/formation?exemple=ia");
    assert.equal(await theme(), "sombre");
    await p.click('a[href="/formation?projet=atelier&cas=ia"]');
    await p.waitForSelector("#status.ok");
    assert.equal(await p.locator("#scenario").inputValue(), "ia");
    await p.click("[data-palette=clair]");
    assert.equal(await theme(), "clair");
    await voir("/priorite");
    await p.click('[data-delay="3"]');
    assert.equal(
      await p.locator(".transfert").getAttribute("href"),
      "/formation?projet=atelier&cas=support&seuil=3",
    );
    await p.click(".transfert");
    await p.waitForSelector("#status.ok");
    assert.equal(await p.locator(".ligne").count(), 1);
    assert.ok((await p.locator(".ligne").textContent()).includes("#44"));
    await voir("/performances");
    assert.equal(await p.inputValue("#sujet-actif"), "autonomie");
    const calculs = p.locator("#autonomie");
    assert.ok(await calculs.isVisible());
    assert.equal(await calculs.locator("table").count(), 4);
    assert.equal(
      await calculs.locator('a[href*="programme=conduite"]').getAttribute("href"),
      "/?programme=conduite#comprendre",
    );
    await calculs.locator("details").first().locator("summary").click();
    assert.ok(await calculs.locator("table").nth(1).isVisible());
    await p.selectOption("#sujet-actif", "relais");
    assert.equal(await p.inputValue("#sujet-actif"), "relais");
    assert.ok(await p.locator("#relais").isVisible());
    assert.equal(await p.locator("#relais table").count(), 5);
    await p.selectOption("#sujet-actif", "donnees");
    assert.equal(await p.inputValue("#sujet-actif"), "donnees");
    assert.ok(await p.locator("#donnees").isVisible());
    await p.selectOption("#sujet-actif", "duel");
    await p.click("#duel ~ .aide-longue summary");
    assert.ok(
      (await p.locator(".chrono-hero").innerText()).includes(
        temps(supportRC.SiAlors4.p50),
      ),
    );
    const rangs = await p.locator(".stats strong").allInnerTexts();
    assert.deepEqual(
      rangs.map((s) => parseInt(s, 10)),
      [1, 2, 4].map(victoires),
    );
    await p.selectOption("#sujet-actif", "methode");
    assert.ok((await p.locator("#methode").innerText()).includes(mesures.cite));
    assert.ok((await p.locator("#methode").innerText()).includes("0.9.0"));
    assert.equal(await theme(), "clair");
    await p.selectOption("#sujet-actif", "mesurer");
    for (const [n, nb] of width === 1440
      ? [
          [100, 0],
          [1000, 480],
          [10000, 4960],
        ]
      : [[10000, 4960]]) {
      await p.selectOption("#volume", String(n));
      await p.click("#mesure");
      await p.waitForSelector("#chrono strong");
      const line = (await p.locator("#chrono p").innerText()).replace(
        /(\d)\s+(?=\d)/g,
        "$1",
      );
      assert.ok(line.includes(nb + " décisions"), line);
    }
    console.log(width, await p.locator("#chrono").innerText());
    await p.screenshot({ path: "test-results/mesure" + width + ".png" });
    for (const path of [
      "/automatisation",
      "/securite",
      "/technique",
      "/guide",
      "/atelier",
    ]) {
      await voir(path);
    }
    for (const c of server
      ? tous
      : tous.filter((c) =>
          [
            "support",
            "ia",
            "reservation",
            "devis",
            "assistant",
            "reparation",
            "echeance",
            "export",
            "qualite",
          ].includes(c.id),
        )) {
      await voir("/cas/" + c.id);
      assert.equal(await p.locator("[data-choice]").count(), 3);
      for (const i of [0, 2, 1]) {
        await p.locator('[data-choice="' + i + '"]').click();
        assert.equal(
          await p.locator("#decision-cas").innerText(),
          c.resultats[i][0],
        );
      }
      assert.equal(
        await p.locator("#modifier-cas").first().getAttribute("href"),
        "/formation?projet=atelier&cas=" + c.id,
      );
    }
    await p.close();
  }
  assert.deepEqual(erreurs, []);
  console.log("Parcours, sélecteur de thème, recherche, fiches et mesures OK");
} finally {
  await b.close();
  server?.close();
}
