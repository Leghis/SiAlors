// Contrôle en lecture seule du déploiement. Aucune clé ni aucun cookie.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { historique, version } from "../contenu/edition.mjs";

assert.ok(
  process.env.PUBLIC_URL,
  "Indiquer PUBLIC_URL, la racine HTTPS publiée",
);
const adresse = new URL(process.env.PUBLIC_URL);
assert.equal(adresse.protocol, "https:");
assert.equal(adresse.href, adresse.origin + "/");
const { manifest, redirects, headers } = JSON.parse(
  execFileSync(process.execPath, ["manifeste.mjs"]),
);
const dossier = mkdtempSync(join(tmpdir(), "si-site-public-"));
const lire = (path) => readFileSync("dist" + path);
const sha = (data) => createHash("sha256").update(data).digest("hex");
const directives = [];
let cible;
for (const ligne of headers.split("\n")) {
  if (ligne.startsWith("/")) cible = ligne.trim();
  else if (ligne.trim()) {
    const i = ligne.indexOf(":");
    directives.push([
      cible,
      ligne.slice(0, i).trim(),
      ligne.slice(i + 1).trim(),
    ]);
  }
}
function verifierEntetes(r, chemin) {
  for (const [route, nom, attendu] of directives)
    if (route === chemin || (route.endsWith("/*") && chemin.startsWith(route.slice(0, -1))))
      assert.equal(r.headers.get(nom), attendu, chemin + " · " + nom);
}
async function recevoir(path) {
  const url = new URL(path, adresse);
  assert.equal(url.origin, adresse.origin);
  return fetch(url, { redirect: "manual", signal: AbortSignal.timeout(25000) });
}
async function enParallele(items, action) {
  const file = items.values();
  const erreurs = [];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (const item of file) {
        try {
          await action(item);
        } catch (e) {
          erreurs.push(item + " · " + e.message.slice(0, 210));
        }
      }
    }),
  );
  if (erreurs.length)
    throw Error(erreurs.length + " écart(s)\n" + erreurs.join("\n"));
}
try {
  await enParallele(Object.keys(manifest), async (chemin) => {
    const meta = manifest[chemin];
    let r = await recevoir(chemin);
    if (chemin.endsWith(".html") && [301, 302, 307, 308].includes(r.status)) {
      const canonique = chemin.replace(/(index)?\.html$/, "");
      assert.equal(r.headers.get("location"), canonique, chemin);
      await r.body?.cancel();
      r = await recevoir(canonique);
    }
    assert.equal(r.status, 200, chemin);
    const contenu = Buffer.from(await r.arrayBuffer());
    assert.equal(contenu.length, meta.size, chemin);
    assert.ok(
      contenu.equals(lire(chemin)),
      "Contenu différent de la construction contrôlée",
    );
    assert.equal(
      r.headers.get("content-type")?.split(";")[0],
      meta.mime.split(";")[0],
      chemin,
    );
    verifierEntetes(r, chemin);
    const f = join(dossier, chemin);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, contenu);
  });
  console.log(
    Object.keys(manifest).length,
    "fichiers publics identiques, types et en-têtes vérifiés",
  );
  const regles = redirects.trim().split("\n");
  await enParallele(regles, async (ligne) => {
    const [route, dest, statut] = ligne.split(" ");
    const r = await recevoir(route);
    assert.equal(r.status, Number(statut), route);
    if (r.status === 200) {
      verifierEntetes(r, route);
      assert.ok(
        Buffer.from(await r.arrayBuffer()).equals(lire(dest + ".html")),
        route,
      );
    } else {
      assert.equal(r.headers.get("location"), dest, route);
      await r.body?.cancel();
    }
  });
  for (const path of ["/page-absente-sialors", "/_headers", "/_redirects"]) {
    const r = await recevoir(path);
    assert.equal(r.status, 404, path);
    assert.ok(
      Buffer.from(await r.arrayBuffer()).equals(lire("/404.html")),
      path,
    );
    verifierEntetes(r, path);
  }
  console.log(regles.length, "anciennes adresses et page d'erreur vérifiées");
  const lirePublic = (chemin) => readFileSync(join(dossier, chemin));
  const index = JSON.parse(lirePublic("llms.json"));
  assert.equal(index.version, version);
  assert.equal(index.moteurAteliers, version);
  assert.equal(JSON.parse(readFileSync("package.json")).version, version);
  for (const doc of ["index", "formation", "comparer", "404"])
    assert.ok(
      lirePublic(doc + ".html").includes(
        `<a href="/formation?aide=changelog">Version d’essai ${version}</a>`,
      ),
      "Version du pied de page de " + doc,
    );
  for (const nom of ["envois","retours","achats"]) {
    const contrat=JSON.parse(lirePublic("exemples/"+nom+"-openapi.json"));
    assert.equal(contrat.info.version,version);
    if(nom!=="envois")assert.equal(contrat.paths["/_avis/{regle}/{reference}/simuler"].post["x-lecture-seule"],true);
  }
  for(const nom of ["avis","avis-confirmation"]){
    const releve=JSON.parse(lirePublic(nom+"-v2.json"));
    assert.equal(releve.moteur,version);
    assert.equal(releve.cas.length,6);
  }
  const suivi=JSON.parse(lirePublic("vigilance-v2.json"));
  assert.equal(suivi.version,version);
  assert.equal(suivi.controle.global.tous.n,6000);
  for(const suffixe of ["","-confirmation"]){
    const c=JSON.parse(lirePublic("classement"+suffixe+"-v2.json"));
    const t=JSON.parse(lirePublic("vigilance-temps"+suffixe+"-v2.json"));
    assert.equal(c.version,version);
    assert.equal(t.version,version);
    assert.equal(c.confirmation.second.comptes.tous.supervision.graves,0);
    assert.equal(c.confirmation.equilibre.comptes.tous.supervision.graves,3);
    assert.equal(Object.values(t.cas).reduce((n,x)=>n+x.dossiers,0),22200);
  }
  console.log("Prévisions et deux campagnes de supervision à jour");
  const journal = JSON.parse(lirePublic("ressources/aide-changelog.json"));
  assert.equal(historique[0].id, version);
  assert.equal(journal.html.match(/data-edition="([^"]+)"/)?.[1], version);
  assert.equal(journal.html.match(/<option value="([^"]+)"/)?.[1], version);
  console.log("Quatre pieds de page et première édition du journal conformes");
  const binaire = lirePublic("moteur/langage.bin"),
    wasm = gunzipSync(binaire);
  assert.ok(wasm.equals(readFileSync("compilation/sialors.wasm")));
  console.log(
    "SiAlors",
    version,
    "· moteur compressé",
    sha(binaire),
    "· WebAssembly",
    sha(wasm),
  );
  // Seules les copies déjà reconnues identiques sont soumises aux outils locaux.
  execFileSync("python3", ["-B", "../scripts/verifier-llms.py", dossier], {
    stdio: "inherit",
  });
} finally {
  rmSync(dossier, { recursive: true, force: true });
}
