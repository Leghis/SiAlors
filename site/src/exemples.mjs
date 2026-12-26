import { fiches } from "./fiches.mjs";
import { element, couleur } from "./coloration.mjs";

const q = (s) => document.querySelector(s);
const select = q("#fiche-active");
const choix = [...document.querySelectorAll("[data-choice]")];
let fiche;
const texte = (id, t) => {
  document.getElementById(id).textContent = t;
};
function situation(i) {
  const option = fiche.options[i];
  choix.forEach((b, k) => b.setAttribute("aria-pressed", String(i === k)));
  q("[data-etape]").dataset.etape = i;
  q("[data-etape]").dataset.numero = option.n;
  texte("faits-cas", option.phrase);
  texte("variables-cas", option.faits);
  texte("numero-cas", "Ligne " + option.n);
  q("#extrait-cas").replaceChildren(couleur(option.extrait));
  texte("decision-cas", option.decision);
  texte("raison-cas", option.raison);
  queueMicrotask(() => {
    for (const n of document.querySelectorAll("#source-cas .source-ligne"))
      n.classList.toggle("execution-sa", +n.dataset.ligne === option.n);
  });
}
function choisir(id) {
  fiche = fiches.find((x) => x.id === id);
  q("#choisir").hidden = !!fiche;
  q(".etude").hidden = !fiche;
  if (!fiche) {
    document.title = "Exemples · SiAlors";
    return;
  }
  select.value = id;
  const [secteur, titre, contexte, ...explications] = fiche.description;
  document.title = titre + " · SiAlors";
  texte("domaine-cas", secteur);
  texte("titre-cas", titre);
  texte("recit-cas", contexte);
  choix.forEach((b, i) => (b.textContent = fiche.options[i].choix));
  q("#modifier-cas").href = "/formation?projet=atelier&cas=" + id;
  q("#suivre-cas").hidden = id !== "support";
  const supervision = ["vigilance", "concordance"].includes(id);
  q("#mesure-cas").hidden = !fiche.mesure && !supervision;
  q("#mesure-cas").href = supervision ? "/comparer?mesure=ia-" + id + "#mesures" :
    "/comparer?mesures=performances&cas=" + id + "#comparatif";
  texte("source-cas", fiche.programme);
  q("#regle-cas").href = "/exemples/" + id + ".sialors";
  q("#csv-cas").href = "/exemples/" + id + ".csv";
  const cles = [
    "Le problème",
    "La règle",
    "L’effet",
    "Les limites",
    "À vérifier",
  ];
  q("#contexte-etude").replaceChildren(
    ...explications.map((t, i) => {
      const p = element("p", "");
      p.append(element("strong", "", cles[i] + ". "), t);
      return p;
    }),
  );
  q(".pieces-cas").hidden = id !== "qualite";
  situation(1);
}
function aller(id) {
  history.pushState(null, "", "/formation?exemple=" + id);
  choisir(id);
  scrollTo({ top: 0, behavior: "instant" });
}
choix.forEach((b, i) => (b.onclick = () => situation(i)));
select.onchange = () => aller(select.value);
for (const lien of document.querySelectorAll(".directory a,.entete-etude a")) {
  lien.addEventListener("click", (ev) => {
    if (ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey)
      return;
    ev.preventDefault();
    aller(new URL(lien.href).searchParams.get("exemple"));
    if (fiche) q("#fiche-active-choix").focus({ preventScroll: true });
    else q("#recherche").focus({ preventScroll: true });
  });
}
const courant = () =>
  choisir(new URLSearchParams(location.search).get("exemple"));
window.addEventListener("popstate", courant);
courant();
