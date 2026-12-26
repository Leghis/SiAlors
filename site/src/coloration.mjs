// Le texte source ne passe jamais par un interpréteur HTML, y compris
// pendant la frappe, le collage et le retour d'un diagnostic.
const mots = new Set(
  "programme étape classe confier ajouter à fichier règle exemple fin si alors sinon et ou non dans pour chaque de tant que selon cas quand soit variable devient retourner afficher utiliser module privé test vérifier requiert entrée précondition exiger proposer conserver avec attendre fonction structure champ action service route transaction table clé initial file écran formulaire bouton liste donnée agent workflow appeler outil séparer interdire autoriser choisir classifier classer apprendre local modèle seuil intention sujet exclure message version sur parallèle refuser limite envoyer vers traiter lire écrire condition résultat exécuter trace capacité exemple défaut réponse importer type variante index privée fourni valide présent export sialors siac curl mkdir cd export".split(
    " ",
  ),
);
const types = new Set(
  "ensemble dictionnaire option nombre ordonné flottant booléen durée entier décimal texte choix date argent octets vrai faux ia CSV GET POST PUT PATCH DELETE".split(
    " ",
  ),
);
const lexemes =
  /"(?:\\.|[^"\\])*"?|'[^']*'?|#.*|\/\/.*|(?:\d+\.)?\d+|[\p{L}_$][\p{L}\p{N}\p{M}_$]*|[=<>!:+*%/\-]+|[.,()[\]{}]/gu;
export const element = (tag, cls, texte = "") => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = texte;
  return n;
};
export function couleur(s) {
  const f = document.createDocumentFragment();
  let dernier = 0;
  for (const m of s.matchAll(lexemes)) {
    const t = m[0],
      c = t[0];
    const classe =
      c === "#" || t.startsWith("//")
        ? "note"
        : c === '"' || c === "'"
          ? "chaine"
          : /\d/.test(c)
            ? "nombre"
            : types.has(t)
              ? "type"
              : mots.has(t)
                ? "mot"
                : s[m.index + t.length] === "("
                  ? "appel"
                  : /^[=\-+<>!*%:/]/.test(c)
                    ? "op"
                    : /^[A-ZÉÈ]/.test(c)
                      ? "type"
                      : "";
    if (!classe) continue;
    if (m.index > dernier) f.append(s.slice(dernier, m.index));
    f.append(element("span", "sa-" + classe, t));
    dernier = m.index + t.length;
  }
  f.append(s.slice(dernier));
  return f;
}
