// Même exercice en ligne, sur le Worker ou depuis un unique fichier hors ligne.
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { local } from "../serveur.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import { sourcesEcheances } from "../contenu/echeances.mjs";

const autonome = process.argv[2];
const srv = autonome || process.env.PUBLIC_URL ? null : await local(0);
const url = autonome
  ? pathToFileURL(resolve(autonome)).href
  : (process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port) +
    "/formation?projet=echeances";
const nav = process.env.NAVIGATEUR || "chrome";
const b = await lancerNavigateur(nav);
mkdirSync("test-results", { recursive: true });
const attendu = execFileSync(
  "../bin/siac",
  ["executer", "../projets/programmes/calendrier"],
  { encoding: "utf8" },
)
  .trim()
  .split("\n");
assert.equal(attendu[0], "2028-02-29");
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    for (const theme of ["clair", "sombre"]) {
      const p = await b.newPage({
        viewport: { width, height: 880 },
        reducedMotion: "reduce",
        hasTouch: width <= 390,
        offline: !!autonome,
      });
      const erreurs = [];
      p.on("pageerror", (e) => erreurs.push(e.message));
      p.on("request", (req) => {
        if (req.method() !== "GET" || (autonome && /^https?:/.test(req.url())))
          erreurs.push(req.url().slice(0, 86));
      });
      p.setDefaultTimeout(15000);
      try {
        await p.addInitScript((t) => {
          try {
            localStorage.setItem("sialors.theme", t);
          } catch {}
        }, theme);
        await ouvrir(p, url);
        if (autonome && theme === "sombre") await p.click("#theme");
        assert.equal(await p.getAttribute("html", "data-theme"), theme);
        const etat = async () =>
          p.evaluate(() => ({
            largeur: document.documentElement.scrollWidth,
            statut: document.getElementById("ech-statut")?.textContent,
            filtre: document.getElementById("ech-total")?.textContent,
          }));
        const verifier = async () => {
          const x = await etat();
          assert.ok(
            x.largeur <= width + 1,
            JSON.stringify([nav, width, theme, x]),
          );
        };
        const attendre = async (s, texte) =>
          p.waitForFunction(
            ([sel, t]) => document.querySelector(sel)?.textContent.includes(t),
            [s, texte],
          );
        await attendre("#ech-jour", attendu[0]);
        await attendre("#ech-total", "2 dossiers retenus");
        assert.equal(await p.textContent("#ech-sortie"), attendu[2]);
        assert.equal(await p.textContent("#ech-statut"), "3 tests réussis");
        assert.equal(
          await p.inputValue("#code-r2"),
          sourcesEcheances.calendrier,
        );
        await p.evaluate(() => document.fonts.ready);
        await verifier();
        async function capture(nom) {
          if (process.env.CAPTURES)
            await p.screenshot({
              path:
                "test-results/echeances-" +
                (autonome ? "fichier" : "site") +
                "-" +
                nav +
                "-" +
                width +
                "-" +
                theme +
                "-" +
                nom +
                ".png",
              fullPage: nom === "page",
            });
        }
        await attendre("#ech-difference", "2 dossiers sur 4");
        await capture("page");
        for (const [plafond, lignes] of [
          ["100", [5, 6, 5, 4]],
          ["150", [6, 6, 6, 4]],
        ]) {
          await p.check('input[name="plafond"][value="' + plafond + '"]');
          for (const [i, ligne] of lignes.entries()) {
            const choix = p.locator("#ech-achats button").nth(i);
            if (width === 320) await choix.tap();
            else await choix.press("Enter");
            await attendre("#ech-suite-achat", "ligne " + ligne + ".");
            const [code, commande, prix, jours] = sourcesEcheances.panier[i];
            assert.equal(await choix.getAttribute("aria-pressed"), "true");
            assert.deepEqual(JSON.parse(await p.textContent("#ech-envoi")), {
              code,
              commande,
              montant: Number(prix),
              jours,
            });
            assert.deepEqual(
              JSON.parse(await p.textContent("#ech-reception")),
              {
                code,
                action: ligne === 5 ? "vérifier" : "proposer",
                motif:
                  ligne === 5
                    ? ""
                    : ligne === 4
                      ? "Hors délai"
                      : "Revue simplifiée",
                ligne,
              },
            );
            assert.match(
              await p.textContent("#ech-politique .ech-execute"),
              new RegExp("^0" + ligne),
            );
            assert.match(
              await p.textContent("#ech-difference"),
              i === 0 || i === 2 ? /en fait partie/ : /reste sur/,
            );
          }
        }
        await p.click("#ech-node summary");
        await attendre("#ech-node", "serviceRetours");
        await verifier();
        await p.click("#ech-node summary");
        async function telecharger(id, nom) {
          const [f] = await Promise.all([
            p.waitForEvent("download"),
            p.click(id),
          ]);
          assert.equal(f.suggestedFilename(), nom);
          const texte = readFileSync(await f.path(), "utf8");
          await f.delete();
          return texte;
        }
        for (const apres of [false, true]) {
          const suite = p.locator("#ech-suite");
          await suite.focus();
          await suite.press("Enter");
          const radio = p.locator('input[name="coupure"]:checked');
          assert.ok(
            await radio.evaluate((el) => document.activeElement === el),
          );
          if (apres) await radio.press("ArrowRight");
          assert.equal(
            await radio.getAttribute("value"),
            apres ? "apres" : "avant",
          );
          await verifier();
          await suite.click();
          await attendre("#ech-compte", "vérifier");
          await verifier();
          await suite.click();
          await attendre("#ech-titre", apres ? "appliqué" : "intacte");
          await suite.click();
          assert.equal(await p.locator("#ech-registre tr").count(), 2);
          await suite.click();
          await attendre("#ech-info", "1 dossier");
          await attendre("#ech-registre", "29 fév.");
          await verifier();
          await suite.click();
          assert.equal(await p.locator("#ech-registre tr").count(), 3);
          await attendre("#ech-registre", "Hors délai");
          await attendre("#ech-info", "0,000000");
          await verifier();
          if (apres && width === 1440) {
            const bilan = JSON.parse(
              await telecharger("#ech-suite", "bilan-simulation.json"),
            );
            assert.ok(
              bilan.simulation &&
                bilan.etat === "revenu" &&
                bilan.ecritures.length === 2,
            );
            assert.equal(bilan.aExaminer[0].frais, "0.000000");
            assert.equal(bilan.dossiers[0].montant, "100.000001");
          }
          await p.click("#ech-repartir");
        }
        for (const [j, ligne] of [8, 7, 5, 6, 8].entries()) {
          const bouton = p.locator("#ech-choix button").nth(j);
          if (width <= 390) await bouton.tap();
          else await bouton.press("Enter");
          await attendre("#ech-motif", "ligne " + ligne + ".");
          assert.equal(await p.locator("#ech-texte .ech-execute").count(), 1);
          assert.ok(
            (await p.textContent("#ech-texte .ech-execute")).startsWith(
              "0" + ligne,
            ),
          );
        }
        await p.click("#ech-seuil");
        await attendre("#ech-total", "3 dossiers retenus");
        await p.fill("#ech-maximum", "10,0000001");
        await p.press("#ech-maximum", "Enter");
        await attendre("#ech-total", "six décimales");
        assert.equal(
          await p.getAttribute("#ech-maximum", "aria-invalid"),
          "true",
        );
        await p.click("#ech-zero");
        await p.fill("#ech-fin", "2027-12-31");
        await p.click("#ech-criteres button");
        await attendre("#ech-total", "premier jour");
        await p.fill("#ech-fin", "2028-04-02");
        await p.fill("#ech-debut", "2028-03-31");
        await p.fill("#ech-minimum", "100.000001");
        await p.fill("#ech-maximum", "100,000002");
        await p.click("#ech-criteres button");
        await attendre("#ech-total", "2 dossiers retenus");
        assert.equal(
          await p
            .locator("#ech-choix button")
            .filter({ hasText: "Retenu" })
            .count(),
          2,
        );
        await p.click("#ech-zero");
        await attendre("#ech-total", "2 dossiers retenus");
        const ed = p.locator("#code-r2");
        await ed.fill(
          sourcesEcheances.calendrier.replace("r.achat, 30", "r.achat, 31"),
        );
        await ed.press("Control+Enter");
        await attendre("#ech-jour", "2028-03-01");
        await ed.fill("programme erreur\n  afficher inconnu\nfin");
        await p.click("#run-r2");
        await attendre("#ech-statut", "À corriger");
        await verifier();
        await p.click("#reset-r2");
        await attendre("#ech-jour", "2028-02-29");
        if (width === 1440)
          assert.equal(
            await telecharger("#export-r2", "calendrier.sialors"),
            sourcesEcheances.calendrier,
          );
        await verifier();
        assert.deepEqual(erreurs, []);
        console.log(
          nav,
          autonome ? "hors ligne" : "web",
          width,
          theme,
          "· 2 coupures, 5 lignes, filtre, refus, programme et 8 décisions de boutique conformes",
        );
      } catch (e) {
        console.error(
          nav,
          width,
          theme,
          erreurs,
          await p
            .locator(".ech")
            .innerText({ timeout: 600 })
            .then((x) => x.slice(-560))
            .catch(() => "page absente"),
        );
        throw e;
      } finally {
        await p.close();
      }
    }
  }
} finally {
  await b.close();
  srv?.close();
}
