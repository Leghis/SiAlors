// Émulation du toucher et des dimensions des appareils. La bascule
// portrait/paysage se fait dans le même onglet, en gardant la saisie en cours.
import { chromium, devices, webkit } from "playwright-core";
import assert from "node:assert/strict";
import { bases } from "../src/bases.mjs";
import { lecons } from "../src/lecons.mjs";
const totalCours = bases.length + lecons.length;
import { local } from "../serveur.mjs";
import { ouvrir } from "./ouvrir.mjs";

const s = process.env.PUBLIC_URL ? null : await local(0);
const origine =
  process.env.PUBLIC_URL || "http://127.0.0.1:" + s.address().port;
const incidents = [];
try {
  for (const [moteur, profils] of [
    [webkit, ["iPhone SE", "iPhone 15", "iPad Mini", "iPad Pro 11"]],
    [chromium, ["Galaxy S24", "Pixel 9"]],
  ]) {
    const b = await moteur.launch(
      moteur === chromium ? { channel: "chrome" } : {},
    );
    try {
      for (const profil of profils) {
        const portrait = devices[profil].viewport;
        const paysage = devices[profil + " landscape"].viewport;
        const p = await b.newPage({
          ...devices[profil],
          locale: "fr-FR",
          reducedMotion: "reduce",
        });
        p.setDefaultTimeout(18500);
        p.on("pageerror", (e) => incidents.push([profil, e.message]));
        p.on("request", (r) => {
          if (!r.url().startsWith(origine + "/") || r.method() !== "GET")
            incidents.push([profil, r.url()]);
        });
        const verifier = async (taille) => {
          await p.waitForFunction(({ width }) => innerWidth === width, taille);
          const dimensions = await p.evaluate(async () => {
            await document.fonts.ready;
            await new Promise((ok) =>
              requestAnimationFrame(() => requestAnimationFrame(ok)),
            );
            return [document.documentElement.scrollWidth, innerWidth];
          });
          assert.deepEqual(
            dimensions,
            [taille.width, taille.width],
            profil + " · " + p.url(),
          );
        };
        const tourner = async (taille) => {
          await p.setViewportSize(taille);
          await verifier(taille);
        };
        await ouvrir(p, origine + "/");
        await verifier(portrait);
        await p.tap('a[href="#comprendre"]');
        await p.tap('[data-essai="energie"]');
        await p.tap("#direct-variante");
        await p.waitForSelector("#comprendre[data-etat=execute]");
        await tourner(paysage);
        assert.equal(await p.innerText("#direct-bilan"),"197 kWh en 7 jours");
        assert.match(await p.inputValue("#direct-code"), /38, 34/);
        await p.tap("header [data-index]");
        await p.fill("#requete", "une boucle");
        await p.waitForSelector('#reponses-index a[href="/formation#etape-7"]');
        await tourner(portrait);
        assert.equal(await p.inputValue("#requete"), "une boucle");
        await p.tap("[data-fermer]");
        await p.tap('[data-palette="sombre"]');
        await p.tap('#navigation a[href="/formation"]');
        await p.waitForSelector("html[data-pret=oui][data-theme=sombre]");
        await p.tap("#plan-mobile");
        assert.ok(await p.isVisible("#plan-cours"));
        await p.tap("#plan-mobile");
        await p.tap("#lancer-base");
        await p.waitForSelector(".retour-base[data-etat=essai]");
        await p.tap("#modifier-message");
        await p.keyboard.insertText(" Léa");
        await tourner(paysage);
        assert.match(await p.inputValue("#essai-base"), /"Bonjour Léa"/);
        await p.tap("#lancer-base");
        await p.waitForSelector(".retour-base[data-etat=ok]");
        assert.equal(await p.innerText("#resultat-base"), "Bonjour Léa");
        await tourner(portrait);
        assert.equal(await p.innerText("#score-total"), "1 / " + totalCours);
        await p.tap('#navigation a[href="/comparer"]');
        await p.waitForSelector("#autre-langue-choix");
        await p.tap('[data-tache="livraison"]');
        await p.tap('[data-entree="0"]');
        await tourner(paysage);
        for (const colonne of ["#gauche", "#droite"])
          assert.equal(
            await p.innerText(colonne + " .sortie-double strong"),
            "10",
          );
        await p.tap("#modifier-comparaison");
        await p.waitForSelector("#source08");
        await tourner(portrait);
        await p.tap("#lancer08");
        await p.waitForSelector("#lancer08:enabled");
        assert.equal(await p.innerText("#reponse08"), "10");
        await ouvrir(p, origine + "/formation?projet=vigilance");
        await p.waitForSelector("#vg-export:enabled");
        await p.tap('[data-vg-serie="2"]');
        await p.waitForSelector("#vg-export:enabled");
        assert.equal(await p.textContent("#vg-ligne"),"Ligne 11");
        await p.tap('[data-vg-mode="1"]');
        await p.waitForSelector('[data-vg-action="valider"]:enabled');
        await p.tap('[data-vg-action="valider"]');
        await p.waitForSelector('[data-vg-action="expirer"]:enabled');
        await tourner(paysage);
        await p.tap('[data-vg-action="expirer"]');
        await p.getByText("Avis expirés",{exact:true}).waitFor();
        await tourner(portrait);
        assert.ok(await p.isHidden('[data-vg-action="reprendre"]'));
        await ouvrir(p, origine + "/formation?projet=avis");
        await p.waitForSelector("#av-export:enabled");
        await p.tap("#av-simuler");
        await p.waitForSelector("#av-export:enabled");
        assert.equal(await p.innerText("#av-bilan"), "1 écart sur 5 dossiers");
        await p.tap("#av-variante-choix");
        await p.getByRole("option", { name: "Écrire ma règle" }).tap();
        await p.waitForSelector("#av-export:enabled");
        const saisie = await p.inputValue("#code-r2");
        await p.fill("#code-r2", saisie.replace("100.00", "101.00"));
        await tourner(paysage);
        assert.ok(await p.isDisabled("#av-export"));
        assert.match(await p.inputValue("#code-r2"), /101\.00/);
        await p.tap("#av-simuler");
        await p.waitForSelector("#av-export:enabled");
        await tourner(portrait);
        assert.equal(await p.innerText("#av-bilan"), "2 écarts sur 5 dossiers");
        assert.equal(await p.innerText("#av-avant"), "Revue simplifiée");
        await p.tap("#av-relire");
        await p.waitForSelector("#av-export:enabled");
        assert.equal(await p.innerText("#av-bilan"), "5 reçus d’origine");
        await ouvrir(p, origine + "/formation");
        assert.equal(await p.innerText("#score-total"), "1 / " + totalCours);
        console.log(
          profil,
          portrait.width + "×" + portrait.height,
          paysage.width + "×" + paysage.height,
          "· toucher, rotation, recherche, saisie, calcul, supervision, reçus et progression OK",
        );
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
  assert.deepEqual(incidents, []);
} finally {
  s?.close();
}
