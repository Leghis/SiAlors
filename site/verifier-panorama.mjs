import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { panorama } from "./contenu/panorama.mjs";

// Deux chaînes de lecture et deux entrées. Aucune opération de réseau
// n’est lancée ici, les services sont vérifiés comme dans la page.
export function calculerPanorama() {
  const repertoire = mkdtempSync(join(tmpdir(), "sialors-panorama-"));
  const racine = fileURLToPath(new URL("../bin/", import.meta.url));
  function calcul(fiche, source) {
    const fichier = join(repertoire, fiche.nom + ".sialors");
    writeFileSync(fichier, source + "\n");
    const [a, b] = ["sialors", "siac"].map((outil) =>
      execFileSync(
        join(racine, outil),
        [fiche.verifier ? "verifier" : "executer", fichier],
        { encoding: "utf8", timeout: 15000, maxBuffer: 65536 },
      ).trim(),
    );
    if (a !== b || !a || Buffer.byteLength(a) > 32767)
      throw Error("Sortie incompatible · " + fiche.nom);
    if (!fiche.verifier) return a;
    if (!a.includes("Droits demandés : "))
      throw Error("Droits absents · " + fiche.nom);
    return a.split("Droits demandés : ")[1].replaceAll(", ", "\n");
  }
  try {
    return panorama.map((fiche) => {
      const sortie = calcul(fiche, fiche.source);
      const autre = calcul(
        fiche,
        fiche.source.replace(fiche.avant, fiche.apres),
      );
      if (sortie === autre)
        throw Error("Autre essai sans effet · " + fiche.nom);
      return { ...fiche, sortie, autre };
    });
  } finally {
    rmSync(repertoire, { recursive: true, force: true });
  }
}
