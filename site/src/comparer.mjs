import "./choix.mjs";
import { couleur, element } from "./coloration.mjs";
import { exemples, exemple, langages, noms } from "./langages.mjs";
const q = (s) => document.querySelector(s);
const tous = (s) => document.querySelectorAll(s);
const parametres = new URLSearchParams(location.search);
const liste = q("#autre-langue");
function choisir(sel, nom) {
  if ([...sel.options].some((o) => o.value === nom)) {
    sel.value = nom;
    sel.dispatchEvent(new Event("change"));
  }
}
// Garder un lien partageable même après une série de choix très rapides.
// Certains navigateurs limitent la fréquence d’écriture dans l’historique.
let enregistrement;
function memoriser(cle, valeur) {
  parametres.set(cle, valeur);
  clearTimeout(enregistrement);
  enregistrement = setTimeout(() => {
    const url = new URL(location.href);
    for (const k of ["langage", "exemple", "choix", "mesure", "stat"])
      if (parametres.has(k)) url.searchParams.set(k, parametres.get(k));
    try {
      history.replaceState(null, "", url);
    } catch {}
  }, 350);
}
function noter(texte) {
  const fragment = document.createDocumentFragment();
  const tokens =
    /"(?:\\.|[^"\\])*"|\b(?:if|else|for|const|let|int|void|func|var|in|of|do|end|fi|done|then|foreach|class|public|static|final|my|local|range|return|import|package)\b|\b\d+\b|\b\w+(?=\()|[><=+*]+/g;
  let pos = 0;
  for (const m of texte.matchAll(tokens)) {
    const mot = m[0];
    const type = mot.startsWith('"')
      ? "chaine"
      : /^\d/.test(mot)
        ? "nombre"
        : /^[><=+*]/.test(mot)
          ? "op"
          : texte[m.index + mot.length] === "("
            ? "appel"
            : "mot";
    fragment.append(
      texte.slice(pos, m.index),
      element("span", "sa-" + type, mot),
    );
    pos = m.index + mot.length;
  }
  fragment.append(texte.slice(pos));
  return fragment;
}
choisir(liste, parametres.get("langage"));
let tache = Math.max(
  0,
  exemples.findIndex((x) => x.id === parametres.get("exemple")),
);
let indice = parametres.get("choix") === "0" ? 0 : 1;
function remplir(sel, langue) {
  const root = q(sel);
  const { code, ligne, sortie } = exemple(langue, tache, indice);
  root.querySelector("h2").textContent = noms[langue];
  root.querySelector("code").replaceChildren(
    ...code.split("\n").map((t, i) => {
      const ligneCode = element(
        "span",
        "source-ligne" + (ligne === i + 1 ? " execution-sa" : ""),
      );
      ligneCode.dataset.ligne = i + 1;
      ligneCode.append(langue === "sialors" ? couleur(t) : noter(t));
      return ligneCode;
    }),
  );
  root.querySelector(".sortie-double span").textContent = "Ligne " + ligne;
  root.querySelector(".sortie-double strong").textContent = sortie;
  const b = root.querySelector("button");
  b.setAttribute("aria-label", "Copier le code " + noms[langue]);
  b.textContent = "Copier";
  b.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code + "\n");
      b.textContent = "Copié ✓";
    } catch {
      b.textContent = "Copie impossible";
      const sel = window.getSelection();
      sel.selectAllChildren(root.querySelector("code"));
    }
    setTimeout(() => (b.textContent = "Copier"), 1800);
  };
}
function afficher() {
  const choix = liste.value,
    ex = exemples[tache];
  q("#langue-titre").textContent = " " + noms[choix];
  q("#question-comparaison").textContent = ex.question;
  for (const b of tous("[data-tache]"))
    b.setAttribute("aria-pressed", String(b.dataset.tache === ex.id));
  for (const b of tous("[data-entree]")) {
    b.setAttribute("aria-pressed", String(+b.dataset.entree === indice));
    b.textContent = ex.valeurs[+b.dataset.entree] + " " + ex.unite;
  }
  remplir("#gauche", "sialors");
  remplir("#droite", choix);
  q("#reponse-commune").textContent = "Même résultat · " + ex.resultats[indice];
  q("#explication-commune").textContent = ex.explications[indice];
  q("#exercer").href = "/formation#" + ex.lecon;
  q("#modifier-comparaison").href =
    "/formation?" +
    new URLSearchParams({
      projet: "programmes",
      modele: ex.id,
      choix: indice,
      langage: choix,
    });
  q("#nom-choix").textContent = noms[choix];
  q("#conseil-choix").textContent = langages[choix].choix;
  q("#detail-choix").textContent = langages[choix].detail;
  q("#limite-chrono").textContent =
    (!["python", "go", "javascript"].includes(choix)
      ? "Aucun temps comparable pour " + noms[choix] + " sur ces fichiers. "
      : "") +
    "Ces résultats concernent les programmes testés sur un Mac Apple M3. Ils ne classent pas les langages en général.";
}
liste.addEventListener("change", () => {
  afficher();
  memoriser("langage", liste.value);
});
for (const b of tous("[data-tache]"))
  b.onclick = () => {
    tache = exemples.findIndex((x) => x.id === b.dataset.tache);
    memoriser("exemple", b.dataset.tache);
    afficher();
  };
for (const b of tous("[data-entree]"))
  b.onclick = () => {
    indice = +b.dataset.entree;
    memoriser("choix", indice);
    afficher();
  };
afficher();
const mesures = JSON.parse(q("#mesures").dataset.series);
const historiques = mesures.filter((c) => !c.lots);
const ralentissements = historiques.filter((c) => c.evolution > 0).length;
const select = q("#scenario-mesure");
choisir(select, parametres.get("mesure"));
let statistique = parametres.get("stat") === "95" ? 1 : 0;
const format = (n, k) =>
  n.toLocaleString("fr-FR", {
    minimumFractionDigits: k,
    maximumFractionDigits: k,
  });
function graphique() {
  const cas = mesures.find((m) => m.id === select.value);
  const valeurs = cas.chiffres.map((v) => v[statistique]);
  const max = Math.max(...valeurs);
  q("#expliquer-mesure").textContent = cas.explication;
  q("#taille-mesure").textContent=format(cas.dossiers??10000,0)+" entrées";
  const n = cas.lots ?? 40;
  q("#unite-mesure").textContent = statistique
    ? Math.ceil(n * 0.95) + " mesures sur " + n + " sont inférieures ou égales à ce temps."
    : "Sur " + n + " mesures, la moitié des lots ont pris ce temps ou moins.";
  tous("[data-stat]").forEach((b, i) =>
    b.setAttribute("aria-pressed", String(i === statistique)),
  );
  tous(".mesure-ligne").forEach((ligne, i) => {
    if (i === 1) ligne.querySelector("strong").textContent = cas.lots ? "Go" : "Go optimisé";
    ligne.querySelector("span").textContent =
      format(valeurs[i] / 1000000, 3) + " ms";
    ligne.querySelector("i").style.width = (100 * valeurs[i]) / max + "%";
  });
  if (cas.distribution) {
    q("#evolution-mesure").textContent="Les quatre langages rendent les mêmes 10 000 décisions. Chaque réponse, sa ligne et les cas inchangés sont vérifiés après le chronométrage. Le temps porte sur la règle seule.";
    return;
  }
  if (cas.relais) {
    q("#evolution-mesure").textContent="Les quatre langages rendent les mêmes 10 000 décisions, même lorsque rien ne change. Ces temps couvrent le calcul en mémoire. Le banc sur deux hôtes inclut le réseau, PostgreSQL et le destinataire.";
    return;
  }
  if(cas.donnees){
    q("#evolution-mesure").textContent="Les quatre langages rendent les mêmes 10 000 décisions, lignes et propositions. La mesure porte sur le calcul de la règle en mémoire. Les lectures SQL et la migration sont chronométrées séparément.";
    return;
  }
  if(cas.ia) {
    q("#evolution-mesure").textContent="Les quatre programmes ont répondu de façon identique sur les "+format(cas.dossiers,0)+" entrées de chaque passage. Nous comparons les réponses hors chronomètre. Les résultats détaillés distinguent les succès, les erreurs et les relectures.";
    return;
  }
  if(cas.phase) {
    q("#evolution-mesure").textContent = format(cas.nb,0)+" actions changeraient. Les "+format(cas.identiques,0)+" autres dossiers restent identiques. Le rapport de "+format(cas.octets,0)+" octets est le même dans les quatre langages.";
    return;
  }
  if(cas.lots) {
    const evolution =
      "Sur les mêmes fichiers, le temps médian de SiAlors a " +
      (cas.evolution>0 ? "augmenté" : "baissé") + " de " + format(Math.abs(cas.evolution),2) + " % depuis la dev.8.";
    q("#evolution-mesure").textContent = evolution +
      " Sans les optimisations de parcours, la médiane de la dev.9 est de " + format(cas.general/1e6,3) + " ms.";
    return;
  }
  q("#evolution-mesure").textContent =
    "Un autre essai sur 1 200 fichiers compare deux versions de SiAlors. Pour « " +
    cas.titre +
    " », le temps médian de la dev.9 est " +
    (cas.evolution >= 0 ? "plus long" : "plus court") +
    " de " +
    format(Math.abs(cas.evolution), 2) +
    " % par rapport à la dev.8. Sur les " +
    historiques.length +
    " exercices, " +
    ralentissements +
    " ont ralenti.";
}
select.addEventListener("change", () => {
  graphique();
  memoriser("mesure", select.value);
});
for (const b of tous("[data-stat]"))
  b.onclick = () => {
    statistique = +b.dataset.stat;
    graphique();
    memoriser("stat", statistique ? "95" : "50");
  };
graphique();
