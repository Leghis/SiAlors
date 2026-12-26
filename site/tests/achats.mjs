import { attendreService } from "./demarrage.mjs";
import { chromium } from "playwright-core";
import { spawn, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:net";
import {
  mkdtempSync,
  rmSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { once } from "node:events";
import assert from "node:assert/strict";
const ici = mkdtempSync(join(tmpdir(), "boutique-si-")),
  bin = resolve("../bin/sialors"),
  comptes = ["acheteur", "responsable", "controle"].map((n, j) => ({
    nom: "client" + j,
    role: n,
    jeton: randomBytes(32).toString("hex"),
  }));
mkdirSync("test-results", { recursive: true });
const libre = createServer();
libre.listen(0, "127.0.0.1");
await once(libre, "listening");
const port = libre.address().port;
libre.close();
await once(libre, "close");
const url = "http://127.0.0.1:" + port;
writeFileSync(
  join(ici, "principal.sialors"),
  readFileSync("../projets/services/achats/principal.sialors", "utf8").replace(
    ":9085",
    ":" + port,
  ),
);
writeFileSync(
  join(ici, "approbation.sialors"),
  readFileSync("../projets/services/achats/approbation.sialors"),
);
const app = join(ici, "ma-boutique");
execFileSync(bin, ["construire", ici, app]);
const proc = spawn(app, ["--ecouter", url, "--base", "achats.db"], {
  cwd: ici,
  env: { SIALORS_COMPTES: JSON.stringify(comptes) },
});
const b = await chromium.launch({ channel: "chrome" });
const erreurs = [];
try {
  await attendreService(proc, url);
  const p = await b.newPage({
    viewport: { width: 390, height: 900 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", (e) => erreurs.push(e.message));
  await p.goto(url);
  p.setDefaultTimeout(12000);
  const etapes = ["/projets", "/accords", "/controles", "/engagements"];
  for (const [j, n] of [0, 1, 2, 0].entries()) {
    const route = etapes[j],
      form = p.locator('[data-post="' + route + '"]');
    await p.fill("#connexion input", comptes[n].jeton);
    await p.click("#connexion button");
    await form.waitFor();
    assert.equal(
      await p.locator("form[data-post]:visible").count(),
      n === 0 ? 2 : 1,
    );
    if (j === 0) {
      await form.locator('input[name="code"]').fill("A1");
      await form.locator('input[name="reserve"]').fill("5");
    } else {
      await p
        .getByText("Reprendre ce dossier", { exact: true })
        .first()
        .click();
      assert.equal(await form.locator('input[name="code"]').inputValue(), "A1");
      assert.match(
        await form.locator('input[name="empreinte"]').inputValue(),
        /^[a-f0-9]{64}$/,
      );
    }
    const rep = p.waitForResponse((r) => r.url() === url + route);
    await form.locator("button").click();
    const reponse = await rep;
    assert.equal(reponse.status(), 200);
    const doc = await reponse.json();
    assert.equal(doc.montant, 260000);
    assert.equal(doc.execute, j === 3);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.click("#sortir");
    await p.waitForSelector("#connexion:visible");
    assert.equal(await p.locator("tbody button").count(), 0);
  }
  assert.deepEqual(erreurs, []);
  console.log(
    "Trois comptes, deux accords, un engagement, déconnexion et contrôle mobile vérifiés.",
  );
} finally {
  await b.close();
  proc.kill("SIGTERM");
  if (proc.exitCode === null && proc.signalCode === null)
    await once(proc, "exit");
  rmSync(ici, { recursive: true, force: true });
}
