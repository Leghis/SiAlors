// Vérification facultative sur un poste disposant des interpréteurs et des
// compilateurs. Aucun chronométrage. Les outils compilent dans un dossier jetable.
import { exemple, exemples, langages, noms } from "../src/langages.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";

const dir = mkdtempSync(join(tmpdir(), "sialors-langages-"));
const executer = (cmd, ...args) =>
  execFileSync(cmd, args, {
    cwd: dir,
    encoding: "utf8",
    timeout: 30000,
    env: {
      ...process.env,
      DOTNET_CLI_TELEMETRY_OPTOUT: "1",
      DOTNET_NOLOGO: "1",
      DART_SUPPRESS_ANALYTICS: "true",
      GOTELEMETRY: "off",
    },
  }).trim();
const langage = process.argv.slice(2);
let bilan = 0;
try {
  for (const id of langage.length ? langage : Object.keys(langages)) {
    let n = 0;
    for (let i = 0; i < exemples.length; i++)
      for (const j of [0, 1]) {
        const { fichier, code, sortie } = exemple(id, i, j);
        writeFileSync(join(dir, fichier), code + "\n");
        let obtenu;
        switch (id) {
          case "sialors":
            for (const cli of ["sialors", "siac"]) {
              obtenu = executer(resolve("../bin", cli), "executer", fichier);
              assert.equal(obtenu, sortie, cli + " " + fichier);
            }
            break;
          case "python":
            obtenu = executer("python3", "-B", fichier);
            break;
          case "javascript":
          case "typescript":
            obtenu = executer(process.execPath, fichier);
            break;
          case "go":
            obtenu = executer("go", "run", fichier);
            break;
          case "java":
            obtenu = executer("java", fichier);
            break;
          case "cpp":
          case "c":
            executer(
              id === "cpp" ? "c++" : "cc",
              id === "cpp" ? "-std=c++17" : "-std=c11",
              fichier,
              "-o",
              "exemple",
            );
            obtenu = executer("./exemple");
            break;
          case "csharp": {
            const sdk = executer("dotnet", "--list-sdks")
              .split("\n")
              .at(-1)
              .match(/^(\S+) \[(.+)\]/);
            const runtime = executer("dotnet", "--list-runtimes")
              .split("\n")
              .filter((l) => l.startsWith("Microsoft.NETCore.App "))
              .at(-1)
              .match(/ (\S+) \[(.+)\]/);
            writeFileSync(
              join(dir, "exemple.runtimeconfig.json"),
              JSON.stringify({
                runtimeOptions: {
                  framework: {
                    name: "Microsoft.NETCore.App",
                    version: runtime[1],
                  },
                },
              }),
            );
            executer(
              "dotnet",
              join(sdk[2], sdk[1], "Roslyn/bincore/csc.dll"),
              "-nologo",
              "-out:exemple.dll",
              ...[
                "System.Private.CoreLib",
                "System.Runtime",
                "System.Console",
              ].map(
                (lib) => "-r:" + join(runtime[2], runtime[1], lib + ".dll"),
              ),
              fichier,
            );
            obtenu = executer("dotnet", "exemple.dll");
            break;
          }
          default:
            obtenu = executer(id, fichier);
        }
        assert.equal(obtenu, sortie, id + " " + fichier);
        n++;
        bilan++;
      }
    console.log(noms[id], n, "réponses conformes");
  }
  console.log(bilan, "réponses, deux valeurs pour chaque programme");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
