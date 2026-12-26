import { readFileSync } from "node:fs";
const villes = ["Lyon", "Québec", "Liège", "Dakar", "Brest", "Sion", "Évry", ""];
// Le générateur impose le sous-ensemble sans guillemets, séparateur
// dans une valeur ou retour à la ligne à l'intérieur d'un champ.
function lignes(s) {
  if (s.includes('"') || !s.endsWith("\n")) throw Error("CSV inattendu");
  const ls = s.slice(0, -1).split("\n");
  if (ls.shift() !== "code,ville,grammes") throw Error("en-tête");
  return ls.map((ligne) => {
    const a = ligne.split(",");
    const g = Number(a[2]);
    if (a.length !== 3 || !Number.isSafeInteger(g)) throw Error("colis");
    return [a[0], a[1], g];
  });
}
function trier(s) {
  const groupes = new Map(), index = new Map(), totaux = new Map(), sortie = [];
  for (const [code, ville, g] of lignes(s)) {
    if (index.has(code)) return "doublon";
    index.set(code, g);
    if (!groupes.has(ville)) groupes.set(ville, []);
    groupes.get(ville).push(code);
    totaux.set(ville, (totaux.get(ville) ?? 0) + g);
  }
  for (const ville of villes) {
    const lot = groupes.get(ville) ?? [];
    sortie.push([ville, lot.length, totaux.get(ville) ?? 0].join("|"));
    for (const cle of lot) {
      const g = index.get(cle);
      sortie.push(cle + (ville !== "" && g > 0 && g <= 2000 ? "|conserver" : "|vérifier"));
    }
  }
  return sortie.join("\n") + "\n";
}
function tarifer(s) {
  const document = JSON.stringify(lignes(s).map(([,,g]) => {
    if (g <= 0) return { AVerifier: null };
    if (g > 2000) return { Refus: "Plus de 2 kg" };
    return { Tarif: {"port.Centimes": g <= 500 ? 290 : 490} };
  }));
  const retour = JSON.parse(document);
  for (const v of retour) {
    if (Object.keys(v).length !== 1 || !(v.AVerifier === null ||
      typeof v.Refus === "string" ||
      (v.Tarif && Object.keys(v.Tarif).length === 1 && Number.isSafeInteger(v.Tarif["port.Centimes"]))))
      throw Error("offre invalide");
  }
  return JSON.stringify(retour) + "\n";
}

const traiter = process.argv[2] === "tarifs" ? tarifer : trier;
for (const s of JSON.parse(readFileSync(0, "utf8"))) {
  const debut = process.hrtime.bigint();
  const resultat = traiter(s);
  const ns = Number(process.hrtime.bigint() - debut);
  console.log(JSON.stringify([ns, resultat]));
}
