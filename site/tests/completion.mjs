// Essai des vrais champs et des ateliers autonomes, sans transcrire de
// données saisies dans une URL, un stockage local ou un service externe.
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import { local } from "../serveur.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const hors = process.argv.slice(2);
const srv = hors.length || process.env.PUBLIC_URL ? null : await local(0);
const base =
  process.env.PUBLIC_URL ||
  (srv ? "http://127.0.0.1:" + srv.address().port : "");
const nav = process.env.NAVIGATEUR || "chrome";
const b = await lancerNavigateur(nav);
const livre = (path) => base + "/formation?projet=" + path;
const pages = [
  [
    "accueil",
    base + "/#comprendre",
    "direct-code",
    "programme astronomie\n  soit distance = 19\n  afficher ",
    "dist",
    "distance",
  ],
  ["libre", livre("programmes") + "#libre", "source08", "", "p", "programme"],
  [
    "premier",
    base + "/formation#etape-1",
    "essai-base",
    "programme essai\n  soit livraison = 3\n  afficher ",
    "liv",
    "livraison",
  ],
  ["cours", base + "/formation#lecon-1", "reponse", "", "entree", "entrée"],
  [
    "exemple",
    base + "/formation#exemple-libre",
    "bloc-libre",
    "",
    "exe",
    "exemple",
  ],
  [
    "regle",
    livre("atelier") + "&cas=support",
    "programme",
    "règle retour\n  ",
    "entr",
    "entrée",
  ],
  [
    "achats",
    livre("projet-achats"),
    "source-projet",
    "utiliser tarif\nrègle demande\n  soit total = tarif.",
    "to",
    "total",
  ],
  [
    "compilateur",
    livre("compilateur") + "#compiler",
    "essai10",
    "programme exemple\n  ",
    "aff",
    "afficher",
  ],
  [
    "types",
    livre("types"),
    "code-r2",
    "utiliser port\nprogramme envois\n  soit colis = port.",
    "cal",
    "calculer",
  ],
  [
    "retours",
    livre("retours"),
    "code-r2",
    "utiliser garantie\nprogramme decision\n  soit avis = garantie.",
    "dec",
    "decider",
  ],
  [
    "echeances",
    livre("echeances") + "#calendrier",
    "code-r2",
    "utiliser temps\nprogramme testeur\n  soit dateAchat = valeur(temps.",
    "lir",
    "lireDate",
  ],
  [
    "relais",
    livre("relais")+"#experience",
    "code-r2",
    "règle station\n  ",
    "entr",
    "entrée",
  ],
  [
    "avis",
    livre("avis"),
    "code-r2",
    "règle commande\n  entrée tarif : ",
    "dec",
    "décimal",
  ],
];
const cas = hors.length
  ? ["types", "retours", "avis", "echeances", "relais"]
      .slice(0, hors.length)
      .map((nom, i) => {
        const x = pages.find((x) => x[0] === nom).slice();
        x[1] = pathToFileURL(resolve(hors[i])).href;
        return x;
      })
  : pages;
const raccourci = process.platform === "darwin" ? "Meta" : "Control";
let essais = 0;
mkdirSync("test-results", { recursive: true });
try {
  for (const [nom, url, id, debut, saisie, attendu] of cas) {
    const tailles =
      nom === "libre"
        ? [320, 390, 820, 1360]
        : [nom === "types" || nom === "premier" || nom === "avis" ? 390 : 990];
    for (const width of tailles) {
      const tactile = width < 600;
      const p = await b.newPage({
        offline: !!hors.length,
        viewport: { width, height: 807 },
        reducedMotion: "reduce",
        hasTouch: tactile,
      });
      const erreurs = [];
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => erreurs.push(e.message));
      p.on("request", (req) => {
        if (
          req.method() !== "GET" ||
          req.url().includes("jamaisPublier") ||
          (hors.length && req.url().startsWith("http"))
        )
          erreurs.push(req.url().slice(0, 150));
      });
      try {
        await ouvrir(p, url);
        await p.evaluate(
          (theme) => (document.documentElement.dataset.theme = theme),
          width === 320 || width === 820 ? "sombre" : "clair",
        );
        if (nom === "types") {
          await p.click('[data-type-step="5"]');
          await p.click('[data-code-types="0"]');
        }
        if (nom === "achats") await p.click('[data-fichier="commande"]');
        if (nom === "retours") await p.click('[data-fichier="0"]');
        if (nom === "avis") {
          await p.waitForSelector("#av-variante:enabled");
          await p.selectOption("#av-variante", "libre");
          await p.waitForSelector("#code-r2:visible");
        }
        const ed = p.locator("#" + id),
          menu = p.locator(".sa-completion:visible"),
          actif = menu.locator('[aria-selected="true"] .sa-libelle-code');
        await ed.waitFor();
        assert.equal(await ed.getAttribute("aria-autocomplete"), "list");
        assert.equal(
          await p
            .locator(
              "#lot[data-completion],#csv-integration[data-completion],#phrase[data-completion]",
            )
            .count(),
          0,
        );
        const centrer = async () =>
          ed.evaluate((e) =>
            e.scrollIntoView({ block: "center", behavior: "instant" }),
          );
        await ed.fill(debut);
        await centrer();
        await ed.pressSequentially(saisie[0]);
        assert.ok(await menu.isVisible(), nom + " · une lettre suffit");
        assert.ok(
          (await menu.locator('[role="option"]').allInnerTexts()).some((x) =>
            x.includes(attendu),
          ),
          nom + " · " + attendu,
        );
        if (saisie.length > 1) await ed.pressSequentially(saisie.slice(1));
        assert.equal(await actif.innerText(), attendu, nom);
        const verif = async () => {
          const d = await menu.boundingBox();
          assert.ok(
            d &&
              d.x >= -1 &&
              d.y >= -1 &&
              d.x + d.width <= width + 1 &&
              d.y + d.height <= 808,
            nom + " " + JSON.stringify(d),
          );
          assert.ok(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            "débordement",
          );
          assert.ok(
            await ed.evaluate(
              (e) =>
                e === document.activeElement &&
                document
                  .getElementById(e.getAttribute("aria-activedescendant"))
                  ?.getAttribute("aria-selected") === "true",
            ),
          );
        };
        await verif();
        const capture = async (suffixe) => {
          if (process.env.CAPTURES)
            await p.screenshot({
              path:
                "test-results/completion-" +
                nav +
                "-" +
                nom +
                "-" +
                width +
                "-" +
                suffixe +
                ".png",
            });
        };
        await capture("liste");
        if (tactile) await actif.tap();
        else await ed.press("Enter");
        const suivant = await ed.inputValue();
        assert.ok(suivant.startsWith(debut + attendu), suivant);
        assert.equal(await menu.count(), 0);
        await ed.press(raccourci + "+z");
        assert.equal(await ed.inputValue(), debut + saisie, "annulation");
        await ed.press(raccourci + "+Shift+z");
        assert.equal(await ed.inputValue(), suivant, "rétablissement");
        if (nom === "libre") {
          await ed.fill("");
          await ed.pressSequentially("pro");
          await ed.press("Tab");
          const selection = () =>
            ed.evaluate((e) => e.value.slice(e.selectionStart, e.selectionEnd));
          assert.equal(await selection(), "exemple");
          await ed.pressSequentially("samedi");
          await ed.press("Tab");
          assert.equal(await selection(), "Bonjour");
          await ed.pressSequentially("Salut");
          await ed.press(raccourci + "+Enter");
          await p.waitForFunction(
            () => document.getElementById("reponse08").textContent === "Salut",
          );
          // Le même nom dans la ligne voisine ne doit jamais être modifié.
          await ed.fill("# x à ne pas changer\n");
          await ed.pressSequentially("fonc");
          await ed.press("Enter");
          await ed.press("Tab");
          assert.equal(await selection(), "x");
          await ed.pressSequentially("distance");
          await ed.press("Tab");
          assert.equal(await selection(), "2");
          assert.match(
            await ed.inputValue(),
            /^# x à ne pas changer\nfonction doubler\(distance : entier\) : entier\n  retourner distance \* 2\nfin$/u,
          );
          await ed.press("Shift+Tab");
          assert.equal(await selection(), "distance");
          await ed.pressSequentially("d");
          await ed.press("Tab");
          assert.match(await ed.inputValue(), /retourner d \* 2/);
          await ed.press("Escape");
          await ed.fill("programme mesures\n  soit releves = [2, 4, 5]\n  ");
          await ed.pressSequentially("pour ch");
          await ed.press("Enter");
          assert.equal(await selection(), "element");
          await ed.pressSequentially("point");
          await ed.press("Tab");
          assert.equal(await selection(), "releves");
          assert.ok(
            (await ed.inputValue()).endsWith(
              "pour chaque point dans releves\n    afficher point\n  fin",
            ),
          );
          await ed.press("Escape");
          const essaiReseau =
            'utiliser réseau\nprogramme sonde\n  requiert connexion "udp://127.0.0.1:9083"\n  afficher réseau.';
          await ed.fill(essaiReseau);
          await ed.pressSequentially("e");
          assert.equal(await actif.innerText(), "envoyer");
          await ed.press("Enter");
          assert.ok(
            (await ed.inputValue()).endsWith(
              'réseau.envoyer("udp://127.0.0.1:9083", "message")',
            ),
          );
          await ed.press("Escape");
          const analyse =
            'utiliser json\nstructure Mesure\n  champ degres : entier\nfin\nprogramme testeur\n  soit source = "{\\"degres\\":6}"\n  soit lu = json.decoder(source, "Mesure")\n  afficher valeur(lu).';
          await ed.fill(analyse);
          await ed.pressSequentially("d");
          assert.equal(await actif.innerText(), "degres");
          await ed.press("Enter");
          await ed.fill((await ed.inputValue()) + "\nfin");
          await ed.press(raccourci + "+Enter");
          await p.waitForFunction(
            () => document.getElementById("reponse08").textContent === "6",
          );
          for (const [prefixe, attendu] of [
            ["previs", "27"],
            ["paral", "30"],
            ["servi", "Code valide"],
            ["calend", "2028-02-29"],
          ]) {
            await ed.fill("");
            await ed.pressSequentially(prefixe);
            await actif.waitFor();
            await ed.press("Enter");
            await ed.press(raccourci + "+Enter");
            await p.waitForFunction(
              (r) => document.getElementById("reponse08").textContent === r,
              attendu,
            );
            if (prefixe === "servi")
              assert.match(await p.innerText("#etat08"), /Service valide/);
          }
          await ed.fill("");
          await centrer();
          await ed.press("Control+Space");
          await verif();
          const un = await actif.innerText();
          await ed.press("ArrowDown");
          assert.notEqual(await actif.innerText(), un);
          await ed.press("ArrowUp");
          assert.equal(await actif.innerText(), un);
          await ed.press("Escape");
          assert.equal(await menu.count(), 0);
          assert.equal(await ed.inputValue(), "");
          const bouton = p.locator("button.sa-completer:visible");
          if (tactile) await bouton.tap();
          else await bouton.click();
          await verif();
          await ed.press("Escape");
          await ed.fill("utiliser temps\nprogramme libre\n  soit jour = temps");
          await ed.pressSequentially(".");
          assert.match(await menu.innerText(), /lireDate/);
          await capture("temps");
          const propositions = menu.getByRole("listbox");
          await propositions.focus();
          await propositions.press("End");
          assert.equal(
            await actif.innerText(),
            await propositions
              .getByRole("option")
              .last()
              .locator(".sa-libelle-code")
              .innerText(),
          );
          await propositions.press("Home");
          await propositions.press("Escape");
          assert.ok(await ed.evaluate((el) => document.activeElement === el));
          assert.equal(await menu.count(), 0);
          await ed.fill(
            "utiliser temps\nprogramme libre\n  afficher temps.lireDte(total)",
          );
          await ed.evaluate((e) => {
            const i = e.value.indexOf("Dte") + 1;
            e.setSelectionRange(i, i);
          });
          await ed.press("Control+Space");
          assert.equal(await actif.innerText(), "lireDate");
          await ed.press("Enter");
          assert.ok((await ed.inputValue()).endsWith("temps.lireDate(total)"));
          await ed.fill(
            "utiliser temps\nprogramme libre\n  afficher temps.ajouterJours(achat",
          );
          await ed.pressSequentially(", ");
          await p.waitForSelector(".sa-appel-code:visible");
          assert.match(await menu.innerText(), /Argument 2 sur 2/);
          await capture("signature");
          await ed.press("Escape");
          assert.equal(await menu.count(), 0);
          const auto = p.getByRole("switch", {
            name: "Suggestions automatiques",
          });
          assert.equal(await auto.getAttribute("aria-checked"), "true");
          await auto.click();
          assert.equal(await auto.getAttribute("aria-checked"), "false");
          await ed.fill("programme libre\n  ");
          await centrer();
          await ed.pressSequentially("aff");
          assert.equal(await menu.count(), 0);
          await ed.press("Control+Space");
          assert.equal(await actif.innerText(), "afficher");
          await ed.press("Enter");
          assert.ok((await ed.inputValue()).endsWith("afficher "));
          await auto.click();
          assert.equal(await auto.getAttribute("aria-checked"), "true");
          await ed.fill("programme mots\n  # jamaisPublier ");
          await ed.pressSequentially("aff");
          assert.equal(await menu.count(), 0);
          await ed.fill('programme mots\n  afficher "');
          await ed.pressSequentially("entr");
          assert.equal(await menu.count(), 0);
          await ed.fill("programme mots\n  ");
          await ed.evaluate((e) =>
            e.dispatchEvent(new CompositionEvent("compositionstart")),
          );
          await ed.pressSequentially("aff");
          assert.equal(await menu.count(), 0);
          await ed.evaluate((e) =>
            e.dispatchEvent(new CompositionEvent("compositionend")),
          );
          await verif();
          await ed.press("Escape");
          await ed.fill("programme x\n  # <img src=x onerror=alert(1)>\n  ");
          await ed.pressSequentially("aff");
          await ed.press("Enter");
          assert.equal(
            await p.locator(".sa-completion img,.miroir-sa img").count(),
            0,
          );
          await ed.fill("");
          await ed.pressSequentially("cale");
          await ed.press("Enter");
          await ed.press(raccourci + "+Enter");
          await p.waitForFunction(
            () =>
              document.getElementById("reponse08").textContent === "2028-02-29",
          );
          await capture("calendrier");
        }
        if (nom === "achats") {
          await p.click('[data-fichier="tarif"]');
          await ed.fill(
            "module tarif\n  fonction remise(q : entier) : entier = q\nfin",
          );
          await p.click('[data-fichier="commande"]');
          await ed.fill(debut.slice(0, -1));
          await ed.pressSequentially(".");
          assert.equal(await actif.innerText(), "remise");
          assert.doesNotMatch(await menu.innerText(), /total/);
        }
        assert.deepEqual(erreurs, [], nom);
        essais++;
      } catch (e) {
        console.error(nom, nav, width, erreurs, e.message);
        throw e;
      } finally {
        await p.close();
      }
    }
  }
  console.log(
    "Autocomplétion",
    nav,
    hors.length
      ? "hors ligne"
      : base.startsWith("https:")
        ? "publique"
        : "locale",
    cas.length,
    "éditeurs,",
    essais,
    "parcours avec insertion, annulation, rétablissement et clavier ou toucher.",
  );
} finally {
  await b.close();
  srv?.close();
}
