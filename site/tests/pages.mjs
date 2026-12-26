import { ouvrir } from "./ouvrir.mjs";
import { adresse } from "../contenu/ressources.mjs";
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { readFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import sharp from "sharp";

const partage = await sharp("dist/partage.png").metadata();
assert.deepEqual([partage.width, partage.height], [1200, 630]);

const documents = readdirSync("dist", { recursive: true })
  .filter((f) => f.endsWith(".html"))
  .map((f) => "/" + f.slice(0, -5).replace(/^index$/, ""))
  .sort(
    (a, b) => Number(a.startsWith("/cas/")) - Number(b.startsWith("/cas/")),
  );
assert.deepEqual(documents.sort(), ["/", "/404", "/comparer", "/formation"]);
const anciens = readFileSync("dist/_redirects", "utf8")
  .trim()
  .split("\n")
  .map((l) => l.split(" ")[0])
  .filter((r) => !/\.(html|md|sialors)$/.test(r));
const pages = [
  ...documents,
  ...anciens,
  "/formation#lecon-1",
  "/formation#integration",
  "/formation#projets",
];
const normaliser = (href) => {
  const u = new URL(adresse(href), "https://sialors.test");
  const vue = ["projet", "exemple", "mesures", "aide"].find((k) =>
    u.searchParams.has(k),
  );
  return u.pathname + (vue ? "?" + vue + "=" + u.searchParams.get(vue) : "");
};
const erreurs = [];
mkdirSync("test-results", { recursive: true });
const serveur = process.env.PUBLIC_URL ? null : await local(0);
const racine =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + serveur.address().port;
const b = await chromium.launch({ channel: "chrome" });
try {
  const archives = new Map();
  for (const [largeur, theme] of [
    [1440, "clair"],
    [320, "sombre"],
    [768, "clair"],
    [768, "sombre"],
    [1440, "sombre"],
    [320, "clair"],
  ]) {
    const p = await b.newPage({
      viewport: { width: largeur, height: 920 },
      deviceScaleFactor: largeur >= 768 ? 0.45 : 0.72,
      reducedMotion: "reduce",
    });
    const cle = largeur + "-" + theme;
    await p.addInitScript(
      (t) => localStorage.setItem("sialors.theme", t),
      theme,
    );
    p.on("pageerror", (e) => erreurs.push([p.url(), e.message]));
    p.on("response", (r) => {
      if (r.status() >= 400) erreurs.push([p.url(), r.url(), r.status()]);
    });
    let pile = [];
    for (const [idx, route] of pages.entries()) {
      await ouvrir(p, racine + route);
      if (anciens.includes(route))
        assert.equal(
          normaliser(p.url().slice(racine.length)),
          normaliser(route),
        );

      const controle = await p.evaluate(async () => {
        await document.fonts.ready;
        const ids = [...document.querySelectorAll("[id]")].map((x) => x.id);
        const debords = [
          ...document.querySelectorAll(
            "main,body,.large,.wrap,pre,.bloc-sa,.reponse09,.niveaux10,.select-sa,.direct,.etapes10,.plan10,.fichier08,.source08,.quiz-sa,.ouverture,.ouverture h1,.casehero,.casehero h1,.apprendre09 article",
          ),
        ]
          .filter((x) => x.clientWidth && x.scrollWidth > x.clientWidth + 3)
          .map((x) => [x.className, x.scrollWidth, x.clientWidth]);
        const liens = Array.from(document.links)
          .filter((a) => a.origin === location.origin)
          .map((a) => [a.pathname + a.search, a.hash.slice(1)]);
        const ancres = Array.from(
          document.querySelectorAll("[data-seance]"),
          (a) => a.dataset.seance,
        );
        ids.push(...ancres);
        const code = Array.from(
          document.querySelectorAll("pre:not(.lecture-sa)"),
        )
          .filter(
            (n) =>
              !n.querySelector("[data-branche]") && n.id !== "regle-priorite",
          )
          .map((x) => x.id || x.textContent.slice(0, 20));
        const natifs = Array.from(
          document.querySelectorAll("select:not(.etat-sa)"),
        ).map((x) => x.id);
        return {
          ids,
          liens,
          theme: document.documentElement.dataset.theme,
          pb: [
            ...new Set(ids.filter((n, i) => ids.indexOf(n) !== i)),
            ...debords,
            ...code,
            ...natifs,
          ],
        };
      });
      if (controle.theme !== theme || controle.pb.length)
        erreurs.push([route, cle, controle.pb, controle.theme]);
      if (largeur === 1440 && theme === "clair") {
        const cle = normaliser(route);
        if (!archives.has(cle)) archives.set(cle, controle);
        else archives.get(cle).liens.push(...controle.liens);
      }
      if (route.startsWith("/cas/") && largeur === 1440 && theme === "clair") {
        for (const i of [0, 1, 2]) {
          const ok = await p.evaluate(async (j) => {
            document.querySelector('[data-choice="' + j + '"]').click();
            await Promise.resolve();
            const contexte = document.querySelector(
              "[data-etape]:not([hidden])",
            );
            const ligne = document.querySelector(".execution-sa");
            return (
              ligne?.dataset.ligne === contexte.dataset.numero &&
              ligne.textContent.trim() ===
                contexte.querySelectorAll("code")[1].textContent
            );
          }, i);
          if (!ok) erreurs.push([route, "explication", i]);
        }
      }
      if (
        process.env.CAPTURES &&
        ((largeur === 1440 && theme === "clair") ||
          (largeur === 320 && theme === "sombre"))
      ) {
        const w = largeur > 400 ? 336 : 142,
          h = largeur > 400 ? 212 : 338;
        const input = await sharp(
          await p.screenshot({ type: "jpeg", quality: 76 }),
        )
          .resize(w, h, { fit: "cover", position: "top" })
          .toBuffer();
        const j = pile.length,
          cols = largeur > 400 ? 4 : 8;
        pile.push({
          input,
          left: (j % cols) * (w + 4),
          top: Math.floor(j / cols) * (h + 4),
        });
        if (pile.length === 16 || idx === pages.length - 1) {
          await sharp({
            create: {
              width: cols * (w + 4),
              height: Math.ceil(pile.length / cols) * (h + 4),
              channels: 3,
              background: "#848b7d",
            },
          })
            .composite(pile)
            .png()
            .toFile(
              "test-results/plan-" + cle + "-" + Math.floor(idx / 16) + ".png",
            );
          pile = [];
        }
      }
    }
    console.log(cle, pages.length, "parcours", erreurs.slice(-3));
    await p.close();
  }
  for (const r of JSON.parse(readFileSync("dist/recherche.json", "utf8"))) {
    const [chemin, ancre] = r.url.split("#");
    archives.get("/").liens.push([chemin, ancre]);
  }
  for (const [url, { liens }] of archives)
    for (const [route, id] of liens) {
      const cle = normaliser(route);
      if (!archives.has(cle)) {
        if (!existsSync("dist" + route.split("?")[0]))
          erreurs.push([url, route, "destination absente"]);
      } else if (
        id &&
        !archives.get(cle).ids.includes(id) &&
        !(cle === "/formation" && /^(etape|lecon)-[0-9]+$/.test(id))
      ) {
        erreurs.push([url, route, id]);
      }
    }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  serveur?.close();
}
