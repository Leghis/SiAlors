import { json } from "node:stream/consumers";
import { hrtime } from "node:process";
function traiter(s, nom) {
  const r = [];
  for (const ligne of s.trimEnd().split("\n")) {
    const v = Number(ligne);
    if (!Number.isSafeInteger(v)) throw Error();
    if(nom==="tarifs") r.push(v<=500?"290":v<=2000?"490":"-1");
    else if(nom==="plafond") r.push(String(Math.min(v,24)));
    else if (nom === "alerte") r.push(v >= 45 ? "vrai" : "faux");
    else if (nom === "franchise") r.push(String(Math.max(0, v - 1000)));
    else if (nom === "capteurs") {
      if (v < 0 || v > 1e9) throw Error();
      const xs = [101, 104, 98, 100, 105, 96, 102].sort((a, b) => a - b),
        m = xs[3];
      const rayon = Math.max(
        10,
        5 * xs.map((x) => Math.abs(x - m)).sort((a, b) => a - b)[3],
      );
      r.push(Math.abs(v - m) > rayon ? "1" : "0");
    } else if (nom === "attente")
      r.push(v < 32 ? "0" : v < 80 ? "1" : v < 128 ? "2" : "3");
    else if (nom === "equipes")
      r.push(v === 0 ? "0" : v < 21 ? "1" : v < 61 ? "2" : "4");
    else if (nom === "palettes") r.push(String(Math.trunc(v / 24)));
    else if (nom === "garantie") r.push(String(Math.max(0,30-v)));
    else if(nom==="cartons") r.push(String(v%12));
    else if(nom==="thermostat") r.push(String(Math.max(0,20-v,v-80)));
    else if (nom === "report") r.push(String(Math.max(0, v - 128)));
    else if (nom === "stock")
      r.push(String(v < 12 ? 48 - v : v < 36 ? 36 - v : 0));
    else if (nom === "retards")
      r.push(v < 15 ? "0" : v < 60 ? "1" : v < 180 ? "2" : "3");
    else if (nom === "energie")
      r.push(
        String(
          v <= 100
            ? 500 + 12 * v
            : v <= 600
              ? 1700 + (v - 100) * 18
              : 10700 + (v - 600) * 25,
        ),
      );
    else if (nom === "froid")
      r.push(v < 2 ? "1" : v <= 8 ? "0" : v < 25 ? "2" : "3");
    else if (nom === "expeditions")
      r.push(
        String(
          v <= 50
            ? 290
            : v <= 500
              ? 240 + v
              : v <= 3000
                ? 740 + (v - 500) * 2
                : 5740 + (v - 3000) * 3,
        ),
      );
    else
      r.push(
        String(
          v === 0
            ? 0
            : v < 20
              ? v * 125 + 490
              : v < 200
                ? v * 110 + 250
                : v * 95,
        ),
      );
  }
  return r.join("\n") + "\n";
}
for (const s of await json(process.stdin)) {
  const a = hrtime.bigint(),
    v = traiter(s, process.argv[2]),
    dt = hrtime.bigint() - a;
  console.log(JSON.stringify([Number(dt), v]));
}
