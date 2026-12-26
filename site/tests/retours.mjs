import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { local } from "../serveur.mjs";
const fichier = process.argv[2];
const repertoire = mkdtempSync(join(tmpdir(), "si-retours-"));
const srv = fichier || process.env.PUBLIC_URL ? null : await local(0);
const url = fichier
  ? pathToFileURL(resolve(fichier)).href
  : (process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port) +
    "/retours";
const b = await lancerNavigateur();
try {
  for (const [w, theme] of [
    [1360, "clair"],
    [320, "sombre"],
    [320, "clair"],
    [820, "clair"],
    [390, "clair"],
    [1360, "sombre"],
  ]) {
    const p = await b.newPage({
      viewport: { width: w, height: 960 },
      reducedMotion: "reduce",
      hasTouch: w < 500,
      offline: !!fichier,
    });
    const erreurs = [];
    p.on("pageerror", (e) => erreurs.push(String(e)));
    p.on("console", (e) => {
      if (e.type() === "error") erreurs.push(e.text().slice(0, 140));
    });
    p.on("request", (r) => {
      if (fichier && r.url().startsWith("http"))
        erreurs.push("connexion inattendue");
    });
    p.setDefaultTimeout(16000);
    try {
      await ouvrir(p, url);
      if (theme === "sombre") {
        if (fichier) await p.click("#theme");
        else
          await p
            .locator('[data-palette="sombre"]')
            .first()
            .evaluate((n) => n.click());
      }
      await p.evaluate(() => document.fonts.ready);
      const attendre = (t) =>
        p.waitForFunction(
          (t) => document.querySelector("#titre-r2").textContent === t,
          t,
        );
      await attendre("Revue simplifiée");
      assert.match(await p.innerText("#origine-r2"), /6/);
      assert.match(await p.innerText("#tests-r2"), /^3 /);
      const ed = p.locator("#code-r2");
      const nom = (fichier ? "local" : "site") + "-retours-" + w + "-" + theme;
      if (process.env.CAPTURES)
        await p.screenshot({
          path: "test-results/" + nom + ".png",
          fullPage: true,
        });
      for (const [i, libelle, ligne] of [
        [1, "Contrôle humain", 5],
        [2, "Hors délai", 4],
        [0, "Revue simplifiée", 6],
      ]) {
        await p.locator(`[data-essai="${i}"]`).press("Enter");
        await attendre(libelle);
        assert.equal(await p.innerText(".r2-lignes .r2-active"), String(ligne));
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
        );
      }
      const exporter = async (nom) => {
        const [f] = await Promise.all([
          p.waitForEvent("download"),
          p.click("#export-r2"),
        ]);
        assert.equal(f.suggestedFilename(), nom);
        await f.saveAs(join(repertoire, nom));
        assert.equal(
          readFileSync(join(repertoire, nom), "utf8"),
          await ed.inputValue(),
        );
      };
      await exporter("garantie.sialors");
      await p.locator('[data-fichier="0"]').press("Space");
      await exporter("essai.sialors");
      for (const c of ["siac", "sialors"]) {
        const r = execFileSync(
          "../bin/" + c,
          ["executer", join(repertoire, "essai.sialors")],
          { encoding: "utf8" },
        );
        assert.deepEqual(
          JSON.parse(r),
          JSON.parse(await p.textContent("#brut-r2")),
        );
      }
      await p.click("#origine-r2");
      assert.equal(
        await p.evaluate(() => document.activeElement.id),
        "code-r2",
      );
      const initial = await ed.inputValue();
      await ed.fill(
        initial.replace("montant > 100.00", "prix_absent > 100.00"),
      );
      await ed.press("Control+Enter");
      await attendre("Vérifiez le code.");
      assert.match(
        await p.innerText("#etat-r2"),
        /garantie\.sialors, ligne 5, colonne 6/,
      );
      await p.click('[data-fichier="0"]');
      await p.locator("#origine-r2").press("Enter");
      assert.equal(
        await ed.evaluate((n) =>
          n.value.slice(n.selectionStart, n.selectionStart + 11),
        ),
        "prix_absent",
      );
      await ed.fill(initial.replace("> 100.00", ">= 100.00"));
      await ed.press("Control+Enter");
      await attendre("Vérifiez le code.");
      assert.match(await p.innerText("#etat-r2"), /exemple/);
      await p.click("#reset-r2");
      await attendre("Revue simplifiée");
      await ed.fill(
        initial.replaceAll("100.00", "99.00").split("\nexemple")[0],
      );
      await p.click("#run-r2");
      await attendre("Contrôle humain");
      await p.click("#reset-r2");
      await attendre("Revue simplifiée");
      await p.click('[data-fichier="0"]');
      await ed.fill(
        'programme x\n requiert lecture "secret.txt"\n afficher "inaccessible"\nfin',
      );
      await p.click("#run-r2");
      await attendre("Vérifiez le code.");
      assert.match(await p.innerText("#etat-r2"), /droit|permission|accès/);
      await p.click("#reset-r2");
      await attendre("Revue simplifiée");
      if (w === 320) {
        await p.evaluate(
          () => (document.documentElement.style.fontSize = "125%"),
        );
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
        );
      }
      assert.deepEqual(erreurs, []);
      console.log(
        nom,
        "décisions, test en échec, correction, export, isolement et clavier OK",
      );
    } catch (e) {
      console.log(
        erreurs,
        await p.textContent("#titre-r2"),
        await p.textContent("#etat-r2"),
      );
      throw e;
    } finally {
      await p.close();
    }
  }
} finally {
  await b.close();
  srv?.close();
  rmSync(repertoire, { recursive: true, force: true });
}
