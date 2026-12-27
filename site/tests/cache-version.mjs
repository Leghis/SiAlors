// Jouer le premier retour d'un visiteur de l'édition précédente, puis le
// second. Exemple dans docs/site.md. Les deux copies doivent être publiques.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { historique, version } from "../contenu/edition.mjs";

const { PUBLIC_URL, ANCIEN_SITE } = process.env;
assert.ok(PUBLIC_URL && ANCIEN_SITE, "Indiquer PUBLIC_URL et ANCIEN_SITE");
const base = new URL(PUBLIC_URL);
assert.equal(base.protocol, "https:");
assert.equal(base.href, base.origin + "/");
const fichier = (racine, nom) => readFileSync(join(racine, nom));
const empreinte = (nom, b) =>
  '"' +
  createHash("sha256")
    .update(b)
    .update(extname(nom))
    .digest("hex")
    .slice(0, 32) +
  '"';
const ancienne = resolve(ANCIEN_SITE);
assert.equal(
  JSON.parse(fichier(ancienne, "llms.json")).moteurAteliers,
  historique[1].id,
);
assert.equal(JSON.parse(fichier("dist", "llms.json")).moteurAteliers, version);
const routes = new Map();
for (const nom of readdirSync("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!nom.isFile() || nom.name.startsWith("_")) continue;
  const path = join(nom.parentPath, nom.name).slice("dist/".length);
  if (!existsSync(join(ancienne, path))) continue;
  if (fichier("dist", path).equals(fichier(ancienne, path))) continue;
  routes.set("/" + path.replace(/(index)?\.html$/, ""), path);
}
const parametres = [
  "/?programme=conduite",
  "/?programme=metro",
  "/formation?aide=technique",
  "/formation?exemple=piste",
  "/comparer?mesure=distribution-piste",
  "/formation?aide=changelog",
  "/formation?aide=guide",
  "/formation?projet=avis",
  "/formation?projet=relais",
  "/formation?projet=echeances",
  "/comparer?mesure=relais-transmission",
  "/formation?projet=types&etape=6",
  "/formation?projet=vigilance",
  "/formation?projet=vigilance&activite=reclamation",
  "/comparer?mesures=performances",
  "/comparer?mesure=ia-volume",
  "/formation?exemple=concordance",
  "/formation?exemple=vigilance",
];
const nb = routes.size;
assert.ok(nb > 0);
for (const p of parametres) routes.set(p, (p.split("?")[0].slice(1) || "index") + ".html");
const lire = async (url, etag) =>
  fetch(new URL(url, base), {
    headers: { "If-None-Match": etag, "Accept-Encoding": "identity" },
    redirect: "manual",
    signal: AbortSignal.timeout(25000),
  });
const file = routes.entries();
let controles = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (const [chemin, nom] of file) {
      const avant = empreinte(nom, fichier(ancienne, nom)),
        b = fichier("dist", nom);
      const maintenant = empreinte(nom, b);
      assert.notEqual(avant, maintenant, chemin);
      const frais = await lire(chemin, avant);
      assert.equal(frais.status, 200, chemin);
      assert.ok(Buffer.from(await frais.arrayBuffer()).equals(b), chemin);
      assert.equal(
        frais.headers.get("etag")?.replace(/^W\//, ""),
        maintenant,
        chemin,
      );
      const relecture = await lire(chemin, maintenant);
      assert.equal(relecture.status, 304, chemin);
      assert.equal((await relecture.arrayBuffer()).byteLength, 0, chemin);
      controles++;
    }
  }),
);
assert.equal(controles, nb + parametres.length);
console.log(
  nb,
  "fichiers modifiés et",
  parametres.length,
  "adresses avec paramètres ·",
  controles,
  "anciennes empreintes écartées et",
  controles,
  "réponses 304 sur les nouvelles.",
);
