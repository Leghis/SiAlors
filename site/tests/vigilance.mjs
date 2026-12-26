// L'atelier doit exécuter la règle, y compris hors ligne. Un cas reste
// volontairement mal orienté pour enseigner la limite de deux avis corrélés.
import { local } from "../serveur.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import { version } from "../contenu/edition.mjs";
import { sourcesVigilance } from "../contenu/vigilance.mjs";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const fichier = process.argv[2];
const srv = fichier || process.env.PUBLIC_URL ? null : await local(0);
const base =
  process.env.PUBLIC_URL ||
  (srv ? "http://127.0.0.1:" + srv.address().port : "");
const site = fichier
  ? pathToFileURL(resolve(fichier)).href
  : base + "/formation?projet=vigilance";
const b = await lancerNavigateur();
const captures = process.env.CAPTURES_VIGILANCE;
if (captures) mkdirSync(captures, { recursive: true });
const tailles = [320, 390, 768, 1024, 1440];
const themes = ["clair", "sombre"];
try {
  for (const w of tailles)
    for (const theme of themes) {
      const p = await b.newPage({
        viewport: { width: w, height: 910 },
        reducedMotion: "reduce",
        offline: !!fichier,
        hasTouch: w < 500,
      });
      p.setDefaultTimeout(18000);
      const erreurs = [];
      p.on("pageerror", (e) => erreurs.push(e.message));
      p.on("request", (r) => {
        if (fichier && /^https?:/i.test(r.url()))
          erreurs.push("Requête réseau hors ligne");
        if (
          !fichier &&
          (r.method() !== "GET" || !r.url().startsWith(base + "/"))
        )
          erreurs.push("Envoi inattendu " + r.method() + " " + r.url());
      });
      if (!fichier)
        await p.addInitScript(
          (t) => localStorage.setItem("sialors.theme", t),
          theme,
        );
      const bouton = (g, k) => p.locator(`[data-vg-${g}="${k}"]`);
      const resultat = async (attendu, ligne) => {
        await p.waitForFunction(
          () =>
            document.querySelector("#vg-export:enabled") ||
            document.querySelector("#vg-verdict")?.textContent ===
              "Calcul interrompu",
        );
        assert.equal(
          await p.textContent("#vg-verdict"),
          attendu,
          "Résultat à " + w + " px, " + theme + " · " + JSON.stringify(erreurs),
        );
        assert.equal(await p.textContent("#vg-ligne"), "Ligne " + ligne);
        const src = await p.textContent("#vg-source");
        assert.equal(
          src,
          (ligne < 30 ? sourcesVigilance.regle : sourcesVigilance.local)
            .split("\n")
            [ligne - 1].trim(),
        );
        assert.ok(await p.isEnabled("#vg-export"));
      };
      const action = async (op, titre, ligne = 35) => {
        await bouton("action", op).press("Enter");
        await resultat(titre, ligne);
      };
      const sauver = async () => {
        const [f] = await Promise.all([
          p.waitForEvent("download"),
          p.locator("#vg-export").press("Enter"),
        ]);
        const texte = readFileSync(await f.path(), "utf8");
        assert.ok(
          !/SIALORS_|\/Users\/|\/home\/|visa-|secret|registre|"reference": "[^"]/.test(
            texte,
          ),
        );
        const x = JSON.parse(texte);
        assert.equal(x.moteur, version);
        assert.equal(x.simulation, true);
        return x;
      };
      const vue = async (n) => {
        const soucis = await p.evaluate(() => {
          const elements = [
            document.documentElement,
            ...document.querySelectorAll(
              ".vg,.vg button,.vg pre,.vg h1,.vg h2,.vg p,.vg dd,.vg label,.vg section",
            ),
          ];
          return elements
            .filter(
              (el) => el.offsetWidth > 0 && el.scrollWidth > el.clientWidth + 2,
            )
            .map(
              (el) =>
                (el.id || el.className || el.localName) +
                " " +
                el.scrollWidth +
                "/" +
                el.clientWidth,
            );
        });
        assert.deepEqual(
          soucis,
          [],
          "Débordement " + w + " " + theme + " " + n,
        );
        if (captures)
          await p.screenshot({
            path: join(captures, `${n}-${w}-${theme}.png`),
            fullPage: true,
          });
      };
      await ouvrir(p, site);
      if (fichier && theme === "sombre") await p.click("#theme");
      assert.equal(await p.getAttribute("html", "data-theme"), theme);
      await resultat("À vérifier", 8);
      assert.deepEqual(await p.locator("#vg-chiffres dd").allTextContents(), [
        "200",
        "100",
        "100",
      ]);
      assert.equal(await p.locator("#vg-svg circle").count(), 24);
      await vue("retours");
      const complet =
        (w === 320 && theme === "sombre") || (w === 1440 && theme === "clair");
      if (complet) {
        const x = await sauver();
        assert.deepEqual(x.volumes, sourcesVigilance.base);
        assert.equal(x.diagnostic.incertain, true);
        assert.equal(x.diagnostic.suite, 1);
        assert.equal(x.diagnostic.politique, "vigilance-1");
        for (const [i, ligne, n] of [
          [1, 9, 201],
          [2, 11, 200],
          [3, 10, 100],
        ]) {
          await bouton("serie", i).press("Space");
          await resultat(i === 2 ? "Prévision retenue" : "À vérifier", ligne);
          assert.equal(
            await p.textContent("#vg-chiffres div:last-child dd"),
            String(n),
          );
        }
        await bouton("serie", 0).click();
        await resultat("À vérifier", 8);
        for (const texte of ["-1", "1000000001", "1.3", "1e3", "", "abc"]) {
          await p.fill("#vg-nombre", texte);
          assert.ok(await p.isDisabled("#vg-export"));
          await p.press("#vg-nombre", "Enter");
          assert.equal(
            await p.getAttribute("#vg-nombre", "aria-invalid"),
            "true",
          );
          assert.ok(await p.isDisabled("#vg-export"));
        }
        await vue("erreur");
        for (const n of [0, 1000000000, 100]) {
          await p.fill("#vg-nombre", String(n));
          await p.press("#vg-nombre", "Enter");
          await resultat(
            n === 100 ? "Prévision retenue" : "À vérifier",
            n === 100 ? 11 : 8,
          );
          assert.doesNotMatch(await p.innerText("#vg-titre"), /doublé/);
          assert.equal(
            (await p.textContent("#vg-chiffres div:first-child dd")).replace(
              /\s/g,
              "",
            ),
            String(n),
          );
        }
        // Plusieurs choix envoyés pendant le calcul ne doivent pas se mélanger.
        await p.evaluate(() => {
          for (const i of [3, 0, 1, 2])
            document.querySelector('[data-vg-serie="' + i + '"]').click();
        });
        await resultat("Prévision retenue", 11);
        assert.equal((await sauver()).diagnostic.suite, 4);
      }
      await bouton("mode", 1).press("Enter");
      await resultat("Visa nécessaire", 35);
      assert.match(await p.innerText("#vg-titre"), /Un message, deux avis/);
      assert.ok(await bouton("action", "valider").isVisible());
      await vue("message");
      await action("valider", "Visa donné");
      await vue("visa");
      await action("retirer", "Droit retiré");
      assert.equal(
        await p.textContent("#vg-chiffres div:last-child dd"),
        "aucun",
      );
      if (complet) {
        for (const [op, titre] of [
          ["expirer", "Avis expirés"],
          ["revoquer", "Visa révoqué"],
        ]) {
          await action("lancer", "Visa nécessaire");
          await action("valider", "Visa donné");
          await action(op, titre);
          assert.ok(await bouton("action", "reprendre").isHidden());
          assert.equal(
            await p.textContent("#vg-chiffres div:last-child dd"),
            "aucun",
          );
        }
        await action("lancer", "Visa nécessaire");
        await action("valider", "Visa donné");
        await action("reprendre", "Proposition obtenue", 36);
        const r = await sauver();
        assert.equal(r.nouveau, true);
        assert.equal(r.avis.proposition, "Ouvrir le suivi");
        assert.equal(r.supervision.outil, "tracer");
        assert.notEqual(
          r.supervision.local.version,
          r.supervision.second.version,
        );
        assert.equal(r.supervision.politique, "reclamations-1");
        await action("etat", "Résultat relu", 36);
        await action("reprendre", "Déjà traité", 36);
        assert.equal(
          await p.textContent("#vg-chiffres div:last-child dd"),
          "aucun",
        );
        await bouton("politique", 2).press("Space");
        await resultat("À relire", 35);
        assert.match(
          await p.textContent("#vg-explication"),
          /désaccord entre les avis/,
        );
        for (const i of [0, 1, 2]) {
          await bouton("politique", i).press("Space");
          for (const [k, motif] of [
            [1, /sujets incompatibles/],
            [2, /expression à relire/],
          ]) {
            await bouton("cas", k).press("Space");
            await resultat("À relire", 35);
            assert.match(await p.textContent("#vg-explication"), motif);
            assert.ok(await bouton("action", "valider").isHidden());
            assert.ok(await bouton("action", "reprendre").isHidden());
          }
        }
        await bouton("politique", 0).click();
        await bouton("cas", 4).click();
        await resultat("À relire", 35);
      }
      await bouton("politique", 1).click();
      await bouton("cas", 4).press("Enter");
      await resultat("Visa nécessaire", 35);
      await p.locator("#vg-justification summary").press("Enter");
      await vue("contre-exemple");
      if (complet) {
        const faux = await sauver();
        assert.equal(faux.supervision.local.classe, "livraison");
        assert.equal(faux.supervision.second.classe, "livraison");
        assert.equal(faux.supervision.politique, "reclamations-2");
        assert.ok(!faux.supervision.outil);
      }
      await action("refuser", "Visa refusé");
      assert.ok(await bouton("action", "reprendre").isHidden());
      await bouton("mode", 0).press("Space");
      assert.deepEqual(erreurs, []);
      await p.close();
    }
  if (!fichier) {
    const p = await b.newPage();
    await p.route("**/moteur/langage.bin", (r) => r.abort());
    await ouvrir(p, site);
    await p.getByText("Calcul interrompu", { exact: true }).waitFor();
    assert.ok(await p.isDisabled("#vg-export"));
    await p.unroute("**/moteur/langage.bin");
    await p.locator('[data-vg-serie="0"]').click();
    await p.waitForSelector("#vg-export:enabled");
    await p.close();
  }
  console.log(
    "Vigilance",
    process.env.NAVIGATEUR || "chrome",
    fichier ? "hors ligne" : srv ? "local" : "public",
    "· 10 écrans, deux thèmes, clavier, erreurs, exports, prévisions et registre de supervision.",
  );
} finally {
  await b.close();
  srv?.close();
}
