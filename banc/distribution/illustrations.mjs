// Reprendre les SVG de l’accueil sur les sorties des deux compilateurs.
// Aucune capture réseau, aucun résultat de démonstration saisi à la main.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lancerNavigateur } from "../../site/tests/ouvrir.mjs";
import { calculerPanorama } from "../../site/verifier-panorama.mjs";

const sources = calculerPanorama();
const nav = await lancerNavigateur("chrome");
const liste = [
  ["feu", "conduite", "sortie", 0],
  ["voisin", "conduite", "sortie", 1],
  ["travaux", "conduite", "sortie", 3],
  ["retour", "conduite", "sortie", 4],
  ["debout", "conduite", "autre", 1],
  ["relief", "relief", "sortie"],
  ["eau", "relief", "autre"],
  ["radio", "signal", "sortie"],
  ["ligne", "metro", "sortie"],
  ["trajet", "metro", "autre"],
  ["sonar", "sonar", "sortie"],
  ["onde", "ondes", "autre"],
  ["fleur", "tournesol", "sortie"],
];
try {
  const page = await nav.newPage({ offline: true, reducedMotion: "reduce" });
  const dessins = ["conduite", "dessins"]
    .map((f) =>
      readFileSync(
        new URL("../../site/src/" + f + ".mjs", import.meta.url),
        "utf8",
      )
        .replace(/^import .*$/gm, "")
        .replace(/^export /gm, ""),
    )
    .join("\n");
  await page.addScriptTag({
    content: dessins + "\nwindow.illustrer=illustrer;",
  });
  const vues = await page.evaluate(
    ({ liste, sources }) => {
      const sortie = {};
      for (const [id, nom, cle, moment] of liste) {
        const s = sources.find((c) => c.nom === nom)[cle];
        const repere =
          moment === undefined
            ? Infinity
            : window.illustrer(nom, s).conduite.reperes[moment];
        const t = window.illustrer(nom, s, repere);
        const svg = t.svg;
        for (const el of svg.querySelectorAll("*")) {
          if (
            !/^(path|rect|text|line|polygon|polyline|ellipse|circle|defs|linearGradient|radialGradient|stop|g|clipPath)$/.test(
              el.localName,
            )
          )
            throw Error(el.localName);
          for (const a of el.attributes)
            if (/^on|href|src/i.test(a.name)) throw Error(a.name);
        }
        sortie[id] = {
          svg: svg.outerHTML,
          titre: t.titre,
          precision: t.precision,
          seconde: t.conduite ? t.pos / 5 : null,
        };
      }
      return sortie;
    },
    { liste, sources },
  );
  assert.equal(Object.keys(vues).length, liste.length);
  assert.equal(vues.voisin.titre, "Laisser passer");
  assert.equal(vues.debout.titre, "Changer de voie");
  process.stdout.write(JSON.stringify(vues));
} finally {
  await nav.close();
}
