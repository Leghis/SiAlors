// Reproduire le trajet d’un visiteur, y compris après la lecture d’une ancienne édition.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { historique, version } from "../contenu/edition.mjs";
import { local } from "../serveur.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";

const serveur = process.env.PUBLIC_URL ? null : await local(0);
const base = serveur
  ? "http://127.0.0.1:" + serveur.address().port
  : new URL(process.env.PUBLIC_URL).origin;
const navigateur = process.env.NAVIGATEUR || "chrome";
const b = await lancerNavigateur(navigateur);
const journal = "/formation?aide=changelog";
const precedent = historique[1].id;
const ancien = "#v" + precedent.replaceAll(".", "-");
const fichier = (n) =>
  readFileSync("../docs/mesures/" + n + ".json", "utf8").trim();
const mesures = ["flux-v2", "destinations-v2"].reduce(
  (n, f) => n + JSON.parse(fichier(f)).cas.length,
  Object.keys(JSON.parse(fichier("donnees-v2")).cas).length + Object.keys(JSON.parse(fichier("vigilance-temps-v2")).cas).length + 2 *
    JSON.parse(fichier("avis-v2")).cas.filter((c) => c.dossiers === 10000)
      .length,
);
try {
  assert.equal(historique[0].id, version);
  for (const [width, theme] of [
    [320, "sombre"],
    [1440, "clair"],
  ]) {
    const p = await b.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(20000);
    await p.addInitScript(
      (t) => localStorage.setItem("sialors.theme", t),
      theme,
    );
    const erreurs = [];
    p.on("pageerror", (e) => erreurs.push(e.message));
    const lien = p.locator('footer a[href="' + journal + '"]');
    const notice = p.locator(".relecture-version:visible");
    const lire = async (id) => {
      await p.locator('[data-edition="' + id + '"]:visible').waitFor();
      assert.equal(await p.inputValue("#edition"), id);
      assert.equal(await notice.count(), 1);
      assert.equal(
        await notice.locator("h2").textContent(),
        historique.find((h) => h.id === id).titre,
      );
    };
    const suivre = async () => {
      await lien.focus();
      await p.keyboard.press("Enter");
      await p.waitForURL(base + journal);
      await p.waitForSelector('html[data-pret="oui"]');
      assert.equal(
        await p.locator("#edition option").first().getAttribute("value"),
        version,
        "Le journal ne commence pas par la version du moteur",
      );
      await lire(version);
      assert.equal(await p.locator("html").getAttribute("data-theme"), theme);
    };
    for (const route of [
      "/formation",
      "/comparer",
      "/introuvable-pour-test",
      "/",
    ]) {
      const r = await ouvrir(p, base + route);
      assert.equal(r.status(), route.includes("introuvable") ? 404 : 200);
      assert.equal(await lien.count(), 1);
      assert.equal(
        await p
          .locator('footer a[href="https://github.com/Leghis/SiAlors"]')
          .count(),
        1,
      );
      assert.ok(await lien.isVisible());
      assert.equal(
        await lien.innerText(),
        "Version d’essai " + version,
        "Pied de page obsolète sur " + route,
      );
      await suivre();
    }
    assert.equal(
      await p.locator(".historique-site h1").innerText(),
      "Journal des versions",
    );
    for (const [rubrique, texte] of historique[0].details)
      assert.ok(
        (await notice.textContent()).includes(rubrique + " " + texte),
        rubrique,
      );
    if (process.env.CAPTURES) {
      mkdirSync("test-results", { recursive: true });
      await p.screenshot({
        path:
          "test-results/version-" +
          navigateur +
          "-" +
          width +
          "-" +
          theme +
          ".png",
        fullPage: true,
      });
    }
    await p.selectOption("#edition", precedent);
    await lire(precedent);
    assert.equal(new URL(p.url()).hash, ancien);
    await p.reload();
    await lire(precedent);
    await suivre();
    await p.locator(".historique-site summary").press("Enter");
    assert.ok(await p.locator("#feuille").isVisible());
    assert.ok((await p.innerText("#feuille")).includes(version));
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const ech=historique.find(h=>h.id==="2.0.0-dev.7")
    assert.equal(ech.id,version)
    assert.equal(await notice.getByRole("link",{name:"Explorer la formation",exact:true}).getAttribute("href"), "/formation");
    assert.equal(await notice.getByRole("link",{name:"Essayer les 24 exemples",exact:true}).getAttribute("href"), "/#comprendre");
    await notice.getByRole("link",{name:ech.action,exact:true}).click()
    await p.waitForURL(base+"/formation?projet=echeances")
    await p.waitForFunction(()=>document.querySelector("#ech-jour")?.textContent==="2028-02-29")
    assert.equal(await p.locator("#ech-choix button").count(),5)
    await suivre()
    const vigilance=historique.find(h=>h.id==="2.0.0-dev.6");
    if(vigilance.id!==version) {
      await p.selectOption("#edition",vigilance.id);
      await lire(vigilance.id);
    }
    await notice.getByRole("link",{name:vigilance.action,exact:true}).click();
    await p.waitForURL(base+"/formation?projet=vigilance");
    await p.waitForSelector("#vg-export:enabled");
    assert.equal(await p.textContent("#vg-ligne"),"Ligne 8");
    await suivre();
    const avis = historique.find((h) => h.id === "2.0.0-dev.5");
    if (avis.id !== version) {
      await p.selectOption("#edition", avis.id);
      await lire(avis.id);
    }
    await notice.getByRole("link", { name: avis.action, exact: true }).click();
    await p.waitForURL(base + "/formation?projet=avis");
    await p.waitForSelector("#av-simuler:enabled");
    await p.locator("#av-simuler").press("Enter");
    await p.waitForFunction(
      () =>
        document.querySelector("#av-bilan")?.textContent ===
        "1 écart sur 5 dossiers",
    );
    await suivre();
    // L’exercice de la dev.4 doit rester accessible quand une édition plus récente arrive.
    const tarif = historique.find((h) => h.id === "2.0.0-dev.4");
    if (tarif.id !== version) {
      await p.selectOption("#edition", tarif.id);
      await lire(tarif.id);
    }
    await notice.getByRole("link", { name: tarif.action, exact: true }).click();
    await p.waitForURL(base + "/formation?projet=types&etape=6");
    await p.waitForSelector("#export-json:visible");
    assert.equal(await p.textContent("#affichage-types"), fichier("offres"));
    await ouvrir(p, base + "/comparer?mesure=colis-absentes#mesures");
    assert.equal(await p.locator("#scenario-mesure option").count(), mesures);
    assert.equal(await p.inputValue("#scenario-mesure"), "colis-absentes");
    for(const cas of Object.keys(JSON.parse(fichier("donnees-v2")).cas)){
      const scenario="donnees-"+cas
      await p.selectOption("#scenario-mesure",scenario)
      assert.equal(await p.inputValue("#scenario-mesure"),scenario)
      assert.ok((await p.textContent("#evolution-mesure")).includes("décisions"))
    }
    await ouvrir(p,base+"/comparer?mesures=performances#donnees")
    assert.equal(await p.locator("#donnees table").count(),4)
    assert.ok((await p.innerText("#donnees")).includes("PostgreSQL"))
    await ouvrir(p, base + "/comparer?mesures=performances#mesures-v2");
    const nombre = (n, d) =>
      n.toLocaleString("fr-FR", {
        minimumFractionDigits: d,
        maximumFractionDigits: d,
      });
    const mediane = (a) => {
      const v = [...a].sort((x, y) => x - y);
      return (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
    };
    const relire = async (nom, attendu) => {
      const details = p
        .locator("#mesures-v2 details")
        .filter({
          has: p.locator('a[href="/' + nom + '-confirmation-v2.json"]'),
        });
      await details.locator("summary").press("Enter");
      assert.ok(await details.locator("table").isVisible());
      assert.deepEqual(
        await details.locator("tbody td").allTextContents(),
        attendu,
      );
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await details.locator("summary").press("Enter");
    };
    const series = ["", "dev.7-confirmation/"];
    const longs = series.map(
      (prefixe) => JSON.parse(fichier(prefixe + "latences-v2")).cas,
    );
    await relire(
      "latences",
      longs[0].flatMap((_, i) =>
        longs.flatMap((lots) =>
          ["Dev6", "Dev7"].map((k) => nombre(lots[i].stats[k].p99 / 1000, 1)),
        ),
      ),
    );
    await relire(
      "continu",
      series.flatMap((prefixe) =>
        ["continu", "rafales"].flatMap((id) => {
          const mesures = JSON.parse(fichier(prefixe + id + "-v2")).cas;
          return ["debit", "p99Ns"].flatMap((cle) =>
            ["Dev6", "Dev7"].map((k) => {
              const v = mediane(mesures[k].map((essai) => essai[cle]));
              return cle === "debit"
                ? nombre(v, 0)
                : nombre(v / 1e6, 3) + " ms";
            }),
          );
        }),
      ),
    );
    await ouvrir(p, base + "/changelog");
    await lire(version);
    assert.deepEqual(erreurs, []);
    await p.close();
    console.log(
      navigateur,
      width,
      theme,
      version,
      "· 4 pieds de page, journal, historique, feuille de route, JSON et",
      mesures,
      "mesures conformes",
    );
  }
} finally {
  await b.close();
  serveur?.close();
}
