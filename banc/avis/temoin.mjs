// Ce témoin traite le CSV synthétique du banc, sans champ cité ni ligne vide.
import { readFileSync } from "node:fs";
import { once } from "node:events";
import assert from "node:assert/strict";
const [metier, tours] = process.argv.slice(2);
const retour = metier === "retours";
assert.ok(retour || metier === "support");
const lignes = readFileSync(0, "utf8").trimEnd().split("\n").slice(1);
const vus = new Set();
const dossiers = lignes.map((ligne) => {
  const [id, x, y] = ligne.split(",");
  assert.ok(id && !vus.has(id));
  vus.add(id);
  if (!retour) return [id, x, Number(y.slice(0, -4))];
  const [n, f = ""] = x.split(".");
  const montant = Number(n) * 1e6 + Number(f.padEnd(6, "0"));
  assert.ok(Number.isSafeInteger(montant));
  return [id, montant, Number(y)];
});
const avis = (action, motif, branche, ligne) => ({
  action,
  motif,
  branche,
  ligne,
});
function retourClient(x, y, inclusif) {
  if (y > 30) return avis("proposer", "Hors délai", 1, 4);
  if (x > 100000000 || (inclusif && x === 100000000))
    return avis("vérifier", "", 2, 5);
  return avis("proposer", "Revue simplifiée", 3, 6);
}
function support(x, y, seuil) {
  if (x === "inconnue") return avis("vérifier", "", 1, 4);
  if (x === "humaine") return avis("conserver", "", 2, 5);
  if (y >= seuil) return avis("proposer", "Prioritaire", 3, 6);
  return avis("conserver", "", 4, 7);
}
function traiter() {
  const categories = {
    action: 0,
    branche: 0,
    identique: 0,
    ligne: 0,
    motif: 0,
  };
  const details = [];
  for (const [id, x, y] of dossiers) {
    const avant = retour ? retourClient(x, y, false) : support(x, y, 240);
    const apres = retour ? retourClient(x, y, true) : support(x, y, 120);
    const ecarts = {
      action: avant.action !== apres.action,
      motif: avant.motif !== apres.motif,
      branche: avant.branche !== apres.branche,
      ligne: avant.ligne !== apres.ligne,
    };
    const nature = ecarts.action
      ? "action"
      : ecarts.motif
        ? "motif"
        : ecarts.branche
          ? "branche"
          : ecarts.ligne
            ? "ligne"
            : "identique";
    categories[nature]++;
    details.push({ id, avant, apres, ecarts, nature });
  }
  return { total: details.length, categories, details };
}
const heure = process.hrtime.bigint;
for (let k = 0; k < Number(tours); k++) {
  const t = heure();
  const r = traiter();
  const calcul = heure() - t;
  const debut = heure();
  const bytes = Buffer.from(JSON.stringify(r), "utf8");
  const duree = heure() - debut;
  process.stdout.write(
    [calcul, duree, process.resourceUsage().maxRSS * 1024].join(" ") + "\n",
  );
  if (!process.stdout.write(bytes)) await once(process.stdout, "drain");
  process.stdout.write("\n");
}
