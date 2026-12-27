// Vérifie le site servi sans JavaScript ni compte. Seul le domaine prévu est consulté.
// Les noms d’agents de lecture simulent leurs en-têtes, jamais leurs adresses réseau.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { local } from "../serveur.mjs";
import { base } from "../contenu/cadre.mjs";
import { version } from "../contenu/edition.mjs";

const service = process.env.PUBLIC_URL ? null : await local(0);
const site = service
  ? "http://127.0.0.1:" + service.address().port
  : new URL(process.env.PUBLIC_URL).origin;
if (!service) assert.equal(site, base);
const lire = (url) => readFileSync("dist" + url);
const h = (v) => createHash("sha256").update(v).digest("hex");
const noms = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "PerplexityBot",
  "Googlebot",
];
const essentiels = [
  "/llms.txt",
  "/llms-full.txt",
  "/llms.json",
  "/langage.txt",
  "/grammaire.txt",
  "/llms/langage.txt",
  "/llms/grammaire.txt",
  "/llms/chapitres.txt",
  "/formation.txt",
  "/llms/panorama.txt",
  "/llms/calcul-natif.txt",
  "/llms/panorama/conduite.sialors",
  "/exemples/retours.csv",
  "/llms/exemples/retours.sialors",
  "/llms/exemples/validation.sialors",
  "/exemples/reclamation-local.sialors",
  "/exemples/reclamation-second.sialors",
  "/exemples/reclamation-equilibre.sialors",
  "/llms/exemples/garantie.sialors",
  "/llms/exemples/inclusive.sialors",
  "/exemples/retours-openapi.json",
  "/llms/exemples/calendrier.sialors",
  "/llms/exemples/echeancier.sialors",
  "/llms/exemples/periode.sialors",
  "/llms/exemples/rapprochement.sialors",
  "/exemples/relais-openapi.json",
  "/exemples/station-relais.sialors",
  "/exemples/station-client.txt",
  ...["depot","reservation","transmission"].flatMap(n=>["sialors","csv"].map(ext=>"/exemples/relais-"+n+"."+ext)),
  "/exemples/echeances-avant.sialors",
  "/exemples/echeances.sialors",
  "/exemples/garantie.sialors",
  "/exemples/echeances-openapi.json",
];
const chemins = new Set(essentiels);
const pages = new Set(["/", "/formation", "/comparer"]);
const docs = JSON.parse(lire("/llms.json"));
const visites = new Set();
function chemin(cible) {
  const u = new URL(cible);
  assert.equal(u.origin, base, cible);
  assert.ok(cible.startsWith(base + "/"), cible);
  return u.pathname + u.search;
}
async function lireURL(route, method = "GET", agent = "SiAlors-Test/1.0") {
  const url = new URL(route, site);
  assert.equal(url.origin, site);
  const rep = await fetch(url, {
    method,
    headers: {
      "User-Agent": agent,
      Origin: "https://lecture.example",
      Accept: "*/*",
    },
    redirect: "manual",
    credentials: "omit",
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(
    rep.status,
    200,
    method + " " + route + " avec " + agent + " " + rep.status,
  );
  assert.ok(!rep.headers.has("cf-mitigated"), route);
  assert.doesNotMatch(
    rep.headers.get("x-robots-tag") || "",
    /noindex|nofollow|none/i,
    route,
  );
  const mime = rep.headers.get("content-type")?.split(";")[0];
  const texte = /\.(txt|sialors|csv|json)$/.test(url.pathname);
  if (texte) {
    assert.equal(
      mime,
      route.endsWith(".json")
        ? "application/json"
        : route.endsWith(".csv")
          ? "text/csv"
          : "text/plain",
      route,
    );
    if (route !== "/robots.txt") {
      assert.match(rep.headers.get("content-type"), /charset=utf-8/i, route);
      assert.equal(rep.headers.get("access-control-allow-origin"), "*", route);
    }
    assert.ok(!rep.headers.has("access-control-allow-credentials"), route);
  } else if (!route.endsWith(".xml")) assert.equal(mime, "text/html", route);
  if (method === "HEAD") return;
  const buf = Buffer.from(await rep.arrayBuffer());
  const fichier =
    texte || route.endsWith(".xml")
      ? url.pathname
      : (url.pathname === "/" ? "/index" : url.pathname) + ".html";
  assert.ok(
    buf.length > 0 && buf.equals(lire(fichier)),
    "Octets différents de la construction · " + route,
  );
  const body = new TextDecoder("utf-8", { fatal: true }).decode(buf);
  if (texte)
    assert.doesNotMatch(
      body,
      /<!doctype html|<html\b|\/Users\/|\/home\/|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY/i,
      route,
    );
  visites.add(route);
  return body;
}
async function serie(liste, fn) {
  const reste = [...liste].values();
  const erreurs = [];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (const item of reste)
        try {
          await fn(item);
        } catch (e) {
          erreurs.push(e.message.slice(0, 240));
        }
    }),
  );
  assert.deepEqual(erreurs, []);
}
try {
  assert.equal(docs.version, version);
  assert.equal(docs.moteurAteliers, version);
  const robots = await lireURL("/robots.txt");
  assert.match(robots, /User-agent: \*\r?\nAllow: \//i);
  assert.doesNotMatch(robots, /^Disallow:\s*\//im);
  const plan = await lireURL("/sitemap.xml");
  const declares = new Set(
    [...plan.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => chemin(m[1])),
  );
  for (const u of essentiels) assert.ok(declares.has(u), u);
  for (const [p, info] of Object.entries(docs.ressources)) {
    assert.equal(chemin(info.url), p);
    assert.equal(info.octets, lire(p).length);
    assert.equal(info.sha256, h(lire(p)));
    chemins.add(p);
    assert.ok(declares.has(p), p);
  }
  for (const src of docs.exemples) {
    const p = chemin(src.url);
    assert.equal(p, "/llms/exemples/" + src.fichier);
    assert.equal(h(lire(p)), src.sha256);
  }
  const guideNatif = lire("/llms/calcul-natif.txt").toString();
  assert.ok(guideNatif.includes(base + "/llms/panorama/conduite.sialors"));
  assert.ok(guideNatif.includes(base + "/llms/cours/12.txt"));
  assert.ok(lire("/langage.txt").toString().includes(base + "/llms/calcul-natif.txt"));
  assert.ok(guideNatif.includes("siac natif") && guideNatif.includes("siac emettre-c"));
  const galerie=lire("/llms/panorama.txt").toString();
  assert.equal(docs.galerie.length,25);
  for(const g of docs.galerie){
    const p=chemin(g.url);
    assert.equal(p,"/llms/panorama/"+g.nom+".sialors");
    assert.ok(galerie.includes(g.url)&&docs.ressources[p]);
    assert.ok(lire(p).equals(readFileSync("../exemples/panorama/"+g.nom+".sialors")));
  }
  assert.equal(docs.formation.length, 17);
  const cours = lire("/formation.txt").toString();
  let activites = 0;
  for (const chapitre of docs.formation) {
    const p = chemin(chapitre.url);
    assert.ok(cours.includes(chapitre.url) && docs.ressources[p]);
    assert.ok(lire(p).length <= 12288);
    const texte = lire(p).toString();
    assert.ok(texte.includes(chapitre.titre));
    assert.equal(texte.match(/^```sialors$/gm)?.length, chapitre.exercices);
    activites += chapitre.exercices;
  }
  assert.equal(activites, 78);
  let ligne = 1;
  const contenu = docs.chapitres.map((c) => {
    const p = chemin(c.url),
      bloc = lire(p);
    assert.ok(bloc.length > 0 && bloc.length <= 12288, p);
    assert.equal(c.ligne, ligne);
    const s = bloc.toString();
    assert.match(s, /^#{1,4} /);
    assert.equal((s.match(/^```/gm) ?? []).length % 2, 0);
    ligne += s.split("\n").length - 1;
    return bloc;
  });
  assert.ok(Buffer.concat(contenu).equals(lire("/llms/langage.txt")));
  assert.equal(
    lire("/langage.txt")
      .toString()
      .replace(base + "/grammaire.txt", base + "/llms/grammaire.txt"),
    lire("/llms/langage.txt").toString(),
  );
  for (const p of chemins) {
    if (!p.endsWith(".txt")) continue;
    const prose = lire(p)
      .toString()
      .replace(/^```[^\n]*\n[\s\S]*?^```/gm, "");
    for (const m of prose.matchAll(/\[[^\]\n]+\]\(([^\s()]+)\)/g)) {
      const u = chemin(m[1]);
      if (/\.(sialors|txt|json|csv)$/.test(u)) chemins.add(u);
      else pages.add(u);
    }
    for (const m of prose.matchAll(
      /https:\/\/sialors\.ayinamaerik\.workers\.dev\/[-\w./]+\.(?:txt|json|sialors|csv)\b/g,
    ))
      chemins.add(chemin(m[0]));
  }
  assert.deepEqual(
    [...chemins].sort(),
    [...Object.keys(docs.ressources), "/llms.json"].sort(),
    "Chaque document découvert par lien doit figurer dans le sommaire JSON.",
  );
  await serie(chemins, async (u) => {
    await lireURL(u);
    await lireURL(u, "HEAD");
  });
  await serie(pages, async (u) => {
    const html = await lireURL(u);
    for (const lien of ["/llms.txt", "/llms.json", "/langage.txt"])
      assert.ok(html.includes('href="' + lien + '"'), u + " · " + lien);
  });
  const anciens = lire("/_redirects")
    .toString()
    .trim()
    .split("\n")
    .filter((l) => /\.(md|sialors) /.test(l));
  assert.equal(anciens.length, 13);
  assert.ok(anciens.includes("/calcul-natif.md /llms/calcul-natif.txt 302"));
  assert.ok(anciens.includes("/projets/services/relais/principal.sialors /exemples/station-relais.sialors 302"));
  await serie(anciens, async (l) => {
    const [route, dest] = l.split(" ");
    assert.ok(visites.has(dest), dest);
    const rep = await fetch(site + route, {
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
    assert.equal(rep.status, 302, route);
    assert.equal(rep.headers.get("location"), dest, route);
    await rep.body?.cancel();
  });
  await serie(
    noms.flatMap((n) => essentiels.map((u) => [n, u])),
    ([n, u]) => lireURL(u, "GET", n),
  );
  console.log(
    version,
    chemins.size,
    "documents en GET et HEAD,",
    pages.size,
    "pages ou parcours,",
    anciens.length,
    "anciens liens,",
    docs.chapitres.length,
    "chapitres et",
    noms.length * essentiels.length,
    "lectures avec en-têtes simulés vérifiés.",
  );
} finally {
  service?.close();
}
