import { editeurSiAlors } from "./edition-code.mjs";
import { coursTypes } from "./sources-types.mjs";

const sel = (id) => document.getElementById(id);
const ed = sel("code-r2"),
  lancer = sel("run-r2"),
  pointe = sel("ligne-types"),
  exporter = sel("export-json"),
  etapes = [...document.querySelectorAll("[data-type-step]")],
  fichiers = [...document.querySelectorAll("[data-code-types]")],
  versions = (c) => (c.module ? [c.source, c.module] : [c.source]),
  textes = coursTypes.map(versions),
  corriges = new Set(),
  essais = new Set();
const { colorer, miroir, vue } = editeurSiAlors(ed,{autres:()=>textes[index].filter((_,i)=>i!==fichier)});
let index = 0,
  serie = 0,
  worker,
  delai,
  fichier = 0,
  cible = 0,
  ligne = 0,
  colonne = 1,
  documentJSON = "";
const actif = () => coursTypes[index];
const nom = (k) => (k ? "port" : actif().fichier) + ".sialors";
const exercice = () => (actif().module ? 1 : 0);
const faux = (c) => (c.module ?? c.source).replace(c.correct, c.erreur);
const intact = () => versions(actif()).every((v, j) => v === textes[index][j]);
function stopper() {
  serie++;
  clearTimeout(delai);
  worker?.terminate();
  worker = undefined;
  lancer.disabled = false;
  lancer.textContent = "Exécuter";
}
function selection() {
  etapes.forEach((b, i) => {
    b.setAttribute("aria-pressed", String(index === i));
    b.classList.toggle("typ-ok", corriges.has(i));
  });
  sel("progres-types").textContent =
    corriges.size +
    " / " +
    etapes.length +
    " corrigé" +
    (corriges.size > 1 ? "s" : "");
  sel("suite-types").textContent =
    index === etapes.length - 1 ? "Revoir le début ↗" : "Étape suivante ↗";
  sel("provoquer").disabled = !intact();
}
function ouvrirFichier(k) {
  fichier = k;
  const plusieurs = Boolean(actif().module);
  fichiers[0].parentElement.hidden = !plusieurs;
  sel("fichier-types").hidden = plusieurs;
  sel("guide-module").hidden = !plusieurs;
  fichiers.forEach((b, j) => b.setAttribute("aria-pressed", String(j === k)));
  ed.value = textes[index][k];
  ed.scrollTop = ed.scrollLeft = 0;
  ed.setAttribute("aria-label", "Contenu de " + nom(k));
  sel("export-r2").textContent = plusieurs
    ? "Télécharger " + nom(k)
    : "Télécharger le code";
  colorer(cible === k ? ligne : 0);
  if (ligne && cible === k) cadrer();
}
function afficher(etat, v, explication, position = 0) {
  // Une réponse ne peut être exportée qu'après la dernière exécution réussie.
  documentJSON = "";
  exporter.hidden = true;
  sel("etat-types").textContent = etat;
  sel("affichage-types").textContent = v;
  sel("explication-types").textContent = explication;
  ligne = position;
  pointe.hidden = !ligne;
  pointe.textContent =
    "Voir " +
    (actif().module ? nom(cible) + ", " : "la ") +
    "ligne " +
    ligne +
    " ↗";
  const panneau = pointe.closest(".typ-colis");
  panneau.classList.toggle("typ-erreur", etat === "À corriger");
  panneau.classList.remove("typ-document");
  colorer(cible === fichier ? ligne : 0);
  selection();
}
function resultat(r) {
  clearTimeout(delai);
  lancer.disabled = false;
  lancer.textContent = "Exécuter";
  const c = actif();
  if (r.erreur || r.limite) {
    let message = r.erreur || r.limite;
    cible = c.module && r.fichier === "port.sialors" ? 1 : 0;
    if (r.fichier === "programme.sialors")
      message = message.replace(/^programme\.sialors/, nom(0));
    let pos = r.ligne || Number(/ligne (\d+)/.exec(message)?.[1]);
    colonne = r.colonne || 1;
    const guide =
      r.erreur &&
      cible === exercice() &&
      textes[index][cible] === faux(c) &&
      (!c.module || textes[index][0] === c.source);
    if (guide) {
      essais.add(index);
      const attendu = faux(c)
        .slice(0, faux(c).indexOf(c.erreur))
        .split("\n").length;
      if (pos !== attendu) {
        pos = attendu;
        colonne = 1;
      }
    }
    if (fichier !== cible && pos) ouvrirFichier(cible);
    afficher(
      "À corriger",
      message,
      guide
        ? c.aide
        : "Vérifiez la ligne indiquée ou rétablissez l’exemple de départ.",
      pos > 0 && pos <= textes[index][cible].split("\n").length ? pos : 0,
    );
    if (ligne) cadrer();
    return;
  }
  const sortie = r.sortie.trim();
  const origine =
    versions(c).every((v, j) => v.trim() === textes[index][j].trim()) &&
    sortie === c.attendu;
  if (origine && essais.has(index)) {
    corriges.add(index);
    essais.delete(index);
    afficher("Correction réussie", sortie, c.indice);
  } else {
    afficher(
      "Résultat" +
        (r.tests ? " · " + r.tests + " test" + (r.tests > 1 ? "s" : "") : ""),
      sortie || "Aucune ligne affichée.",
      origine
        ? c.indice
        : "Votre programme a été exécuté. Les corrections guidées portent sur les valeurs de l’exemple d’origine.",
    );
  }
  if (c.module && sortie) {
    try {
      JSON.parse(sortie);
      // Conserver les octets du moteur, y compris les nombres exacts.
      documentJSON = r.sortie;
      exporter.hidden = false;
      exporter.closest(".typ-colis").classList.add("typ-document");
    } catch {
      /* Un programme modifié peut afficher du texte libre. */
    }
  }
}
function cadrer() {
  const repere = miroir.children[ligne - 1];
  if (repere)
    ed.scrollTop = Math.max(0, repere.offsetTop - ed.clientHeight * 0.35);
  ed.scrollLeft = 0;
  vue();
}
function executer() {
  if (lancer.disabled) return;
  const invalide = textes[index].findIndex(
    (v) => !v.trim() || v.split("\n").length > 1024 || v.length > 32768,
  );
  if (invalide !== -1) {
    ouvrirFichier(invalide);
    afficher(
      "À corriger",
      "Taille de " + nom(invalide),
      "Entrez de 1 à 1 024 lignes, dans la limite de 32 768 caractères par fichier.",
    );
    return;
  }
  const id = ++serie;
  afficher("Exécution locale", "Calcul…", "Le compilateur contrôle les types.");
  lancer.disabled = true;
  lancer.textContent = "En cours…";
  function incident() {
    if (id !== serie) return;
    stopper();
    afficher(
      "Exécution interrompue",
      "Calcul indisponible",
      "Vérifiez que votre navigateur prend en charge WebAssembly, raccourcissez le programme ou réessayez.",
    );
  }
  try {
    worker ??= new Worker("/calcul.mjs");
    worker.onerror = incident;
    worker.onmessage = ({ data }) => {
      if (id === serie && data.id === id) resultat(data.resultat);
    };
    delai = setTimeout(incident, 12000);
    const [programme, port] = textes[index];
    worker.postMessage({
      id,
      programme,
      modules: actif().module ? { port } : undefined,
    });
  } catch {
    incident();
  }
}
function charger(k, numero = 0) {
  if (lancer.disabled) stopper();
  index = k;
  cible = ligne = 0;
  const c = actif();
  for (const [id, texte] of Object.entries({
    objectif: c.titre,
    resume: c.resume,
    entree: c.entree,
    sortie: c.sortie,
    fichier: nom(0),
    commande: "siac executer " + nom(0),
  }))
    sel(id + "-types").textContent = texte;
  ouvrirFichier(numero);
  executer();
}
etapes.forEach((b, i) => (b.onclick = () => charger(i)));
fichiers.forEach((b, i) => (b.onclick = () => ouvrirFichier(i)));
sel("provoquer").onclick = () => {
  if (!intact()) return;
  textes[index][exercice()] = faux(actif());
  charger(index, exercice());
};
pointe.onclick = () => {
  if (cible !== fichier) ouvrirFichier(cible);
  const lignes = ed.value.split("\n");
  const debut = lignes
    .slice(0, ligne - 1)
    .reduce((n, v) => n + v.length + 1, 0);
  const pos =
    debut +
    Array.from(lignes[ligne - 1])
      .slice(0, colonne - 1)
      .join("").length;
  ed.focus();
  ed.setSelectionRange(pos, pos);
  cadrer();
};
sel("reset-r2").onclick = () => {
  essais.delete(index);
  textes[index] = versions(actif());
  charger(index);
};
sel("suite-types").onclick = () => {
  charger((index + 1) % etapes.length);
  etapes[index].focus({ preventScroll: true });
  etapes[index].scrollIntoView({ block: "center" });
};
function telecharger(nom, texte, type) {
  const a = document.createElement("a");
  a.download = nom;
  a.href = URL.createObjectURL(
    new Blob([texte], { type: type + ";charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
sel("export-r2").onclick = () =>
  telecharger(nom(fichier), ed.value, "text/plain");
exporter.onclick = () => {
  if (documentJSON)
    telecharger("offres.json", documentJSON, "application/json");
};
ed.oninput = () => {
  if (lancer.disabled) stopper();
  textes[index][fichier] = ed.value;
  afficher(
    "Modification",
    "À exécuter",
    "Vérifiez votre changement avec le bouton Exécuter.",
  );
};
ed.onkeydown = (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    executer();
  }
};
lancer.onclick = executer;
window.addEventListener("pagehide", stopper);
const departTypes = Number(new URLSearchParams(location.search).get("etape"));
charger(
  Number.isInteger(departTypes) &&
    departTypes > 0 &&
    departTypes <= etapes.length
    ? departTypes - 1
    : 0,
);
