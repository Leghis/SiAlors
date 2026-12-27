// Vérifier les retours d’erreur hors des tests nominaux. Les interruptions
// sont simulées par Playwright uniquement sur le serveur de démonstration.
import { chromium } from "playwright-core";
import { local } from "../serveur.mjs";
import { ouvrir } from "./ouvrir.mjs";
import assert from "node:assert/strict";
import { bases } from "../src/bases.mjs";
import { lecons } from "../src/lecons.mjs";
const totalCours = bases.length + lecons.length;

const serveur = await local(0);
const racine = "http://127.0.0.1:" + serveur.address().port;
const navigateur = await chromium.launch({ channel: "chrome" });
const erreurs = [];
try {
  const p = await navigateur.newPage({
    viewport: { width: 568, height: 320 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => erreurs.push([p.url(), e.message]));
  const requetes = [];
  p.on("request", (r) => {
    if (!r.url().startsWith(racine + "/") || r.method() !== "GET")
      erreurs.push(r.url());
    requetes.push(new URL(r.url()).pathname);
  });
  const voir = (chemin) => ouvrir(p, racine + chemin);
  await voir("/");
  for (const ressource of [
    "/recherche.json",
    "/ruban.webp",
    "/ruban.mp4",
    "/moteur/langage.bin",
  ])
    assert.ok(!requetes.includes(ressource), ressource);
  await p.route("**/recherche.json", (r) => r.abort(), { times: 1 });
  await p.keyboard.press("/");
  await p.waitForSelector("#taille-index:text('Index indisponible')");
  await p.keyboard.press("Escape");
  await p.keyboard.press("/");
  await p.fill("#requete", "Comment faire une boucle ?");
  await p.waitForSelector("#reponses-index a");
  await p.keyboard.press("ArrowDown");
  const etat = await p.evaluate(() => {
    const r = document.activeElement.getBoundingClientRect();
    return {
      lien: document.activeElement.hash,
      visible: r.top >= 0 && r.bottom <= innerHeight,
    };
  });
  assert.deepEqual(etat, { lien: "#etape-7", visible: true });
  await p.keyboard.press("Enter");
  await p.waitForURL("**/formation#etape-7");
  await p.waitForSelector("#but-base:text('Additionner les relevés')");
  await p.locator(".saut").press("Enter");
  assert.equal(await p.evaluate(() => document.activeElement.id), "contenu");
  assert.equal(new URL(p.url()).hash, "#etape-7");
  await p.locator("footer a[href='#haut']").press("Enter");
  assert.equal(new URL(p.url()).hash, "#etape-7");
  await p.reload();
  await p.waitForSelector("#but-base:text('Additionner les relevés')");
  await p.setViewportSize({ width: 390, height: 830 });
  await p.route("**/ressources/projet-types.json", (r) => r.abort(), {
    times: 1,
  });
  await p.goto(racine + "/formation?projet=types");
  await p.waitForSelector("#recharger");
  await p.click("#recharger");
  await p.waitForSelector('html[data-pret="oui"]');
  await p.waitForSelector("main textarea:visible");
  assert.equal(await p.locator("#recharger").count(), 0);
  // Une adresse incomplète reste sans effet sur le code.
  await p.goto(racine + "/formation?projet=%3Cdiv%3E");
  await p.waitForSelector("#recharger");
  await p.click(".barre-outil a");
  await p.waitForSelector("#lancer-base");
  await p.route("**/moteur/langage.bin", (r) => r.abort(), { times: 1 });
  await p.click("#lancer-base");
  await p.waitForSelector('.retour-base[data-etat="erreur"]');
  assert.ok(await p.isEnabled("#lancer-base"));
  await p.click("#lancer-base");
  await p.waitForSelector('.retour-base[data-etat="essai"]');
  await p.fill("#essai-base", "programme accueil\n  afficher 3 / 0\nfin");
  await p.click("#lancer-base");
  await p.waitForSelector("#ligne-base");
  await p.click("#ligne-base");
  assert.equal(
    await p
      .locator("#essai-base")
      .evaluate((el) =>
        el.value.slice(el.selectionStart, el.selectionEnd).trim(),
      ),
    "afficher 3 / 0",
  );
  const brouillon = await p.inputValue("#essai-base");
  await p.click("#corrige-base");
  assert.equal(
    await p.locator("#essai-base").evaluate((el) => el.readOnly),
    true,
  );
  await p.click("#lancer-base");
  await p.waitForSelector('.retour-base[data-etat="solution"]');
  assert.equal(await p.innerText("#score-total"), "0 / " + totalCours);
  await p.click("#corrige-base");
  assert.equal(await p.inputValue("#essai-base"), brouillon);
  await p.route(
    "**/calcul.mjs",
    async (r) => {
      await r.fulfill({
        contentType: "text/javascript",
        body: 'self.onmessage=()=>setTimeout(()=>self.postMessage({id:1,resultat:{sortie:"tardif"}}),150)',
      });
    },
    { times: 1 },
  );
  await p.click("#lancer-base");
  await p.fill("#essai-base", brouillon.replace("/ 0", "/ 1"));
  await p.waitForTimeout(300);
  assert.equal(await p.innerText("#resultat-base"), "À vous de lancer.");
  await voir("/atelier.html?cas=reservation&libre=1");
  await p.waitForSelector("#status.ok");
  assert.equal(await p.innerText("#sortie .ligne code"), "#G12");
  await voir("/comparer?langage=python");
  await p.locator("#autre-langue-choix").press("Enter");
  await p.keyboard.press("End");
  await p.keyboard.press("Enter");
  await p.click('[data-tache="livraison"]');
  await p.click('[data-entree="0"]');
  await p.selectOption("#scenario-mesure", "capteurs");
  await p.click('[data-stat="1"]');
  await p.waitForURL("**/comparer?**stat=95*");
  await p.reload();
  await p.waitForSelector("html[data-pret]");
  assert.equal(await p.inputValue("#autre-langue"), "bash");
  assert.equal(await p.innerText("#gauche .sortie-double strong"), "10");
  assert.equal(await p.inputValue("#scenario-mesure"), "capteurs");
  assert.equal(await p.getAttribute('[data-stat="1"]', "aria-pressed"), "true");
  await voir("/formation?aide=guide#debut");
  const prochain = await p
    .locator("#sujet-actif option")
    .nth(1)
    .getAttribute("value");
  await p.selectOption("#sujet-actif", prochain);
  await p.goBack();
  await p.waitForFunction(
    () => document.querySelector("#sujet-actif").value === "debut",
  );
  assert.equal(await p.locator("[data-sujet]:visible").count(), 1);
  await p.close();
  const sans = await navigateur.newPage({
    viewport: { width: 320, height: 700 },
    javaScriptEnabled: false,
  });
  for (const chemin of ["/", "/formation", "/comparer"]) {
    await sans.goto(racine + chemin);
    assert.equal(await sans.locator(".sans-script").isVisible(), true);
    assert.equal(
      await sans.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
      chemin,
    );
    assert.equal(await sans.locator(".sans-script a").count(), 2);
  }
  await sans.close();
  assert.deepEqual(erreurs, []);
  console.log(
    "Paysage, raccourcis, réseau interrompu, erreur de calcul, brouillon, historique, lecture sans JavaScript et anciens liens vérifiés.",
  );
} finally {
  await navigateur.close();
  serveur.close();
}
