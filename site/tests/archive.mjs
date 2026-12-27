// Exécuter directement sur la copie décompressée, hors du dépôt.
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { version } from "../contenu/edition.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import assert from "node:assert/strict";

const dir = mkdtempSync(join(tmpdir(), "si-site-extrait-"));
const archive = resolve("../bin/SiAlors-site-" + version + ".zip");
const racine = join(dir, "SiAlors");
let serveur, navigateur;
try {
  execFileSync("unzip", ["-q", archive, "-d", dir]);
  assert.ok(statSync(join(racine, "Ouvrir SiAlors.command")).mode & 0o100);
  const piece = readFileSync(
    "../bin/SiAlors-" + version + "-Documentation-LLM.txt",
    "utf8",
  );
  assert.ok(piece.startsWith("# SiAlors " + version + " · "));
  const textes = ["llms-full.txt", "langage.txt", "grammaire.txt"].map((f) =>
    readFileSync(join(racine, "dist", f), "utf8"),
  );
  assert.ok(
    piece.endsWith(textes.join("\n---\n\n")),
    "Pièce jointe LLM incomplète",
  );
  const { manifest } = JSON.parse(
    execFileSync(process.execPath, ["manifeste.mjs"]),
  );
  const { local } = await import(pathToFileURL(join(racine, "serveur.mjs")));
  serveur = await local(0);
  const url = "http://127.0.0.1:" + serveur.address().port;
  const fichiers = readdirSync(join(racine, "dist"), {
    recursive: true,
  }).filter((f) => statSync(join(racine, "dist", f)).isFile());
  assert.deepEqual(
    fichiers.sort(),
    [
      ...Object.keys(manifest).map((f) => f.slice(1)),
      "_headers",
      "_redirects",
    ].sort(),
  );
  for (const [chemin, meta] of Object.entries(manifest)) {
    const res = await fetch(url + chemin);
    assert.equal(res.status, 200, chemin);
    assert.equal(
      res.headers.get("content-type")?.split(";")[0],
      meta.mime.split(";")[0],
      chemin,
    );
    const data = Buffer.from(await res.arrayBuffer());
    assert.ok(data.equals(readFileSync("dist" + chemin)), chemin);
    assert.equal(data.length, meta.size);
    assert.match(
      res.headers.get("content-security-policy"),
      /connect-src 'self'/,
    );
    assert.doesNotMatch(
      chemin,
      /\.env|\.db|\/journal|\.log$|\/test-results\/|\.git/,
    );
    if (/\.(txt|mjs|json|sialors|csv|html)$/.test(chemin))
      assert.doesNotMatch(
        data.toString(),
        /\/Users\/|\/home\/|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|\bgh[porsu]_[A-Za-z0-9]{32,}|eyJ[A-Za-z0-9_-]{25,}\.ey/,
      );
  }
  console.log(
    fichiers.length,
    "fichiers contrôlés, dont",
    Object.keys(manifest).length,
    "ressources servies par le site local",
  );
  navigateur = await lancerNavigateur();
  const p = await navigateur.newPage({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  const erreurs = [];
  p.on("pageerror", (e) => erreurs.push(e.message));
  await p.route("**/*", (r) => {
    if (
      r
        .request()
        .url()
        .startsWith(url + "/")
    )
      return r.continue();
    erreurs.push(r.request().url());
    return r.abort();
  });
  await ouvrir(p, url + "/");
  await ouvrir(p, url + "/formation");
  await p.click("#lancer-base");
  await p.waitForSelector(".retour-base[data-etat=essai]");
  assert.equal(await p.innerText("#resultat-base"), "Bonjour");
  await ouvrir(p, url + "/comparer?langage=java");
  assert.equal(await p.innerText("#droite h2"), "Java");
  assert.deepEqual(erreurs, []);
  await navigateur.close();
  for (const [test, nom] of [
    ["local", "Editeur"],
    ["essai", "Essai"],
    ["retours", "Remboursement"],
    ["types", "Colis"],
    ["avis", "Avis"],
    ["vigilance", "Vigilance"],
    ["echeances", "Echeances"],
    ["relais", "Relais"],
  ])
    execFileSync(
      process.execPath,
      ["tests/" + test + ".mjs", join(racine, nom + ".html")],
      { stdio: "inherit" },
    );
  execFileSync(
    process.execPath,
    [
      "tests/completion.mjs",
      ...["Colis", "Remboursement", "Avis", "Echeances", "Relais"].map((n) =>
        join(racine, n + ".html"),
      ),
    ],
    { stdio: "inherit" },
  );
} finally {
  await navigateur?.close();
  serveur?.close();
  rmSync(dir, { recursive: true, force: true });
}
