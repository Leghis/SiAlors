import { ouvrir } from "./ouvrir.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { bases, autreEssai } from "../src/bases.mjs";
import { autreVersion } from "../src/pratiquer.mjs";
assert.equal(bases.length, 54);
import assert from "node:assert/strict";
import {
  mkdtempSync,
  writeFileSync,
  rmSync,
  readFileSync,
  mkdirSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "sialors-bases-"));
try {
  const file = join(dir, "lecon.sialors");
  for (const x of bases) {
    const essais = [[x.solution, x.sortie], autreVersion(x, x.solution)];
    assert.notEqual(essais[0][0], essais[1][0], x.titre);
    if (x.controle) essais.push(autreEssai(x, x.solution));
    for (const [src, attendu] of essais) {
      writeFileSync(file, src + "\n");
      for (const cli of ["siac", "sialors"]) {
        const lancer = (cmd) =>
          execFileSync("../bin/" + cli, [cmd, file], {
            encoding: "utf8",
          }).trim();
        if (src.includes("\ntest ")) lancer("tester");
        if (x.verifier) {
          const droits = lancer("verifier")
            .split("Droits demandés : ")[1]
            .replaceAll(", ", "\n");
          assert.equal(droits, attendu, x.titre);
        } else assert.equal(lancer("executer"), attendu, x.titre);
      }
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
if (process.argv.includes("--natif")) {
  console.log(
    "54 programmes, 54 variantes et 4 contre-exemples conformes sur les deux chaînes",
  );
  process.exit(0);
}
mkdirSync("test-results", { recursive: true });
const srv = process.env.PUBLIC_URL ? null : await local(0);
const base = process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port;
const b = await chromium.launch({ channel: "chrome" });
const erreurs = [];
try {
  for (const [width, theme] of [
    [1360, "clair"],
    [320, "sombre"],
    [1360, "sombre"],
    [320, "clair"],
  ]) {
    const p = await b.newPage({
      viewport: { width, height: 1000 },
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("request", (r) => {
      if (r.method() !== "GET" || !r.url().startsWith(base + "/"))
        erreurs.push(r.url());
    });
    await p.addInitScript(
      (t) => localStorage.setItem("sialors.theme", t),
      theme,
    );
    await ouvrir(p, base + "/debuter");
    await p.waitForSelector(".saisie-sa");
    await p.evaluate(() => document.fonts.ready);
    const capture = async (n) => {
      await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      if (process.env.CAPTURES)
        await p.screenshot({
          path: "test-results/base-" + n + "-" + width + "-" + theme + ".png",
          fullPage: true,
        });
    };
    await capture("premier");
    const ed = p.locator("#essai-base");
    async function lancer() {
      await ed.press("Control+Enter");
      await p.waitForFunction(
        () => !document.querySelector("#lancer-base").disabled,
      );
      return p.innerText("#resultat-base");
    }
    assert.equal(await lancer(), "Bonjour");
    await p.click("#corrige-base");
    assert.equal(await lancer(), bases[0].sortie);
    assert.equal(await p.innerText("#score-bases"), "0 / 54");
    await p.click("#corrige-base");
    assert.equal(await ed.inputValue(), bases[0].source);
    if (
      (width === 1360 && theme === "clair") ||
      (width === 320 && theme === "sombre")
    ) {
      for (const [i, x] of bases.entries()) {
        if (i > 0) {
          await p.locator("#apres-base").press("Enter");
          await p.waitForFunction(
            (t) => document.querySelector("#but-base").textContent === t,
            x.titre,
          );
        }
        assert.equal(await ed.inputValue(), x.source);
        if (x.controle) {
          await ed.fill(
            'programme raccourci\n  afficher "' +
              x.sortie.split("\n")[0] +
              '"\nfin',
          );
          await lancer();
          assert.equal(
            await p.locator(".retour-base:visible").getAttribute("data-etat"),
            "erreur",
          );
        }
        await ed.fill(x.solution);
        assert.equal(await lancer(), x.sortie, x.titre);
        assert.equal(await p.innerText("#score-bases"), i + 1 + " / 54");
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
        if (i === 16) await capture("json");
        if (width === 1360 || [18, 23, 33, 40].includes(i)) {
          await p.click("#lecture-base summary");
          const pas = p.locator("#pas-base button");
          await pas.first().waitFor({ state: "visible", timeout: 4000 });
          assert.equal(
            await pas.count(),
            x.solution.split("\n").filter((l) => l.trim()).length,
          );
          await pas.first().click();
          assert.equal(
            await ed.evaluate((e) =>
              e.value.slice(e.selectionStart, e.selectionEnd),
            ),
            x.solution.split("\n")[0],
          );
          await p.click("#lecture-base summary");
          await p.click("#autre-base");
          await p.waitForFunction(
            () => !document.getElementById("autre-base").disabled,
          );
          const message = await p.textContent("#detail-variation");
          assert.ok(
            message.endsWith(" · " + x.variante[2]),
            x.titre + " · " + message,
          );
          assert.equal(await ed.inputValue(), x.solution);
        }
        if ([18, 23, 32, 33, 37, 40, 41, 47, 53].includes(i))
          await capture("cours-" + (i + 1));
      }
      await p.reload();
      await p.waitForSelector("html[data-pret]");
      await p.waitForSelector(".saisie-sa");
      assert.equal(await p.innerText("#score-bases"), "54 / 54");
      if (width < 928) await p.click("#plan-mobile");
      await p.click(".memoire-cours summary");
      await p.click("#oublier-bases");
      await p.click("#confirmer-bases");
      assert.equal(await p.innerText("#score-bases"), "0 / 54");
    }
    await ouvrir(p, base + "/formation#exemple-libre");
    for (const [temps, ok] of [
      ["59 min", false],
      ["60 min", true],
      ["1 h", true],
    ]) {
      await p.fill(
        "#bloc-libre",
        'exemple "Borne"\n  avec trajet = ' +
          temps +
          "\n  alors conserver\nfin",
      );
      await p.click("#tester-libre");
      await p.waitForFunction(
        () => !document.querySelector("#tester-libre").disabled,
      );
      const avis = await p.innerText("#avis-libre");
      assert.equal(avis.startsWith("Réussi."), ok, avis);
    }
    await ouvrir(p, base + "/installer");
    await p.evaluate(() => document.fonts.ready);
    await capture("installer");
    await ouvrir(p, base + "/programmes");
    if (await p.locator("#libre08").isVisible()) await p.click("#libre08");
    else await p.selectOption("#modele08", "-2");
    await p.fill(
      "#source08",
      readFileSync("../projets/services/messagerie/principal.sialors", "utf8"),
    );
    await p.click("#lancer08");
    await p.waitForFunction(
      () => !document.querySelector("#lancer08").disabled,
    );
    assert.equal(await p.innerText("#reponse08"), "Code valide");
    assert.match(await p.innerText("#etat08"), /Service valide/);
    await p.close();
  }
  assert.deepEqual(erreurs, []);
  console.log(
    "Parcours de 54 étapes, 4 pages blanches, deux compilateurs et WebAssembly, reprise et isolement vérifiés.",
  );
} finally {
  await b.close();
  srv?.close();
}
