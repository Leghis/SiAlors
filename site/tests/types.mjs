import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { local } from "../serveur.mjs";
import { coursTypes } from "../contenu/types.mjs";
const fichier = process.argv[2];
const dir = mkdtempSync(join(tmpdir(), "types-sialors-"));
const serveur = fichier || process.env.PUBLIC_URL ? null : await local(0);
const base = fichier
  ? pathToFileURL(resolve(fichier)).href
  : (process.env.PUBLIC_URL || "http://127.0.0.1:" + serveur.address().port) +
    "/types";
const b = await lancerNavigateur();
mkdirSync("test-results", { recursive: true });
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
      offline: !!fichier,
      viewport: { width: w, height: 980 },
      reducedMotion: "reduce",
      hasTouch: w < 500,
    });
    const erreurs = [];
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("request", (r) => {
      if (fichier && r.url().startsWith("http")) erreurs.push(r.url());
    });
    p.on("console", (m) => {
      if (m.type() === "error") erreurs.push(m.text().slice(0, 100));
    });
    p.setDefaultTimeout(16000);
    const attendre = () =>
      p.waitForFunction(
        () =>
          !document.getElementById("run-r2").disabled &&
          document.getElementById("etat-types").textContent !== "Modification",
      );
    const etat = p.locator("#etat-types");
    const sortie = p.locator("#affichage-types");
    const ed = p.locator("#code-r2");
    const nom = (fichier ? "local" : "site") + "-types-" + w + "-" + theme;
    try {
      await ouvrir(p, base);
      if (theme === "sombre") {
        if (fichier) await p.click("#theme");
        else
          await p
            .locator('[data-palette="sombre"]')
            .first()
            .evaluate((n) => n.click());
      }
      await p.evaluate(() => document.fonts.ready);
      await p.waitForFunction(
        () => document.getElementById("etat-types").textContent.length > 0,
      );
      for (const [j, c] of coursTypes.entries()) {
        if (j > 0) await p.locator("#suite-types").click();
        await attendre();
        assert.equal(await ed.inputValue(), c.source);
        assert.ok(
          await p
            .locator(".typ-etapes span")
            .evaluateAll((items) =>
              items.every((el) => el.getBoundingClientRect().height < 26),
            ),
        );
        assert.equal(await sortie.textContent(), c.attendu);
        assert.ok((await p.locator(".r2-miroir .sa-mot").count()) > 0);
        if (
          process.env.CAPTURES &&
          (j === 0 || j === 2 || j === 4 || c.module)
        ) {
          await p.evaluate(() => window.scrollTo(0, 0));
          await p.screenshot({
            path:
              "test-results/" +
              nom +
              (j === 0
                ? ""
                : j === 2
                  ? "-liste"
                  : c.module
                    ? "-offres"
                    : "-tarif") +
              ".png",
            fullPage: true,
          });
        }
        if (w === 1360 && theme === "clair") {
          const prom = p.waitForEvent("download");
          await p.click("#export-r2");
          const dl = await prom;
          assert.equal(dl.suggestedFilename(), c.fichier + ".sialors");
          const dest = join(dir, dl.suggestedFilename());
          await dl.saveAs(dest);
          assert.equal(readFileSync(dest, "utf8"), c.source);
          if (c.module) {
            await p.click('[data-code-types="1"]');
            assert.equal(await ed.inputValue(), c.module);
            const enreg = p.waitForEvent("download");
            await p.click("#export-r2");
            const port = await enreg;
            assert.equal(port.suggestedFilename(), "port.sialors");
            const module = join(dir, port.suggestedFilename());
            await port.saveAs(module);
            assert.equal(readFileSync(module, "utf8"), c.module);
            const fichierJSON = p.waitForEvent("download");
            await p.click("#export-json");
            const json = await fichierJSON;
            assert.equal(json.suggestedFilename(), "offres.json");
            const doc = join(dir, "offres.json");
            await json.saveAs(doc);
            assert.equal(readFileSync(doc, "utf8"), c.attendu + "\n");
            await p.click('[data-code-types="0"]');
          }
          for (const cli of ["siac", "sialors"]) {
            const out = execFileSync("../bin/" + cli, ["executer", dest], {
              encoding: "utf8",
            });
            assert.equal(out.trim(), c.attendu);
          }
        }
        if (w < 500) await p.tap("#provoquer");
        else await p.click("#provoquer");
        await attendre();
        assert.equal(await etat.textContent(), "À corriger");
        assert.equal(
          await p.locator("#explication-types").textContent(),
          c.aide,
        );
        assert.ok(
          (await p.locator(".r2-miroir .r2-active").textContent()).includes(
            c.erreur,
          ),
        );
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth),
          w,
        );
        if (c.module) {
          assert.match(
            await sortie.textContent(),
            /port\.sialors, ligne 14, colonne 23/,
          );
          assert.ok(await p.locator("#export-json").isHidden());
          assert.equal(
            await ed.inputValue(),
            c.module.replace(c.correct, c.erreur),
          );
          await p.click('[data-code-types="0"]');
          await p.locator("#ligne-types").press("Enter");
          assert.equal(
            await ed.evaluate((el) =>
              el.value.slice(el.selectionStart, el.selectionStart + 7),
            ),
            "Grammes",
          );
          if (process.env.CAPTURES)
            await p.screenshot({
              path: "test-results/" + nom + "-erreur.png",
              fullPage: true,
            });
        }
        if (j === 0) {
          await p.click("#ligne-types");
          assert.ok(await ed.evaluate((n) => document.activeElement === n));
        }
        await ed.fill((await ed.inputValue()).replace(c.erreur, c.correct));
        await ed.press("Control+Enter");
        await attendre();
        assert.equal(await etat.textContent(), "Correction réussie");
        assert.equal(await sortie.textContent(), c.attendu);
      }
      assert.match(await p.innerText("#progres-types"), /^6 \/ 6/);
      assert.ok(await p.locator("#export-json").isVisible());
      await p.locator('[data-code-types="0"]').press("Enter");
      await ed.fill(
        (await ed.inputValue()).replace("Grammes(400)", "Grammes(600)"),
      );
      assert.ok(await p.locator("#export-json").isHidden());
      await ed.press("Control+Enter");
      await attendre();
      assert.equal(
        await sortie.textContent(),
        coursTypes[5].attendu.replace("290", "490"),
      );
      assert.ok(await p.locator("#export-json").isVisible());
      await p.click('[data-code-types="1"]');
      await ed.fill(
        (await ed.inputValue()).replace("Centimes(490)", "Centimes(575)"),
      );
      await p.click('[data-code-types="0"]');
      assert.ok(await p.locator("#export-json").isHidden());
      await p.click("#run-r2");
      await attendre();
      assert.equal(
        await sortie.textContent(),
        coursTypes[5].attendu.replace("290", "575"),
      );
      if (w === 320) {
        await p.evaluate(
          () => (document.documentElement.style.fontSize = "125%"),
        );
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth),
          w,
        );
        await p.evaluate(() => (document.documentElement.style.fontSize = ""));
      }
      await p.click("#reset-r2");
      await attendre();
      assert.equal(await ed.inputValue(), coursTypes[5].source);
      assert.equal(await sortie.textContent(), coursTypes[5].attendu);
      await p.click('[data-type-step="4"]');
      await attendre();
      await ed.fill(
        'programme essai\n requiert lecture "secret"\n afficher 1\nfin',
      );
      await p.click("#run-r2");
      await attendre();
      assert.match(await sortie.textContent(), /droit système/);
      await ed.fill('programme essai\n afficher "<svg>"\nfin');
      await p.click("#run-r2");
      await attendre();
      assert.equal(await sortie.textContent(), "<svg>");
      assert.equal(await sortie.locator("svg").count(), 0);
      const arbre = `structure Noeud[T]
  champ n : T
  champ enfants : liste(Noeud(T))
fin
fonction lire(n : Noeud(texte)) : texte = n.n
programme chaine
  soit feuille = Noeud("A17",liste(Noeud(texte)))
  soit racine = Noeud("Lyon",[feuille])
  afficher lire(racine.enfants[0])
fin`;
      await ed.fill(arbre);
      await p.click("#run-r2");
      await attendre();
      assert.equal(await sortie.textContent(), "A17");
      await ed.fill(`structure Noeud
  champ n : entier
  champ suite : option(Noeud)
fin
programme chaine
  soit n = Noeud(2,option(Noeud))
  afficher n.n
fin`);
      await p.click("#run-r2");
      await attendre();
      assert.equal(await sortie.textContent(), "2");
      if (w === 1360 && theme === "clair") {
        const texte = readFileSync("dist/llms-full.txt", "utf8").split("\n");
        const index = JSON.parse(readFileSync("dist/llms.json", "utf8"));
        const attendus = new Map([
          ["bonjour.sialors", "Bonjour"],
          [
            "transmettre.sialors",
            '[{"Tarif":{"Centimes":290}},{"AVerifier":null}]',
          ],
          ["plafond.sialors", "24\nLyon\n3.250000"],
          ["suivi.sialors", "Dossiers prévus : 76\nclassement local"],
          ["expedition.sialors", coursTypes[3].attendu],
          ["affranchissement.sialors", coursTypes[4].attendu],
        ]);
        for (const [fichier, resultat] of attendus) {
          const debut =
            index.exemples.find((ex) => ex.fichier === fichier).ligne - 1;
          await ed.fill(
            texte.slice(debut, texte.indexOf("```", debut)).join("\n"),
          );
          await p.click("#run-r2");
          await attendre();
          assert.equal(await sortie.textContent(), resultat, fichier);
        }
        const incomplet = coursTypes[4].source.replace(
          /    cas AVerifier\(\) alors\n      retourner .+\n/,
          "",
        );
        assert.notEqual(incomplet, coursTypes[4].source);
        await ed.fill(incomplet);
        await p.click("#run-r2");
        await attendre();
        assert.equal(await etat.textContent(), "À corriger");
        assert.match(
          await sortie.textContent(),
          /manque|AVerifier|exhaustif|complet|cas/,
        );
      }
      await p.click("#reset-r2");
      await attendre();
      assert.equal(await ed.inputValue(), coursTypes[4].source);
      assert.deepEqual(erreurs, []);
      console.log(
        nom,
        "6 corrections, 2 fichiers, JSON, clavier, téléchargement, lecture refusée, sortie libre et deux types récursifs vérifiés.",
      );
    } catch (e) {
      console.error(
        nom,
        erreurs,
        await etat.textContent(),
        (await sortie.textContent()).slice(0, 250),
      );
      throw e;
    } finally {
      await p.close();
    }
  }
} finally {
  await b.close();
  serveur?.close();
  rmSync(dir, { recursive: true, force: true });
}
