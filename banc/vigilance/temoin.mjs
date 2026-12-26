// Les valeurs sont entières. Pour 23 périodes unitaires, les produits
// de la pente et les projections sont aussi exacts avec Number sur ce banc.
import { readFileSync } from "node:fs";
const { abs, round, min, max, floor, trunc } = Math;
const ordre = (a, b) => a - b;
const milieu = (v) => v[(v.length - 1) >> 1] + v[v.length >> 1];
function pente(v) {
  const p = [];
  for (let j = 1; j < 9; j++)
    for (let i = 0; i < j; i++) p.push(trunc(((v[j] - v[i]) * 1e6) / (j - i)));
  const m = trunc(milieu(p.sort(ordre)) / 2);
  const projection = v.map((n, i) => n * 1e6 + (9 - i) * m).sort(ordre)[4];
  return max(0, floor((projection + 5e5) / 1e6));
}

function volume(x) {
  if (x.length !== 23 || min(...x) < 0 || max(...x) > 1e9)
    throw Error("valeurs");
  function candidat(k, n) {
    if (k === 0)
      return round(milieu(x.slice(max(0, n - 12), n).sort(ordre)) / 2);
    if (k === 1) return x[n - 1];
    if (k === 2) return pente(x.slice(n - 9, n));
    return x[n - k + 1];
  }
  let choix = 0,
    base,
    perte;
  for (let k = 0; k < 10; k++) {
    let cout = 0;
    for (let i = 9; i < 17; i++) cout += abs(x[i] - candidat(k, i));
    if (!k) base = perte = cout;
    else if (
      cout < perte &&
      cout * 4 < 3 * base &&
      (k < 3 || 2 * cout < base)
    ) {
      choix = k;
      perte = cout;
    }
  }
  function estimer(n) {
    let a = x[n - 1],
      b = a,
      nb = 0,
      niveau = 0,
      cumul = 0,
      repetition = false;
    for (let j = 1; j <= min(8, n - 9); j++) {
      const y = x[n - j];
      a = min(a, y);
      b = max(b, y);
      if (b - a > max(6, floor(a / 8))) break;
      cumul += y;
      const avant = x.slice(max(0, n - j - 12), n - j).sort(ordre);
      const centre = round(milieu(avant) / 2);
      const rayon = max(
        4,
        floor(centre / 10),
        3 * milieu(avant.map((z) => abs(z - centre)).sort(ordre)),
      );
      if (a > centre + rayon || b < centre - rayon) {
        nb = j;
        niveau = round(cumul / j);
        repetition =
          a > centre + rayon
            ? avant.at(-1) > centre + rayon
            : avant[0] < centre - rayon;
      }
    }
    if (nb && choix > 2) {
      const phase = x[n - nb - choix + 1];
      if (abs(phase - x[n - nb]) <= max(4, floor(phase / 10))) nb = 0;
    }
    if (nb >= 3) return [niveau, nb, "changement de niveau"];
    if (nb === 2)
      return repetition
        ? [candidat(0, n), 2, "pointes répétées"]
        : [niveau, 2, "palier provisoire"];
    const k = nb === 1 && choix !== 2 ? 0 : choix;
    return [
      candidat(k, n),
      nb,
      ["médiane locale", "dernière période", "pente médiane", "cycle"][
        min(k, 3)
      ],
    ];
  }
  let somme = 0,
    r = 0;
  for (let j = 17; j < 23; j++) {
    const diff = abs(x[j] - estimer(j)[0]);
    somme += diff;
    r = max(r, diff);
  }
  const [valeur, suite, methode] = estimer(23);
  let motif = "";
  if (suite === 1) motif = "pointe ou rupture à vérifier";
  else if (suite === 2 || suite === 3) motif = "nouveau niveau à confirmer";
  else if ((!suite || valeur < 12) && r * 2 > valeur)
    motif = "écart récent important";
  return {
    valeur,
    bas: max(0, valeur - r),
    haut: valeur + r,
    erreur: floor(somme / 6),
    temoins: 6,
    methode,
    incertain: !!motif,
    version: "retours-1",
    dernier: x[22],
    mediane: candidat(0, 23),
    suite,
    motif,
    politique: "vigilance-1",
  };
}
function apprendre() {
  const mots = (t) => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const code = readFileSync(
    "projets/intelligence/reclamation/second.sialors",
    "utf8",
  );
  const poids = new Map(),
    classes = [],
    totaux = [0, 0, 0],
    proprietaires = new Map();
  for (const [, k, s] of code.matchAll(/classe (\w+) "(.*?)"/g)) {
    if (!classes.includes(k)) classes.push(k);
    const i = classes.indexOf(k);
    for (const m of mots(s)) {
      if (!poids.has(m)) poids.set(m, [0, 0, 0]);
      proprietaires.set(m, i);
      poids.get(m)[i]++;
      totaux[i]++;
    }
  }
  for (const [m, v] of poids)
    poids.set(
      m,
      v.map((n, i) =>
        round(1e6 * Math.log((n + 1) / (poids.size + totaux[i]))),
      ),
    );
  const refus = [...code.matchAll(/écarter "(.*?)"/g)].map(
    (m) => " " + m[1] + " ",
  );
  const stop = (motif, score = 0) => ({
    classe: "inconnu",
    motif,
    score,
    ligne: 35,
  });
  return (texte) => {
    const xs = mots(texte);
    if (xs.length > 128 || Buffer.byteLength(texte) > 1024)
      throw Error("texte");
    const s = " " + xs.join(" ") + " ";
    if (refus.some((x) => s.includes(x))) return stop("expression à relire");
    const v = [0, 0, 0];
    let k;
    for (const m of xs) {
      if (!poids.has(m)) continue;
      const u = proprietaires.get(m);
      if (k !== undefined && k !== u) return stop("sujets incompatibles");
      k = u;
      const w = poids.get(m);
      for (let j = 0; j < 3; j++) v[j] += w[j];
    }
    const top = max(...v);
    if (v.indexOf(top) !== v.lastIndexOf(top))
      return stop("classement incertain");
    const score = round(
      100 / v.reduce((a, b) => a + Math.exp((b - top) / 1e6), 0),
    );
    return score < 60
      ? stop("classement incertain", score)
      : { classe: classes[v.indexOf(top)], motif: "", score, ligne: 35 };
  };
}
const suspendre = (ligne) => ({ action: "vérifier", ligne });
function vigilance([t, s, r, n]) {
  if (t < 0 || t > 6 || s < 0 || s > 8 || r < 0 || n < 0)
    throw Error("diagnostic");
  if (t < 3) return suspendre(7);
  if (s === 1) return suspendre(8);
  if (s === 2 || s === 3) return suspendre(9);
  if ((s === 0 || n < 12) && r > floor(n / 2)) return suspendre(10);
  return { action: "conserver", ligne: 11 };
}
function concordance([refus, ambigu, accord, score, age]) {
  if (refus || ambigu) return suspendre(7);
  if (!accord) return suspendre(8);
  if (age < 0 || age >= 300) return suspendre(9);
  if (score < 60 || score > 100) return suspendre(10);
  return { action: "proposer", ligne: 11, proposition: "Demander un visa" };
}
const fn = { volume, messages: apprendre(), vigilance, concordance }[
  process.argv[2]
];
const lot = JSON.parse(readFileSync(0, "utf8"));
for (let i = 0; i < Number(process.argv[3]); i++) {
  const t = process.hrtime.bigint();
  const res = lot.map(fn);
  const ns = process.hrtime.bigint() - t;
  console.log(ns.toString(), process.resourceUsage().maxRSS * 1024);
  console.log(JSON.stringify(res));
}
