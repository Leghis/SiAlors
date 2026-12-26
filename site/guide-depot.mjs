// Miroir texte du dépôt. Aucune connexion et aucune source de travail privée.
// Ne pas remplacer les documents lors d’une simple vérification.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { version } from "./contenu/edition.mjs";
import { base } from "./contenu/cadre.mjs";
const racine = new URL("../", import.meta.url);
const lire = (f) => readFileSync(new URL(f, racine), "utf8");
const cible = "https://raw.githubusercontent.com/Leghis/SiAlors/main/";
const info = JSON.parse(lire("site/dist/llms.json"));
const guide = lire("site/dist/llms-full.txt");
assert.equal(info.moteurAteliers, version);
assert.equal(info.version, version);
assert.ok(guide.startsWith("# SiAlors " + version + " · "));
assert.ok(!guide.includes("{{"));
const reperes = [
  [
    "Guide autonome et " + info.exemples.length + " exemples exécutables",
    "docs/guide-llm.md",
  ],
  ["Référence détaillée", "docs/langage.md"],
  ["Grammaire des premiers programmes", "docs/grammaire-" + version + ".ebnf"],
  ["Clients Go, Python et JavaScript", "exemples/avis/README.md"],
  ["Règle de retour", "exemples/avis/regle.sialors"],
  ["Seuil proposé", "exemples/avis/inclusive.sialors"],
  ["Dossiers de retour fictifs", "exemples/avis/retours.csv"],
  ["Contrat des retours et des avis", "docs/mesures/retours-openapi.json"],
  ["Contrat des achats et des accords", "docs/mesures/achats-openapi.json"],
  ["Contrat des envois", "docs/mesures/envois-openapi.json"],
  ["Protocole des mesures", "banc/README.md"],
];
const index = `# SiAlors ${version} · Documentation du dépôt

> Langage de programmation en français, outils en ligne de commande, services et intelligence locale. Version de développement. Vérifier la version installée avec « siac version » ou « sialors --version ». Utiliser uniquement des données fictives et ne fournir aucun jeton.

## Texte directement lisible sur GitHub
${reperes.map(([nom, f]) => "- [" + nom + "](" + cible + f + ")").join("\n")}

## Site public
- [Liste des ressources](${base}/llms.txt)
- [Guide autonome](${base}/llms-full.txt)
- [Référence](${base}/langage.txt)
- [Chapitres de 12 Kio au plus](${base}/llms/chapitres.txt)
- [Index JSON et empreintes](${base}/llms.json)
`;
for (const [f, texte] of [
  ["docs/guide-llm.md", guide],
  ["llms.txt", index],
]) {
  if (process.argv[2] === "--ecrire") writeFileSync(new URL(f, racine), texte);
  assert.equal(
    lire(f),
    texte,
    "Document à régénérer avec npm run guide · " + f,
  );
}
for (const [, f] of reperes) assert.ok(lire(f).length > 0);
console.log(
  "Guide du dépôt identique au texte des ateliers et",
  reperes.length,
  "ressources vérifiées.",
);

// Les liens raw sont utilisables sans session GitHub. Le contrôle réseau reste
// explicite pour que la vérification ordinaire fonctionne aussi sans connexion.
if (process.argv[2] === "--public") {
  const fichiers = ["llms.txt", ...reperes.map(([, f]) => f)];
  for (const fichier of fichiers) {
    const attendu = lire(fichier);
    for (const method of ["GET", "HEAD"]) {
      const res = await fetch(new URL(fichier, cible), {
        method,
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(20000),
      });
      const nom = method + " " + fichier;
      assert.equal(res.status, 200, nom);
      assert.doesNotMatch(
        res.headers.get("content-type") || "",
        /text\/html/i,
        nom,
      );
      const texte = await res.text();
      assert.equal(texte, method === "GET" ? attendu : "", nom);
    }
  }
  console.log(
    fichiers.length,
    "documents du dépôt lus en GET et HEAD sans compte.",
  );
}
