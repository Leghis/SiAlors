// Le lanceur WebAssembly ne reçoit que les textes ouverts. La validation
// des services et des programmes à permissions ne déclenche aucun effet.
import { strict as assert } from "node:assert";
import {
  readdirSync,
  readFileSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, basename, join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync, spawnSync } from "node:child_process";
import { lancerNavigateur, ouvrir } from "./ouvrir.mjs";
import { local } from "../serveur.mjs";

const lire = (p) => readFileSync(p, "utf8");
const outils = ["../bin/sialors", "../bin/siac"];
const projets = readdirSync("../projets", { recursive: true })
  .filter((n) => basename(n) === "principal.sialors")
  .sort();
assert.ok(projets.length >= 23);
const cas = [];
for (const nom of projets) {
  const src = join("../projets", nom);
  const modules = {};
  for (const f of readdirSync(dirname(src))) {
    if (f !== "principal.sialors" && f.endsWith(".sialors"))
      modules[basename(f, ".sialors")] = lire(join(dirname(src), f));
  }
  for (const outil of outils)
    execFileSync(outil, ["verifier", src], { timeout: 8000 });
  cas.push({ nom, programme: lire(src), modules, verifier: true });
}
const projet = (n) =>
  cas.find((x) => ("/"+x.nom).endsWith("/" + n + "/principal.sialors"));
const offres = projet("offres");
const tarifs = projet("affranchissement");
const prix = '[{"Tarif":{"port.Centimes":290}},{"AVerifier":null}]';
const executer = [
  { ...projet("intelligence/retours"), attendu: "Dernier relevé · 200\nMédiane · 100\nPrévision · 100\npointe ou rupture à vérifier\nVérifier le comptage avant de modifier le planning." },
  { ...projet("intelligence/validation"), attendu: "désaccord entre les avis\navis périmé ou daté dans le futur\nrefus de la règle\nDemander une validation distincte" },
  { ...offres, attendu: prix },
  {
    ...offres,
    programme: offres.programme.replace("Grammes(400)", "Grammes(600)"),
    attendu: prix.replace("290", "490"),
  },
  {
    ...offres,
    modules: {
      port: offres.modules.port.replace("Centimes(490)", "Centimes(650)"),
    },
    programme: offres.programme.replace("Grammes(400)", "Grammes(600)"),
    attendu: prix.replace("290", "650"),
  },
  {
    ...tarifs,
    attendu: "290 centimes\n490 centimes\nPlus de 2 kg\nPesée à vérifier",
  },
];
const refus = [
  {
    ...projet("services/retours"),
    programme: projet("services/retours").programme.replace("garantie.decider(faits)", "garantie.consigner(faits, x.code)"),
    motif: "action d’écriture protégée",
    colonne: "  retourner dresser(x, garantie.".length + 1,
  },
  {
    ...projet("envois"),
    programme: projet("envois").programme.replace(
      'route POST "/envois/{code}" en transaction',
      'route GET "/envois/{code}"',
    ),
    motif: "paramètre GET colis",
  },
  {
    ...offres,
    modules: {
      port: offres.modules.port.replace(
        "Tarif(Centimes(290))",
        "Tarif(Grammes(290))",
      ),
    },
    motif: "Centimes attendu",
  },
  {
    ...tarifs,
    programme: tarifs.programme.replace(
      "Grammes(grammes)",
      "Centimes(grammes)",
    ),
    motif: "Grammes attendu",
  },
  {
    ...tarifs,
    programme: tarifs.programme.replace(
      /    cas AVerifier\(\) alors\n      retourner .+\n/,
      "",
    ),
    motif: "AVerifier",
  },
  {
    ...projet("services/retours"),
    modules: {
      garantie: projet("services/retours").modules.garantie.replace(
        "montant > 100.00",
        "prix_absent > 100.00",
      ),
    },
    motif: "prix_absent",
  },
  {
    ...projet("devis"),
    modules: {
      tarif:
        projet("devis").modules.tarif.split("fonction total")[0] +
        "fonction total(lignes : liste(texte)) : entier = taille(lignes)\nfin\n",
    },
    motif: "liste(texte)",
  },
  {
    programme:
      "fonction garder[T](x : T) : T = x\nprogramme aucun\n  soit f = garder\nfin",
    modules: {},
    motif: "signature",
  },
  {
    programme:
      'type Grammes = entier\ntype Centimes = entier\nfonction lire(x:Grammes):entier=x.valeur\nprogramme essai\n  vérifier "📦" = "📦" et lire(Centimes(1)) = 1\nfin',
    modules: {},
    motif: "Grammes attendu",
  },
];
for (const [json, motif] of [
  ['{"Tarif":{"Grammes":290}}', "Centimes"],
  ['{"Tarif":{"Centimes":290},"AVerifier":null}', "seul cas"],
  ['{"AVerifier":null,"AVerifier":null}', "seul cas"],
  ['{"Tarif":{"Centimes":2.1}}', "exact"],
  ['{"Refus":"x"}{}', "données après"],
  ['{"Inconnu":null}', "inconnu"],
]) {
  const programme =
    "utiliser json\n" +
    tarifs.programme.split("fonction offrir")[0] +
    "programme rejet\n  soit r = json.decoderType(" +
    JSON.stringify(json) +
    ',"Offre")\n  vérifier non valide(r)\n  afficher raison(r)\nfin';
  executer.push({ programme, modules: {}, motif });
}
const tmp = mkdtempSync(join(tmpdir(), "verifier-projets-"));
function comparer(c, negatif) {
  const d = mkdtempSync(join(tmp, "cas-"));
  const chemin = join(d, "programme.sialors");
  writeFileSync(chemin, c.programme);
  for (const [n, s] of Object.entries(c.modules))
    writeFileSync(join(d, n + ".sialors"), s);
  for (const outil of outils) {
    if (negatif) {
      const natif = spawnSync(outil, ["--json", "verifier", chemin], {
        encoding: "utf8",
        timeout: 8000,
      });
      assert.equal(natif.status, 2);
      const r = JSON.parse(natif.stdout);
      assert.ok(r.erreur.includes(c.motif), r.erreur);
      assert.ok(r.fichier && r.ligne > 0 && r.colonne > 0, r.erreur);
      if (c.colonne) assert.equal(r.colonne,c.colonne);
      if (c.erreur) assert.deepEqual(r, c.erreur);
      else c.erreur = r;
    } else {
      const texte = execFileSync(outil, ["executer", chemin], {
        encoding: "utf8",
        timeout: 8000,
      }).trim();
      if (c.motif) assert.ok(texte.includes(c.motif), texte);
      if (c.attendu) assert.equal(texte, c.attendu);
      else c.attendu = texte;
    }
  }
}
const serveur = process.env.PUBLIC_URL ? null : await local(0);
const adresse = serveur
  ? "http://127.0.0.1:" + serveur.address().port
  : new URL(process.env.PUBLIC_URL).origin;
if (!serveur) assert.ok(adresse.startsWith("https://"));
const navigateur = await lancerNavigateur();
try {
  executer.forEach((c) => comparer(c, false));
  refus.forEach((c) => comparer(c, true));
  const page = await navigateur.newPage({ reducedMotion: "reduce" });
  const surprises = [];
  page.on("request", (r) => {
    if (r.method() !== "GET" || new URL(r.url()).origin !== adresse)
      surprises.push(r.url());
  });
  await ouvrir(page, adresse + "/formation?projet=types&etape=6");
  await page.waitForSelector("#export-json:visible");
  assert.equal(await page.textContent("#affichage-types"), prix);
  const controles = [
    { ...offres, modules: {} },
    { ...offres, modules: { "../port": offres.modules.port } },
    { ...offres, modules: { port: offres.modules.port, autrefichier: "x" } },
    { ...offres, modules: { port: "x".repeat(65537) } },
    {
      ...offres,
      modules: Object.fromEntries(
        Array.from({ length: 33 }, (_, i) => ["m" + i, "x"]),
      ),
    },
    { ...projet("devis"), verifier: false },
    { ...projet("envois"), verifier: false },
  ];
  const entrees = [
    ...cas,
    ...executer.map((c) => ({ ...c, verifier: false })),
    ...refus,
    ...controles,
  ].map(({ programme, modules, verifier }) => ({
    programme,
    modules,
    verifier,
  }));
  const resultats = await page.evaluate(async (entrees) => {
    const w = new Worker("/calcul.mjs");
    const r = [];
    try {
      for (const [id, donnees] of entrees.entries()) {
        r.push(
          await new Promise((resolve, reject) => {
            const delai = setTimeout(
              () => reject(Error("Délai du worker " + id)),
              15000,
            );
            w.onmessage = ({ data }) => {
              clearTimeout(delai);
              if (data.id !== id) reject(Error("ordre"));
              else resolve(data.resultat);
            };
            w.onerror = () => reject(Error("worker"));
            w.postMessage({ id, ...donnees });
          }),
        );
      }
    } finally {
      w.terminate();
    }
    return r;
  }, entrees);
  for (const c of cas) {
    const r = resultats.shift();
    assert.equal(r.valide, true, c.nom + " · " + r.erreur);
  }
  for (const c of executer) {
    const r = resultats.shift();
    assert.equal(r.sortie?.trim(), c.attendu, r.erreur);
  }
  for (const c of refus) assert.deepEqual(resultats.shift(), c.erreur);
  assert.match(resultats.shift().erreur, /ouvrez port/);
  assert.match(resultats.shift().erreur, /invalide/);
  assert.equal(resultats.shift().valide, true);
  for (const motif of [/64 Kio/, /32 modules/])
    assert.match(resultats.shift().erreur, motif);
  assert.match(resultats.shift().limite, /Aucun droit/);
  assert.match(resultats.shift().limite, /ports/);
  assert.equal(resultats.length, 0);
  assert.deepEqual(surprises, []);
  console.log(
    projets.length,
    "projets,",
    executer.length,
    "sorties,",
    refus.length,
    "diagnostics identiques et 7 contrôles d’isolement.",
  );
} finally {
  rmSync(tmp, { recursive: true, force: true });
  await navigateur.close();
  serveur?.close();
}
