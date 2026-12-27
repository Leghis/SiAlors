// Contrôler la structure du plan, sa reprise et la construction des projets.
import { bases, parcoursProgrammes, parcoursRegles } from "../src/bases.mjs";
import { lecons } from "../src/lecons.mjs";
import { local } from "../serveur.mjs";
import { ouvrir, lancerNavigateur } from "./ouvrir.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const srv = process.env.PUBLIC_URL ? null : await local(0);
const adresse =
  (process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port) +
  "/formation";
const nav = await lancerNavigateur(),
  erreurs = [];
const dir = mkdtempSync(join(tmpdir(), "sa-export-"));
try {
  for (const width of [320, 1360]) {
    const p = await nav.newPage({
      viewport: { width, height: 880 },
      hasTouch: width < 500,
      reducedMotion: "reduce",
      acceptDownloads: true,
    });
    p.setDefaultTimeout(18000);
    p.on("pageerror", (e) => erreurs.push(e.message));
    if (width === 320)
      await p.addInitScript(() =>
        localStorage.setItem("sialors.theme", "sombre"),
      );
    const plan = p.locator("#plan-cours");
    await ouvrir(p, adresse);
    assert.equal(await plan.locator(".chapitre").count(), 17);
    assert.equal(await plan.locator(".prerequis").count(), 15);
    let indice = 0;
    for (const [track, activites, nom] of [
      [parcoursProgrammes, bases, "etape"],
      [parcoursRegles, lecons, "lecon"],
    ]) {
      let debut = 0,
        prec = -1;
      for (const [fin, titre, niveau, objectif, avant] of track) {
        const degre = ["Découverte", "Pratique", "Avancé", "Projet"].indexOf(
          niveau,
        );
        assert.ok(
          degre >= 0 && degre >= prec && fin > debut && fin <= activites.length,
        );
        prec = degre;
        const ch = plan.locator(".chapitre").nth(indice++);
        assert.ok((await ch.locator("summary").textContent()).includes(titre));
        const but = await ch.locator(".objectif-cours").textContent();
        assert.ok(but.includes(niveau) && but.includes(objectif));
        if (avant) {
          const [type, k] = avant.split("-");
          assert.ok(type === nom && Number(k) > 0 && Number(k) <= debut);
          assert.equal(
            await ch.locator(".prerequis").getAttribute("href"),
            "#" + avant,
          );
        }
        const liens = ch.locator("a:not(.prerequis)");
        assert.equal(await liens.count(), fin - debut);
        for (let j = debut; j < fin; j++) {
          assert.equal(
            await liens.nth(j - debut).getAttribute("href"),
            "#" + nom + "-" + (j + 1),
          );
          assert.equal(
            await liens
              .nth(j - debut)
              .locator("span")
              .first()
              .textContent(),
            activites[j].titre,
          );
        }
        debut = fin;
      }
      assert.equal(debut, activites.length);
    }
    for (const id of ["etape-46", "etape-54", "lecon-21", "lecon-24"]) {
      await ouvrir(p, adresse + "#" + id);
      if (width === 320) {
        await p.locator("#plan-mobile").press("Enter");
        await p.waitForFunction(() => {
          const a = document
            .querySelector("#plan-cours [aria-current]")
            ?.getBoundingClientRect();
          const b = document
            .querySelector("#plan-cours")
            .getBoundingClientRect();
          return a?.height > 0 && a.top >= b.top && a.bottom <= b.bottom + 1;
        });
      }
      assert.equal(
        await plan.locator("[aria-current]").getAttribute("href"),
        "#" + id,
      );
      const ref = plan.locator("details[open] .prerequis");
      const ancre = await ref.getAttribute("href");
      await ref.click();
      await p.waitForURL(adresse + ancre);
      await p.waitForFunction(
        (h) => document.querySelector("#plan-cours [aria-current]")?.hash === h,
        ancre,
      );
      if (width === 320) assert.equal(await plan.isVisible(), false);
    }
    await ouvrir(p, adresse + "#lecon-1");
    await p.fill("#reponse", lecons[0].solution);
    await p.click("#corriger");
    await p.waitForSelector("#retour[data-etat=ok]");
    await ouvrir(p, adresse);
    await p.click("#continuer");
    await p.waitForURL(adresse + "#lecon-2");
    for (let n = 46; n <= 54; n++) {
      if (width === 320 && n !== 46 && n !== 54) continue;
      await ouvrir(p, adresse + "#etape-" + n);
      const x = bases[n - 1];
      await p.fill("#essai-base", x.solution);
      await p.click("#lancer-base");
      await p.waitForSelector(".retour-base[data-etat=ok]");
      await p.click("#export-base summary");
      const telecharger = async (id, nom) => {
        const [d] = await Promise.all([
          p.waitForEvent("download"),
          p.click("#export-" + id),
        ]);
        assert.equal(d.suggestedFilename(), nom);
        return readFileSync(await d.path(), "utf8");
      };
      const source = await telecharger("si", "calcul.sialors");
      assert.equal(source, x.solution.trimEnd() + "\n");
      const c = await telecharger("c", "calcul.c");
      const cli = resolve("../bin/siac");
      const f = join(dir, "programme.sialors");
      const cible = join(dir, "programme" + width + "-" + n);
      writeFileSync(f, x.solution);
      // Ne compiler que la source locale connue. Comparer intégralement
      // le fichier téléchargé avant d'accepter la démonstration.
      execFileSync(cli, ["emettre-c", f, cible + ".c"]);
      assert.equal(c, readFileSync(cible + ".c", "utf8"));
      if (!process.env.PUBLIC_URL && width === 1360) {
        execFileSync(cli, ["natif", f, cible]);
        assert.equal(
          execFileSync(cible, [], { encoding: "utf8" }).trim(),
          x.sortie,
        );
      }
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    }
    await p.close();
  }
  assert.deepEqual(erreurs, []);
  console.log(
    "17 chapitres, 78 activités, 15 rappels, plan mobile, reprise et 9 doubles exports vérifiés.",
  );
} finally {
  await nav.close();
  srv?.close();
  rmSync(dir, { recursive: true, force: true });
}
