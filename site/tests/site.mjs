import { local } from "../serveur.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { exemples, exemple, noms } from "../src/langages.mjs";
mkdirSync("test-results", { recursive: true });
const serveur = process.env.PUBLIC_URL ? null : await local(0);
const url =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + serveur.address().port;
const nav = process.env.NAVIGATEUR || "chrome";
const b = await lancerNavigateur(nav);
const erreurs = [];
const releves = JSON.parse(
  readFileSync("../docs/mesures/flux-v2.json", "utf8"),
);
const avis = JSON.parse(readFileSync("../docs/mesures/avis-v2.json","utf8")).cas
  .filter(c=>c.dossiers===10000)
  .flatMap(c=>["calcul","rapport"].map(phase=>({
    id:"avis-"+c.id.split("-")[0]+"-"+phase,
    lots:120,
    stats:Object.fromEntries(Object.entries(c.stats).map(([k,v])=>[k,v[phase]]))
  })));
const ia = Object.entries(JSON.parse(readFileSync("../docs/mesures/vigilance-temps-v2.json","utf8")).cas).map(([id,c])=>({ ...c, id:"ia-"+id,lots:120 }));
const colis = JSON.parse(readFileSync("../docs/mesures/destinations-v2.json","utf8"));
const donnees = Object.entries(
  JSON.parse(readFileSync("../docs/mesures/donnees-v2.json", "utf8")).cas,
).map(([id, c]) => ({ ...c, id: "donnees-" + id, lots: 120 }));
const relais = Object.entries(
  JSON.parse(readFileSync("../docs/mesures/decisions-relais-v2.json", "utf8")).cas,
).map(([id, c]) => ({ ...c, id: "relais-" + id, lots: 120 }));
const distribution = Object.entries(
  JSON.parse(readFileSync("../docs/mesures/decisions-distribution-v2.json","utf8")).cas,
).map(([id,c])=>({...c,id:"distribution-"+id,lots:120}));
const comparaisons = [...releves.cas, ...colis.cas, ...avis, ...ia, ...donnees, ...relais, ...distribution];
assert.equal(comparaisons.length, 39);

// Les programmes affichés dans la comparaison sont également exécutables
// par le même moteur que la formation. Vérifier les deux branches en Wasm.
async function verifierProgrammes(page) {
  const modeles = exemples.flatMap((_, i) =>
    [0, 1].map((n) => exemple("sialors", i, n)),
  );
  const sorties = await page.evaluate(
    async (sources) => {
      const w = new Worker("/calcul.mjs");
      const reponses = [];
      try {
        for (const [id, programme] of sources.entries()) {
          const r = await new Promise((ok, echec) => {
            const limite = setTimeout(
              () => echec(Error("Moteur indisponible")),
              15000,
            );
            w.onerror = () => {
              clearTimeout(limite);
              echec(Error("Impossible de charger le moteur"));
            };
            w.onmessage = ({ data }) => {
              if (data.id !== id) return;
              clearTimeout(limite);
              if (data.resultat?.erreur) echec(Error(data.resultat.erreur));
              else ok(data.resultat?.sortie?.trim());
            };
            w.postMessage({ id, programme });
          });
          reponses.push(r);
        }
      } finally {
        w.terminate();
      }
      return reponses;
    },
    modeles.map((x) => x.code + "\n"),
  );
  assert.deepEqual(
    sorties,
    modeles.map((x) => x.sortie),
  );
}
try {
  for (const w of [1440, 1024, 768, 390, 320]) {
    const p = await b.newPage({
      viewport: { width: w, height: 920 },
      isMobile: w < 500 && nav !== "firefox",
      hasTouch: w < 500,
      reducedMotion: "reduce",
      acceptDownloads: true,
    });
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => erreurs.push([p.url(), e.message]));
    p.on("request", (r) => {
      if (
        !r.url().startsWith(url + "/") ||
        r.method() !== "GET" ||
        r.url().includes("SANS_ENVOI")
      )
        erreurs.push(r.url());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) erreurs.push([p.url(), r.status(), r.url()]);
    });
    const click = async (s) =>
      w < 500 ? p.locator(s).first().tap() : p.locator(s).first().click();
    const image = async (nom) => {
      if (process.env.CAPTURES)
        await p.screenshot({
          path: "test-results/refonte-" + nav + "-" + w + "-" + nom + ".png",
          fullPage: true,
        });
    };
    const voir = (route) => ouvrir(p, url + route);
    const verifier = async () => {
      const debords = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "html,body,main,.large,.lecture-double,.entete,pre,.carnet,.billet,.raccourcis,dialog",
          ),
        ]
          .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 2)
          .map((n) => [n.nodeName, n.className, n.scrollWidth, n.clientWidth]),
      );
      assert.deepEqual(
        debords,
        [],
        w + " " + p.url() + " " + JSON.stringify(debords),
      );
      assert.equal(await p.locator("h1:visible").count(), 1);
    };
    await voir("/");
    await verifier();
    assert.deepEqual(await p.locator("#navigation a").allTextContents(), [
      "Accueil",
      "Formation",
      "Comparer",
    ]);
    assert.equal(await p.locator(".brand-art g path").count(), 14);
    assert.equal(await p.locator(".brand-art circle").count(), 1);
    assert.equal(
      await p
        .locator(".brand-art")
        .evaluate((e) => e.getAnimations({ subtree: true }).length),
      0,
    );
    await image("accueil");
    await click('a[href="#comprendre"]');
    assert.equal(await p.locator("#exemples article").count(), 12);
    for (const [nom, resultat] of [["conduite", "Laisser passer"],["rosace", "160 points"],["energie", "177 kWh"],["velos","27 locations"],["signal","Déclaration valide"]]) {
      await click('[data-essai="'+nom+'"]');
      assert.equal((await p.inputValue("#direct-code")).trim(), readFileSync("../exemples/panorama/"+nom+".sialors","utf8").trim());
      await click("#direct-executer");
      await p.waitForSelector("#comprendre[data-etat=execute]");
      assert.ok((await p.innerText("#direct-bilan")).includes(resultat));
      if(nom==="signal") assert.match(await p.innerText("#direct-graphe"), /9080/);
      await click("#direct-variante");
      await p.waitForSelector("#comprendre[data-etat=execute]");
      await verifier();
      if(nom==="signal") assert.match(await p.innerText("#direct-graphe"), /9081/);
      if(nom==="energie") assert.match(await p.innerText("#direct-bilan"), /197 kWh/);
    }
    await click('[data-essai="rosace"]');
    assert.match(await p.inputValue("#direct-code"), /facteur = 3/);
    await p.fill("#direct-code","programme testeur\n  afficher inconnu\nfin");
    await click("#direct-executer");
    await p.waitForSelector("#comprendre[data-etat=erreur]");
    assert.equal(await p.locator("#direct-graphe svg").count(),0);
    await click("#direct-retablir");
    assert.equal(await p.locator("#direct-graphe line").count(),160);
    await click("#questions summary");
    await p.waitForSelector("#questions details[open]");
    await click('[data-palette="sombre"]');
    await image("sombre");
    await click("header [data-index]");
    await p.fill("#requete", "SANS_ENVOI_vide");
    await p.waitForSelector("#taille-index:text('Aucun résultat')");
    await p.fill("#requete", "ecrire une condition");
    await p.waitForSelector('#reponses-index a[href="/formation#lecon-1"]');
    await p.keyboard.press("Escape");
    await p.waitForSelector("#index-site", { state: "hidden" });
    await click('#navigation a[href="/formation"]');
    await p.waitForSelector("#but-base");
    await p.waitForSelector("html[data-pret]");
    assert.equal(await p.getAttribute("html", "data-theme"), "sombre");
    await verifier();
    await image("formation");
    if (w <= 768) {
      await click("#plan-mobile");
      assert.ok(await p.locator("#plan-cours").isVisible());
      await p.keyboard.press("Escape");
      assert.ok(!(await p.locator("#plan-cours").isVisible()));
    }
    await click("#lancer-base");
    await p.waitForSelector('.retour-base[data-etat="essai"]');
    assert.equal(await p.innerText("#resultat-base"), "Bonjour");
    await click("#modifier-message");
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "essai-base",
    );
    await p.keyboard.insertText(" Léa");
    assert.match(await p.inputValue("#essai-base"), /"Bonjour Léa"/);
    await click("#lancer-base");
    await p.waitForSelector('.retour-base[data-etat="ok"]');
    await click("#apres-base");
    await p.waitForSelector('#but-base:text("Donner un nom")');
    await p.goBack();
    await p.waitForSelector('#but-base:text("Afficher un message")');
    assert.ok((await p.inputValue("#essai-base")).includes("Léa"));
    await voir("/formation#integration");
    await click("#simuler-integration");
    await p.waitForSelector("#resultats-integration .decision-csv");
    assert.match(await p.innerText("#message-integration"), /vérification/);
    await p.fill(
      "#csv-integration",
      (await p.inputValue("#csv-integration")).replace("D3,0", "D3,11"),
    );
    await click("#simuler-integration");
    await p.waitForSelector("#export-integration:visible");
    const attente = p.waitForEvent("download");
    await click("#telecharger-integration");
    const fichier = await attente;
    assert.equal(fichier.suggestedFilename(), "decisions-salle.json");
    assert.deepEqual(
      JSON.parse(readFileSync(await fichier.path(), "utf8")).map((x) => [
        x.id,
        x.ligne,
      ]),
      [
        ["D1", 6],
        ["D2", 5],
        ["D3", 6],
      ],
    );
    await p.fill("#csv-integration", "fichier incohérent");
    assert.equal(await p.locator("#export-integration").isVisible(), false);
    await click("#simuler-integration");
    await p.waitForSelector("#simuler-integration:enabled");
    assert.ok(!(await p.locator("#export-integration").isVisible()));
    await verifier();
    await voir("/comparer");
    if (w === 1440) await verifierProgrammes(p);
    await click("[data-palette=clair]");
    await verifier();
    await image("comparaison");
    await click("#autre-langue-choix");
    await click("#options-sa-0 [role=option]:nth-child(2)");
    assert.equal(await p.innerText("#droite h2"), "JavaScript");
    assert.ok(!(await p.locator("#index-site").isVisible()));
    for (const id of Object.keys(noms).slice(1)) {
      await p.selectOption("#autre-langue", id);
      assert.equal(await p.innerText("#droite h2"), noms[id]);
      if (![1440, 320].includes(w)) continue;
      for (const [i, tache] of exemples.entries()) {
        await click('[data-tache="' + tache.id + '"]');
        for (const n of [0, 1]) {
          await click('[data-entree="' + n + '"]');
          for (const [col, langue] of [
            ["#gauche", "sialors"],
            ["#droite", id],
          ]) {
            const attendu = exemple(langue, i, n);
            assert.deepEqual(
              await p.locator(col).evaluate((e) => ({
                code: [...e.querySelectorAll(".source-ligne")]
                  .map((l) => l.textContent)
                  .join("\n"),
                ligne: +e.querySelector(".execution-sa").dataset.ligne,
                sortie: e.querySelector(".sortie-double strong").textContent,
              })),
              {
                code: attendu.code,
                ligne: attendu.ligne,
                sortie: attendu.sortie,
              },
            );
          }
          await verifier();
        }
      }
    }
    await p.waitForSelector("#mesures");
    for (const c of comparaisons) {
      await p.selectOption("#scenario-mesure", c.lots===60 ? "colis-"+c.id : c.id);
      for (const [i, k] of ["p50", "p95"].entries()) {
        await click('[data-stat="' + i + '"]');
        const attendu = ["SiAlors", c.lots ? "Go" : "GoCompact", "JavaScript", "Python"].map(
          (x) =>
            (c.stats[x][k] / 1000000).toLocaleString("fr-FR", {
              minimumFractionDigits: 3,
              maximumFractionDigits: 3,
            }) + " ms",
        );
        assert.deepEqual(
          await p.locator(".mesure-ligne span").allTextContents(),
          attendu,
        );
      }
    }
    await verifier();
    if (w === 1440) {
      await p.evaluate(() => {
        localStorage.setItem("sialors.bases.1", "[0,1,1,3,54,-1]");
        localStorage.setItem("sialors.appris.04", "[0,2,35]");
      });
      await voir("/formation");
      assert.equal(await p.innerText("#score-total"), "5 / 78");
      await click("#continuer");
      await p.waitForURL("**/formation#etape-3");
      await p.keyboard.press("/");
      await p.waitForSelector("#reponses-index a");
      await p.keyboard.press("ArrowDown");
      assert.equal(
        await p.evaluate(() => document.activeElement.parentElement.id),
        "reponses-index",
      );
      await p.keyboard.press("Escape");
      for (const route of ["/", "/formation", "/comparer"]) {
        await voir(route);
        await p.evaluate(
          () => (document.documentElement.style.fontSize = "200%"),
        );
        await p.evaluate(
          () =>
            new Promise((ok) =>
              requestAnimationFrame(() => requestAnimationFrame(ok)),
            ),
        );
        await verifier();
      }
    }
    await p.close();
    console.log(
      nav,
      w,
      "px · navigation, 5 programmes, recherche, formation, export, 14 langages et 39 mesures",
    );
  }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  serveur?.close();
}
