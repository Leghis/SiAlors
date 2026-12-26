// Même convention que les chemins de _headers, avec un seul joker.
export function correspondanceEntete(modele, chemin) {
  const i = modele.indexOf("*");
  if (i === -1) return modele === chemin;
  if (modele.indexOf("*", i + 1) !== -1)
    throw Error("Un seul joker autorisé par chemin");
  return (
    chemin.length >= modele.length - 1 &&
    chemin.startsWith(modele.slice(0, i)) &&
    chemin.endsWith(modele.slice(i + 1))
  );
}
