import { preparerRecherche, rechercher } from "../src/recherche.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const fiches = preparerRecherche(
  JSON.parse(readFileSync("dist/recherche.json", "utf8")),
);
const demandes = {
  "Apprendre à coder": "/formation#etape-1",
  "Comment démarrer ?": "/formation#etape-1",
  "Comment faire une boucle ?": "/formation#etape-7",
  "les variables": "/formation#etape-3",
  "écrire une condition": "/formation#lecon-1",
  conditions: "/formation#lecon-1",
  "exemple de stock": "/formation?exemple=stock",
  "comment installer SiAlors ?": "/formation?aide=installer",
  "Pourquoi SiAlors": "/#principe",
  IA: "/formation?aide=ia",
  "C#": "/comparer?langage=csharp",
  "C++": "/comparer?langage=cpp",
  C: "/comparer?langage=c",
  JS: "/comparer?langage=javascript",
  Go: "/comparer?langage=go",
  "if else": "/#comprendre",
  "si, alors et sinon": "/#comprendre",
  "API locale": "/formation?aide=technique",
  securite: "/formation?aide=securite",
  comparatif: "/comparer",
};
for (const [texte, lien] of Object.entries(demandes))
  assert.equal(rechercher(fiches, texte)[0]?.url, lien, texte);
assert.equal(rechercher(fiches, "", "aide").length, 8);
assert.ok(rechercher(fiches, "IA").every((x) => !x.nom.includes("Installer")));
assert.ok(
  rechercher(fiches, "salle", "exemples").every((x) => x.groupe === "exemples"),
);
assert.equal(rechercher(fiches, "aucunexempleici").length, 0);
console.log(
  Object.keys(demandes).length,
  "recherches guidées, filtre et état vide vérifiés",
);
