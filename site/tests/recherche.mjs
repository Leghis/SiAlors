import { preparerRecherche, rechercher } from "../src/recherche.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const index = readFileSync("dist/recherche.json", "utf8");
if (process.env.PUBLIC_URL) {
  const adresse = new URL("/recherche.json", process.env.PUBLIC_URL);
  assert.equal(adresse.protocol, "https:");
  const reponse = await fetch(adresse, {
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(reponse.status, 200);
  assert.ok((await reponse.text()) === index, "Index public différent");
}
const fiches = preparerRecherche(JSON.parse(index));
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
  "if else": "/formation#etape-4",
  "si, alors et sinon": "/formation#etape-4",
  "historique des décisions": "/formation?projet=avis",
  "comparaison de seuil": "/formation?projet=avis",
  "reçu de décision": "/formation?projet=avis",
  autocomplétion: "/formation?projet=programmes",
  "conduite autonome": "/?programme=conduite#comprendre",
  "simulateur voiture": "/?programme=conduite#comprendre",
  voiture: "/?programme=conduite#comprendre",
  "calcul natif": "/formation?aide=technique#calcul-natif",
  "comment compiler en C": "/formation?aide=technique#calcul-natif",
  "emettre-c": "/formation?aide=technique#calcul-natif",
  "VS Code": "/formation?aide=installer",
  "Visual Studio Code": "/formation?aide=installer",
  "installer le VSIX": "/formation?aide=installer",
  "revenir à la version précédente": "/formation?aide=installer",
  "fabriquer une application": "/formation#etape-54",
  "temps de lancement": "/comparer?mesures=performances#autonomie",
  "calcul parallèle": "/formation#etape-33",
  "détecter une anomalie": "/formation#etape-35",
  "réseau TCP": "/formation#etape-39",
  "serveur HTTP": "/formation#etape-41",
  "compresser un message": "/formation#etape-23",
  "prévision vélo": "/formation#etape-34",
  "API locale": "/formation?aide=technique",
  securite: "/formation?aide=securite",
  comparatif: "/comparer",
};
for (const [texte, lien] of Object.entries(demandes))
  assert.equal(rechercher(fiches, texte)[0]?.url, lien, texte);
// La même question doit permettre d’entrer soit par la démonstration, soit
// par l’exercice qui en isole la condition du changement de voie.
assert.deepEqual(
  rechercher(fiches, "feu et travaux")
    .slice(0, 2)
    .map((f) => f.url)
    .sort(),
  ["/?programme=conduite#comprendre", "/formation#etape-47"],
);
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
