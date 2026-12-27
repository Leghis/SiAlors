import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { local } from "../serveur.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";

const dossier = JSON.parse(readFileSync("../docs/mesures/conduite-v2.json"));
const somme = (s) => createHash("sha256").update(s).digest("hex");
const source = readFileSync("../exemples/panorama/conduite.sialors", "utf8");
assert.equal(somme(source), dossier.source);
const serveur = process.env.PUBLIC_URL ? null : await local(0);
const url =
  (process.env.PUBLIC_URL || "http://127.0.0.1:" + serveur.address().port) +
  "/#comprendre";
const nav = await lancerNavigateur(),
  erreurs = [];
try {
  for (const width of [1360, 320]) {
    const p = await nav.newPage({
      viewport: { width, height: 900 },
      hasTouch: width === 320,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.setDefaultTimeout(15000);
    await ouvrir(p, url);
    await p.waitForSelector("#comprendre[data-etat=apercu]");
    const texte = async (id) => await p.innerText("#" + id);
    const etape = p.locator("#direct-etape");
    const ed = p.locator("#direct-code");
    const valeur = async () => Number(await etape.inputValue());
    const clic = async (id) => await p.click("#direct-" + id);
    const moment = async (n) => p.click('[data-moment="' + n + '"]');
    assert.equal((await ed.inputValue()) + "\n", source);
    assert.equal(await texte("direct-bilan"), "Laisser passer");
    assert.match(await texte("direct-duree"), /34 s.+2,6 s/);
    await clic("executer");
    await p.waitForSelector("#comprendre[data-etat=execute]");
    const acces = async () =>
      assert.ok(
        await p.evaluate(
          () =>
            !Array.from(
              document.querySelectorAll(
                "html,.direct-reponse,#direct-animation,.telemetrie,dialog[open]",
              ),
            ).some((el) => el.scrollWidth > el.clientWidth + 2),
        ),
      );
    if (width === 1360) {
      const resultats = await p.evaluate(async (source) => {
        const w = new Worker("/calcul.mjs"),
          out = [];
        try {
          for (let i = 0; i <= 50; i++) {
            const r = await new Promise((ok, non) => {
              const t = setTimeout(
                () => non(Error("Délai du moteur dépassé")),
                15000,
              );
              w.onmessage = ({ data }) => {
                clearTimeout(t);
                ok(data.resultat);
              };
              w.postMessage({
                id: i,
                programme: source.replace("attente = 46", "attente = " + i),
                modules: {},
              });
            });
            out.push(r.sortie);
          }
          return out;
        } finally {
          w.terminate();
        }
      }, source);
      assert.deepEqual(
        resultats.map(somme),
        dossier.scenarios.map((s) => s.trace),
      );
    }
    await p.click("#direct-mesures summary");
    await acces();
    await moment(0);
    assert.equal(await texte("direct-bilan"), "Attendre le vert");
    assert.equal(await texte("mesure-vitesse"), "0 km/h");
    await clic("regle");
    assert.equal(
      await ed.evaluate((x) => x.value.slice(x.selectionStart, x.selectionEnd)),
      'choix devient "Attendre le vert"',
    );
    await moment(1);
    assert.equal(await texte("direct-bilan"), "Laisser passer");
    const n = await valeur();
    await moment(2);
    assert.ok((await valeur()) > n);
    await moment(3);
    assert.match(await texte("mesure-voie"), /gauche/);
    await moment(4);
    assert.equal(await texte("direct-bilan"), "Revenir à droite");
    await moment(5);
    assert.equal(await texte("direct-bilan"), "Au terminus");
    assert.equal(await valeur(), 170);
    assert.match(await texte("mesure-distance"), /215 m/);
    await p.click("#trace-vitesse", { position: { x: 6, y: 12 } });
    assert.ok((await valeur()) < 10);
    await etape.press("End");
    assert.equal(await valeur(), 170);
    if (width === 1360) {
      await clic("vitesse");
      assert.equal(await texte("direct-vitesse"), "×1");
      await clic("lire");
      await p.waitForFunction(
        () =>
          Number(document.querySelector("#direct-etape").value) > 3 &&
          Number(document.querySelector("#direct-etape").value) < 15,
      );
      await p.emulateMedia({ reducedMotion: "reduce" });
      await p.waitForSelector("#direct-lire", { state: "hidden" });
    }
    assert.ok(!(await p.isVisible("#direct-vitesse")));
    const pause = await valeur();
    await p.waitForTimeout(300);
    assert.equal(await valeur(), pause);
    await clic("grand");
    await p.waitForSelector("#agrandi-sa[open]");
    assert.equal(
      await p.locator('#agrandi-image svg[viewBox="0 0 600 480"]').count(),
      1,
    );
    await moment(3);
    await acces();
    assert.match(await texte("agrandi-bilan"), /travaux/);
    const voyant = await valeur();
    await p.keyboard.press("Escape");
    await p.waitForSelector("#direct-graphe svg");
    assert.equal(await valeur(), voyant);
    const [image] = await Promise.all([
      p.waitForEvent("download"),
      clic("svg"),
    ]);
    const xml = readFileSync(await image.path(), "utf8");
    assert.match(xml, /width="1200"/);
    assert.ok(!/NaN|Infinity|<script|foreignObject|onload/.test(xml));
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.waitForSelector("#direct-lire:visible");
    await clic("variante");
    await p.waitForSelector("#comprendre[data-etat=execute]");
    assert.equal(await etape.getAttribute("max"), "117");
    assert.match(await texte("direct-duree"), /23,4 s.+sans arrêt/);
    await ed.fill(source.replace("attente = 46", "attente = 51"));
    await clic("executer");
    await p.waitForSelector("#comprendre[data-etat=erreur]");
    assert.match(await texte("direct-bilan"), /ligne 9/);
    assert.equal(await p.locator("#direct-graphe svg").count(), 0);
    assert.ok(!(await p.isVisible("#direct-mesures")));
    await clic("retablir");
    assert.equal(await texte("direct-bilan"), "Laisser passer");
    await p.close();
  }
  assert.deepEqual(erreurs, []);
  console.log(
    "Conduite · 51 traces WebAssembly identiques, 6 moments, ligne, courbes, agrandissement, mouvement réduit, export et refus.",
  );
} finally {
  await nav.close();
  serveur?.close();
}
