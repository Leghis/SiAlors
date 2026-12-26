// Prépare une copie locale quand les ateliers en ligne ont une autre version.
// Cette commande ne déploie rien et n’écrit jamais dans la distribution source.
import { cpSync, lstatSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { documenter } from "./llms.mjs";

const [, , origine, cible] = process.argv;
if (!origine || !cible || process.argv.length !== 4)
  throw Error("Indiquer le dossier dist de la version publiée puis un nouveau dossier de sortie.");
const source = resolve(origine);
const dest = resolve(cible);
const chemin = relative(source, dest);
if (!chemin || !chemin.startsWith("../") || lstatSync(source).isSymbolicLink())
  throw Error("Utiliser une destination distincte, hors de la source.");
for (const f of readdirSync(source, { recursive: true, withFileTypes: true })) {
  if (!(f.isFile() || f.isDirectory())) throw Error("Entrée inattendue · " + f.name);
}
const lire = (p) => readFileSync(join(source, p), "utf8");
const moteur = lire("langage.txt").slice(0,180).match(/ · ([0-9][\w.-]+) · /)?.[1];
const liste = lire("llms.txt").split(/^## (?:Exemples exécutables|Cas pratiques du site · [^\n]+)\n/m);
const entetes = lire("_headers");
const courantes = readFileSync(new URL("public/_headers", import.meta.url), "utf8");
const debut = courantes.indexOf("\n/llms-full.txt\n");
if (!moteur || liste.length !== 2 || debut < 0 || !lire("grammaire.txt").startsWith("(* SiAlors " + moteur + "."))
  throw Error("Version ou catalogue des ateliers impossible à établir.");
const supplement = courantes.slice(debut + 1);
const decrit = (e) => e.replaceAll("  Access-Control-Allow-Origin: *\n", "");
if (!decrit(entetes).includes(supplement) && /^\/llms(?:\/|-full\.|\.json)/m.test(entetes))
  throw Error("Vérifier les en-têtes des documents existants.");
mkdirSync(dest);
cpSync(source, dest, { recursive: true });
if (!decrit(entetes).includes(supplement))
  writeFileSync(join(dest, "_headers"), entetes.trimEnd() + "\n" + supplement);
documenter(dest, moteur, `# SiAlors ${moteur}\n\n## Exemples exécutables\n${liste[1]}`);
console.log("Copie locale préparée. Moteur des ateliers · " + moteur);
