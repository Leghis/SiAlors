// Les mentions de ligne suivent la règle exécutable, y compris sur les cas sans changement.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { prudence } from "../contenu/prudence.mjs";
import "../compilation/wasm_exec.js";

const go = new Go();
const { instance } = await WebAssembly.instantiate(
  readFileSync("compilation/sialors.wasm"),
  go.importObject,
);
go.run(instance);
const regle = "../projets/tri/boutique.sialors";
const source = readFileSync(regle, "utf8");
const donnees = JSON.parse(
  readFileSync("../docs/mesures/boutique.json", "utf8"),
);
const dossiers = ["evaluation", "contraste", "variantes"].flatMap(
  (jeu) => donnees[jeu + "60"].details,
);
const lignes = Array.from(
  prudence.matchAll(/class="suite78"><strong>[^<]*Ligne (\d+)<\/strong>/g),
  (m) => Number(m[1]),
);
assert.equal(lignes.length, 78);
assert.equal(dossiers.length, lignes.length);
for (const [i, d] of dossiers.entries()) {
  const natif = JSON.parse(
    execFileSync(
      "../bin/sialors",
      ["--json", "--trace", "evaluer", regle, "message=" + d.message],
      { encoding: "utf8" },
    ),
  );
  const csv = 'id,message\n1,"' + d.message.replaceAll('"', '""') + '"\n';
  const wasm = JSON.parse(globalThis.sialors(source, csv, "", ""));
  assert.equal(wasm.erreur, undefined);
  assert.deepEqual(wasm.trace, natif.trace);
  assert.equal(natif.decision.ligne, lignes[i], d.message);
  const cible = { logistique: "livraison", facturation: "facture" };
  assert.equal(
    cible[natif.decision.proposition?.toLowerCase()] ?? "inconnu",
    d.categorie,
  );
  assert.equal(
    natif.decision.action,
    d.categorie === "inconnu" ? "vérifier" : "proposer",
  );
}
console.log(
  "Boutique au seuil de 60 · 78 décisions et traces identiques en natif et WebAssembly",
);
