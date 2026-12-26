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
import { vocabulaire as catalogue } from "../vocabulaire.mjs";
import { proposerCode } from "../src/suggestions.mjs";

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
  cas.find((x) => ("/" + x.nom).endsWith("/" + n + "/principal.sialors"));
const offres = projet("offres");
const tarifs = projet("affranchissement");
const prix = '[{"Tarif":{"port.Centimes":290}},{"AVerifier":null}]';
const executer = [
  {
    ...projet("calendrier"),
    attendu:
      '2028-02-29\n7200\n{"code":"R12","achat":"2028-01-30","attente":"7200 s","montant":100.000001}',
  },
  {
    ...projet("intelligence/retours"),
    attendu:
      "Dernier relevé · 200\nMédiane · 100\nPrévision · 100\npointe ou rupture à vérifier\nVérifier le comptage avant de modifier le planning.",
  },
  {
    ...projet("intelligence/validation"),
    attendu:
      "désaccord entre les avis\navis périmé ou daté dans le futur\nrefus de la règle\nDemander une validation distincte",
  },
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
    programme: projet("services/retours").programme.replace(
      "garantie.decider(faits)",
      "garantie.consigner(faits, x.code)",
    ),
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
// Composer les essais à partir des suggestions réellement proposées. Ces
// modèles doivent rester utilisables sur les deux lecteurs et dans le navigateur.
function bloc(nom, avant = "") {
  const r = proposerCode({
    source: avant,
    position: avant.length,
    catalogue,
    manuel: true,
  });
  const choix = r.liste.find((o) => o.nom === nom);
  assert.ok(choix, "Proposition absente · " + nom);
  return choix.texte;
}
const corps = "programme essai\n  ";
const bouts = ["si", "si sinon", "pour chaque"]
  .map((k) => bloc(k, corps))
  .join("\n  ");
const regle = bloc("règle").split("\n");
regle.splice(
  2,
  0,
  "  " + bloc("exiger", regle.slice(0, 2).join("\n") + "\n  "),
);
const extraits = [
  { programme: bloc("programme"), modules: {}, attendu: "Bonjour" },
  { programme: bloc("calendrier"), modules: {}, attendu: "2028-02-29" },
  { programme: corps + bouts + "\nfin", modules: {}, attendu: "1\n1\n1\n2\n3" },
  {
    programme: [
      "type",
      "variante",
      "structure",
      "fonction",
      "test",
      "programme",
    ]
      .map((n) => bloc(n))
      .join("\n")
      .replace('afficher "Bonjour"', "afficher doubler(Point(3).x)"),
    modules: {},
    attendu: "6",
  },
  {
    programme:
      "utiliser geometrie\nprogramme grille\n  afficher geometrie.aire(2, 3)\nfin",
    modules: { geometrie: bloc("module") },
    attendu: "6",
  },
  {
    programme:
      "utiliser controle\nstructure Faits\n  champ minutes : entier\nfin\nprogramme limites\n  afficher controle.decider(Faits(60)).ligne\nfin",
    modules: { controle: regle.join("\n") },
    attendu: "5",
  },
];
extraits.push(
  { programme: bloc("prévision"), modules: {}, attendu: "27" },
  { programme: bloc("parallèle"), modules: {}, attendu: "30" },
);
const servicesProposes = [bloc("service")];
for (const [nom, cle] of [
  ["Retour", "code"],
  ["Sonde", "identifiant"],
  ["Station", "code"],
]) {
  const debut = `structure ${nom}\n  champ valeur : entier\n  champ ${cle} : texte\nfin\n`;
  const table = bloc("table", debut);
  assert.ok(
    table.includes(" de " + nom + " privée") && table.includes("clé " + cle),
  );
  const actions = debut + table + "\n";
  servicesProposes.push(
    actions +
      bloc("action", actions) +
      '\nservice demandes\n  écouter http "127.0.0.1:9091"\n  base sqlite "essai.db"\nfin',
  );
}

function completer(debut, mot) {
  const s = proposerCode({
    source: debut,
    position: debut.length,
    catalogue,
    manuel: true,
  });
  const choix = s.liste.find((x) => x.nom === mot);
  assert.ok(choix, "Aide absente · " + mot);
  return debut.slice(0, s.debut) + choix.texte;
}
// Les permissions de ces programmes sont seulement vérifiées.
const declarations = [];
const apis = [
  ["tcp://127.0.0.1:9082", "envoyer"],
  ["tcp://127.0.0.1:9082", "lot"],
  [
    "udp://127.0.0.1:9083",
    "octets",
    '  soit donnees = textes.encoder("bonjour")\n',
  ],
  ["http://127.0.0.1:9080/signal", "obtenir"],
  ["http://127.0.0.1:9080/nom?ville={valeur}", "interroger"],
  ["http://127.0.0.1:9080/messages", "poster"],
  ["tcp://127.0.0.1:9082", "publier"],
  ["dns://exemple.org", "resoudre"],
];
for (const [cible, operation, etape] of apis) {
  const lignes = `utiliser réseau\n${etape ? "utiliser textes\n" : ""}programme reseau\n  requiert connexion "${cible}"\n${etape || ""}  soit resultat = réseau.`;
  declarations.push(completer(lignes, operation) + "\nfin");
}
declarations.push(
  completer(
    'utiliser fichiers\nprogramme sismographe\n  requiert lecture "notes.txt"\n  soit mesures = fichiers.',
    "lignes",
  ) + "\nfin",
);
servicesProposes.push(
  completer(
    "fonction renvoi(m : texte) : texte = m\nservice onde\n  ecouter t",
    "écouter tcp",
  ) + "\nfin",
);
const d = `utiliser json
structure Mesure
  champ degres : entier
fin
programme station
  soit bulletin = "{\\"degres\\":6}"
  soit lu = json.d`;
const suivant =
  completer(d, "decoder") + "\n  vérifier valide(lu)\n  afficher valeur(lu).d";
extraits.push({
  programme: completer(suivant, "degres") + "\nfin",
  modules: {},
  attendu: "6",
});
const calcul = `utiliser taches
fonction carre(n : entier) : entier = n * n
programme robot
  soit mesures = [3, 4]
  soit aires = taches.a`;
extraits.push({
  programme:
    completer(completer(calcul, "appliquer") + "\n  afficher so", "somme") +
    "\nfin",
  modules: {},
  attendu: "25",
});
executer.push(...extraits);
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
      if (c.colonne) assert.equal(r.colonne, c.colonne);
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
  for (const [i, servicePropose] of [
    ...servicesProposes,
    ...declarations,
  ].entries()) {
    const service = join(tmp, "demandes" + i + ".sialors");
    writeFileSync(service, servicePropose);
    for (const outil of outils)
      execFileSync(outil, ["verifier", service], { timeout: 8000 });
    cas.push({
      nom: "service proposé " + i,
      programme: servicePropose,
      modules: {},
      verifier: true,
    });
  }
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
    "projets et",
    servicesProposes.length,
    "services et",
    declarations.length,
    "programmes à permissions proposés,",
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
