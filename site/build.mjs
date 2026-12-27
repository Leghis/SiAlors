import { ressources, adresse } from "./contenu/ressources.mjs";
import { comparaison } from "./contenu/comparer.mjs";
import { lexique } from "./vocabulaire.mjs";
import { calculerPanorama } from "./verifier-panorama.mjs";
import { documenter } from "./llms.mjs";
import { decision, compilateur } from "./contenu/ateliers.mjs";
import { agents } from "./contenu/agents.mjs";
import { achats } from "./contenu/pratique.mjs";
import { sources09, services09 } from "./contenu/services.mjs";
import {
  programmes,
  exercices,
  bonjour,
  libre,
} from "./contenu/programmes.mjs";
import { pageRelais, sourcesRelais } from "./contenu/relais.mjs";
import { pageEcheances, sourcesEcheances } from "./contenu/echeances.mjs";
import { pageVigilance, sourcesVigilance } from "./contenu/vigilance.mjs";
import { pageAvis, situationsAvis } from "./contenu/avis.mjs";
import { atelierTypes, coursTypes } from "./contenu/types.mjs";
import { retour, essai, garantie, serviceRetours } from "./contenu/retours.mjs";
import {
  version,
  versionMesures,
  edition,
  historique,
} from "./contenu/edition.mjs";
import { pourquoi, ia, versions } from "./contenu/parcours.mjs";
import { formation } from "./contenu/formation.mjs";
import { aides } from "./src/pedagogie.mjs";
import { lecons, programme } from "./src/lecons.mjs";
import { campagne, comparables } from "./contenu/mesures.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  readFileSync,
  writeFileSync,
  cpSync,
  mkdirSync,
  rmSync,
  existsSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { cas, source } from "./src/cas.mjs";
import { cadre, base } from "./contenu/cadre.mjs";
import { priorite } from "./contenu/priorite.mjs";
import { accueil } from "./contenu/accueil.mjs";
import { catalogue, fiches, tous } from "./contenu/bibliotheque.mjs";
import { descriptions } from "./contenu/projets.mjs";
import {
  securite,
  automatisation,
  performances,
  technique,
} from "./contenu/tech.mjs";
import { installer } from "./contenu/debuter.mjs";
import { guideBody } from "./contenu/guide.mjs";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = (path) => readFileSync(path, "utf8");
const save = (path, content) => writeFileSync("dist/" + path, content);
if (!existsSync("compilation/sialors.wasm") || !existsSync("../bin/sialors"))
  throw Error("Construisez le moteur local et WebAssembly avec make all.");
rmSync("dist", { recursive: true, force: true });
cpSync("public", "dist", {
  recursive: true,
  filter: (s) => !/(verre[567]|ruban)\.png$/.test(s),
});
await import("./visuels.mjs");
mkdirSync("dist/ressources", { recursive: true });
save("lexique.mjs", "export "+lexique);
mkdirSync("dist/exemples", { recursive: true });
const paths = [];
const contenus = ressources(save);
function page(n, t, body, desc) {
  if (!["index", "formation", "comparer", "404"].includes(n)) {
    contenus.preparer(n, body, t);
    return;
  }
  save(n + ".html", cadre(n, t, body, desc));
  if (n !== "404") paths.push(base + "/" + (n === "index" ? "" : n));
}
const run = (...args) =>
  JSON.parse(
    execFileSync("../bin/sialors", ["--json", ...args], { encoding: "utf8" }),
  );
const controleIllustration = run(
  "evaluer",
  "../exemples/qualite/regle.sialors",
  "controlees=15",
  "defauts=1",
);
if (controleIllustration.proposition !== "Inspection")
  throw Error("Illustration de la roue à réviser");
// Les deux exemples partent du même fichier, sur les trois mêmes groupes.
// Le changement de politique modifie une condition et une attente de test.
const salleInitiale = "../exemples/reservation/regle.sialors";
const salleMarge = read(salleInitiale)
  .replace("si invités > $capacité", "si invités >= $capacité")
  .replace("  alors conserver", '  alors proposer "Chercher une autre salle"');
const groupes = [11, 12, 13];
const demandesSalle =
  "id,invités,capacité\n" +
  groupes.map((n) => "G" + n + "," + n + ",12\n").join("");
save("exemples/reservation-marge.sialors", salleMarge);
save("ressources/reservation-groupes.csv", demandesSalle);
const regleMarge = "dist/exemples/reservation-marge.sialors";
const lotSalle = "dist/ressources/reservation-groupes.csv";
const avisSalle = groupes.map((n) => ({
  n,
  ...run("evaluer", salleInitiale, "invités=" + n, "capacité=12"),
  marge: run("evaluer", regleMarge, "invités=" + n, "capacité=12"),
}));
const ecarts = run("comparer", salleInitiale, regleMarge, lotSalle);
const testsSalle = run("tester", regleMarge);
if (
  testsSalle.length !== 3 ||
  testsSalle.some((t) => !t.ok) ||
  ecarts.changements !== 1 ||
  ecarts.details[0].id !== "G12"
)
  throw Error("Revoir les réservations comparées");
for (const [i, fichier] of [salleInitiale, regleMarge].entries()) {
  const bilan = run("simuler", fichier, lotSalle);
  if (bilan.total !== 3 || bilan.tronque)
    throw Error("Lot de réservation incomplet");
  for (const [j, cas] of avisSalle.entries()) {
    const decision = i ? cas.marge : cas,
      obt = bilan.details[j];
    if (
      obt.id !== "G" + cas.n ||
      obt.apres.ligne !== decision.ligne ||
      obt.apres.action !== decision.action ||
      (cas.n + i > 12
        ? decision.ligne !== 5 ||
          decision.proposition !== "Chercher une autre salle"
        : decision.ligne !== 6 || decision.action !== "conserver")
    )
      throw Error("Décision de réservation incohérente");
  }
}
page(
  "decision",
  "Prévoir un achat · SiAlors",
  decision,
  "Faites varier le stock, le délai et la réserve. Comparez les offres et découvrez quand demander deux accords.",
);
page(
  "compilateur",
  "Compiler en SiAlors · SiAlors",
  compilateur,
  "Traduisez vos premières lignes avec un compilateur lui-même écrit en SiAlors. Essayez une erreur et vérifiez un droit.",
);
save("compilateur.sialors", read("../compilateur/independant.sialors"));
page(
  "services",
  "Services et applications · SiAlors",
  services09,
  "Deux clients réservent le dernier article. Suivez la commande, la base de données et la file d’expédition dans un même programme.",
);
mkdirSync("dist/exemples09", { recursive: true });
for (const [nom, src] of Object.entries(sources09))
  save("exemples09/" + nom + ".sialors", src);
for (const f of [
  "autonomie.json",
  "phases.json",
  "base-rc1.json",
  "base-rc2.json",
  "phases-rc2.json",
  "base-rc3.json",
  "phases-rc3.json",
  "latences.json",
  "sources.json",
  "rejeux.json",
  "base-rc4.json",
  "phases-rc4.json",
  "base-rc5.json",
  "phases-rc5.json",
  "base-rc6.json",
  "phases-rc6.json",
  "base-rc7.json",
  "phases-rc7.json",
  "deux.json",
  "rafales.json",
  "continu.json",
  "editions.json",
  "livraison.json",
  "courtes.json",
  "ecritures.json",
  "alternance.json",
  "flux.json",
  "mediane160.json",
  "repetitions.json",
  "terrain-test.json",
  "terrain-dev.json",
  "cycles.json",
  "intentions-test.json",
  "endurance.json",
  "intelligence.json",
  "services.json",
  "services-avant.json",
  "repos.json",
])
  save(f, read("../docs/mesures/" + f));
page(
  "types",
  "Comprendre les types · SiAlors",
  atelierTypes + '<script type="module" src="/types.mjs"></script>',
  "Six exercices pour regrouper des colis, calculer un tarif et transmettre le prix en JSON.",
);
save(
  "sources-types.mjs",
  "export const coursTypes=" + JSON.stringify(coursTypes) + ";",
);
save("exemples/expedition.sialors", coursTypes[3].source);
save("exemples/envois.sialors", read("../projets/services/envois/principal.sialors"));
for (const nom of ["envois","retours","achats","echeances","relais"])
  save("exemples/"+nom+"-openapi.json", read("../docs/mesures/"+nom+"-openapi.json"));
save("exemples/offres.json", read("../docs/mesures/offres.json"));
save(
  "exemples/affranchissement.sialors",
  read("../projets/programmes/affranchissement/principal.sialors"),
);
for (const id of ["tarifs", "plafond"])
  save("exemples/" + id + ".sialors", read("../banc/flux/" + id + ".sialors"));
page(
  "relais",
  "Un relevé, deux hôtes · Services partagés · SiAlors",
  pageRelais + '<p class="wrap r2-note"><a class="textlink" href="/performances#relais">Comparer les essais sur deux hôtes</a> · <a class="textlink" href="/technique#service-partage">Configurer le service</a> · <a class="textlink" href="/exemples/relais-openapi.json">Contrat OpenAPI</a> · <a class="textlink" href="/exemples/station-client.txt" download="client.mjs">Télécharger le client Node.js</a></p><script type="module" src="/relais.mjs"></script>',
  "Interrompez l’envoi d’un bulletin météo et retrouvez le même reçu. Exécutez les règles de dépôt, de réservation et de livraison.",
);
save("sources-relais.mjs","export const sourcesRelais="+JSON.stringify(sourcesRelais)+";");
save("exemples/station-relais.sialors",sourcesRelais.service+"\n");
save("exemples/station-client.txt",read("../projets/services/relais/client.mjs"));
for(const nom of Object.keys(sourcesRelais.csv)) {
  save("exemples/relais-"+nom+".sialors",sourcesRelais[nom]+"\n");
  save("exemples/relais-"+nom+".csv",sourcesRelais.csv[nom]+"\n");
}
page(
  "echeances",
  "Après la coupure · Données et migrations · SiAlors",
  pageEcheances + '<p class="wrap r2-note"><a class="textlink" href="/performances#donnees">Consulter les essais SQLite et PostgreSQL</a></p><script type="module" src="/echeances.mjs"></script>',
  "Choisissez quand interrompre une migration, retrouvez les écritures tardives et exécutez des filtres par date et montant dans le moteur local.",
);
save("sources-echeances.mjs", "export const sourcesEcheances=" + JSON.stringify(sourcesEcheances) + ";");
save("exemples/calendrier.sialors",sourcesEcheances.calendrier);
save("exemples/selection.sialors",sourcesEcheances.selection);
save("exemples/periode.sialors",read("../projets/controles/periode.sialors"));
save("exemples/echeances.sialors",read("../projets/services/echeances/principal.sialors"));
save("exemples/echeances-avant.sialors",read("../projets/services/echeances/avant/principal.sialors"));
page(
  "vigilance",
  "Prévoir les retours et superviser un agent · SiAlors",
  pageVigilance + '<p class="wrap r2-note"><a class="textlink" href="/performances#vigilance">Voir les erreurs et les relectures mesurées</a> · <a class="textlink" href="/echeances">Suite · Ajouter une échéance</a></p><script type="module" src="/vigilance.mjs"></script>',
  "Les retours ont doublé. Testez la réaction du moteur à une pointe isolée, puis vérifiez les droits d’un agent sur une réclamation.",
);
save("sources-vigilance.mjs", "export const sourcesVigilance=" + JSON.stringify(sourcesVigilance) + ";");
for (const nom of ["local", "second", "equilibre"])
  save("exemples/reclamation-"+nom+".sialors", sourcesVigilance[nom]);
page(
  "avis",
  "Expliquer un changement de règle · SiAlors",
  pageAvis + '<p class="wrap r2-note"><a class="textlink" href="/vigilance">Suite · Prévoir les retours et contrôler deux avis</a></p><script type="module" src="/avis.mjs"></script>',
  "Relisez un reçu, recalculez la décision puis simulez une autre règle sur des dossiers fictifs.",
);
save("sources-avis.mjs", "export const situationsAvis=" + JSON.stringify(situationsAvis) + ";");
for(const fichier of ["inclusive.sialors","controle.sialors"])
  save("exemples/"+fichier,read("../exemples/avis/"+fichier));
page(
  "retours",
  "Une règle dans un programme · SiAlors",
  retour + '<p class="wrap r2-note"><a class="textlink" href="/avis">Suite · Relire le reçu et simuler une autre règle</a></p><script type="module" src="/retours.mjs"></script>',
  "Apprenez à relier une règle de retour et un programme en modifiant deux fichiers exécutables.",
);
save(
  "sources-retours.mjs",
  "export const essai=" +
    JSON.stringify(essai) +
    ",garantie=" +
    JSON.stringify(garantie) +
    ";",
);
save("exemples/retours.sialors", serviceRetours);
save("exemples/garantie.sialors", garantie);
save("exemples09/approbation.sialors", read("../projets/services/achats/approbation.sialors"));
save("exemples/essai.sialors", essai);
save(
  "exemples/suivi.sialors",
  read("../projets/intelligence/suivi/principal.sialors"),
);
save("exemples/quais-direct.sialors", read("../banc/v2/quais-direct.sialors"));
save("exemples/quais.sialors", read("../banc/v2/quais.sialors"));
for (const n of [
  "quais",
  "decisions-distribution", "applications", "conduite", "calculs", "paquets", "postes",
  "relais", "decisions-relais", "donnees", "requetes", "restauration", "reprise-linux",
  "vigilance",
  "classement",
  "vigilance-temps",
  "avis",
  "variations",
  "destinations",
  "editeurs",
  "duel",
  "deux",
  "flux",
  "mediane160",
  "seconde",
  "comparatif",
  "latences",
  "rafales",
  "continu",
  "previsions",
])
  save(n + "-v2.json", read("../docs/mesures/" + n + "-v2.json"));
for (const n of ["destinations", "editeurs", "avis", "continu", "rafales", "latences", "classement", "vigilance-temps", "donnees", "requetes", "restauration", "reprise-linux", "relais", "decisions-relais", "decisions-distribution", "applications"])
  save(n + "-confirmation-v2.json", read("../docs/mesures/dev.9-confirmation/" + n + "-v2.json"));
for (const [chemin, nom] of [["", ""], ["dev.9-confirmation/", "-confirmation"], ["dev.9-controle/", "-controle"]])
  save("relais-fixe" + nom + "-v2.json", read("../docs/mesures/dev.9-fixe/"+chemin+"relais-v2.json"));
for (const mode of ["fixe", "alternance"])
  save("relais-siac-" + mode + "-v2.json", read("../docs/mesures/dev.9-repetition/"+mode+"/relais-v2.json"));
for (const n of ["continu", "rafales", "reprises", "relais"])
  save(n + "-controle-v2.json", read("../docs/mesures/dev.9-controle/" + n + "-v2.json"));
page(
  "comparer",
  "Comparer les langages · SiAlors",
  comparaison,
  "Comparez la même règle en SiAlors et dans d’autres langages. Lisez les exemples, leurs usages et les temps mesurés.",
);
page(
  "installer",
  "Installer SiAlors · Premier démarrage",
  installer,
  "Vérifiez la disponibilité de SiAlors sur votre ordinateur et lancez un premier programme.",
);
page(
  "programmes",
  "Écrire un programme · SiAlors",
  programmes,
  "Essayez une boucle, une fonction et un test, puis construisez un programme autonome en français.",
);
save(
  "cours08.mjs",
  "export const exercices=" +
    JSON.stringify(exercices) +
    ",bonjour=" +
    JSON.stringify(bonjour) +
    ",libre=" +
    JSON.stringify(libre) +
    ";",
);
save("exemples/bonjour.sialors", bonjour.source + "\n");
save(
  "exemples/meteo.sialors",
  read("../projets/programmes/meteo/principal.sialors"),
);
save("programmes.json", read("../docs/mesures/programmes.json"));
page(
  "priorite",
  "Qui passe en priorité ? · Exercice guidé SiAlors",
  priorite,
  "Suivez le passage d’une règle en français à six décisions, dossier par dossier.",
);
save("panorama.mjs","export const fiches = "+JSON.stringify(calculerPanorama().map(({autre,...fiche})=>fiche))+";\n");
page(
  "index",
  "SiAlors · Langage de programmation en français",
  accueil(),
  "Programmez en français avec SiAlors. Essayez des algorithmes, traitez des données, explorez les services réseau et les modèles d’IA locale dans un éditeur interactif.",
);
page(
  "pourquoi",
  "Pourquoi choisir SiAlors ?",
  pourquoi,
  "Découvrez l’histoire du projet, son fonctionnement, ses usages et ses limites.",
);
page(
  "agents",
  "Agents IA et workflows · SiAlors",
  agents,
  "Suivez une réclamation de la lecture du message jusqu’à la validation humaine. Modifiez le dossier, révoquez un accord et testez une reprise.",
);
page(
  "ia",
  "Intelligence artificielle · SiAlors",
  ia,
  "Classez un message localement, réglez le seuil de relecture et comprenez les erreurs du modèle.",
);
page(
  "projet-achats",
  "Projet guidé · SiAlors",
  achats,
  "Créez un projet en deux fichiers et vérifiez une commande sur huit situations fictives.",
);
page(
  "formation",
  "Formation SiAlors · De zéro à la pratique",
  formation,
  "Du premier programme aux services réseau. Écrivez du code en français, exécutez les exercices et apprenez à lire les diagnostics.",
);
page(
  "changelog",
  "Journal des versions · SiAlors",
  versions,
  "Les nouveautés de chaque version du langage, expliquées avec des exemples exécutables.",
);
page(
  "guide",
  "Guide du langage · SiAlors",
  guideBody,
  "Lisez chaque mot d’une ligne, puis passez aux programmes, aux services et aux prévisions. Découvrez les types, les conditions, les exemples et les fichiers CSV.",
);
page(
  "atelier",
  "Atelier · SiAlors",
  read("src/atelier.html").replace("{{edition}}", edition),
  "Exécutez des règles SiAlors en français, modifiez les tests et comparez les décisions dans votre navigateur.",
);
page(
  "cas-usage",
  "Cas d’usage en entreprise · SiAlors",
  catalogue,
  "Explorez les règles à essayer en entreprise, du support client à la relecture des agents IA.",
);
page(
  "automatisation",
  "Automatisation · SiAlors",
  automatisation,
  "Automatisez un tri depuis un fichier CSV, un flux JSON Lines ou une API locale. Retrouvez une décision et relancez une livraison.",
);
page(
  "performances",
  "Mesures de performance · SiAlors",
  performances,
  "Temps mesurés pour comparer 10 000 dossiers, protocole du test et essai local dans votre navigateur.",
);
page(
  "technique",
  "Référence technique · SiAlors",
  technique,
  "Du fichier de règles au résultat JSON, comment intégrer le moteur, ses types, ses tests et ses limites.",
);
page(
  "404",
  "Page introuvable · SiAlors",
  `<section class="large introuvable"><h1>Page introuvable</h1><p>Retrouvez une leçon, un exemple ou un outil avec la recherche.</p><button class="bouton" data-index="tout">Rechercher</button> <a class="discret" href="/">Accueil</a></section>`,
  "Cette page est introuvable.",
);
cpSync("compilation", "dist/moteur", {
  recursive: true,
  filter: (f) => !f.endsWith(".wasm"),
});
save(
  "moteur/langage.bin",
  gzipSync(readFileSync("compilation/sialors.wasm"), { level: 9 }),
);
const avant = read("../exemples/support/avant.sialors");
const lots = {};
if (run("version").version !== JSON.parse(read("package.json")).version)
  throw Error("Versions du site et du moteur différentes");
const message = [
  "evaluer",
  "../projets/controles/diffusion.sialors",
  "message.externe=vrai",
  "message.fichiers=1",
];
const refus = run(...message),
  permission = run("--autoriser", "diffusion_externe", ...message);
if (
  refus.action !== "vérifier" ||
  permission.proposition !== "Relecture externe"
)
  throw Error("Contrôle de la capacité incohérent");
page(
  "securite",
  "Sécurité et données · SiAlors",
  securite(permission.proposition),
  "Ce que le moteur peut faire. Traitement dans le navigateur, entrées typées, limites du langage et contrôles à prévoir.",
);
if (
  !read("../docs/langage.md").startsWith(
    "# Référence SiAlors " + edition + "\n",
  )
)
  throw Error("Actualiser la référence du langage.");
if (
  campagne.versions.SiAlors !== "SiAlors " + versionMesures ||
  historique[0].id !== version
)
  throw Error("Régénérer le comparatif et le journal");
const precedent = JSON.parse(read("../docs/mesures/comparatif-0.9.0.json"));
if (
  comparables.length < precedent.cas.length ||
  JSON.parse(read("../docs/mesures/programmes.json")).cas.length < 4 ||
  precedent.cas.some(
    (old) =>
      !comparables.some(
        (c) => c.id === old.id && c.changements === old.changements,
      ),
  )
)
  throw Error(
    "Les comparatifs historiques doivent rester reproductibles et de nouveaux cas sont attendus.",
  );
if (new Set(comparables.map((c) => c.id)).size !== comparables.length)
  throw Error("Comparatif en double");
for (const c of comparables) {
  if (c.avisVerifies !== 2 * c.dossiers || c.dossiers !== 10000)
    throw Error("Audit incomplet " + c.id);
  for (const nom of ["Go", "JavaScript", "Python", "SiAlors"]) {
    const t = [...c.mesures[nom]].sort((a, b) => a - b);
    if (
      t.length !== 100 ||
      !t.every((v) => Number.isFinite(v) && v > 0) ||
      (t[49] + t[50]) / 2 !== c.medianes[nom]
    )
      throw Error("Série incohérente " + c.id);
  }
}
for (const c of tous.filter((c) => c.edition))
  if (!comparables.some((b) => b.id === c.id))
    throw Error("Cas absent du banc " + c.id);
if (aides.length !== lecons.length)
  throw Error("Chaque exercice doit avoir une explication.");
const temporaire = mkdtempSync(join(tmpdir(), "sialors-cours-"));
try {
  for (const [index, l] of lecons.entries()) {
    const path = join(temporaire, "lecon-" + index + ".sialors");
    writeFileSync(path, programme(l, l.solution));
    const tests = run("tester", path);
    if (tests.length !== 2 || tests.some((t) => !t.ok))
      throw Error("Leçon incorrecte " + l.titre);
  }
} finally {
  rmSync(temporaire, { recursive: true, force: true });
}
for (const c of tous) {
  const id = c.id;
  const f = "exemples/" + id;
  const csv =
    c.csv ||
    read(
      "../exemples/" +
        id +
        "/" +
        (id === "support" ? "tickets.csv" : "lot.csv"),
    );
  lots[id] = csv;
  save(f + ".sialors", source(c));
  save(f + ".csv", csv);
  const tests = run("tester", "dist/" + f + ".sialors");
  if (tests.length !== 3 || tests.some((t) => !t.ok)) throw Error(id);
  tests.forEach((test, i) => {
    // Éviter toute divergence entre la ligne expliquée et la condition exécutée.
    const debut = source(c)
      .split("\n")
      .findIndex((l) => l.startsWith("règle ") || l.startsWith("workflow "));
    if (
      test.obtenu.ligne !==
      (c.premiereBranche ?? debut + 2 + c.schema.length) + c.resultats[i][2]
    )
      throw Error(id + " · condition affichée incorrecte");
  });
  run("simuler", "dist/" + f + ".sialors", "dist/" + f + ".csv");
}
// Ce catalogue est partagé entre tous les cas, quelle que soit l’URL d’entrée.
save("fiches.mjs", "export const fiches=" + JSON.stringify(fiches) + ";");
save("exemples/support-avant.sialors", avant);
// Le site affiche les résultats calculés par le véritable moteur lors de la construction.
const seuils = {},
  variantes = {};
for (const h of [1, 2, 3, 4]) {
  const c = structuredClone(cas[0]);
  c.lignes[2] = c.lignes[2].replace("2 h", h + " h");
  c.resultats.forEach((a, i) => (a[2] = parseInt(c.choix[i]) >= h ? 2 : 3));
  variantes[h] = source(c);
  const f = "dist/exemples/delai-" + h + ".sialors";
  writeFileSync(f, variantes[h]);
  run("tester", f);
  const out = run("simuler", f, "dist/exemples/support.csv");
  const change = run(
    "comparer",
    "dist/exemples/support-avant.sialors",
    f,
    "dist/exemples/support.csv",
  );
  seuils[h] = {
    changements: change.changements,
    lignes: out.details.map((row) => ({
      id: row.id,
      ligne: row.apres.ligne,
      etat:
        row.apres.proposition ||
        (row.apres.action === "vérifier" ? "À vérifier" : "Standard"),
    })),
  };
}
save("seuils.mjs", "export const seuils=" + JSON.stringify(seuils) + ";");
save(
  "programmes.mjs",
  'export {source} from "./cas.mjs";export const tous=' +
    JSON.stringify(tous) +
    ",variantes=" +
    JSON.stringify(variantes) +
    ",salleMarge=" +
    JSON.stringify(salleMarge) +
    ",demandesSalle=" +
    JSON.stringify(demandesSalle) +
    ";",
);
save(
  "lots.mjs",
  "export const lots=" +
    JSON.stringify(lots) +
    ",avant=" +
    JSON.stringify(avant) +
    ";",
);
mkdirSync("dist/projet", { recursive: true });
for (const nom of [
  "atelier.sialors",
  "devis.sialors",
  "suivi.sialors",
  "lot.csv",
]) {
  save("projet/" + nom, read("../projets/reparation/" + nom));
}
for (const nom of ["tarif.sialors", "commande.sialors"])
  save("projet/" + nom, read("../projets/achats/" + nom));
save("evaluation-ia.json", read("../docs/mesures/ia.json"));
save("messages.jsonl", read("../projets/controles/messages.jsonl"));
for (const fichier of [
  "duel.json",
  "massive.json",
  "assistance.json",
  "memoire-duel.txt",
])
  save(fichier, read("../docs/mesures/" + fichier));
save("assistance.sialors", read("../projets/assistance/tri.sialors"));
save("boutique.json", read("../docs/mesures/boutique.json"));
save("boutique-modele.sialors", read("../projets/tri/boutique.sialors"));
save("mesures-metier.txt", read("../docs/mesures/metier.txt"));
save("mesures-agents.txt", read("../docs/mesures/agents.txt"));
save(
  "langage.txt",
  read("../docs/langage.md").replace(
    "(grammaire-" + version + ".ebnf)",
    "(grammaire.txt)",
  ),
);
save("grammaire.txt", read("../docs/grammaire-" + version + ".ebnf"));
save(
  "mesures.txt",
  "SiAlors " +
    version +
    "\n" +
    read("../docs/mesures/moteur.txt") +
    "\nRéférence 0.9.0 relancée sur le même Mac\n" +
    read("../docs/mesures/reference-0.9.0.txt"),
);
save("comparatif.json", read("../docs/mesures/comparatif.json"));
save("comparatif.txt", read("../docs/mesures/comparatif.txt"));
save(
  "sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths.map((p) => "<url><loc>" + p + "</loc></url>").join("") +
    "</urlset>",
);
save(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + base + "/sitemap.xml\n",
);
for (const f of [
  "exemples.mjs",
  "edition.css",
  "annexes.mjs",
  "accueil.mjs",
  "conduite.mjs",
  "dessins.mjs",
  "galerie.mjs",
  "cours.mjs",
  "langages.mjs",
  "comparer.mjs",
  "outil.css",
  "pratique.css",
  "agents.css",
  "services.mjs",
  "premiers.mjs",
  "bases.mjs",
  "pratiquer.mjs",
  "lecture-cours.mjs",
  "lecture.mjs",
  "lecture.css",
  "choix.mjs",
  "ateliers.mjs",
  "coloration.mjs",
  "edition-code.mjs",
  "suggestions.mjs",
  "completion.mjs",
  "types.mjs",
  "retours.mjs",
  "avis.mjs",
  "vigilance.mjs",
  "echeances.mjs",
  "relais.mjs",
  "editeur.mjs",
  "agents.mjs",
  "prudence.mjs",
  "defis.mjs",
  "pratique.mjs",
  "atelier.mjs",
  "calcul.mjs",
  "theme.js",
  "navigation.mjs",
  "recherche.mjs",
  "accord.mjs",
  "pedagogie.mjs",
  "decouverte.css",
  "formation.mjs",
  "lecons.mjs",
  "cas.mjs",
  "interface.mjs",
  "mesurer.mjs",
])
  cpSync("src/" + f, "dist/" + f);
contenus.terminer();
documenter(
  "dist",
  version,
  `# SiAlors ${version}

## Exemples exécutables
${tous.map((c) => `- [${descriptions[c.id][1]}](${base}/exemples/${c.id}.sialors) · [CSV](${base}/exemples/${c.id}.csv) · [Explication](${base}${adresse("/cas/" + c.id)})`).join("\n")}
`,
);
for (const nom of ["site", "style"])
  execFileSync(
    "./node_modules/.bin/tailwindcss",
    ["-i", `src/${nom}.css`, "-o", `dist/${nom}.css`, "--minify"],
    { stdio: "inherit" },
  );
