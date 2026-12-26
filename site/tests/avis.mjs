// Contrôle du navigateur et de la copie autonome. Les durées d’automatisation
// ne sont jamais enregistrées comme mesures humaines.
import { local } from "../serveur.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import { situationsAvis } from "../contenu/avis.mjs";
import { version } from "../contenu/edition.mjs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { setTimeout as patienter } from "node:timers/promises";

const fichier = process.argv[2];
const srv = fichier || process.env.PUBLIC_URL ? null : await local(0);
const site = fichier
  ? pathToFileURL(resolve(fichier)).href
  : (process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port) +
    "/formation?projet=avis";
const dir = mkdtempSync(join(tmpdir(), "sa-avis-"));
const b = await lancerNavigateur();
const verifier = {};
try {
  for (const [m, s] of Object.entries(situationsAvis)) {
    const noms = Object.keys(s.dossiers[0].faits);
    const paths = ["avant.sialors", "apres.sialors", "lot.csv"].map((f) =>
      join(dir, f),
    );
    writeFileSync(paths[0], s.source);
    writeFileSync(paths[1], s.candidate);
    writeFileSync(
      paths[2],
      [
        "id," + noms.join(","),
        ...s.dossiers.map((d) =>
          [d.id, ...noms.map((n) => d.faits[n])].join(","),
        ),
        "",
      ].join("\n"),
    );
    for (const outil of ["siac", "sialors"]) {
      const rapport = JSON.parse(
        execFileSync("../bin/" + outil, [
          "--json",
          "avis",
          "comparer",
          ...paths,
        ]),
      );
      if (verifier[m]) assert.deepEqual(rapport, verifier[m]);
      verifier[m] = rapport;
    }
  }
  for (const [w, theme] of [
    [1400, "clair"],
    [320, "sombre"],
    [390, "clair"],
    [820, "sombre"],
    [320, "clair"],
    [1400, "sombre"],
  ]) {
    const p = await b.newPage({
      viewport: { width: w, height: 920 },
      reducedMotion: "reduce",
      offline: !!fichier,
      hasTouch: w < 500,
    });
    p.setDefaultTimeout(20000);
    const erreurs = [];
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("request", (r) => {
      if (fichier && /^http/.test(r.url()))
        erreurs.push("Requête réseau en mode hors ligne");
      if (!fichier && r.method() !== "GET")
        erreurs.push("Envoi inattendu " + r.method());
    });
    if (!fichier)
      await p.addInitScript(
        (t) => localStorage.setItem("sialors.theme", t),
        theme,
      );
    const capture = async (n) => {
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "Débordement " + n + " · " + w,
      );
      if (process.env.CAPTURES)
        await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      if (process.env.CAPTURES)
        await p.screenshot({
          path:
            "test-results/avis-" +
            (fichier ? "local" : "site") +
            "-" +
            w +
            "-" +
            theme +
            "-" +
            n +
            ".png",
          fullPage: true,
        });
    };
    const pret = () => p.waitForSelector("#av-export:enabled");
    const cliquer = async (n) => {
      await p.locator("#av-" + n).press("Enter");
      await pret();
    };
    let dernierExport = -Infinity;
    const rapport = async (m, op) => {
      // Les 16 exports sont vérifiés séparément. Dans Chrome, une rafale de
      // plus de dix clics dans la seconde peut ne livrer que dix fichiers.
      const delai = 175 - (performance.now() - dernierExport);
      if (delai > 0) await patienter(delai);
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#av-export"),
      ]);
      dernierExport = performance.now();
      const f = "avis-" + m + "-" + op + ".json";
      assert.equal(d.suggestedFilename(), f);
      await d.saveAs(join(dir, f));
      const txt = readFileSync(join(dir, f), "utf8");
      assert.doesNotMatch(
        txt,
        /"(?:faits|image|titulaire|integrite|source|jeton)"\s*:/,
      );
      const r = JSON.parse(txt);
      assert.equal(r.metier, m);
      assert.equal(r.avis.length, verifier[m].total);
      assert.ok(
        r.avis.every((x) => x.operation === op && x.recu.moteur === version),
      );
      return r.avis;
    };
    try {
      await ouvrir(p, site);
      if (fichier && theme === "sombre") await p.click("#theme");
      await pret();
      assert.equal(await p.locator("html").getAttribute("data-theme"), theme);
      assert.equal(await p.innerText("#av-avant"), "Revue simplifiée");
      assert.match(await p.innerText("#av-position"), /Ligne 6/);
      await capture("lecture");
      const recus = await rapport("retours", "relire");
      assert.ok(
        recus.every((x) => x.etat === "lu" && !x.recalcul && !x.simulation),
      );
      await cliquer("recalculer");
      assert.equal(await p.innerText("#av-titre"), "Recalcul conforme");
      assert.equal(
        await p.evaluate(() => document.activeElement.id),
        "av-recalculer",
      );
      const recalcules = await rapport("retours", "recalculer");
      assert.deepEqual(
        recalcules.map((r) => r.recalcul),
        recus.map((r) => r.recu.decision),
      );
      for (const [metier, bilan, principal] of [
        ["retours", "1 écart sur 5 dossiers", "R1 · Vérifier · l. 5"],
        ["support", "2 écarts sur 6 dossiers", "43 · Prioritaire · l. 6"],
        ["achats", "2 écarts sur 4 dossiers", "A1 · Un accord · l. 4"],
      ]) {
        await p.locator(`[data-metier-avis="${metier}"]`).press("Enter");
        await pret();
        await cliquer("simuler");
        assert.equal(await p.innerText("#av-titre"), principal);
        assert.equal(await p.innerText("#av-bilan"), bilan);
        const r = await rapport(metier, "simuler");
        assert.deepEqual(
          r.map((x) => x.simulation),
          verifier[metier].details,
        );
        assert.ok(
          r.every(
            (x) =>
              x.recu.politique.empreinte === verifier[metier].avant.empreinte &&
              x.candidate.empreinte === verifier[metier].apres.empreinte,
          ),
        );
        assert.equal(
          await p.locator("#av-lignes tr").count(),
          verifier[metier].total,
        );
        await capture(metier);
        if (metier === "retours")
          assert.deepEqual(
            r.map((x) => x.recu),
            recus.map((x) => x.recu),
          );
        await p.selectOption("#av-variante", "branche");
        await pret();
        await cliquer("simuler");
        const branches = await rapport(metier, "simuler");
        assert.ok(branches.some((x) => x.simulation.nature === "branche"));
        for (const x of branches) {
          const modifie = x.simulation.nature === "branche";
          assert.ok(modifie || x.simulation.nature === "identique");
          assert.deepEqual(x.simulation.ecarts, {
            action: false,
            motif: false,
            branche: modifie,
            ligne: modifie,
          });
        }
      }
      await p.locator('[data-metier-avis="retours"]').press("Enter");
      await pret();
      await p.locator(".av-preuve summary").press("Enter");
      assert.ok((await p.innerText("#av-identite")).includes(version));
      if (!fichier) {
        const choix = p.locator("#av-dossier-choix");
        await choix.press("Enter");
        await choix.press("ArrowDown");
        await choix.press("ArrowDown");
        await choix.press("Enter");
        assert.equal(await p.inputValue("#av-dossier"), "R3");
      } else await p.selectOption("#av-dossier", "R3");
      assert.equal(await p.innerText("#av-avant"), "Hors délai");
      await p.selectOption("#av-dossier", "R1");
      for (const nature of ["motif", "ligne", "identique"]) {
        await p.selectOption("#av-variante", nature);
        await pret();
        assert.equal(await p.innerText("#av-bilan"), "5 reçus d’origine");
        await cliquer("simuler");
        const q = await rapport("retours", "simuler");
        assert.equal(q[0].simulation.nature, nature);
        for (const [k, v] of Object.entries(q[0].simulation.ecarts))
          assert.equal(v, k === nature);
      }
      await p.selectOption("#av-variante", "libre");
      await pret();
      const texte = p.locator("#code-r2");
      const initial = await texte.inputValue();
      assert.match(initial, /montant >= 100\.00/);
      await texte.fill(initial.replace("100.00", "101.00"));
      assert.ok(await p.isDisabled("#av-export"));
      await cliquer("simuler");
      const libre = await rapport("retours", "simuler");
      assert.deepEqual(
        libre
          .filter((x) => x.simulation.nature === "action")
          .map((x) => x.recu.reference),
        ["R2", "R5"],
      );
      assert.deepEqual(
        libre.map((x) => x.recu),
        recus.map((x) => x.recu),
      );
      assert.equal(
        await p.locator("#av-edition .r2-lignes .r2-active").textContent(),
        "6",
      );
      await capture("libre");
      await texte.fill(initial.replace("montant >=", "montant ???"));
      await p.locator("#av-simuler").press("Enter");
      await p.waitForSelector('#code-r2[aria-invalid="true"]');
      assert.equal(await p.innerText("#av-titre"), "Règle à corriger");
      assert.ok(await p.isDisabled("#av-export"));
      assert.equal(await p.innerText("#av-bilan"), "5 reçus d’origine");
      assert.equal(await p.innerText("#av-avant"), "Revue simplifiée");
      await texte.fill(initial.replaceAll("jours", "délai"));
      await cliquer("simuler");
      assert.equal(await p.innerText("#av-titre"), "Entrées incompatibles");
      const schema = await rapport("retours", "simuler");
      assert.ok(
        schema.every(
          (x) => x.manques[0] === "schéma de la candidate" && !x.simulation,
        ),
      );
      await p.locator("#av-reprendre").press("Enter");
      assert.equal(await texte.inputValue(), initial);
      assert.ok(await p.isDisabled("#av-export"));
      await cliquer("simuler");
      assert.equal(await p.innerText("#av-bilan"), "1 écart sur 5 dossiers");
      assert.deepEqual(
        (await rapport("retours", "simuler")).map((x) => x.recu),
        recus.map((x) => x.recu),
      );
      await p.locator("#av-masquer").press("Space");
      await pret();
      await cliquer("simuler");
      assert.equal(await p.innerText("#av-titre"), "Preuve incomplète");
      const incomplets = await rapport("retours", "simuler");
      assert.ok(
        incomplets.every(
          (x) =>
            x.etat === "incomplet" &&
            !x.recalcul &&
            !x.simulation &&
            x.manques[0] === "faits",
        ),
      );
      await capture("incomplet");
      await p.locator("#av-masquer").press("Space");
      await pret();
      assert.deepEqual(await rapport("retours", "relire"), recus);
      await cliquer("depart");
      await cliquer("verifier");
      assert.match(await p.innerText("#av-duree"), /Simulez/);
      await cliquer("simuler");
      await cliquer("verifier");
      assert.match(await p.innerText("#av-duree"), /trois phrases/);
      for (let i = 1; i <= 3; i++) await p.selectOption("#av-reponse" + i, "a");
      await cliquer("verifier");
      assert.match(await p.innerText("#av-duree"), /Relisez/);
      await p.selectOption("#av-reponse1", "b");
      await p.selectOption("#av-reponse3", "c");
      await cliquer("verifier");
      assert.match(
        await p.innerText("#av-duree"),
        /Explication correcte .*1 essai à revoir/,
      );
      await cliquer("depart");
      await cliquer("annuler");
      assert.match(await p.innerText("#av-duree"), /arrêté/);
      assert.deepEqual(erreurs, []);
    } catch (e) {
      console.error(
        w,
        theme,
        erreurs,
        await p.locator("#av-sortie").allTextContents(),
      );
      throw e;
    } finally {
      await p.close();
    }
  }
  if (!fichier) {
    const p = await b.newPage({ reducedMotion: "reduce" });
    for (const [metier, id] of [
      ["support", "43"],
      ["achats", "A1"],
      ["non-autorise", "R1"],
    ]) {
      await ouvrir(p, site + "&metier=" + metier);
      await p.waitForSelector("#av-export:enabled");
      assert.equal(await p.innerText("#av-reference"), id);
    }
    await p.close();
  }
  if (srv) {
    const p = await b.newPage({ reducedMotion: "reduce" });
    await p.route("**/moteur/langage.bin", (route) => route.abort(), {
      times: 1,
    });
    await ouvrir(p, site);
    await p.waitForFunction(
      () =>
        document.querySelector("#av-titre")?.textContent ===
        "Lecture interrompue",
    );
    assert.ok(await p.locator("#av-export").isDisabled());
    await p.locator("#av-relire").press("Enter");
    await p.waitForSelector("#av-export:enabled");
    assert.equal(await p.innerText("#av-avant"), "Revue simplifiée");
    await p.close();
  }
  console.log(
    "Avis",
    process.env.NAVIGATEUR || "chrome",
    fichier ? "hors ligne" : srv ? "site local" : "public",
    "· 3 activités, 15 dossiers, deux lecteurs, six variantes, correction, preuves, clavier, erreurs et exports sur 6 écrans",
  );
} finally {
  await b.close();
  srv?.close();
  rmSync(dir, { recursive: true, force: true });
}
