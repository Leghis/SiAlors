import "./choix.mjs";
import { editeurSiAlors } from "./edition-code.mjs";

const q = (s) => document.querySelector(s);
const ed = q("#direct-code"),
  lancer = q("#direct-executer");
const graphe = q("#direct-graphe"),
  bilan = q("#direct-bilan"),
  etat = q("#direct-etat");
const sortie = q("#direct-sortie"),
  variante = q("#direct-variante");
import { fiches } from "./panorama.mjs";
import {
  installerGalerie,
  effacerDessin,
  tracer,
  telecharger,
} from "./galerie.mjs";
const synchroniser = installerGalerie(fiches, choisir);
const brouillons = new Map();
const { colorer, miroir } = editeurSiAlors(ed, { barre: q("#direct-outils") });
function texteBrut(s) {
  const el = document.createElement("samp");
  el.textContent = s;
  el.tabIndex = 0;
  graphe.replaceChildren(el);
}
let fiche,
  machine,
  numero = 0,
  minuteur;
function nettoyer() {
  clearTimeout(minuteur);
  numero++;
  lancer.disabled = false;
  effacerDessin();
  bilan.textContent = etat.textContent = "";
  sortie.querySelector("samp").textContent = "";
  sortie.hidden = true;
  sortie.open = false;
}
function resultat(texte, initial = false) {
  nettoyer();
  if (tracer(fiche, texte, initial)) {
    sortie.querySelector("samp").textContent = texte;
    sortie.hidden = false;
  } else {
    texteBrut(texte || "Aucun texte affiché.");
    bilan.textContent = fiche.verifier
      ? "Déclaration valide"
      : "Sortie du programme";
    etat.textContent = fiche.verifier
      ? "Aucun port ouvert."
      : "Le format de la sortie a changé.";
  }
  q("#comprendre").dataset.etat = initial ? "apercu" : "execute";
}
function erreur(message, ligne) {
  nettoyer();
  bilan.textContent = ligne
    ? "À corriger · ligne " + ligne
    : "Vérifier le programme";
  etat.textContent = message;
  colorer(ligne);
  q("#comprendre").dataset.etat = "erreur";
}
function executer() {
  nettoyer();
  colorer();
  const programme = ed.value,
    id = numero;
  if (!programme.trim())
    return erreur("Écrivez quelques lignes ou rétablissez l’exemple.");
  if (programme.length > 32768 || programme.split("\n").length > 1024)
    return erreur("Ce programme dépasse la taille admise dans cet éditeur.");
  bilan.textContent = fiche.verifier ? "Vérification…" : "Exécution…";
  lancer.disabled = true;
  q("#comprendre").dataset.etat = "calcul";
  const stopper = () => {
    if (id !== numero) return;
    machine?.terminate();
    machine = null;
    erreur(
      "Le moteur local ne répond pas. Réessayez ou vérifiez votre connexion.",
    );
  };
  try {
    machine ??= new Worker("/calcul.mjs");
    machine.onmessage = ({ data }) => {
      if (data.id !== numero || data.id !== id) return;
      const r = data.resultat;
      if (!r) return erreur("Le moteur n’a pas fourni de résultat. Réessayez.");
      if (r.erreur || r.limite) return erreur(r.erreur || r.limite, r.ligne);
      if (fiche.verifier) {
        if (!r.valide || !r.service)
          return erreur("Cet onglet attend la déclaration d’un service.");
        return resultat((r.droits || []).join("\n"));
      }
      resultat(r.sortie || "");
    };
    machine.onerror = stopper;
    minuteur = setTimeout(stopper, 12000);
    machine.postMessage({
      id,
      programme,
      modules: {},
      verifier: fiche.verifier,
    });
  } catch {
    stopper();
  }
}
const selection = q("#direct-selection");
const resultatDirect = q(".direct-reponse");
// Sur petit écran, la première simulation vient dès la présentation.
// Déplacer le même lecteur pour respecter aussi l'ordre de tabulation.
const etroit = matchMedia("(max-width: 54rem)");
function placerTrajet() {
  const avant = etroit.matches && fiche?.nom === "conduite";
  const voisin = q(avant ? "#direct-detail" : ".direct-fiche");
  if (voisin.nextElementSibling !== resultatDirect)
    voisin.after(resultatDirect);
  q("#direct-vers-code").textContent = avant
    ? "Voir le code ↓"
    : "Revenir au code ↑";
}
etroit.addEventListener("change", placerTrajet);
q("#direct-vers-dessin").onclick = () => {
  resultatDirect.focus({ preventScroll: true });
  resultatDirect.scrollIntoView({ block: "start", behavior: "instant" });
};
q("#direct-vers-code").onclick = () => {
  ed.focus({ preventScroll: true });
  ed.scrollIntoView({ block: "center", behavior: "instant" });
};
q("#direct-regle").onclick = (event) => {
  const i = Number(event.currentTarget.dataset.ligne) - 1;
  const lignes = ed.value.split("\n");
  if (!lignes[i]) return;
  const base = lignes.slice(0, i).reduce((s, l) => s + l.length + 1, 0);
  ed.focus({ preventScroll: true });
  ed.setSelectionRange(base + lignes[i].search(/\S/), base + lignes[i].length);
  ed.scrollTop = Math.max(
    0,
    (miroir.children[i]?.offsetTop ?? 0) - ed.clientHeight / 2,
  );
  ed.scrollIntoView({ block: "center", behavior: "instant" });
};
function trouverValeur() {
  const variante = fiche.source.replace(fiche.avant, fiche.apres);
  if (ed.value !== fiche.source && ed.value !== variante) {
    selection.hidden = true;
    return;
  }
  const a = ed.value === fiche.source ? fiche.avant : fiche.apres;
  const base = ed.value.indexOf(a, fiche.source.indexOf(fiche.avant));
  if (base < 0) {
    selection.hidden = true;
    return;
  }
  // Une liste qui change en entier reste sélectionnée. Pour un scalaire,
  // garder l’opérateur, la déclaration et les délimiteurs autour de la valeur.
  const partie = a.match(/^(?:[a-zA-Z]+ = |[^,]+,\s*)?(\d+)\]?$/);
  const valeur = partie?.[1] ?? (/^[<>] /.test(a) ? a[0] : a);
  const position = base + a.lastIndexOf(valeur);
  const i = ed.value.slice(0, position).split("\n").length - 1;
  selection.hidden = false;
  selection.textContent = "Modifier la ligne " + (i + 1);
  selection.onclick = () => {
    ed.focus({ preventScroll: true });
    ed.setSelectionRange(position, position + valeur.length);
    ed.scrollTop = Math.max(
      0,
      (miroir.children[i]?.offsetTop ?? 0) - ed.clientHeight / 2,
    );
    ed.scrollIntoView({ block: "center", behavior: "instant" });
  };
}
function changer(code) {
  ed.value = code;
  ed.scrollTop = ed.scrollLeft = 0;
  ed.setSelectionRange(0, 0);
  colorer();
  trouverValeur();
  if (code === fiche.source) resultat(fiche.sortie, true);
  else modification();
}
function modification() {
  trouverValeur();
  if (lancer.disabled) {
    machine?.terminate();
    machine = null;
  }
  nettoyer();
  colorer();
  bilan.textContent = fiche.verifier ? "À vérifier" : "À exécuter";
  etat.textContent = "Le code a changé. Ctrl ou ⌘ + Entrée pour relancer.";
  q("#comprendre").dataset.etat = "modifie";
}
function choisir(nom) {
  if (fiche) brouillons.set(fiche.nom, ed.value);
  if (lancer.disabled) {
    machine?.terminate();
    machine = null;
  }
  fiche = fiches.find((c) => c.nom === nom) || fiches[0];
  for (const b of document.querySelectorAll("[data-essai]"))
    b.setAttribute("aria-pressed", String(b.dataset.essai === fiche.nom));
  q("#comprendre").dataset.exempleActif = fiche.nom;
  q("#direct-limites").hidden = fiche.nom !== "conduite";
  q("#direct-titre").textContent = fiche.titre;
  q("#direct-detail").textContent = fiche.detail;
  q("#direct-consigne").textContent = fiche.consigne;
  q("label[for=direct-code]").textContent = fiche.nom + ".sialors";
  lancer.querySelector("span").textContent = fiche.verifier
    ? "Vérifier"
    : "Exécuter";
  ed.closest(".r2-ed").classList.toggle(
    "longue",
    fiche.source.split("\n").length > 9,
  );
  placerTrajet();
  synchroniser(fiche);
  changer(brouillons.get(fiche.nom) ?? fiche.source);
}
ed.addEventListener("input", modification);
ed.addEventListener("keydown", (event) => {
  if (
    !event.isComposing &&
    (event.ctrlKey || event.metaKey) &&
    event.key === "Enter"
  ) {
    event.preventDefault();
    executer();
  }
});
lancer.onclick = executer;
q("#direct-retablir").onclick = () => changer(fiche.source);
variante.onclick = () => {
  // Préserver une création libre si la personne a quitté le modèle.
  const modele = fiche.source.replace(fiche.avant, fiche.apres);
  if (ed.value !== fiche.source && ed.value !== modele) {
    erreur(
      "Rétablissez l’exemple avant d’essayer sa variante. Votre code est conservé.",
    );
    return;
  }
  changer(modele);
  executer();
};
q("#direct-export").onclick = () =>
  telecharger(
    fiche.nom + ".sialors",
    ed.value + "\n",
    "text/plain;charset=utf-8",
  );
const params = new URLSearchParams(location.search);
choisir(params.get("programme"));
const choix = params.get("cas");
if (choix && /^[a-z0-9-]+$/.test(choix))
  location.replace("/formation?exemple=" + choix);
if (location.hash === "#essai")
  location.replace("/formation?projet=priorite#essai");

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const film = q(".sculpture video"),
  motion = q(".motion");
if (film && motion) {
  // Réserver la place de la sculpture dès le départ. Son affiche n’est
  // nécessaire qu’à l’approche de la dernière section, même sans mouvement.
  const affiche = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      film.poster = film.dataset.poster;
      affiche.disconnect();
    },
    { rootMargin: "640px 0px" },
  );
  affiche.observe(film);
  let wanted = !reduced.matches && !navigator.connection?.saveData,
    visible = false;
  function state() {
    const label = film.paused ? "Lire l’animation" : "Mettre en pause";
    motion.classList.toggle("playing", !film.paused);
    motion.title = label;
    motion.setAttribute("aria-label", label);
  }
  function play() {
    if (!wanted || !visible || document.hidden) {
      film.pause();
      return;
    }
    if (!film.getAttribute("src")) film.src = film.dataset.src;
    film.muted = true;
    film.play().catch(state);
  }
  film.addEventListener("play", state);
  film.addEventListener("pause", state);
  motion.addEventListener("click", () => {
    wanted = film.paused;
    play();
  });
  reduced.addEventListener("change", () => {
    wanted = !reduced.matches && !navigator.connection?.saveData;
    play();
  });
  document.addEventListener("visibilitychange", play);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    play();
  }).observe(film);
}
