// Les demandes restent sur l’appareil. Les mots courts comme Go, IA, si et C
// désignent des mots entiers. Conserver + et # pour distinguer C, C++ et C#.
function mots(texte) {
  return (
    texte
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replaceAll("œ", "oe")
      .match(/[a-z0-9]+(?:\+\+|#)?|[<>=!]+/g) ?? []
  );
}
const liaison = new Set(
  "a au aux ce cette comment d dans de des du en est et faire je l la le les ma me mon on ou par pour qu que quelle quelles quels quel sa sur un une utiliser avec veut voudrais".split(
    " ",
  ),
);
const formes = new Map([
  ["if", "si"],
  ["else", "sinon"],
  ["then", "alors"],
  ["js", "javascript"],
  ["ts", "typescript"],
  ["golang", "go"],
]);
export function preparerRecherche(fiches) {
  return fiches.map((fiche) => ({
    ...fiche,
    titre: mots(fiche.nom),
    cles: mots(fiche.mots),
  }));
}
function poids(mot, liste) {
  if (liste.includes(mot)) return 3;
  if (mot.length < 3) return 0;
  const racine = mot.length > 4 && mot.endsWith("s") ? mot.slice(0, -1) : mot;
  return liste.some((c) => c.startsWith(racine)) ? 1 : 0;
}
export function rechercher(index, texte, groupe = "tout") {
  let chaine = mots(texte);
  let termes = chaine.filter((m) => !liaison.has(m));
  if (termes.length > 1) termes = termes.filter((m) => m !== "sialors");
  if (!termes.length) termes = chaine;
  const criteres = [...new Set(termes.map((m) => formes.get(m) ?? m))];
  if (texte.trim() && !criteres.length) return [];
  const resultats = [];
  for (const fiche of index) {
    if (groupe !== "tout" && groupe !== fiche.groupe) continue;
    if (!criteres.length && groupe === "aide" && fiche.url.includes("#"))
      continue;
    let score = 0;
    for (const m of criteres) {
      const points = Math.max(poids(m, fiche.titre) * 2, poids(m, fiche.cles));
      if (!points) {
        score = -1;
        break;
      }
      score += points;
    }
    if (score >= 0) resultats.push({ fiche, score });
  }
  return resultats.sort((a, b) => b.score - a.score).map((r) => r.fiche);
}
