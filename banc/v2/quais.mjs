import { json } from "node:stream/consumers";
import { hrtime } from "node:process";

function traiter(s) {
  const index = new Map(),
    groupes = Array.from({ length: 8 }, () => []);
  for (const ligne of s.trimEnd().split("\n")) {
    const x = Number(ligne);
    if (!Number.isSafeInteger(x)) throw Error("entier invalide");
    const colis = { numero: Math.trunc(x / 100000), masse: x % 100000 };
    if (index.has(colis.numero)) throw Error("clé en double");
    index.set(colis.numero, colis);
    groupes[colis.numero % 8].push(colis);
  }
  const lignes = [];
  for (const lot of groupes) {
    lignes.push(lot.reduce((a, c) => a + c.masse, 0));
    for (const c of lot) {
      const trouve = index.get(c.numero);
      lignes.push(trouve.numero * 100000 + trouve.masse);
    }
  }
  return lignes.join("\n") + "\n";
}
for (const lot of await json(process.stdin)) {
  const t = hrtime.bigint();
  const sortie = traiter(lot);
  const ns = Number(hrtime.bigint() - t);
  console.log(JSON.stringify([ns, sortie]));
}
