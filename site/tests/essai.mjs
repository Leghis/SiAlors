// Tests du protocole uniquement. Tous les relevés d’automatisation sont supprimés.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
const url = pathToFileURL(resolve(process.argv[2] || "../bin/essai.html")).href;
const b = await lancerNavigateur(),
  dir = mkdtempSync(join(tmpdir(), "sa-protocole-"));
const compter = (...fichiers) =>
  JSON.parse(
    execFileSync(
      "python3",
      ["-B", "../banc/distribution/essais.py", ...fichiers],
      { stdio: ["ignore", "pipe", "pipe"] },
    ),
  );
const erreurs = [];
try {
  assert.equal(compter().objectifComplet, null);
  for (const w of [320, 1340]) {
    const p = await b.newPage({
      viewport: { width: w, height: 850 },
      reducedMotion: "reduce",
      acceptDownloads: true,
    });
    await p.context().setOffline(true);
    p.setDefaultTimeout(9500);
    p.on("pageerror", (e) => erreurs.push(String(e)));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) erreurs.push(r.url());
    });
    await ouvrir(p, url);
    const largeur = async () =>
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    const etat = async () => await p.textContent("#k-etat");
    const cliquer = async (id) => await p.click("#k-" + id);
    const exporter = async (nom) => {
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        cliquer("export"),
      ]);
      const f = join(dir, nom + "-" + w + ".json");
      await d.saveAs(f);
      return f;
    };
    await largeur();
    if (w === 320) await p.click("#theme");
    const premier = w === 320 ? "tableur" : "sialors";
    await p.selectOption("#k-ordre", premier);
    await cliquer("ouvrir");
    for (let j = 0; j < 2; j++) {
      if (j) await cliquer("suite");
      await cliquer("debut");
      await largeur();
      const si = await p.isVisible("#code-r2");
      assert.equal(si, (j === 0) === (premier === "sialors"));
      const champ = si ? "#code-r2" : "#k-seuil";
      const original = await p.inputValue(champ);
      await p.fill(champ, si ? "règle test\n  entrée nom :" : "deux");
      await cliquer("valider");
      await p.waitForSelector("#k-valider:enabled");
      assert.ok(await etat());
      assert.ok(await p.isVisible("#k-exercice"));
      await p.fill(champ, si ? original.replace(">= 4 h", "> 2 h") : "1,9");
      await cliquer("valider");
      await p.waitForSelector("#k-valider:enabled");
      assert.match(await etat(), /revoir/);
      if (si && w === 320) await cliquer("aide");
      if (!si && w === 320) await p.check("#k-assiste");
      await p.fill(champ, si ? original.replace("4 h", "120 min") : "2");
      await cliquer("valider");
      await p.waitForSelector("#k-exercice", { state: "hidden" });
      assert.match(await etat(), /50 situations/);
      await largeur();
    }
    await p.selectOption("#k-reessayer", "oui");
    const solo = await exporter("solo");
    const d = JSON.parse(readFileSync(solo));
    assert.equal(d.manches[0].outil, premier);
    for (const m of d.manches) {
      assert.equal(m.tentatives, 3);
      assert.equal(m.erreurs, 2);
      assert.equal(m.aide, w === 320);
      assert.ok(!m.abandon);
    }
    assert.throws(() => compter(solo, solo));
    assert.equal(compter(solo).souhaitsDeRecommencer, 1);
    await cliquer("effacer");
    await cliquer("pilote");
    await p.waitForSelector("#k-decision");
    assert.match(await etat(), /2 décisions/);
    await p.click("#k-revue summary");
    await largeur();
    await cliquer("fin");
    assert.match(await etat(), /manque/);
    const lignes = await p.locator("#k-resultats select").all();
    assert.equal(lignes.length, 6);
    for (const [index, sel] of lignes.entries())
      await sel.selectOption(["ecart", "doute"][index] || "attendu");
    await p.selectOption("#k-avis", "revoir");
    await cliquer("fin");
    const equipe = await exporter("equipe");
    const r = compter(solo, equipe);
    assert.equal(r.revues, 1);
    assert.equal(r.ecarts, 1);
    assert.equal(r.aPreciser, 1);
    assert.equal(r.suites.revoir, 1);
    assert.equal(r.objectifComplet, null);
    await cliquer("effacer");
    await cliquer("ouvrir");
    await cliquer("debut");
    await cliquer("passer");
    await cliquer("suite");
    await cliquer("debut");
    await cliquer("passer");
    const abandon = await exporter("abandon");
    const refus = compter(abandon);
    assert.equal(refus.pairesTerminees, 0);
    assert.equal(refus.outils.sialors.abandons, 1);
    assert.equal(refus.outils.tableur.abandons, 1);
    writeFileSync(abandon, JSON.stringify({ ...d, champEnPlus: true }));
    assert.throws(() => compter(abandon));
    await p.close();
  }
  assert.deepEqual(erreurs, []);
  console.log(
    "Kit local vérifié dans les deux ordres, 50 situations, aides, abandons, 6 lectures, exports et anonymat du schéma. Aucun résultat humain.",
  );
} finally {
  await b.close();
  rmSync(dir, { recursive: true, force: true });
}
