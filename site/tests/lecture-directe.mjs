// Lectures sans compte et sans application frontale. La page témoin a une
// autre origine pour que le navigateur applique sa vraie politique CORS.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { local } from "../serveur.mjs";
import { lancerNavigateur } from "./ouvrir.mjs";

const index = JSON.parse(readFileSync("dist/llms.json", "utf8"));
const liens = new Set([
  "/langage.txt",
  "/grammaire.txt",
  "/llms.txt",
  "/llms-full.txt",
  "/llms.json",
  "/llms/langage.txt",
  "/llms/grammaire.txt",
  "/llms/chapitres.txt",
  "/llms/calcul-natif.txt",
  ...Object.keys(index.ressources),
]);
const textes = new Map();
for (const f of liens) {
  assert.match(
    f,
    /^\/(?:[a-z0-9_.-]+\/)*[a-z0-9_.-]+\.(?:txt|json|sialors|csv)$/i,
  );
  assert.ok(!f.includes(".."));
  textes.set(
    f,
    new TextDecoder("utf-8", { fatal: true }).decode(readFileSync("dist" + f)),
  );
}
const srv = process.env.PUBLIC_URL ? null : await local(0);
const origine = srv
  ? "http://127.0.0.1:" + srv.address().port
  : new URL(process.env.PUBLIC_URL).origin;
if (!srv) assert.ok(origine.startsWith("https://"));
const tiers = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(
    '<!doctype html><html lang="fr"><title>Lecture des textes</title></html>',
  );
});
await new Promise((ok) => tiers.listen(0, "127.0.0.1", ok));
try {
  for (const nom of ["chrome", "firefox", "webkit"]) {
    const b = await lancerNavigateur(nom);
    try {
      const page = await b.newPage({
        javaScriptEnabled: false,
        locale: "en-US",
      });
      const directs = [
        "/langage.txt",
        "/llms/chapitres.txt",
        "/llms/calcul-natif.txt",
        "/llms/chapitres/01.txt",
        "/formation.txt",
        "/llms/panorama.txt",
        "/llms/panorama/canopee.sialors",
        "/llms/cours/01.txt",
        "/llms/cours/11.txt",
        "/llms/cours/12.txt",
        "/llms/cours/17.txt",
        "/llms/panorama/conduite.sialors",
        "/exemples/station-relais.sialors",
        "/exemples/station-client.txt",
        "/llms-full.txt",
        "/llms.txt",
      ];
      for (const f of directs) {
        const r = await page.goto(origine + f, { timeout: 30000 });
        assert.equal(r.status(), 200, f);
        const [encodage, texte] = await page.evaluate(() => [
          document.characterSet,
          document.body.textContent,
        ]);
        assert.equal(encodage.toLowerCase(), "utf-8", f);
        assert.ok(texte.trim() === textes.get(f).trim(), nom + " · " + f);
      }
      await page.close();
      const lecture = await b.newPage();
      await lecture.goto("http://127.0.0.1:" + tiers.address().port + "/");
      for (const [f, attendu] of textes) {
        const texte = await lecture.evaluate(async (url) => {
          const r = await fetch(url, {
            credentials: "omit",
            mode: "cors",
            redirect: "error",
            signal: AbortSignal.timeout(20000),
          });
          if (r.status !== 200)
            throw Error("Réponse " + r.status + " · " + url);
          return r.text();
        }, origine + f);
        assert.ok(texte === attendu, nom + " · " + f);
      }
      console.log(
        nom,
        "·",
        directs.length,
        "textes sans JavaScript et",
        textes.size,
        "fichiers lus depuis une autre origine, accents et contenus conformes.",
      );
    } finally {
      await b.close();
    }
  }
} finally {
  tiers.close();
  srv?.close();
}
