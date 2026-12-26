import { hrtime } from "node:process";
function calcul(n) {
  let total = 0;
  if (n === "cumul") {
    for (let i = 0; i < 10000; i++) total += i;
  } else if (n === "energie") {
    for (let i = -5000; i < 5000; i++) total += i * i;
  } else if (n === "remises") {
    let promotions = 0;
    for (let i = 0; i < 10000; i++) {
      const prix = ((i * 37) % 9700) + 300;
      if (prix >= 5000) {
        total += prix - 200;
        promotions++;
      } else total += prix;
    }
    return total + "\n" + promotions + "\n";
  } else {
    const compte = new Map();
    for (let i = 0; i < 10000; i++)
      compte.set(i % 97, (compte.get(i % 97) || 0) + 1);
    return (
      Array.from({ length: 97 }, (_, i) => compte.get(i)).join("\n") + "\n"
    );
  }
  return total + "\n";
}
const sortie = calcul(process.argv[2]),
  temps = [];
for (let i = 0; i < 35; i++) {
  const a = hrtime.bigint(),
    s = calcul(process.argv[2]),
    t = Number(hrtime.bigint() - a);
  if (s !== sortie) throw Error("écart");
  if (i >= 10) temps.push(t);
}
console.log(JSON.stringify([sortie, temps]));
