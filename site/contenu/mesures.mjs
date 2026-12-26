// Les deux pages utilisent les relevés fournis avec le moteur.
// Interrompre la construction en cas de série incomplète.
import { readFileSync } from "node:fs";
function extraire(fichier) {
  const brut = readFileSync(
    new URL("../../docs/mesures/" + fichier, import.meta.url),
    "utf8",
  );
  const lignes = brut.split("\n").map((l) => l.trim().split(/\s+/));
  return (nom, colonne = 2) => {
    const mesures = lignes
      .filter(([id]) => id.startsWith("Benchmark" + nom + "-"))
      .map((l) => Number(l[colonne]))
      .sort((a, b) => a - b);
    if (mesures.length !== 10 || !mesures.every(Number.isFinite))
      throw Error("Mesures incomplètes dans " + fichier + " pour " + nom);
    return (mesures[4] + mesures[5]) / 2;
  };
}
const avant = extraire("reference-0.9.0.txt");
const metier = extraire("metier.txt");
const agents = extraire("agents.txt");
const actuel = extraire("moteur.txt");
const format = (n, chiffres) =>
  n.toLocaleString("fr-FR", {
    minimumFractionDigits: chiffres,
    maximumFractionDigits: chiffres,
  });
const ms = (n) => format(n / 1e6, 2);
const lot = "Comparaison10000";
export const mesures = {
  temps: ms(actuel(lot)),
  triMetier: format(metier("TriMetier") / 1000, 2),
  recours: format(agents("AgentLocal/recours"), 1),
  relais: format(agents("AgentLocal/relais"), 1),
  points: [
    ["Préparer 10 000 tickets", "Preparer10000", 1e6, "ms", 2],
    ["Rejouer les 10 000 tickets", "Rejouer10000", 1e6, "ms", 2],
    ["Expliquer une décision", "Trace", 1, "ns", 2],
    ["Simuler 10 000 tickets", "Simulation10000", 1e6, "ms", 2],
    [
      "Comparer 10 000 identifiants textuels",
      "ComparaisonTexte10000",
      1e6,
      "ms",
      2,
    ],
    ["Comparer 10 000 tickets", "Comparaison10000", 1e6, "ms", 2],
    ["Comparer 100 000 tickets", "Comparaison100000", 1e6, "ms", 2],
    ["Simuler 10 000 devis", "Projet10000", 1e6, "ms", 2],
    ["Mémoire allouée · 10 000 tickets", "Preparer10000", 1e6, "Mo", 4],
    [
      "Mémoire allouée · 50 000 lignes de 8 champs",
      "PreparerLarge",
      1e6,
      "Mo",
      4,
    ],
  ].map(([titre, nom, facteur, unite, c]) => {
    const a = avant(nom, c),
      b = actuel(nom, c);
    return [
      titre,
      format(a / facteur, 3) + " " + unite,
      format(b / facteur, 3) + " " + unite,
      (b > a ? "+" : "") + format(100 * (b / a - 1), 1) + " %",
    ];
  }),
  tempsBrut: actuel(lot),
  preparation: actuel("Preparer10000"),
  relecture: actuel("Rejouer10000"),
  volumePrepare: format(actuel("Preparer10000", 4) / 1e6, 2),
  volumeCompilation: format(actuel("Compiler", 4), 0),
  volumeCompilationAvant: format(avant("Compiler", 4), 0),
  economie: format(100 * (1 - actuel(lot) / avant(lot)), 0),
  variante: ms(actuel("ComparaisonTexte10000")),
  varianteAvant: ms(avant("ComparaisonTexte10000")),
  projet: ms(actuel("Projet10000")),
  projetAvant: ms(avant("Projet10000")),
  seulAvant: format(avant("Decision"), 1),
  compilation: format(actuel("Compiler") / 1000, 2),
  compilationAvant: format(avant("Compiler") / 1000, 2),
  ancien: ms(avant(lot)),
  gain: format(avant(lot) / actuel(lot), 1),
  cite: ms(actuel("ComparaisonCitee10000")),
  citeAvant: ms(avant("ComparaisonCitee10000")),
  simulation: ms(actuel("Simulation10000")),
  decision: format(actuel("Decision"), 1),
  allocations: format(actuel(lot, 6), 0),
  allocationsAvant: format(avant(lot, 6), 0),
};

export const campagne = JSON.parse(
  readFileSync(
    new URL("../../docs/mesures/comparatif.json", import.meta.url),
    "utf8",
  ),
);
export const comparables = campagne.cas;
export function temps(n) {
  return format(n, 3);
}
