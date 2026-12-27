// Le plan, les consignes et les corrigés proviennent des exercices interactifs.
import {
  bases,
  chapitres,
  finsChapitres,
  chapitresRegles, parcoursRegles, parcoursProgrammes,
} from "./src/bases.mjs";
import { lecons, programme } from "./src/lecons.mjs";
import { aides } from "./src/pedagogie.mjs";
import { exemplesRegles, sensLigne } from "./src/lecture-cours.mjs";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const exemple = (langue, texte) => ["```" + langue, texte, "```"].join("\n");
const rang = (n) => String(n).padStart(2, "0");
function exercice(x, i) {
  const [a, b, resultat] = x.variante;
  return [
    "## Programme " + (i + 1) + " · " + x.titre,
    x.notion,
    x.consigne,
    x.source
      ? "Point de départ à modifier\n\n" + exemple("text", x.source)
      : "Partez d’une page blanche.",
    "Indice · " + x.indice,
    "Une solution\n\n" + exemple("sialors", x.solution),
    (x.verifier ? "Droits à vérifier au terminal" : "Résultat attendu") +
      "\n\n" +
      exemple("text", x.sortie),
    x.preuve,
    "Autre essai · Dans la solution, remplacez " +
      JSON.stringify(a) +
      " par " +
      JSON.stringify(b) +
      ".",
    exemple("text", resultat),
    "/formation#etape-" + (i + 1),
  ].join("\n\n");
}
function regle(x, i) {
  const [, notion, indice, preuve] = aides[i];
  return [
    "## Règle " + (i + 1) + " · " + x.titre,
    notion,
    x.objectif,
    "Partie à modifier\n\n" + exemple("text", x.saisie),
    "Indice · " + indice,
    "Corrigé\n\n" + exemple("sialors", programme(x, x.solution)),
    preuve,
    exemplesRegles[i],
    "/formation#lecon-" + (i + 1),
  ].join("\n\n");
}

export function coursTexte({ dist, base, version, ecrire }) {
  if (
    bases.length !== finsChapitres.at(-1) ||
    lecons.length !== parcoursRegles.at(-1)[0] ||
    lecons.length !== exemplesRegles.length ||
    lecons.length !== aides.length
  )
    throw Error("Les chapitres et les exercices ne correspondent plus");
  for (const source of [
    ...bases.map((x) => x.solution),
    ...lecons.map((x) => programme(x, x.solution)),
  ])
    for (const ligne of source
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean))
      if (!sensLigne(ligne)) throw Error("Explication manquante · " + ligne);
  const formation = [];
  const plan = [
    "# Apprendre SiAlors · " + version,
    "",
    "Commencez par le premier programme ou choisissez un chapitre. Chaque exercice comprend une consigne, une solution en français et deux essais. Les instructions de départ peuvent contenir une erreur à corriger. Les blocs sialors donnent les solutions complètes.",
    "",
    "Pour participer, ouvrez le chemin indiqué sous l’exercice sur le site SiAlors. Une première lettre ou un point après un module importé suffit à afficher des propositions. Ctrl + Espace ouvre la liste. Entrée insère la proposition. Tab avance dans un modèle et Échap ferme la liste.",
    "",
    "Les programmes 38 à 42 et 45 déclarent des permissions. Le navigateur vérifie les droits demandés sans accéder aux fichiers, à une base ni au réseau.",
    "",
  ];
  mkdirSync(join(dist, "llms/cours"), { recursive: true });
  for (const [i, titre] of [...chapitres, ...chapitresRegles].entries()) {
    const r = i >= chapitres.length;
    const parcours = r ? parcoursRegles : parcoursProgrammes;
    const numero = r ? i-chapitres.length : i;
    const debut = parcours[numero-1]?.[0]??0;
    const [fin,,niveau,objectif,prerequis] = parcours[numero];
    const selection = (r ? lecons : bases).slice(debut, fin);
    const nom = rang(i + 1) + " · " + titre;
    const route = "/llms/cours/" + rang(i + 1) + ".txt";
    const corps = selection
      .map((x, j) => (r ? regle : exercice)(x, debut + j))
      .join("\n\n");
    const texte = "# SiAlors " + version + " · " + nom + "\n\n" + niveau + " · " + objectif + (prerequis ? " Revoir /formation#" + prerequis : "") + "\n\n" + corps + "\n";
    if (Buffer.byteLength(texte) > 12288 || texte.includes("undefined"))
      throw Error(
        "Chapitre trop long ou incomplet · " +
          nom +
          " · " +
          Buffer.byteLength(texte),
      );
    ecrire(route, texte);
    formation.push({ titre, url: base + route, exercices: selection.length });
    plan.push(
      "- [" +
        nom +
        "](" +
        base +
        route +
        ") · " +
        selection.length +
        " exercices",
    );
  }
  ecrire("/formation.txt", plan.join("\n") + "\n");
  return formation;
}
