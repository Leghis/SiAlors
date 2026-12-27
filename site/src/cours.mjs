import "./lecture.mjs";
import { bases } from "./bases.mjs";
import { lecons } from "./lecons.mjs";
import * as debuts from "./premiers.mjs";
import * as regles from "./formation.mjs";
import { element } from "./coloration.mjs";

const $ = (id) => document.getElementById(id);
const tous = (s) => document.querySelectorAll(s);
const mobile = matchMedia("(max-width: 58rem)");
const plan = $("plan-cours");
const bouton = $("plan-mobile");
const reprise = $("continuer");
function deplier(etat) {
  bouton.setAttribute("aria-expanded", String(etat));
  plan.hidden = mobile.matches && !etat;
  if (etat && mobile.matches)
    requestAnimationFrame(() => {
      if (plan.hidden) return;
      const lien = plan.querySelector("[aria-current]");
      if (!lien) {
        plan.scrollTop = 0;
        return;
      }
      const chapitre = lien.closest(".chapitre");
      if (chapitre) chapitre.open = true;
      const haut = plan.getBoundingClientRect().top;
      const origine = (chapitre || lien).getBoundingClientRect().top - haut - 8;
      const bas =
        lien.getBoundingClientRect().bottom - haut - plan.clientHeight + 14;
      plan.scrollTop += Math.max(origine, bas);
    });
}
bouton.onclick = () => deplier(plan.hidden);
mobile.addEventListener("change", () => deplier(false));
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    mobile.matches &&
    !plan.hidden &&
    !document.querySelector("dialog[open]")
  ) {
    deplier(false);
    bouton.focus();
  }
});
function total() {
  const a = debuts.acquisBases(),
    b = regles.acquisRegles(),
    n = a.size + b.size;
  $("score-total").textContent = n + " / " + (bases.length + lecons.length);
  $("progression-cours").value = n;
  for (const chapitre of tous("#plan-cours .chapitre")) {
    const total = chapitre.querySelectorAll(
      "a[data-base],a[data-lecon]",
    ).length;
    const reussis = chapitre.querySelectorAll("a.acquis").length;
    chapitre.querySelector(".reussites").textContent = reussis + " / " + total;
  }
  const i = bases.findIndex((_, k) => !a.has(k)),
    j = lecons.findIndex((_, k) => !b.has(k));
  let derniereSection;
  try {
    derniereSection = localStorage.getItem("sialors.section");
  } catch {}
  const reglesEnCours =
    b.size > 0 && j >= 0 && (!a.size || derniereSection === "regles");
  const prochain =
    i >= 0 && !reglesEnCours
      ? "#etape-" + (i + 1)
      : j >= 0
        ? "#lecon-" + (j + 1)
        : "#integration";
  reprise.hidden = !n || prochain === location.hash;
  reprise.title = prochain.startsWith("#etape-")
    ? bases[i].titre
    : prochain.startsWith("#lecon-")
      ? lecons[j].titre
      : "Relier une application";
  reprise.onclick = () => {
    location.hash = prochain.slice(1);
  };
  $("oublier-bases").disabled =
    !n &&
    ![...tous("[data-progres]")].some((v) => !v.textContent.startsWith("0 /"));
}
document.addEventListener("progression-cours", total);
// Sur un écran étroit, garder le résultat près de la commande sans voler
// le focus à la personne qui vient de lancer le programme.
document.addEventListener("sortie-cours", () =>
  requestAnimationFrame(() => {
    const retour = document.querySelector(
      ".lecon:not([hidden]) :is(.bilan-lecon,.retour-base)",
    );
    if (!retour || retour.getBoundingClientRect().top < 0) return;
    const { bottom, top } = retour.getBoundingClientRect();
    if (bottom + 12 > innerHeight)
      scrollBy({
        top: Math.min(bottom + 18 - innerHeight, Math.max(top - 110, 0)),
        behavior: "instant",
      });
  }),
);
function effacer(confirmation) {
  $("oublier-bases").hidden = confirmation;
  $("confirmer-bases").hidden = $("garder-bases").hidden = !confirmation;
}
$("oublier-bases").onclick = () => {
  effacer(true);
  $("garder-bases").focus();
};
$("garder-bases").onclick = () => {
  effacer(false);
  $("oublier-bases").focus();
};
$("confirmer-bases").onclick = () => {
  debuts.effacerBases();
  regles.effacerRegles();
  try {
    localStorage.removeItem("sialors.section");
  } catch {}
  for (const n of tous("[data-progres]")) {
    try {
      localStorage.removeItem("sialors." + n.dataset.progres);
    } catch {}
  }
  regles.afficherParcours();
  debuts.progression();
  regles.progression();
  effacer(false);
  if (location.hash === "#etape-1") choisir();
  else location.hash = "etape-1";
};
function choisir(deplacer = true) {
  debuts.arret();
  regles.annuler();
  interrompre();
  const hash = location.hash.slice(1);
  const m = hash.match(/^(etape|lecon)-(\d+)$/);
  let type = m
    ? m[1]
    : { niveau10: "projets", apprendre: "projets", exercice: "lecon" }[hash] ||
      hash;
  if (![...tous("[data-seance]")].some((n) => n.dataset.seance === type))
    type = "etape";
  let n = Number(m?.[2]) - 1;
  if (!(type === "lecon" ? lecons : bases)[n]) n = 0;
  let actif;
  for (const el of tous("[data-seance]")) {
    el.hidden = type !== el.dataset.seance;
    if (!el.hidden) actif = el;
  }
  if (type === "etape") debuts.choisir(n);
  if (type === "lecon") regles.charger(n);
  const ancre = ["etape", "lecon"].includes(type) ? type + "-" + (n + 1) : type;
  for (const a of plan.querySelectorAll("a:not(.prerequis)")) {
    if (a.hash === "#" + ancre) {
      a.setAttribute("aria-current", "step");
      const d = a.closest(".chapitre");
      if (d) d.open = true;
    } else a.removeAttribute("aria-current");
  }
  for (const d of tous(".chapitre"))
    if (!d.querySelector("[aria-current]")) d.open = false;
  total();
  deplier(hash === "chapitres");
  document.title =
    actif.querySelector("h2").textContent + " · Formation SiAlors";
  if (deplacer) {
    actif.querySelector("h2").focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: "instant" });
  }
}
window.addEventListener("hashchange", () => {
  if (["#haut", "#contenu"].includes(location.hash)) return;
  choisir();
});
plan.addEventListener("click", (e) => {
  const a = e.target.closest("a");
  if (a && a.hash === location.hash) {
    e.preventDefault();
    choisir();
  }
});

// Relier une règle exécutée dans le Worker à un export sans transmettre le CSV.
const entree = $("csv-integration"),
  verifier = $("simuler-integration"),
  sortie = $("resultats-integration");
let travail, minuteur, decisions;
function interrompre() {
  clearTimeout(minuteur);
  travail?.terminate();
  travail = null;
  verifier.disabled = false;
}
function vider(message) {
  interrompre();
  decisions = null;
  $("export-integration").hidden = true;
  $("json-integration").textContent = "";
  sortie.replaceChildren();
  $("message-integration").textContent = message;
}
entree.oninput = () => vider("Les données ont changé. Relancez la simulation.");
$("reset-integration").onclick = () => {
  entree.value = entree.defaultValue;
  entree.oninput();
  entree.focus();
};
verifier.onclick = () => {
  vider("Lecture du tableau…");
  if (!entree.value.trim())
    return vider("Le tableau est vide. Rétablissez les données de départ.");
  const erreur = () =>
    vider("Simulation interrompue. Vérifiez les données et réessayez.");
  try {
    const w = (travail = new Worker("/calcul.mjs"));
    verifier.disabled = true;
    minuteur = setTimeout(erreur, 15000);
    w.onerror = erreur;
    w.onmessage = ({ data }) => {
      if (w !== travail) return;
      interrompre();
      const r = data.resultat;
      if (r?.erreur) return vider(r.erreur);
      const bilan = r?.bilan;
      if (
        !bilan?.total ||
        bilan.tronque ||
        bilan.details.length !== bilan.total
      )
        return vider(
          "Utilisez un tableau de 1 à 200 lignes pour afficher toutes les décisions.",
        );
      decisions = bilan.details.map(({ id, apres }) => ({ id, ...apres }));
      for (const d of decisions) {
        const ligne = element("div", "decision-csv");
        ligne.append(
          element("strong", "", d.id),
          element("span", "", d.proposition || d.action),
          element("small", "", "Ligne " + d.ligne),
        );
        sortie.append(ligne);
      }
      const corrige =
        decisions.length === 3 &&
        decisions.every(
          ({ id, ligne }, i) => id === "D" + (i + 1) && ligne === [6, 5, 6][i],
        ) &&
        /^D3,11,12\s*$/m.test(entree.value);
      $("message-integration").textContent = corrige
        ? "Réussi. D3 tient dans la salle et les deux autres réponses sont identiques."
        : decisions.some((d) => d.action === "vérifier")
          ? "Un dossier demande une vérification. Corrigez D3 avant de poursuivre."
          : "Comparez D1, D2 et D3 avec l’exemple. D3 doit accueillir 11 invités dans 12 places.";
      $("json-integration").textContent = JSON.stringify(decisions, null, 2);
      $("export-integration").hidden = !corrige;
    };
    w.postMessage({
      id: 1,
      source: $("source-integration").textContent + "\n",
      csv: entree.value.trim() + "\n",
      base: "",
    });
  } catch {
    erreur();
  }
};
$("telecharger-integration").onclick = () => {
  if (!decisions || $("export-integration").hidden) return;
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob([JSON.stringify(decisions, null, 2) + "\n"], {
        type: "application/json",
      }),
    );
  a.href = url;
  a.download = "decisions-salle.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
debuts.progression();
regles.progression();
choisir(false);
