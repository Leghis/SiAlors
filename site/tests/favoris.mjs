// Un statut HTTP correct ne garantit pas la restauration du choix initial.
import assert from "node:assert/strict";
import { local } from "../serveur.mjs";
import { exemple } from "../src/langages.mjs";
import { variantes } from "../dist/programmes.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";

const s = process.env.PUBLIC_URL ? null : await local(0);
const origine =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + s.address().port;
const nom = process.env.NAVIGATEUR || "chrome";
const b = await lancerNavigateur(nom);
const erreurs = [];
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: nom !== "firefox",
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(18000);
  p.on("pageerror", (e) => erreurs.push(e.message));
  const voir = async (route, cible) => {
    await ouvrir(p, origine + route);
    assert.equal(p.url(), origine + cible);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
      route,
    );
  };
  for (const ext of ["", ".html"]) {
    await voir(
      "/atelier" + ext + "?cas=reservation&libre=1",
      "/formation?projet=atelier&cas=reservation&libre=1",
    );
    await p.waitForSelector("#status.ok");
    assert.deepEqual(await p.locator("#sortie .ligne code").allTextContents(), [
      "#G12",
    ]);
    await voir(
      "/atelier" + ext + "?seuil=3&cas=support&projet=types",
      "/formation?projet=atelier&cas=support&seuil=3",
    );
    await p.waitForSelector("#status.ok");
    assert.equal(await p.inputValue("#programme"), variantes["3"]);
    await voir(
      "/performances" + ext + "?cas=relais#comparatif",
      "/comparer?mesures=performances&cas=relais#comparatif",
    );
    assert.ok(await p.locator("[data-graph=relais]").isVisible());
    assert.equal(await p.inputValue("#banc"), "relais");
    await voir(
      "/programmes" + ext + "?modele=livraison&langage=go&choix=0",
      "/formation?projet=programmes&modele=livraison&langage=go&choix=0",
    );
    assert.equal(
      await p.inputValue("#source08"),
      exemple("sialors", 2, 0).code,
    );
    await p.tap("#lancer08");
    await p.waitForSelector("#lancer08:enabled");
    assert.equal(await p.innerText("#reponse08"), "10");
    await p.tap(".barre-outil a");
    await p.waitForSelector("#gauche .source-ligne");
    assert.equal(await p.inputValue("#autre-langue"), "go");
    assert.equal(await p.innerText("#gauche .sortie-double strong"), "10");
    await p.goBack();
    await p.waitForSelector("#source08");
    assert.equal(
      await p.inputValue("#source08"),
      exemple("sialors", 2, 0).code,
    );
  }
  assert.deepEqual(erreurs, []);
  console.log(
    nom,
    "· 8 favoris, sélections conservées, calculs et retour vers Go vérifiés",
  );
} finally {
  await b.close();
  s?.close();
}
