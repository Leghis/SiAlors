// Contrôler le même parcours dans la formation, sur le Worker et sans réseau.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { local } from "../serveur.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import { version } from "../contenu/edition.mjs";
import { sourcesRelais } from "../contenu/relais.mjs";

const fichier = process.argv[2],
  nav = process.env.NAVIGATEUR || "chrome";
const srv = fichier || process.env.PUBLIC_URL ? null : await local(0);
const url = fichier
  ? pathToFileURL(resolve(fichier)).href
  : (process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port) +
    "/formation?projet=relais";
const chemin = "../projets/controles/";
const reference = {};
for (const n of Object.keys(sourcesRelais.csv)) {
  const natif = (exe) =>
    JSON.parse(
      execFileSync(
        "../bin/" + exe,
        ["--json", "simuler", chemin + n + ".sialors", chemin + n + ".csv"],
        { encoding: "utf8" },
      ),
    );
  reference[n] = natif("sialors").details;
  assert.equal(
    reference[n].length,
    sourcesRelais.csv[n].split("\n").length - 1,
  );
  assert.deepEqual(natif("siac").details, reference[n]);
}
const b = await lancerNavigateur(nav);
mkdirSync("test-results", { recursive: true });
let decisions = 0,
  parcours = 0;
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    for (const theme of ["clair", "sombre"]) {
      const p = await b.newPage({
        viewport: { width, height: 920 },
        hasTouch: width <= 390,
        reducedMotion: width === 1024 ? "no-preference" : "reduce",
        offline: !!fichier,
      });
      const erreurs = [];
      p.on("pageerror", (e) => erreurs.push(e.message));
      p.on("request", (r) => {
        if (
          r.method() !== "GET" ||
          (fichier && /^https?:/.test(r.url())) ||
          r.url().includes("priveEssai")
        )
          erreurs.push(r.method() + " " + r.url().slice(0, 76));
      });
      p.setDefaultTimeout(10000);
      const capture = async (nom) => {
        if (process.env.CAPTURES)
          await p.screenshot({
            path: `test-results/relais-${nom}-${nav}-${width}-${theme}.png`,
          });
      };
      const place = async () => {
        const largeur = await p.evaluate(
          () => document.documentElement.scrollWidth,
        );
        assert.ok(largeur <= width + 1, `Débordement ${largeur}/${width} px`);
      };
      const etat = async (nom) => {
        await p.waitForSelector(`#rl-plan[data-etat="${nom}"]`);
        assert.ok(await p.isHidden("#rl-erreur"));
        await place();
      };
      const prochain = async (nom, clavier = false) => {
        if (clavier) await p.locator("#rl-suivant").press("Enter");
        else await p.click("#rl-suivant");
        await etat(nom);
        if (clavier)
          assert.equal(
            await p.evaluate(() => document.activeElement.id),
            "rl-suivant",
          );
      };
      const sorti = () =>
        p.waitForFunction(
          () =>
            !document.querySelector("#run-r2").disabled &&
            !document.querySelector("#rl-decision").textContent.includes("…"),
        );
      const exercice = async (n) => {
        await p.click(`[data-rl-fichier="${n}"]`);
        await sorti();
        assert.equal(await p.inputValue("#code-r2"), sourcesRelais[n]);
      };
      const exporterSuivi = async (etat, nb) => {
        const journal = p
          .locator("details")
          .filter({ has: p.locator("#rl-journal") });
        await journal.locator("summary").press("Enter");
        const [piece] = await Promise.all([
          p.waitForEvent("download"),
          p.locator("#rl-suivi").press("Enter"),
        ]);
        assert.equal(piece.suggestedFilename(), "suivi-simule.json");
        const data = readFileSync(await piece.path(), "utf8");
        const suivi = JSON.parse(data);
        await piece.delete();
        assert.equal(suivi.simulation, true);
        assert.equal(suivi.edition, "SiAlors " + version);
        assert.equal(suivi.deduplication, etat === "tardif");
        assert.equal(suivi.etapes.length, nb);
        assert.equal(suivi.etapes.at(-1).etat, etat);
        for (const [i, ligne] of suivi.etapes.entries()) {
          assert.equal(ligne.etape, i + 1);
          assert.equal(ligne.depots, i === 0 ? 0 : 1);
          if (ligne.fichier) {
            const nom = ligne.fichier.split(".")[0];
            assert.ok(sourcesRelais[nom].split("\n")[ligne.ligne - 1].trim());
          }
        }
        assert.doesNotMatch(data, /priveEssai|jeton|Bearer|PRIVATE KEY/);
        await journal.locator("summary").press("Enter");
      };
      try {
        await p.addInitScript((t) => {
          try {
            localStorage.setItem("sialors.theme", t);
          } catch {}
        }, theme);
        await ouvrir(p, url);
        if (fichier && theme === "sombre") await p.click("#theme");
        assert.equal(await p.getAttribute("html", "data-theme"), theme);
        await p.waitForFunction(
          () =>
            document.querySelector("#rl-decision")?.textContent ===
            "Enregistrer",
        );
        await etat("pret");
        await capture("debut");
        for (const [k, nom] of [
          "depot",
          "coupe",
          "retrouve",
          "expire",
          "confirme",
          "tardif",
        ].entries()) {
          await prochain(nom, width > 390);
          assert.equal(await p.textContent("#rl-depots"), "1");
          if (k === 1) await capture("coupure");
          if (k === 2) assert.equal(await p.textContent("#rl-recu"), "R17");
        }
        assert.equal(await p.textContent("#rl-envois"), "2");
        assert.equal(await p.textContent("#rl-livraison"), "Confirmée");
        assert.equal(await p.locator("#rl-journal li").count(), 7);
        if (width === 320 || width === 1440) await exporterSuivi("tardif", 7);
        await p.click("#rl-rejouer");
        await sorti();
        assert.equal(await p.textContent("#rl-decision"), "Écarter la réponse");
        await p.click("#rl-repartir");
        await p.locator("input[value=non]").check();
        for (const fin of ["manuel", "renvoi"]) {
          for (const nom of ["depot", "coupe", "retrouve", "expire", "doute"])
            await prochain(nom);
          assert.equal(await p.textContent("#rl-envois"), "1");
          assert.equal(await p.textContent("#rl-livraison"), "Incertaine");
          assert.match(await p.textContent("#rl-fichier"), /transmission.*8/);
          if (fin === "manuel") {
            await capture("incertain");
            await p.click("#rl-rejouer");
            await sorti();
            assert.equal(await p.textContent("#rl-decision"), "Vérifier");
            await prochain(fin);
          } else {
            await p.locator("#rl-absent").press("Enter");
            await etat(fin);
          }
          assert.equal(
            await p.textContent("#rl-envois"),
            fin === "manuel" ? "1" : "2",
          );
          assert.equal(await p.textContent("#rl-livraison"), "Confirmée");
          if (width === 320 || width === 1440) await exporterSuivi(fin, 7);
          await p.click("#rl-repartir");
        }
        parcours += 3;
        if (
          (width === 1440 && theme === "clair") ||
          (width === 320 && theme === "sombre")
        ) {
          for (const [n, attendus] of Object.entries(reference)) {
            await exercice(n);
            const lignes = sourcesRelais.csv[n].split("\n").slice(1);
            for (const [k, ligne] of lignes.entries()) {
              const saisies = ligne.split(",").slice(1);
              for (const [j, valeur] of saisies.entries()) {
                const input = p.locator("#rl-champs input").nth(j);
                if (["vrai", "faux"].includes(valeur))
                  await input.setChecked(valeur === "vrai");
                else await input.fill(valeur);
              }
              await p.click("#run-r2");
              await sorti();
              const d = attendus[k].apres;
              assert.equal(
                await p.textContent("#rl-decision"),
                d.proposition || d.action[0].toUpperCase() + d.action.slice(1),
              );
              assert.match(
                await p.textContent("#rl-bilan"),
                new RegExp("^Ligne " + d.ligne + " "),
              );
              assert.equal(
                await p.textContent(".r2-lignes .r2-active"),
                String(d.ligne),
              );
              decisions++;
            }
          }
          await exercice("reservation");
          await p.locator("#rl-champs input[type=number]").last().fill("-1");
          assert.equal(await p.textContent("#rl-decision"), "Entier attendu");
          await p.click("#reset-r2");
          await sorti();
          const ed = p.locator("#code-r2");
          await ed.fill("règle priveEssai\n  ");
          await ed.pressSequentially("e");
          assert.ok(await p.isVisible(".sa-completion"));
          await ed.press("Escape");
          await p.click("#run-r2");
          await sorti();
          assert.equal(await p.textContent("#rl-bilan"), "À corriger");
          const brouillon = await ed.inputValue();
          await exporterSuivi("pret", 1);
          await exercice("service");
          assert.equal(await p.textContent("#rl-decision"), "Service valide");
          await p.click('[data-rl-fichier="reservation"]');
          assert.equal(await ed.inputValue(), brouillon);
          await p.click("#reset-r2");
          await sorti();
          assert.equal(await ed.inputValue(), sourcesRelais.reservation);
          await exercice("service");
          const [download] = await Promise.all([
            p.waitForEvent("download"),
            p.click("#export-r2"),
          ]);
          assert.equal(download.suggestedFilename(), "principal.sialors");
          assert.equal(
            readFileSync(await download.path(), "utf8"),
            sourcesRelais.service,
          );
          await download.delete();
          if (!fichier) {
            const [client] = await Promise.all([
              p.waitForEvent("download"),
              p.locator('a[download="client.mjs"]').click(),
            ]);
            assert.equal(client.suggestedFilename(), "client.mjs");
            assert.equal(
              readFileSync(await client.path(), "utf8"),
              readFileSync("../projets/services/relais/client.mjs", "utf8"),
            );
            await client.delete();
          }
          await ed.fill(
            sourcesRelais.service.split("  vérifier bulletins.envoyer")[0] +
              "  vérifier bulletins",
          );
          await ed.pressSequentially(".");
          await p.waitForSelector(".sa-completion:visible");
          await ed.press("Enter");
          assert.ok(
            (await ed.inputValue()).endsWith("bulletins.envoyer(recu)"),
          );
          await p.click("#reset-r2");
          await sorti();
          await p.locator(".rl-lecture summary").first().click();
          const lien = p.locator("[data-rl-lire]").first();
          await lien.click();
          await sorti();
          assert.equal(
            await p.textContent(".r2-lignes .r2-active"),
            await lien.getAttribute("data-rl-lire"),
          );
          await ed.fill("\n" + sourcesRelais.service);
          await lien.click();
          await sorti();
          assert.equal(
            await p.textContent(".r2-lignes .r2-active"),
            String(Number(await lien.getAttribute("data-rl-lire")) + 1),
          );
          await ed.fill("service");
          await lien.click();
          await sorti();
          assert.equal(await p.textContent("#rl-bilan"), "À corriger");
          assert.equal(await ed.inputValue(), "service");
          await p.click("#reset-r2");
          await sorti();
        }
        await exercice("service");
        await place();
        await capture("editeur");
        assert.deepEqual(erreurs, []);
      } finally {
        await p.close();
      }
    }
  }
  console.log(
    nav,
    parcours,
    "parcours, deux rapprochements, trois règles, service, clavier, exports du code et du suivi,",
    decisions,
    "décisions comparées aux deux lecteurs.",
  );
} finally {
  await b.close();
  srv?.closeAllConnections();
  srv?.close();
}
