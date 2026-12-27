// Crée le sommaire GitHub à partir des fichiers publics validés par la construction.
// Exécution sans réseau par défaut. Seul --ecrire actualise les sources du dépôt.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { base } from "./contenu/cadre.mjs";
import { version } from "./contenu/edition.mjs";
import { fiches } from "./contenu/bibliotheque.mjs";

const racine = fileURLToPath(new URL("../", import.meta.url));
const brut = "https://raw.githubusercontent.com/Leghis/SiAlors/main/";
// Les lecteurs distants peuvent conserver la réponse de l’édition précédente.
const lienBrut = (nom) => brut + nom + "?v=" + encodeURIComponent(version);
const lire = (f) => readFileSync(join(racine, f), "utf8");
const site = (route) => lire("site/dist" + route);
const sha = (texte) => createHash("sha256").update(texte).digest("hex");
const info = JSON.parse(site("/llms.json"));
assert.equal(info.moteurAteliers, version);
assert.equal(info.version, version);
const guide = site(info.guide);
assert.ok(
  guide.startsWith("# SiAlors " + version + " · ") && !guide.includes("{{"),
);

const fichiers = new Map();
const textes = new Map();
const parcours = new Map([
  ["/", "README.md"],
  ["/comparer", "banc/README.md"],
  ["/formation", "docs/llms/formation.txt"],
  ["/formation?aide=installer", "docs/installation.md"],
  ["/formation?projet=programmes", "projets/programmes/README.md"],
  ["/formation?projet=relais", "projets/services/relais/README.md"],
  ["/formation?projet=echeances", "projets/services/echeances/README.md"],
  ["/formation?projet=vigilance", "projets/intelligence/reclamation/README.md"],
  ["/formation?projet=avis", "exemples/avis/README.md"],
]);
function produire(nom, contenu) {
  assert.ok(!fichiers.has(nom), nom);
  assert.ok(contenu.trim().length > 0 && !contenu.includes("{{"), nom);
  fichiers.set(nom, contenu);
}
function declarer(route, nom, original = true) {
  assert.ok(!textes.has(route), route);
  if (original)
    assert.equal(site(route), lire(nom), route + " diffère de " + nom);
  textes.set(route, nom);
}

// Conserver les programmes, CSV et contrats à leur emplacement d’origine.
for (const [route, nom] of Object.entries({
  "/exemples/garantie.sialors": "projets/services/echeances/garantie.sialors",
  "/exemples/echeances-avant.sialors": "projets/services/echeances/avant/principal.sialors",
  "/exemples/station-client.txt": "projets/services/relais/client.mjs",
  "/exemples/station-relais.sialors": "projets/services/relais/principal.sialors",
  ...Object.fromEntries(["depot","reservation","transmission"].flatMap(n=>["sialors","csv"].map(ext=>["/exemples/relais-"+n+"."+ext,"projets/controles/"+n+"."+ext]))),
  "/exemples/echeances.sialors": "projets/services/echeances/principal.sialors",
  "/exemples/reclamation-local.sialors":
    "projets/intelligence/reclamation/local.sialors",
  "/exemples/reclamation-second.sialors":
    "projets/intelligence/reclamation/second.sialors",
  "/exemples/reclamation-equilibre.sialors":
    "projets/intelligence/reclamation/equilibre.sialors",
  "/exemples/retours.csv": "exemples/avis/retours.csv",
  "/exemples/controle.sialors": "exemples/avis/controle.sialors",
  "/exemples09/approbation.sialors":
    "projets/services/achats/approbation.sialors",
  "/exemples/support-avant.sialors": "exemples/support/avant.sialors",
  "/exemples/meteo.sialors": "projets/programmes/meteo/principal.sialors",
  "/exemples09/messagerie.sialors":
    "projets/services/messagerie/principal.sialors",
  "/boutique-modele.sialors": "projets/tri/boutique.sialors",
}))
  declarer(route, nom);
for (const service of ["retours", "achats", "envois", "echeances", "relais"])
  declarer(
    "/exemples/" + service + "-openapi.json",
    "docs/mesures/" + service + "-openapi.json",
  );
for (const chemin of ["/grammaire.txt", "/llms/grammaire.txt"])
  declarer(chemin, "docs/grammaire-" + version + ".ebnf");
for (const chemin of Object.keys(info.ressources))
  if (/^\/llms\/flux\/[a-z]+\.sialors$/.test(chemin))
    declarer(chemin, chemin.replace("/llms/", "banc/"));

const programmes = {
  depot: "projets/controles/depot.sialors",
  reservation: "projets/controles/reservation.sialors",
  transmission: "projets/controles/transmission.sialors",
  observatoire: "projets/services/relais/principal.sialors",
  calendrier: "projets/programmes/calendrier/principal.sialors",
  echeancier: "projets/controles/echeancier.sialors",
  periode: "projets/controles/periode.sialors",
  rapprochement: "projets/controles/rapprochement.sialors",
  affranchissement: "projets/programmes/affranchissement/principal.sialors",
  expedition: "projets/programmes/expedition/principal.sialors",
  envois: "projets/services/envois/principal.sialors",
  messagerie: "projets/services/messagerie/principal.sialors",
  retours: "projets/intelligence/retours/principal.sialors",
  validation: "projets/intelligence/validation/principal.sialors",
  suivi: "projets/intelligence/suivi/principal.sialors",
  garantie: "exemples/avis/regle.sialors",
  inclusive: "exemples/avis/inclusive.sialors",
  quais: "banc/v2/quais.sialors",
  tri: "exemples/tri/regle.sialors",
  relais: "exemples/relais/regle.sialors",
};
for (const exemple of info.exemples) {
  const { fichier, sha256 } = exemple;
  assert.match(fichier, /^[a-z]+\.sialors$/);
  const chemin = "/llms/exemples/" + fichier;
  const nom = programmes[fichier.split(".")[0]];
  assert.equal(sha(site(chemin)), sha256);
  // Les petits programmes directement extraits d’un bloc de la référence.
  if (!nom) produire("docs" + chemin, site(chemin));
  declarer(chemin, nom || "docs" + chemin, Boolean(nom));
}

for (const { id, description, options } of fiches) {
  assert.match(id, /^[a-z]+$/);
  const prefixe = "exemples/" + id + "/";
  const source = prefixe + (id === "support" ? "apres" : "regle") + ".sialors";
  const csv = prefixe + (id === "support" ? "tickets" : "lot") + ".csv";
  declarer("/exemples/" + id + ".sialors", source);
  declarer("/exemples/" + id + ".csv", csv);
  const lignes = lire(source).split("\n");
  const [
    secteur,
    titre,
    situation,
    contexte,
    regle,
    exemple,
    limite,
    exercice,
  ] = description;
  assert.equal(description.length, 8);
  assert.equal(options.length, 3);
  assert.ok(
    [id, ...description].every((val) => typeof val === "string" && val.trim()),
  );
  const cas = options.map(({ n, extrait, phrase, faits, decision, raison }) => {
    assert.equal(lignes[n - 1]?.trim(), extrait, id + " · ligne " + n);
    return (
      "### " +
      decision +
      " · ligne " +
      n +
      "\n\n" +
      phrase +
      "\n\n`" +
      faits +
      "`\n\n`" +
      extrait +
      "`\n\n" +
      raison
    );
  });
  const chemin = "docs/llms/cas/" + id + ".txt";
  produire(
    chemin,
    `# ${titre}

${secteur} · SiAlors ${version} · Dossiers fictifs

${situation}

${contexte}

${regle}

${exemple}

[Règle et tests](${lienBrut(source)}) · [Dossiers CSV](${lienBrut(csv)})

## Comment lire la décision

${cas.join("\n\n")}

## Limite et exercice

${limite}

${exercice}

\`\`\`sh
./bin/siac tester ${source}
./bin/siac simuler ${source} ${csv}
\`\`\`
`,
  );
  parcours.set("/formation?exemple=" + id, chemin);
}

for (const nom of ["langage.txt", "llms.txt", "llms-full.txt", "llms.json"])
  declarer("/" + nom, nom, false);
declarer("/llms/langage.txt", "langage.txt", false);
declarer("/formation.txt", "docs/llms/formation.txt", false);
declarer("/llms/panorama.txt", "docs/llms/panorama.txt", false);
const galerie = info.galerie.map(g=>{
  const route=new URL(g.url).pathname;
  assert.match(route,/^\/llms\/panorama\/[a-z]+\.sialors$/);
  const fichier="exemples/panorama/"+g.nom+".sialors";
  assert.equal(route,"/llms/panorama/"+g.nom+".sialors");
  declarer(route,fichier);
  return {...g,url:lienBrut(fichier)};
});
for (const route of [
  "/llms/chapitres.txt",
  "/llms/modeles.txt",
  "/llms/qualification.txt",
  "/llms/calcul-natif.txt",
  ...info.chapitres.map((c) => new URL(c.url).pathname),
  ...info.formation.map((c) => new URL(c.url).pathname),
]) {
  assert.match(
    route,
    /^\/llms\/(?:chapitres|modeles|qualification|calcul-natif|(?:chapitres|cours)\/[0-9]+)\.txt$/,
  );
  declarer(route, "docs" + route, false);
}
const adresse = (route) => {
  const fichier = textes.get(route) || parcours.get(route);
  assert.ok(fichier, "Lien sans équivalent dans le dépôt · " + route);
  return lienBrut(fichier);
};
const liens = (texte) => {
  const resultat = texte.replace(/https:\/\/[^\s)]+/g, (url) =>
    url.startsWith(base + "/") ? adresse(url.slice(base.length)) : url,
  );
  assert.ok(!resultat.includes(base), "Lien du site non résolu");
  return resultat;
};

produire("docs/guide-llm.md", guide);
produire("llms-full.txt", liens(guide));
// Conserver les lignes blanches de séparation au début du fragment suivant.
// Le numéro de ligne pointe sur le titre dans la référence complète.
const chapitre = (route) =>
  liens(site(route))
    .replace("[Cours sans installation]", "[Guide de démarrage]")
    .replace("[l’atelier des programmes]", "[un exemple de programme]");
const reference = chapitre("/langage.txt");
produire("langage.txt", reference);
let relecture = "",
  separation = "";
const chapitres = info.chapitres.map((c) => {
  const route = new URL(c.url).pathname;
  const texte = chapitre(route);
  assert.equal(c.ligne, (relecture + separation).split("\n").length);
  const corps = texte.replace(/\n+$/, "\n");
  const bloc = separation + corps;
  separation = texte.slice(corps.length);
  assert.ok(Buffer.byteLength(bloc) <= 12288, route);
  relecture += bloc;
  produire(textes.get(route), bloc);
  return { ...c, url: adresse(route) };
});
assert.equal(relecture, reference, "Référence incomplète");
const formation = info.formation.map(c=>{
  const route = new URL(c.url).pathname;
  produire(textes.get(route), site(route));
  return {...c,url:adresse(route)};
});
produire(textes.get("/formation.txt"), liens(site("/formation.txt")));
produire(textes.get("/llms/panorama.txt"), liens(site("/llms/panorama.txt")));
for (const chemin of [
  "/llms/chapitres.txt",
  "/llms/modeles.txt",
  "/llms/qualification.txt",
  "/llms/calcul-natif.txt",
])
  produire(
    textes.get(chemin),
    liens(site(chemin)).replace(
      "[Comparaisons du site]",
      "[Protocole des comparaisons]",
    ),
  );
const intro = [
  "## Lire sans ouvrir le site",
  "",
  "Les liens ci-dessous donnent accès aux textes du dépôt, sans authentification ni JavaScript. Les dossiers sont fictifs. Chaque fiche décrit les entrées, la ligne exécutée et sa conséquence.",
  "",
  "- [Démarrage depuis les sources](" + adresse("/") + ")",
  "- [Clients Go, Python et JavaScript](" +
    adresse("/formation?projet=avis") +
    ")",
  "- [Comparatifs reproductibles](" + adresse("/comparer") + ")",
];
const index = liens(site("/llms.txt"))
  .replace(
    "## Accès direct sans HTML",
    intro.join("\n") + "\n\n## Accès direct sans HTML",
  )
  .replace("[Atelier interactif]", "[Exercice des avis depuis les sources]")
  .replace(/^.*\[Référence du moteur des ateliers.*\n/gm, "")
  .replace(/^.*\[Grammaire du moteur des ateliers.*\n/gm, "");
produire("llms.txt", index);
const contenu = (f) => fichiers.get(f) ?? lire(f);
const decrire = ([route, nom]) => {
  const texte = contenu(nom);
  return [
    route,
    {
      url: lienBrut(nom),
      octets: Buffer.byteLength(texte),
      sha256: sha(texte),
    },
  ];
};
for (const [route, f] of Object.entries(info.ressources)) {
  assert.equal(f.url, base + route);
  assert.equal(f.sha256, sha(site(route)), route);
  assert.ok(textes.has(route), route);
}
assert.deepEqual(
  Object.keys(info.ressources).sort(),
  [...textes.keys()].filter(route => route !== "/llms.json").sort(),
  "Le site et le dépôt doivent couvrir tous les mêmes documents.",
);
const ressources = Object.fromEntries(
  [...textes].filter(([r]) => r !== "/llms.json").map(decrire),
);
const pages = Object.fromEntries([...parcours].map(decrire));
const exemples = info.exemples.map((e) => ({
  ...e,
  url: adresse("/llms/exemples/" + e.fichier),
}));
produire(
  "llms.json",
  JSON.stringify(
    {
      ...info,
      source: "GitHub",
      guide: adresse(info.guide),
      exemples,
      chapitres,
      formation,
      galerie,
      ressources,
      parcours: pages,
    },
    null,
    2,
  ) + "\n",
);
const aLire = new Set([
  ...textes.values(),
  ...parcours.values(),
  "docs/guide-llm.md",
  "docs/langage.md",
]);
const adresses = new Set([...aLire].map(lienBrut));
function verifierLiens(texte) {
  for (const lien of texte.matchAll(
    /https:\/\/raw\.githubusercontent\.com\/[^\s)"]+/g,
  ))
    assert.ok(
      adresses.has(lien[0]),
      "Adresse ou édition inconnue · " + lien[0],
    );
}
verifierLiens(lire("README.md"));
for (const [nom, texte] of fichiers) {
  assert.ok(aLire.has(nom), nom);
  verifierLiens(texte);
  if (process.argv[2] === "--ecrire") {
    const destination = join(racine, nom);
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, texte);
  }
  assert.equal(
    sha(lire(nom)),
    sha(texte),
    "À régénérer avec npm run guide · " + nom,
  );
}
const generes = readdirSync(join(racine, "docs/llms"), {
  recursive: true,
  withFileTypes: true,
});
for (const f of generes)
  if (f.isFile()) {
    const nom = join(f.parentPath, f.name)
      .slice(racine.length)
      .replaceAll("\\", "/");
    assert.ok(
      fichiers.has(nom),
      "Vérifier le document devenu obsolète · " + nom,
    );
  }
console.log(
  version,
  "·",
  textes.size,
  "ressources texte,",
  parcours.size,
  "parcours,",
  chapitres.length,
  "chapitres et",
  fiches.length,
  "fiches vérifiés.",
);

if (process.argv[2] === "--public") {
  const restant = [...aLire]
    .flatMap((fichier) =>
      [brut + fichier, lienBrut(fichier)].map((url) => ({ fichier, url })),
    )
    .values();
  async function verifier() {
    for (const { fichier, url } of restant)
      for (const method of ["GET", "HEAD"]) {
        const res = await fetch(url, {
          method,
          credentials: "omit",
          redirect: "error",
          signal: AbortSignal.timeout(20000),
        });
        const nom = method + " " + url.slice(brut.length);
        assert.equal(res.status, 200, nom);
        assert.doesNotMatch(
          res.headers.get("content-type") || "",
          /text\/html/i,
          nom,
        );
        const data = Buffer.from(await res.arrayBuffer());
        assert.ok(
          data.equals(Buffer.from(method === "GET" ? lire(fichier) : "")),
          nom + " · contenu différent",
        );
      }
  }
  await Promise.all(Array.from({ length: 4 }, () => verifier()));
  console.log(
    aLire.size,
    "fichiers GitHub lus en GET et HEAD sans compte, avec et sans version.",
  );
}
