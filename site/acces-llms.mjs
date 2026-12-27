// Seuls les exemples fictifs de cette liste peuvent être copiés depuis le banc.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const flux = [
  "equipes",
  "report",
  "stock",
  "attente",
  "energie",
  "retards",
  "expeditions",
];
const anciens = new Map([
  ["/calcul-natif.md", "/llms/calcul-natif.txt"],
  ["/projets/services/relais/principal.sialors", "/exemples/station-relais.sialors"],
  ["/projets/tri/boutique.sialors", "/boutique-modele.sialors"],
  [
    "/projets/services/messagerie/principal.sialors",
    "/exemples09/messagerie.sialors",
  ],
  ["/modeles.md", "/llms/modeles.txt"],
  ["/qualification.md", "/llms/qualification.txt"],
  ...flux.map((nom) => [
    "/banc/flux/" + nom + ".sialors",
    "/llms/flux/" + nom + ".sialors",
  ]),
]);

// Garder chaque partie strictement contiguë, sans couper d’exemple en deux.
// Les adresses et titres sont dans le sommaire, jamais intercalés dans le texte.
function decouper(texte) {
  const max = 12 * 1024;
  const morceaux = [];
  let bloc = "",
    code = false,
    section = "";
  const ajouter = () => {
    if (
      Buffer.byteLength(bloc + section) > max ||
      (section.startsWith("## ") && Buffer.byteLength(bloc) > max * 0.6)
    ) {
      if (bloc) morceaux.push(bloc);
      bloc = "";
    }
    bloc += section;
    section = "";
  };
  for (const ligne of texte.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    if (!code && /^#{1,4} /.test(ligne)) ajouter();
    if (ligne.startsWith("```")) code = !code;
    section += ligne;
  }
  ajouter();
  if (bloc) morceaux.push(bloc);
  if (
    code ||
    morceaux.some((s) => Buffer.byteLength(s) > max) ||
    morceaux.join("") !== texte
  )
    throw Error("Découpage incomplet de la référence");
  return morceaux;
}

export function references({
  dist,
  base,
  source,
  lire,
  ecrire,
  moteur,
  version,
}) {
  const local = (p) => readFileSync(join(dist, p), "utf8");
  for (const dossier of ["llms/chapitres", "llms/flux", "llms/exemples"])
    mkdirSync(join(dist, dossier), { recursive: true });
  for (const nom of flux)
    ecrire(
      "/llms/flux/" + nom + ".sialors",
      lire("banc/flux/" + nom + ".sialors"),
    );
  // Ces deux synthèses sont rédigées pour le site public. Elles ne copient
  // ni un dossier de qualification interne ni des fichiers d'apprentissage.
  ecrire(
    "/llms/modeles.txt",
    `# SiAlors · Classification locale et relecture

Le modèle de la boutique distingue le suivi d’un colis et la facturation.
En cas de sujets contradictoires ou d’exclusion, la décision doit rester à relire.
L’exécution ne télécharge pas de poids et n’envoie pas le texte à un service externe.

## Exemple historique de la boutique
Le jeu de contrôle contient 78 messages fictifs séparés des 24 phrases d’apprentissage.
Au seuil de 60, le réglage sans précautions donne 41 orientations correctes, 4 erreurs
et 33 relectures. Avec les précautions, on obtient 40 orientations correctes,
0 erreur et 38 relectures. Au seuil de 80 avec précautions, on obtient 17 orientations
correctes, 0 erreur et 61 relectures. Ces chiffres concernent ce jeu uniquement.

- [Règle de la boutique](${base}/boutique-modele.sialors)
- [Référence du langage](${base}/langage.txt)
`,
  );
  ecrire(
    "/llms/qualification.txt",
    `# SiAlors · Qualification historique 1.0.1-rc.8

La RC8 du 22 décembre 2026 reste une version candidate de la série 1.0.
Les aperçus 2.0 sont des éditions de développement et ont leurs propres mesures.
Pour reproduire un résultat, relever la version du moteur avec « siac version »
ou « sialors --version » et comparer les mêmes entrées.

Dans la campagne RC8, le lecteur SiAlors est devant le lecteur écrit en Go
sur les neuf médianes de compilation et sept P95. Les petites règles allouent
encore davantage. Sur les dossiers métier à quatre processeurs logiques,
SiAlors est devant le programme Go spécialisé sur 15 médianes sur 16.
Ces essais locaux ne garantissent ni un débit en production ni un audit indépendant.

- [Sommaire et versions](${base}/llms.json)
- [Comparaisons du site](${base}/comparer)
`,
  );
  function publier(texte, grammaire) {
    return texte.replace(
      /\[([^\]\n]+)\]\(([^()\s]+)\)/g,
      (original, titre, url) => {
        const chemin = new URL(url, base + "/");
        if (chemin.origin !== base)
          throw Error("Lien de référence non vérifié · " + url);
        const cible = chemin.pathname;
        let publicUrl = anciens.get(cible) || cible;
        if (/^\/(?:llms\/)?grammaire(?:[-\w.]+)?\.(?:txt|ebnf)$/.test(cible))
          publicUrl = grammaire;
        if (cible === "/debuter") publicUrl = "/formation";
        if (cible === "/installer") publicUrl = "/formation?aide=installer";
        if (cible === "/programmes") publicUrl = "/formation?projet=programmes";
        if (
          publicUrl === cible &&
          cible !== grammaire &&
          !url.startsWith(base + "/")
        )
          throw Error("Lien relatif sans destination publique · " + url);
        return (
          "[" +
          titre +
          "](" +
          base +
          publicUrl +
          (publicUrl === cible ? chemin.search + chemin.hash : "") +
          ")"
        );
      },
    );
  }
  // La fiche d’origine contient des liens destinés au dépôt. Garder les
  // libellés des sources techniques et servir le programme et le cours en texte.
  const guideCalcul = lire("docs/calcul-natif.md").replace(
    /\[([^\]\n]+)\]\(([^()\s]+)\)/g,
    (_, titre, lien) => {
      if (lien === "../exemples/panorama/conduite.sialors")
        return "[" + titre + "](" + base + "/llms/panorama/conduite.sialors)";
      if (lien === base+"/formation#etape-54") {
        const chapitre = local("llms/cours/12.txt");
        if (!chapitre.includes("Livrer un calcul testé")) throw Error("Chapitre de compilation manquant");
        return "[" + titre + "](" + base + "/llms/cours/12.txt)";
      }
      if (["../site/src/conduite.mjs","../programme/cible_c.go",
        "https://gcc.gnu.org/onlinedocs/gcc/_005f_005fint128.html",
        "../scripts/cible_c.py", "../banc/distribution/conduite.py",
        "../banc/distribution/mesurer.py"].includes(lien)) return titre;
      throw Error("Lien du calcul natif à vérifier · " + lien);
    },
  );
  ecrire("/llms/calcul-natif.txt",guideCalcul);
  const texte = publier(source, "/llms/grammaire.txt");
  ecrire("/llms/langage.txt", texte);
  ecrire("/langage.txt", publier(local("langage.txt"), "/grammaire.txt"));
  ecrire("/grammaire.txt", local("grammaire.txt"));
  let ligne = 1;
  const chapitres = decouper(texte).map((s, i) => {
    const chemin = "/llms/chapitres/" + String(i + 1).padStart(2, "0") + ".txt";
    const titres = [...s.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1]);
    const titre = titres.slice(0, 2).join(" · ") || "Suite de la référence";
    ecrire(chemin, s);
    const entree = { titre, ligne, url: base + chemin };
    ligne += s.split("\n").length - 1;
    return entree;
  });
  ecrire(
    "/llms/chapitres.txt",
    `# Référence de SiAlors ${version} par parties

Moteur du site · ${moteur}. Chaque partie en UTF-8 fait au plus 12 Kio.
La concaténation dans cet ordre redonne [la référence complète](${base}/llms/langage.txt).
Le numéro de ligne indique le début du fichier dans la référence complète.

${chapitres.map(({ titre, ligne, url }, i) => `- [${i + 1}. ${titre}](${url}) · ligne ${ligne}`).join("\n")}
`,
  );
  return chapitres;
}

export function annoncer(dist, base, ressources) {
  const lire = (p) => readFileSync(join(dist, p), "utf8");
  const sauver = (p, s) => writeFileSync(join(dist, p), s);
  // Les anciens clients peuvent encore résoudre les chemins relatifs du dépôt.
  const lignes = lire("_redirects").trimEnd().split("\n");
  for (const [ancien, cible] of anciens) {
    const existante = lignes.find((l) => l.startsWith(ancien + " "));
    const ajout = ancien + " " + cible + " 302";
    if (existante && existante !== ajout)
      throw Error("Redirection ambiguë · " + ancien);
    if (!existante) lignes.push(ajout);
  }
  sauver("_redirects", lignes.join("\n") + "\n");
  const plan = lire("sitemap.xml");
  const pages = new Set(
    [...plan.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((m) => m[1])
      .filter((u) => !u.startsWith(base + "/llms/")),
  );
  for (const url of [...Object.keys(ressources), "/llms.json"])
    if (/\.(?:txt|json|sialors|csv)$/.test(url)) pages.add(base + url);
  sauver(
    "sitemap.xml",
    plan.slice(0, plan.indexOf("<url>")) +
      [...pages].map((u) => "<url><loc>" + u + "</loc></url>").join("") +
      "</urlset>",
  );
  // Les outils web peuvent lire ces ressources publiques sans identité.
  // Aucune permission supplémentaire sur le moteur ou les services.
  const entetes = lire("_headers").trimEnd().split("\n");
  const cibles = [
    "/formation.txt",
    "/llms.txt",
    "/llms-full.txt",
    "/llms.json",
    "/langage.txt",
    "/grammaire.txt",
    "/llms/*",
    "/exemples/*",
    "/exemples09/messagerie.sialors",
    "/exemples09/approbation.sialors",
    "/boutique-modele.sialors",
  ];
  for (const route of cibles) {
    const n = entetes.indexOf(route);
    const cors = "  Access-Control-Allow-Origin: *";
    if (n < 0) entetes.push(route, cors);
    else if (![entetes[n + 1], entetes[n + 2]].includes(cors)) entetes.splice(n + 1, 0, cors);
  }
  // Un type sans charset donne du texte illisible pour les lecteurs qui
  // emploient Windows-1252 par défaut. Ne pas changer le MIME des CSV.
  const textes = new Set([
    "/formation.txt",
    "/llms/cours/*",
    "/llms/panorama.txt",
    "/llms/panorama/*",
    "/llms/chapitres/*",
    "/llms/chapitres.txt",
    "/llms/flux/*",
    "/llms/exemples/*",
    "/llms/modeles.txt",
    "/llms/calcul-natif.txt",
    "/llms/qualification.txt",
    "/exemples09/messagerie.sialors",
    "/exemples09/approbation.sialors",
    "/boutique-modele.sialors",
  ]);
  // Chaque format garde son propre MIME lorsque le corpus grandit.
  for (const ext of ["sialors","csv","json","txt"]) textes.add("/exemples/*."+ext);
  for (const route of textes) {
    const type = route.endsWith(".csv") ? "text/csv" : route.endsWith(".json") ? "application/json" : "text/plain";
    const valeur = "  Content-Type: " + type + "; charset=utf-8";
    const i = entetes.indexOf(route);
    if (i < 0) entetes.push(route, valeur);
    else if (![entetes[i + 1], entetes[i + 2]].includes(valeur))
      entetes.splice(i + 1, 0, valeur);
  }
  if (entetes.filter((l) => l.startsWith("/")).length > 100)
    throw Error("Trop de règles d’en-têtes pour le site statique");
  sauver("_headers", entetes.join("\n") + "\n");
}
