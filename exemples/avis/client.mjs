// Client Node.js. Le jeton de lecture éventuel reste dans l’environnement.
import { execFileSync } from "node:child_process";
import { once } from "node:events";

function consulter(args) {
  if (!(args[0] === "comparer" && args.length === 4 ||
        args[0] === "simuler" && args.length === 5)) {
    throw Error("comparer origine candidate csv ou simuler URL règle référence candidate");
  }
  const rapport = JSON.parse(execFileSync("./bin/siac", ["--json", "avis", ...args], {
    encoding: "utf8", timeout: 30000, maxBuffer: 32 * 1024 * 1024,
  }));
  if (args[0] === "simuler") {
    if (rapport.etat !== "simulé" || !rapport.simulation) throw Error("Simulation indisponible.");
    return [rapport.simulation];
  }
  if (!rapport.total || rapport.details.length !== rapport.total) throw Error("Rapport incomplet.");
  return rapport.details;
}

const args = process.argv.length > 2 ? process.argv.slice(2) : [
  "comparer","exemples/avis/regle.sialors","exemples/avis/inclusive.sialors","exemples/avis/retours.csv"
];
try {
  for (const ligne of consulter(args)) {
    if (!process.stdout.write(JSON.stringify(ligne) + "\n")) await once(process.stdout,"drain");
  }
} catch {
  console.error("Lecture refusée ou rapport incomplet.");
  process.exitCode = 1;
}
