import { strict as assert } from "node:assert";
import { readFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { lancerNavigateur } from "./ouvrir.mjs";

const local = pathToFileURL(
  resolve(process.argv[2] || "../bin/editeur.html"),
).href;
const nav = process.env.NAVIGATEUR || "chrome";
const b = await lancerNavigateur(nav),
  incidents = [];
const fichier = (nom, source) => ({
  name: nom + ".sialors",
  mimeType: "text/plain",
  buffer: Buffer.from(source),
});
const principal =
  "utiliser calcul\nprogramme station\n  afficher calcul.aire(4)\nfin";
const moduleA =
  "module calcul\n  fonction aire(x : entier) : entier = x * x\nfin";
mkdirSync("test-results", { recursive: true });
try {
  for (const w of [1360, 320]) {
    const p = await b.newPage({
      viewport: { width: w, height: 993 },
      reducedMotion: "reduce",
      hasTouch: w < 500,
      offline: true,
    });
    p.setDefaultTimeout(9000);
    p.on("request", (r) => {
      if (
        r.url() !== local &&
        !r.url().startsWith("blob:") &&
        !r.url().startsWith("data:")
      )
        incidents.push(r.url().slice(0, 98));
    });
    p.on("pageerror", (e) => incidents.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") incidents.push(m.text().slice(0, 120));
    });
    await p.goto(local);
    await p.evaluate(() => document.fonts.ready);
    const ed = p.locator("#code-r2"),
      status = p.locator("#bilan-local");
    const run = async (verif = false) => {
      await p.click(verif ? "#verifier-local" : "#run-r2");
      await p.waitForSelector("#stop-local", { state: "hidden" });
      return (await p.textContent("#texte-local")).trim();
    };
    const capture = async (n) => {
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        true,
        n + " · " + w,
      );
      if (process.env.CAPTURES)
        await p.screenshot({
          path: "test-results/local-" + nav + "-" + n + "-" + w + ".png",
          // Pendant une capture pleine page, Chrome peut passer par une
          // hauteur de 1 px. Comme une vraie sortie de champ, cela ferme
          // les suggestions ancrées au curseur. Capturer la zone de saisie.
          fullPage: n !== "module",
        });
    };
    if (w === 320) await p.click("#theme");
    assert.equal(await p.locator("#projet-local option").count(), 26);
    assert.equal(await run(), "Bonjour SiAlors");
    for (const sel of [".sa-completer", ".sa-auto-code"]) {
      const bouton = p.locator("#aide-locale " + sel);
      assert.equal(
        await bouton.evaluate((el) => {
          const r = el.getBoundingClientRect(),
            zone = el.closest(".local-barre").getBoundingClientRect();
          return (
            r.width >= 44 &&
            r.height >= 44 &&
            r.left >= zone.left &&
            r.right <= zone.right + 1 &&
            r.top >= zone.top &&
            r.bottom <= zone.bottom + 1
          );
        }),
        true,
        "Commande accessible · " + sel + " · " + w,
      );
    }
    const automatique = p.locator("#aide-locale .sa-auto-code");
    await automatique.click();
    assert.equal(await automatique.getAttribute("aria-checked"), "false");
    await ed.press("Control+Space");
    await p.waitForSelector(".sa-completion");
    await ed.press("Escape");
    await automatique.click();
    assert.equal(await automatique.getAttribute("aria-checked"), "true");
    await p.selectOption("#projet-local", "1");
    const trajet = await run();
    assert.match(trajet, /Au terminus$/);
    await p.press("#position-dessin", "End");
    assert.equal(await status.innerText(), "Au terminus");
    await p.press("#position-dessin", "Home");
    assert.equal(await p.inputValue("#position-dessin"), "1");
    await capture("trajet");
    const [c] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#natif-local"),
    ]);
    assert.equal(c.suggestedFilename(), "calcul.c");
    const dir = mkdtempSync(resolve(tmpdir(), "sa-editeur-c-"));
    try {
      writeFileSync(resolve(dir, "programme.sialors"), await ed.inputValue());
      const options = { cwd: dir, encoding: "utf8", timeout: 65000 };
      const cli = resolve("../bin/siac");
      execFileSync(
        cli,
        ["emettre-c", "programme.sialors", "temoin.c"],
        options,
      );
      assert.deepEqual(
        readFileSync(await c.path()),
        readFileSync(resolve(dir, "temoin.c")),
      );
      if (w === 1360) {
        execFileSync(cli, ["natif", "programme.sialors", "temoin"], options);
        assert.equal(execFileSync("./temoin", [], options).trim(), trajet);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    await p.selectOption("#projet-local", "9");
    await run();
    await p.waitForSelector("#dessin-local svg");
    await capture("ile");
    await p.click("#nouveau-local");
    await ed.pressSequentially("p");
    assert.equal(
      await p.innerText(".sa-completion [aria-selected=true] .sa-libelle-code"),
      "programme",
    );
    await ed.press("Enter");
    assert.match(await ed.inputValue(), /programme exemple/);
    await ed.fill("programme essai\n  afficher 1 / 0\nfin");
    await run();
    assert.equal(await status.innerText(), "À corriger");
    await p.click("#erreur-locale");
    assert.equal(
      await ed.evaluate((el) =>
        el.value.slice(el.selectionStart, el.selectionEnd).trim(),
      ),
      "afficher 1 / 0",
    );
    await p.setInputFiles("#ouvrir-local", [
      fichier("principal", principal),
      fichier("calcul", moduleA),
    ]);
    await p.waitForSelector("#fichiers-locaux button");
    assert.equal(await run(), "16");
    await p
      .getByRole("button", { name: "calcul.sialors", exact: true })
      .click();
    await ed.fill(moduleA.replace("aire", "doubler").replace("x * x", "x * 2"));
    await p
      .getByRole("button", { name: "principal.sialors", exact: true })
      .click();
    await ed.fill(principal.split("aire")[0]);
    await ed.pressSequentially("d");
    await p.waitForSelector(".sa-completion [aria-selected=true]");
    assert.equal(
      await p.innerText(".sa-completion [aria-selected=true] .sa-libelle-code"),
      "doubler",
    );
    await capture("module");
    // Laisser passer la mise en page et les événements de sélection avant
    // de vérifier la stabilité du choix, même lorsque les captures sont coupées.
    await p.evaluate(
      () =>
        new Promise((ok) =>
          requestAnimationFrame(() => requestAnimationFrame(ok)),
        ),
    );
    assert.ok(await ed.evaluate((e) => document.activeElement === e));
    const option = p.locator(".sa-completion [aria-selected=true]");
    assert.equal(
      await option.locator(".sa-libelle-code").innerText(),
      "doubler",
    );
    assert.ok(
      await option.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          r.left >= -1 &&
          r.top >= -1 &&
          r.right <= innerWidth + 1 &&
          r.bottom <= innerHeight + 1
        );
      }),
      "La suggestion doit rester visible avant la validation au clavier.",
    );
    await p.keyboard.press("Enter");
    assert.match(await ed.inputValue(), /calcul\.doubler\(/);
    // La proposition doit suivre le curseur lors d'un changement de largeur.
    // Le mobile s'élargit et la fenêtre de bureau se resserre.
    await ed.fill(principal.split("aire")[0]);
    await ed.pressSequentially("d");
    assert.equal(
      await option.locator(".sa-libelle-code").innerText(),
      "doubler",
    );
    const taille = p.viewportSize();
    await p.setViewportSize({ ...taille, width: w === 320 ? 390 : 1024 });
    await p.evaluate(
      () =>
        new Promise((ok) =>
          requestAnimationFrame(() => requestAnimationFrame(ok)),
        ),
    );
    assert.ok(await option.isVisible());
    await p.keyboard.press("Tab");
    assert.match(await ed.inputValue(), /calcul\.doubler\(/);
    await p.setViewportSize(taille);
    await ed.fill(principal.replace("aire", "doubler"));
    assert.equal(await run(), "8");
    const [telechargement] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#sauver-local"),
    ]);
    assert.equal(telechargement.suggestedFilename(), "principal.sialors");
    assert.equal(
      readFileSync(await telechargement.path(), "utf8"),
      principal.replace("aire", "doubler"),
    );
    await p.setInputFiles("#ouvrir-local", fichier("trop", "x".repeat(32769)));
    await p.waitForFunction(
      () =>
        document.getElementById("bilan-local").textContent ===
        "Ouverture refusée",
    );
    assert.equal(await ed.inputValue(), principal.replace("aire", "doubler"));
    await p.selectOption("#projet-local", "5");
    assert.match(await run(true), /9080/);
    await p.click("#natif-local");
    await p.waitForSelector("#stop-local", { state: "hidden" });
    assert.match(await p.innerText("#detail-local"), /native/);
    await run();
    assert.match(await p.innerText("#detail-local"), /ports/);
    await p.selectOption("#projet-local", "27");
    assert.equal(await run(), "8");
    await p.reload();
    assert.equal(await p.locator("#projet-local option").count(), 26);
    await p.close();
    console.log(
      nav,
      w,
      "éditeur autonome, 25 exemples, dessin, deux fichiers importés, calcul, suggestions, erreur, refus, export et fermeture sans réseau.",
    );
  }
  assert.deepEqual(incidents, []);
} finally {
  await b.close();
}
