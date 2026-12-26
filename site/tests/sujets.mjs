// Vérifier chaque destination indexée en affichant son contenu. Les ancres des
// sujets repliés ne doivent pas seulement exister dans le HTML.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { local } from "../serveur.mjs";
import { ouvrir } from "./ouvrir.mjs";
const s = process.env.PUBLIC_URL ? null : await local(0);
const url = process.env.PUBLIC_URL || "http://127.0.0.1:" + s.address().port;
const b = await chromium.launch({ channel: "chrome" });
const fiches = JSON.parse(readFileSync("dist/recherche.json", "utf8"));
const sujets = [...new Set(fiches.map((x) => x.url))].sort();
const erreurs = [];
try {
  for (const [width, theme] of [
    [320, "clair"],
    [768, "sombre"],
    [1440, "clair"],
  ]) {
    const p = await b.newPage({
      viewport: { width, height: 880 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => erreurs.push([p.url(), e.message]));
    await p.addInitScript(
      (t) => localStorage.setItem("sialors.theme", t),
      theme,
    );
    for (const lien of sujets) {
      await ouvrir(p, url + lien);
      const alertes = await p.evaluate(async (lien) => {
        await new Promise((ok) =>
          requestAnimationFrame(() => requestAnimationFrame(ok)),
        );
        const q = (sel) => document.querySelector(sel);
        const { hash, searchParams } = new URL(lien, location.origin);
        const visible = (el) => el && (el.offsetWidth || el.offsetHeight);
        const ret = [];
        if (
          searchParams.has("langage") &&
          q("#autre-langue").value !== searchParams.get("langage")
        )
          ret.push("langage");
        if (
          searchParams.has("exemple") &&
          searchParams.get("exemple") !== "liste" &&
          q("#fiche-active")?.value !== searchParams.get("exemple")
        )
          ret.push("exemple");
        if (hash) {
          if (q("#plan-cours")) {
            if (q("#plan-cours [aria-current]")?.hash !== hash)
              ret.push("leçon inactive");
          } else if (!visible(document.getElementById(hash.slice(1))))
            ret.push("sujet masqué");
        }
        if (
          q("#sujet-actif") &&
          q("#sujet-actif").value !==
            q("[data-sujet]:not([hidden])")?.dataset.sujet
        )
          ret.push("sélection erronée");
        if (document.documentElement.scrollWidth > innerWidth + 1)
          ret.push("largeur " + document.documentElement.scrollWidth);
        for (const el of document.querySelectorAll(
          "main,.large,.wrap,.lecture-sa,.select-sa,.corps-sujet,[data-sujet]:not([hidden]),.lecon,.cas-actif,.carnet",
        )) {
          if (!visible(el)) continue;
          if (el.scrollWidth > el.clientWidth + 3)
            ret.push(
              (el.id || el.className) +
                " " +
                el.scrollWidth +
                "/" +
                el.clientWidth,
            );
        }
        return ret;
      }, lien);
      if (alertes.length) erreurs.push([width, lien, alertes]);
    }
    console.log(
      width,
      theme,
      sujets.length,
      "destinations",
      erreurs.length,
      "alertes cumulées",
    );
    await p.close();
  }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  s?.close();
}
