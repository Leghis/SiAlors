import { preparerRecherche, rechercher } from "./recherche.mjs";
// L’index n’est demandé qu’à l’ouverture. La recherche reste locale.
const q = (s) => document.querySelector(s);
const dialogue = q("#index-site"),
  champ = q("#requete"),
  liste = q("#reponses-index");
const groupes = {
  tout: "Tout",
  cours: "Cours",
  projet: "Projets",
  exemples: "Exemples",
  aide: "Référence",
  mesures: "Mesures",
  langages: "Langages",
};
let donnees,
  groupe = "tout";
// Proposer des points de départ plutôt qu’un annuaire de toutes les leçons.
const departs = [
  "/formation#etape-1",
  "/formation#depart",
  "/formation?projet=programmes",
  "/formation?exemple=liste",
  "/comparer",
  "/formation?aide=guide",
  "/formation?projet=atelier",
  "/formation?aide=installer",
];
function afficher() {
  const debut = groupe === "tout" && !champ.value.trim();
  const visibles = debut
    ? departs.map((url) => donnees.find((r) => r.url === url)).filter(Boolean)
    : rechercher(donnees, champ.value, groupe);
  const contenu = document.createDocumentFragment();
  for (const item of visibles) {
    const l = document.createElement("a"),
      nom = document.createElement("strong"),
      categorie = document.createElement("span");
    l.href = item.url;
    nom.textContent = item.nom;
    categorie.textContent = groupes[item.groupe];
    l.append(nom, categorie);
    contenu.append(l);
  }
  q("#taille-index").textContent = debut
    ? "Accès directs"
    : visibles.length
      ? visibles.length + " résultat" + (visibles.length > 1 ? "s" : "")
      : groupe === "tout"
        ? "Aucun résultat. Essayez « stock » ou « afficher »."
        : "Aucun résultat dans cette rubrique. Choisissez « Tout » pour élargir la recherche.";
  liste.replaceChildren(contenu);
  liste.scrollTop = 0;
}
function filtrer(valeur) {
  groupe = valeur;
  q("#titre-index").textContent =
    valeur === "tout" ? "Rechercher" : groupes[valeur];
  for (const b of q("#groupes-index").children)
    b.setAttribute("aria-pressed", String(b.dataset.filtre === groupe));
  if (donnees) afficher();
}
for (const [id, label] of Object.entries(groupes)) {
  const b = document.createElement("button");
  b.textContent = label;
  b.dataset.filtre = id;
  b.onclick = () => filtrer(id);
  q("#groupes-index").append(b);
}
function fermer() {
  dialogue.close();
}
dialogue.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    fermer();
  }
});
async function chercher(valeur) {
  champ.value = "";
  filtrer(valeur);
  q("#groupes-index").scrollLeft = 0;
  dialogue.showModal();
  if (valeur === "tout" || !matchMedia("(pointer:coarse)").matches)
    champ.focus();
  else q("[data-fermer]").focus({ preventScroll: true });
  if (donnees) return;
  q("#taille-index").textContent = "Chargement…";
  try {
    const r = await fetch("/recherche.json");
    if (!r.ok) throw Error();
    donnees = preparerRecherche(await r.json());
    afficher();
  } catch {
    q("#taille-index").textContent =
      "Index indisponible. Fermez la recherche et réessayez.";
  }
}
champ.oninput = () => {
  if (donnees) afficher();
};
champ.onkeydown = (e) => {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    liste.querySelector("a")?.focus();
  }
  if (e.key === "Enter" && champ.value.trim())
    liste.querySelector("a")?.click();
};
liste.onkeydown = (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (e.key === "ArrowDown") e.target.nextElementSibling?.focus();
    else (e.target.previousElementSibling || champ).focus();
  }
};
q("[data-fermer]").onclick = fermer;
dialogue.addEventListener("click", (e) => {
  const r = dialogue.getBoundingClientRect();
  if (
    e.target.closest("a") ||
    (e.target === dialogue &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom))
  )
    fermer();
});
document.addEventListener("click", (e) => {
  const ouvrir = e.target.closest("button[data-index]");
  if (ouvrir) chercher(ouvrir.dataset.index);
  // Les raccourcis de lecture ne doivent pas remplacer l’adresse d’une
  // leçon ou d’un sujet quand la personne la copie ou recharge la page.
  const saut = e.target.closest('a[href="#haut"], a[href="#contenu"]');
  if (
    !saut ||
    e.defaultPrevented ||
    e.button ||
    e.metaKey ||
    e.shiftKey ||
    e.ctrlKey ||
    e.altKey
  )
    return;
  e.preventDefault();
  const destination =
    saut.hash === "#haut" ? q("header .signature") : q("#contenu");
  destination.focus({ preventScroll: true });
  if (saut.hash === "#haut") scrollTo({ top: 0 });
  else destination.scrollIntoView({ block: "start" });
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !dialogue.open &&
    !e.target.closest(
      "input,textarea,select,[contenteditable], [role=combobox]",
    )
  ) {
    e.preventDefault();
    chercher("tout");
  }
});

const cible = q("#contenu");
const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);
const mode = (
  page === "formation"
    ? ["projet", "exemple", "aide"]
    : page === "comparer"
      ? ["mesures"]
      : []
).find((k) => params.has(k));

function montrerSujet(defiler = true) {
  if (["#haut", "#contenu"].includes(location.hash)) return;
  const sel = q("#sujet-actif");
  const ancre = document.getElementById(location.hash.slice(1));
  if (sel) {
    const sujet = ancre?.closest("[data-sujet]") || q("[data-sujet]");
    for (const n of document.querySelectorAll("[data-sujet]"))
      n.hidden = n !== sujet;
    sel.value = sujet.dataset.sujet;
    sel.dispatchEvent(new Event("change"));
  }
  if (!ancre || !defiler) return;
  for (let parent = ancre; parent; parent = parent.parentElement)
    if (parent.tagName === "DETAILS") parent.open = true;
  ancre.scrollIntoView({ block: "start", behavior: "instant" });
}
function styles(url) {
  return new Promise((ok, echec) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/" + url;
    link.onload = ok;
    link.onerror = echec;
    document.querySelector('link[href="/site.css"]').before(link);
  });
}
async function ouvrirOutil() {
  const nom = params.get(mode);
  const comparaison = mode === "mesures";
  const index = mode === "exemple" ? "exemples" : mode;
  cible.setAttribute("aria-busy", "true");
  const retour = comparaison ? "/comparer" : "/formation";
  const autres =
    mode === "exemple"
      ? ""
      : `<button data-index="${index}">${groupes[index]} <span aria-hidden="true">＋</span></button>`;
  const bande = `<div class="large barre-outil"><a href="${retour}">← ${comparaison ? "Comparer" : "Formation"}</a>${autres}</div>`;
  try {
    if (!/^[a-z0-9-]{1,48}$/.test(nom)) throw Error();
    const r = await fetch(
      "/ressources/" +
        mode +
        "-" +
        (mode === "exemple" ? "liste" : nom) +
        ".json",
    );
    if (!r.ok) throw Error();
    const fiche = await r.json();
    await Promise.all(
      [
        "style.css",
        "edition.css",
        "decouverte.css",
        "pratique.css",
        "agents.css",
        "outil.css",
      ].map(styles),
    );
    document.title = fiche.nom + " · SiAlors";
    document.body.classList.add("interieur");
    cible.className = "outil";
    // Seulement des gabarits locaux préparés à la construction, sans interpolation des saisies.
    cible.innerHTML = bande + fiche.html;
    montrerSujet(false);
    await import("./interface.mjs");
    for (const src of fiche.modules) await import(src);
    const select = q("#sujet-actif");
    if (select)
      select.addEventListener("change", () => {
        const sujet = q("[data-sujet]:not([hidden])");
        if (select.value === sujet.dataset.sujet) return;
        history.pushState(null, "", "#" + select.value);
        montrerSujet(false);
        scrollTo({ top: 0, behavior: "instant" });
      });
    window.addEventListener("hashchange", () => montrerSujet());
    delete document.documentElement.dataset.chargement;
    await document.fonts.ready;
    montrerSujet();
  } catch (err) {
    cible.innerHTML =
      bande +
      '<section class="large introuvable"><h1>Contenu indisponible</h1><p>Vérifiez votre connexion ou cherchez un autre exemple.</p><button class="bouton" id="recharger">Réessayer</button></section>';
    q("#recharger").onclick = () => location.reload();
    console.warn("Chargement de la ressource impossible.", err);
  } finally {
    cible.removeAttribute("aria-busy");
    delete document.documentElement.dataset.chargement;
  }
}
if (mode) await ouvrirOutil();
else if (page === "index") await import("./accueil.mjs");
else if (page === "formation") await import("./cours.mjs");
else if (page === "comparer") await import("./comparer.mjs");
document.documentElement.dataset.pret = "oui";
