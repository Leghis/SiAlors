// Extraire les noms et signatures au moment de la construction. Aucun
// analyseur distant ni fichier de travail n'est nécessaire dans l'éditeur.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const lire = (nom) =>
  readFileSync(new URL("../programme/" + nom, import.meta.url), "utf8");
const cles = (s) =>
  Object.fromEntries(
    Array.from(s.matchAll(/"([^"]+)":\s*"([^"]+)"/gu), (m) => [m[1], m[2]]),
  );
const lib = lire("bibliotheque.go"),
  ia = lire("intelligence.go");
const appels = cles(lib.split("var signatures =")[1].split("var acces =")[0]);
for (const [nom, s] of Object.entries(
  cles(ia.split("func init()")[1].split("} {")[0]),
))
  appels["ia." + nom] = s;
const structures = cles(ia.split("var champsIA =")[1].split("} {")[0]);
const modules = Object.fromEntries(
  ["calculs", "series"].map((n) => [
    n,
    lire("standard/" + n + ".sialors")
      .split("\n")
      .map((x) => x.trim())
      .filter((x) => x.startsWith("fonction ")),
  ]),
);
assert.equal(appels["temps.lireDate"], "texte option(date)");
assert.equal(appels["ia.surveiller"], "ia.Serie entier ia.Diagnostic");
assert.ok(structures.Diagnostic?.includes("mediane:entier"));
assert.ok(modules.series.some((x) => x.startsWith("fonction appliquer[")));
// Les appels qui touchent au système ont une analyse distincte dans le moteur.
// Un ajout du côté Go doit obliger à en vérifier aussi l'aide à la saisie.
const acces = cles(
  lib.split("var acces =")[1].split("func (a *analyse) appel")[0],
);
const reseau = {
  resoudre: ["dns", "", "liste(texte)", "Lire les adresses d’un nom déclaré."],
  obtenir: [
    "http https",
    "",
    "texte",
    "Lire la réponse d’une adresse HTTP fixe.",
  ],
  poster: [
    "http https",
    "json:texte, cle:texte",
    "texte",
    "Transmettre un contenu avec une clé de demande.",
  ],
  interroger: [
    "http https",
    "parametres:liste(texte)",
    "résultat(texte,texte)",
    "Compléter les paramètres de l’adresse autorisée.",
  ],
  envoyer: [
    "tcp tls udp ws wss",
    "message:texte",
    "texte",
    "Échanger un message texte.",
  ],
  octets: [
    "tcp tls udp ws wss",
    "donnees:octets",
    "octets",
    "Échanger un message binaire.",
  ],
  publier: [
    "tcp tls udp ws wss",
    "cle:texte, message:texte",
    "texte",
    "Publier un message identifié.",
  ],
  lot: [
    "tcp tls",
    "prefixe:texte, messages:liste(texte), connexions:entier",
    "liste(texte)",
    "Envoyer un lot et lire ses reçus.",
  ],
};
const effets = lire("effets.go")
  .split("func (a *analyse) signatureEffet")[1]
  .split("} else if ac :=")[0];
assert.deepEqual(
  [
    ...new Set(Array.from(effets.matchAll(/"réseau\.([a-z]+)"/g), (m) => m[1])),
  ].sort(),
  Object.keys(reseau).sort(),
);
assert.ok(lire("effets.go").includes('"taches.appliquer"'));
assert.equal(acces["fichiers.lire"], "lecture");
export const vocabulaire = { appels, structures, modules, acces, reseau };
export const lexique =
  "const lexiqueSiAlors=" + JSON.stringify(vocabulaire) + ";\n";
