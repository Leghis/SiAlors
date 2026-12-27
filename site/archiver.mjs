// Dossier portable du site. Ne jamais archiver le répertoire de travail,
// les profils, les résultats de tests ou le contenu complet de bin/.
import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { version } from "./contenu/edition.mjs";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const cible = resolve("../bin");
mkdirSync(cible, { recursive: true });
const temporaire = mkdtempSync(join(cible, "site-local-"));
const dossier = join(temporaire, "SiAlors");
const nom = "SiAlors-site-" + version + ".zip";
const node = (...args) =>
  execFileSync(process.execPath, args, { maxBuffer: 2 ** 20 });
try {
  // Vérifier l’inventaire avant de copier les seuls fichiers construits.
  const { manifest } = JSON.parse(node("manifeste.mjs"));
  mkdirSync(dossier);
  for (const chemin of [...Object.keys(manifest), "/_headers", "/_redirects"]) {
    cpSync("dist" + chemin, join(dossier, "dist" + chemin));
  }
  for (const chemin of ["serveur.mjs", "entetes.mjs", "Ouvrir SiAlors.command"])
    cpSync(chemin, join(dossier, chemin));
  node("hors-ligne.mjs", join(dossier, "Remboursement.html"));
  node("hors-ligne.mjs", join(dossier, "Editeur.html"), "--editeur");
  node("hors-ligne.mjs", join(dossier, "Colis.html"), "--types");
  node("hors-ligne.mjs", join(dossier, "Echeances.html"), "--echeances");
  node("hors-ligne.mjs", join(dossier, "Relais.html"), "--relais");
  node("hors-ligne.mjs", join(dossier, "Vigilance.html"), "--vigilance");
  node("hors-ligne.mjs", join(dossier, "Avis.html"), "--avis");
  node("hors-ligne.mjs", join(dossier, "Essai.html"), "--essai");
  writeFileSync(
    join(dossier, "Lire avant de commencer.txt"),
    `SiAlors · Site local · ${version}

Décompressez toute l’archive dans un dossier neuf.

Sur Mac avec Node.js, ouvrez « Ouvrir SiAlors.command ». Le site s’ouvre sur votre ordinateur. Laissez la fenêtre du terminal ouverte pendant la visite.

Sur les autres systèmes avec Node.js, placez-vous dans ce dossier, lancez « node serveur.mjs » et ouvrez l’adresse indiquée dans votre navigateur. Le serveur écoute uniquement sur 127.0.0.1. Utilisez Ctrl + C pour l’arrêter.

Pour programmer sans installation, ouvrez « Editeur.html ». Vous pouvez charger vos propres fichiers, modifier 25 exemples et télécharger chaque fichier de travail. Vos modifications sont en mémoire jusqu’à la fermeture.\n\nPour les exercices autonomes, ouvrez « Relais.html », « Echeances.html », « Vigilance.html », « Avis.html », « Colis.html » ou « Remboursement.html » dans un navigateur récent. Ces six ateliers sont autonomes. Chacun contient le moteur, ses fichiers et ses polices.

Pour comparer un seuil de priorité dans un tableau et dans SiAlors, ouvrez « Essai.html ». Cette page facultative fonctionne hors ligne et n’envoie aucun relevé.

Les programmes d’essai s’exécutent dans votre navigateur. N’utilisez que des données fictives. SiAlors est en développement.
`,
  );
  execFileSync("zip", ["-q", "-X", "-r", nom, "SiAlors"], {
    cwd: temporaire,
    env: { ...process.env, COPYFILE_DISABLE: "1" },
  });
  execFileSync("unzip", ["-tq", nom], { cwd: temporaire });
  // Pièce jointe pour les outils de lecture qui n’ouvrent pas le domaine.
  const piece = "SiAlors-" + version + "-Documentation-LLM.txt";
  const parties = ["llms-full.txt", "langage.txt", "grammaire.txt"].map((f) =>
    readFileSync(join(dossier, "dist", f), "utf8"),
  );
  const titre = `# SiAlors ${version} · Documentation pour les assistants

Ce fichier rassemble le guide autonome, la référence du langage et sa grammaire. Les exemples sont fictifs. Vérifiez la version du projet avec « siac version » ou « sialors --version ».
`;
  writeFileSync(join(temporaire, piece), [titre, ...parties].join("\n---\n\n"));
  renameSync(join(temporaire, piece), join(cible, piece));
  renameSync(join(temporaire, nom), join(cible, nom));
  console.log(join(cible, nom));
} finally {
  rmSync(temporaire, { recursive: true, force: true });
}
