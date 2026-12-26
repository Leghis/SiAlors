import { ouvrir } from "./ouvrir.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
const s = process.env.PUBLIC_URL ? null : await local(0);
const base = process.env.PUBLIC_URL || "http://127.0.0.1:" + s.address().port;
const b = await chromium.launch({ channel: "chrome" }),
  erreurs = [];
try {
  for (const w of [1440, 320, 768]) {
    const p = await b.newPage({
      viewport: { width: w, height: 940 },
      reducedMotion: "reduce",
      hasTouch: w < 400,
    });
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("request", (r) => {
      if (r.method() !== "GET" || !r.url().startsWith(base + "/"))
        erreurs.push(r.url());
    });
    p.setDefaultTimeout(17000);
    const voir = async (url) => {
      const r = await ouvrir(p, base + url);
      assert.equal(r.status(), 200);
      await p.evaluate(() => document.fonts.ready);
      assert.equal(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
        true,
        url + " " + w,
      );
    };
    const lire = async (sel, t) =>
      p.waitForFunction(
        ([n, v]) => document.querySelector(n).textContent.includes(v),
        [sel, t],
      );
    const quiz = async () => {
      const qs = await p.locator("[data-question]").all();
      assert.equal(qs.length, 4);
      for (const q of qs) {
        const ok = Number(await q.getAttribute("data-question"));
        await q
          .locator("button")
          .nth(1 - ok)
          .click();
        assert.match(await q.locator("[role=status]").innerText(), /Relisez/);
        await q.locator("button").nth(ok).click();
        assert.match(
          await q.locator("[role=status]").innerText(),
          /Bonne réponse/,
        );
      }
      await lire("[data-total]", "4 / 4");
    };
    await voir("/decision#calcul");
    if (w < 1000) await p.click("[data-palette=sombre]");
    await lire("#verdict10", "Un accord");
    assert.match(await p.innerText("#prix10"), /8 × 200/);
    await p.click("#reserve10-choix");
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("Enter");
    await lire("#verdict10", "Deux accords");
    assert.match(await p.innerText("#prix10"), /13 × 200/);
    await p.click("#jours10-choix");
    await p.locator(".options-sa:visible [role=option]").last().click();
    await lire("#verdict10", "Suspendu");
    await lire("#prix10", "Aucun engagement");
    await p.selectOption("#jours10", "7");
    await lire("#verdict10", "Deux accords");
    await p.selectOption("#stock10", "0");
    await lire("#offre10", "dépasse");
    await quiz();
    await voir("/compilateur#compiler");
    const executer = async (t) => {
      await p.click("#compiler10");
      await lire("#sortie10", t);
    };
    await executer("8");
    await p.click("#instructions10 summary");
    assert.match(await p.innerText("#instructions10 pre"), /SIA2/);
    await p.click('[data-code10="1"]');
    await executer("33");
    await p.click('[data-code10="3"]');
    await executer("8");
    assert.equal(await p.innerText("#sortie10"), "8");
    await p.click('[data-code10="2"]');
    await executer("À corriger");
    assert.match(await p.innerText("#diagnostic10"), /ligne 3/);
    await p.fill("#essai10", 'programme test1\nafficher "<img src=x>"\nfin');
    await p.click(".formater-sa");
    await lire(".formater-sa", "Formaté");
    assert.match(await p.inputValue("#essai10"), /\n  afficher /);
    assert.equal(await p.locator(".miroir-sa img").count(), 0);
    await executer("<img src=x>");
    assert.equal(await p.locator("#sortie10 img").count(), 0);
    await quiz();
    await voir("/ia#terrain");
    await p.click('[data-sms10="apprendre"]');
    await lire("#sms-apprendre", "743");
    assert.equal(await p.locator("#sms-politique").isVisible(), false);
    await p.click('[data-sms10="politique"]');
    await lire("#sms-politique", "745");
    await voir("/performances#duel-interne");
    for (const [id, n] of [
      ["compilation", 9],
      ["algorithme", 2],
      ["execution", 6],
    ]) {
      await p.locator(`[data-phase10="${id}"]`).press("Enter");
      assert.equal(
        await p.locator("[data-table10]:visible tbody tr").count(),
        n,
      );
      assert.equal(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
        true,
      );
    }
    await p.selectOption("#sujet-actif","lots-repetes");
    await p.locator('[data-cas10="1"]').press("Enter");
    await p.locator('[data-lots10="100"]').press("Space");
    await lire("[data-sujet10]", "Médianes · 100 lots");
    await lire("[data-lecture10]", "passe devant");
    assert.equal(await p.locator(".trait10").count(), 4);
    await p.click('[data-lots10="1"]');
    await lire("[data-sujet10]", "Premier lot");
    await lire("[data-lecture10]", "déjà plus basse");
    await p.locator('[data-cas10="0"]').press("Space");
    await lire("[data-lecture10]", "Go direct reste");
    await p.selectOption("#sujet-actif","valeurs-melangees");
    await p.locator('[data-flux10="commandes"]').press("Enter");
    assert.equal(
      await p.locator("#flux10-commandes:visible tbody tr").count(),
      5,
    );
    await p.click('[data-flux10="capteurs"]');
    assert.equal(
      await p.locator("#flux10-capteurs:visible tbody tr").count(),
      6,
    );
    for (const id of [
      "froid",
      "expeditions",
      "energie",
      "retards",
      "stock",
      "attente",
      "equipes",
      "report",
      "cartons",
      "thermostat",
    ]) {
      await p.locator(`[data-flux10="${id}"]`).press("Enter");
      assert.equal(
        await p.locator(`#flux10-${id}:visible tbody tr`).count(),
        5,
      );
    }
    const nombreFlux = await p.locator("[data-flux10]").count();
    assert.equal(nombreFlux, 12);
    await p.selectOption("#sujet-actif","latences");
    assert.match(
      await p.innerText(`a[href="/latences.json"]`),
      /43\s200 mesures/,
    );
    for (const id of ["maximum", "p95", "p50", "p99"]) {
      await p.locator(`[data-rang10="${id}"]`).press("Space");
      assert.equal(
        await p.locator(`#rang-${id}:visible .rang10`).count(),
        3 * nombreFlux,
      );
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
      );
    }
    assert.equal(await p.locator("#confirmer tbody tr").count(), 9);
    await p.selectOption("#sujet-actif","rafales");
    for (const i of [5, 0, 1, 4, 2, 3]) {
      const bouton = p.locator(`[data-vague7="${i}"]`);
      await bouton.press(i % 2 ? "Enter" : "Space");
      assert.equal(await bouton.getAttribute("aria-pressed"), "true");
      assert.equal(await p.locator(`#vague-${i}:visible .rang10`).count(), 3);
      assert.equal(await p.locator("#rafales [data-delai]:visible").count(), 1);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
      );
    }
    await p.selectOption("#sujet-actif","livraison");
    for (const n of ["achats", "compilateur", "colisage"]) {
      await p.locator(`[data-commande10="${n}"]`).press("Space");
      assert.equal(
        await p.locator(`#commande-${n}:visible .rang10`).count(),
        4,
      );
    }
    await p.selectOption("#sujet-actif","sources");
    for (const n of [1, 16, 128]) {
      await p.locator(`[data-source10="${n}"]`).press("Enter");
      assert.equal(await p.locator(`#source-${n}:visible .rang10`).count(), 2);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
      );
    }
    await voir("/guide#mesures-fichier");
    for (const id of ["douzaine", "thermostat"]) {
      await p.selectOption("#sujet-actif",id);
      const solution = p.locator(`#${id} + p + details`);
      await solution.locator("summary").press("Enter");
      assert.ok(await solution.locator("pre").isVisible());
    }
    await p.selectOption("#sujet-actif","mesures-fichier");
    await p
      .locator("#mesures-fichier ~ details summary")
      .first()
      .press("Space");
    assert.ok(
      await p
        .getByText("Le résultat est", { exact: false })
        .first()
        .isVisible(),
    );
    await voir("/formation#projets");
    await p.locator(".liste-projets summary").last().press("Enter");
    await p.waitForSelector(".liste-projets details:last-child[open]");
    assert.equal(await p.locator(".liste-projets details[open]").count(),1);
    assert.deepEqual(
      (await p.locator("[data-progres]").allInnerTexts()).slice(2),
      ["4 / 4", "4 / 4"],
    );
    await voir("/guide");
    await p.click("[data-mot]:nth-child(4)");
    await lire("#sens", "entier");
    await voir("/ia#intentions");
    await lire("#resume10", "163 erreurs");
    await p.selectOption("#seuil10", "0");
    await lire("#resume10", "452 erreurs");
    await p.selectOption("#mode10", "renforcer");
    assert.equal(await p.locator("[data-langue10]").count(), 6);
    await voir("/performances#duel");
    assert.equal(
      await p.locator("select").count(),
      await p.locator("button.select-sa").count(),
    );
    await p.click("#choix-duel-choix");
    await p.keyboard.press("Home");
    await p.keyboard.press("Escape");
    assert.equal(await p.inputValue("#choix-duel"), "relais");
    await p.click("#choix-duel-choix");
    await p.keyboard.press("Home");
    await p.keyboard.press("Enter");
    assert.equal(await p.inputValue("#choix-duel"), "site");
    await voir("/services#apprendre");
    await p.waitForFunction(
      () =>
        Math.abs(
          document.querySelector("#apprendre").getBoundingClientRect().top,
        ) < 180,
    );
    await voir("/cas/qualite");
    for (const i of [0, 1, 2]) {
      await p.click('[data-choice="' + i + '"]');
      assert.equal(
        await p.getAttribute(".execution-sa", "data-ligne"),
        await p.getAttribute("[data-etape]:visible", "data-numero"),
      );
    }
    await voir("/programmes");
    const ed = p.locator("#source08");
    await ed.fill(
      "programme test1\n" +
        '  afficher "un texte qui peut se prolonger et changer de ligne"\n'.repeat(
          30,
        ) +
        "fin",
    );
    await ed.evaluate((x) => {
      x.scrollTop = x.scrollHeight;
    });
    await p.waitForTimeout(140);
    const tailles = await p.evaluate(() =>
      ["#source08", ".miroir-sa"].map((s) => {
        const el = document.querySelector(s);
        return [el.scrollHeight, el.scrollTop];
      }),
    );
    assert.ok(
      tailles[0].every((n, j) => Math.abs(n - tailles[1][j]) < 3),
      JSON.stringify(tailles),
    );
    await p.close();
  }
  assert.deepEqual(erreurs, []);
  console.log(
    "Ateliers, droits, correction de code, choix clavier et tactile, 8 exercices et progression vérifiés.",
  );
} finally {
  await b.close();
  s?.close();
}
