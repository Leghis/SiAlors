// Exécuter, modifier et exporter les programmes, jamais les droits demandés.
import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync } from "node:fs";
import { local } from "../serveur.mjs";
import { calculerPanorama } from "../verifier-panorama.mjs";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";

const reference = calculerPanorama();
assert.equal(reference.length, 25);
assert.equal(reference[0].nom, "conduite");
const nav = process.env.NAVIGATEUR || "chrome";
const srv = process.env.PUBLIC_URL ? null : await local(0);
const url = process.env.PUBLIC_URL || "http://127.0.0.1:" + srv.address().port;
const b = await lancerNavigateur(nav),
  erreurs = [];
mkdirSync("test-results", { recursive: true });
try {
  for (const [width, theme] of [
    [1440, "clair"],
    [320, "sombre"],
    [390, "clair"],
    [1024, "sombre"],
  ]) {
    const mobile = width < 500;
    const p = await b.newPage({
      viewport: { width, height: mobile ? 870 : 998 },
      hasTouch: mobile,
      reducedMotion: mobile ? "reduce" : "no-preference",
      deviceScaleFactor: width > 1100 ? 0.76 : 1,
    });
    p.setDefaultTimeout(13000);
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("request", (r) => {
      if (
        r.method() !== "GET" ||
        !r.url().startsWith(url + "/") ||
        r.url().includes("ESSAI_PRIVE")
      )
        erreurs.push(r.url());
    });
    await p.addInitScript(
      (t) => localStorage.setItem("sialors.theme", t),
      theme,
    );
    const chemin = (nom) => url + "/?programme=" + nom + "#comprendre";
    const go = async (id) => (mobile ? p.tap(id) : p.click(id));
    const actif = p.locator("#comprendre");
    const ed = p.locator("#direct-code");
    async function photo(nom) {
      if (!process.env.CAPTURES) return;
      const path =
        "test-results/panorama-" + nav + "-" + width + "-" + nom + ".png";
      if (nom === "liste") await p.screenshot({ path });
      else await actif.screenshot({ path });
    }
    const dimensions = async (cle) => {
      const problemes = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "html,body,#comprendre,.direct-corps,.direct-reponse,.direct-fiche,.dialogue-direct[open],.galerie-liste,.galerie-recherche,.direct-defiler,.direct-actions,#direct-animation",
          ),
        ]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
          .map((el) => [
            el.id || el.className || el.tagName,
            el.scrollWidth,
            el.clientWidth,
          ]),
      );
      assert.deepEqual(
        problemes,
        [],
        width + " · " + cle + " · " + JSON.stringify(problemes),
      );
    };
    await ouvrir(p, chemin("rosace"));
    await p.waitForSelector("#comprendre[data-etat=apercu]");
    await go("#voir-galerie");
    await p.waitForSelector("#galerie-sa[open]");
    assert.equal(
      await p.locator(".galerie-apercu svg").count(),
      reference.length,
    );
    await dimensions("Galerie");
    await photo("liste");
    await p.fill("#galerie-requete", "ZZZESSAI_PRIVE");
    const visibles = p.locator("[data-programme]:visible");
    assert.equal(await visibles.count(), 0);
    await go("#galerie-reset");
    await go("#galerie-famille-choix");
    await p
      .locator("#galerie-sa .options-sa:not([hidden]) [role=option]")
      .nth(2)
      .click();
    assert.equal(await p.inputValue("#galerie-famille"), "1");
    assert.equal(await visibles.count(), 5);
    await p.press("#galerie-niveau-choix", "End");
    await p.press("#galerie-niveau-choix", "Enter");
    assert.equal(await p.inputValue("#galerie-niveau"), "3");
    assert.equal(await visibles.count(), 2);
    await go("#galerie-reset");
    await p.fill("#galerie-requete", "echiquier");
    assert.equal(await visibles.count(), 1);
    await p.press("#galerie-requete", "Enter");
    assert.equal(p.url(), chemin("reines"));
    await go("#voir-galerie");
    await go("#galerie-reset");
    await p.keyboard.press("Escape");
    await p.waitForSelector("#galerie-sa[open]", { state: "hidden" });
    await go("#direct-apres");
    assert.equal(p.url(), chemin("meteo"));
    await go("#direct-avant");
    assert.equal(p.url(), chemin("reines"));
    const cas =
      width === 1440 || width === 320
        ? reference
        : reference.filter((c) =>
            ["signal", "canopee", "relief", "robot", "tri", "meteo"].includes(
              c.nom,
            ),
          );
    for (const c of cas) {
      await go("#voir-galerie");
      await go('[data-programme="' + c.nom + '"]');
      assert.equal(p.url(), chemin(c.nom));
      assert.equal(
        await p.locator("#direct-lien").evaluate((a) => a.href),
        p.url(),
      );
      assert.equal(await ed.inputValue(), c.source);
      await dimensions(c.nom);
      await go("#direct-selection");
      const portion = await ed.evaluate((e) =>
        e.value.slice(e.selectionStart, e.selectionEnd),
      );
      assert.ok(
        portion && c.avant.includes(portion),
        c.nom + " · valeur à modifier",
      );
      if (c.nom === "cellules") assert.equal(portion, c.avant);
      if (c.nom === "tri") assert.equal(portion, ">");
      if (c.nom === "parallele") assert.equal(portion, "9");
      if (mobile && c.nom === "robot") {
        await go("#direct-vers-dessin");
        assert.ok(
          await p
            .locator(".direct-reponse")
            .evaluate((e) => document.activeElement === e),
        );
        await go("#direct-vers-code");
        assert.ok(await ed.evaluate((e) => document.activeElement === e));
      }
      for (const autre of [false, true]) {
        await go(autre ? "#direct-variante" : "#direct-executer");
        await p.waitForSelector(
          "#comprendre:is([data-etat=execute],[data-etat=erreur])",
        );
        const message = c.nom + " · " + (await p.innerText("#direct-etat"));
        assert.equal(await actif.getAttribute("data-etat"), "execute", message);
        assert.equal(
          await ed.inputValue(),
          autre ? c.source.replace(c.avant, c.apres) : c.source,
          message,
        );
        assert.equal(
          (await p.locator("#direct-sortie samp").textContent()).replace(
            /\n$/,
            "",
          ),
          autre ? c.autre : c.sortie,
          message,
        );
        assert.equal(await p.locator("#direct-graphe svg").count(), 1, message);
        assert.equal(
          await p
            .locator(
              "#direct-graphe [onload],#direct-graphe image,#direct-graphe script",
            )
            .count(),
          0,
        );
        if (
          !autre &&
          ["conduite", "canopee", "relief", "robot", "tri", "ciel"].includes(
            c.nom,
          )
        )
          await photo(c.nom);
        if (
          ["tri", "sonar", "ondes", "velos", "relief"].includes(c.nom) &&
          autre
        ) {
          const a = p.locator("#direct-etape");
          const final = await p.locator("#direct-graphe").innerHTML();
          await a.press("Home");
          assert.equal(await a.inputValue(), "1");
          assert.notEqual(await p.locator("#direct-graphe").innerHTML(), final);
          assert.equal(await p.locator("#direct-lire").isVisible(), !mobile);
          if (!mobile && c.nom === "tri") {
            await go("#direct-lire");
            await p.waitForSelector("#direct-lire.en-cours");
            await go("#direct-lire");
          }
          await a.press("End");
          assert.equal(await p.locator("#direct-graphe").innerHTML(), final);
        }
        await dimensions(c.nom);
      }
      if (c.nom === "relief") {
        await go("#direct-grand");
        await p.waitForSelector("#agrandi-sa[open] svg");
        await dimensions("Image");
        const agrandi = p.locator("#agrandi-sa #direct-etape");
        await agrandi.press("Home");
        assert.match(await p.innerText("#agrandi-bilan"), /1 rangée de 19/);
        await agrandi.press("End");
        assert.match(await p.innerText("#agrandi-bilan"), /19 rangées de 19/);
        await go("#agrandi-sa [data-clore]");
        for (const ext of ["svg", "sialors"]) {
          const [d] = await Promise.all([
            p.waitForEvent("download"),
            go(ext === "svg" ? "#direct-svg" : "#direct-export"),
          ]);
          assert.equal(d.suggestedFilename(), c.nom + "." + ext);
          const texte = readFileSync(await d.path(), "utf8");
          if (ext === "sialors")
            assert.equal(texte.trimEnd(), await ed.inputValue());
          else {
            assert.ok(
              texte.includes("<polygon") &&
                !/<script|onload=|foreignObject|<image|NaN|Infinity/.test(
                  texte,
                ),
            );
            assert.ok(
              await p.evaluate(
                (x) =>
                  new DOMParser().parseFromString(x, "image/svg+xml")
                    .documentElement.localName === "svg",
                texte,
              ),
            );
          }
        }
      }
    }
    await ed.fill('programme libre\n  afficher "ESSAI_PRIVE"\nfin');
    await go("#direct-variante");
    assert.match(await ed.inputValue(), /ESSAI_PRIVE/);
    await go("#direct-executer");
    await p.waitForSelector("#comprendre[data-etat=execute]");
    assert.equal(
      (await p.locator("#direct-graphe samp").textContent()).replace(/\n$/, ""),
      "ESSAI_PRIVE",
    );
    assert.equal(await p.locator("#direct-svg").isVisible(), false);
    await go("#direct-apres");
    await go("#direct-avant");
    assert.match(await ed.inputValue(), /ESSAI_PRIVE/);
    assert.ok(
      !(await p.evaluate(() =>
        [...Object.values(localStorage), ...Object.values(sessionStorage)].some(
          (x) => x.includes("ESSAI_PRIVE"),
        ),
      )),
    );
    await p.close();
    console.log(
      nav,
      width,
      theme,
      cas.length +
        " programmes et variantes, sorties conformes, galerie, clavier, mouvements, exports et brouillons contrôlés.",
    );
  }
  assert.deepEqual(erreurs, []);
} finally {
  await b.close();
  srv?.close();
}
