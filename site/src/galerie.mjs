import { illustrer } from "./dessins.mjs";
const parId = (id) => document.getElementById(id);
const galerie = parId("galerie-sa"),
  grand = parId("agrandi-sa");
const miniature = [...galerie.querySelectorAll("[data-programme]")];
const champ = parId("galerie-requete"),
  famille = parId("galerie-famille"),
  niveau = parId("galerie-niveau");
const normaliser = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const graphe = parId("direct-graphe"),
  animation = parId("direct-animation"),
  actions = parId("direct-dessin");
const defiler = parId("direct-etape"),
  lire = parId("direct-lire");
const pas = parId("direct-rang"),
  bilan = parId("direct-bilan"),
  etat = parId("direct-etat");
const pause = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function telecharger(nom, texte, type) {
  const a = document.createElement("a");
  const url = URL.createObjectURL(new Blob([texte], { type }));
  a.href = url;
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function installerGalerie(fiches, choisir) {
  const termes = fiches.map((f) =>
    normaliser(
      [
        f.titre,
        f.onglet,
        f.detail,
        f.consigne,
        f.nom,
        famille.options[f.groupe + 1].textContent,
        f.source,
      ].join(" "),
    ),
  );
  let actif = 0;
  const afficher = (i) => {
    const fiche = fiches[(i + fiches.length) % fiches.length];
    choisir(fiche.nom);
    const url = new URL(location.href);
    url.searchParams.set("programme", fiche.nom);
    url.hash = "comprendre";
    history.replaceState(history.state, "", url);
  };
  const filtrer = () => {
    const mots = normaliser(champ.value.trim()).split(/\s+/).slice(0, 10);
    let total = 0;
    miniature.forEach((b, i) => {
      b.hidden = !(
        mots.every((m) => termes[i].includes(m)) &&
        (!famille.value || fiches[i].groupe === Number(famille.value)) &&
        (!niveau.value || fiches[i].niveau === Number(niveau.value))
      );
      if (b.hidden) return;
      total++;
      const conteneur = b.firstElementChild;
      if (!conteneur.firstElementChild) {
        const c = illustrer(fiches[i].nom, fiches[i].sortie, Infinity, true);
        if (c) conteneur.append(c.svg);
      }
    });
    parId("galerie-compte").textContent = total
      ? total + (total > 1 ? " exemples" : " exemple")
      : "Aucun exemple trouvé. Essayez un autre mot.";
    parId("galerie-reset").hidden =
      !champ.value && !famille.value && !niveau.value;
  };
  for (const d of [galerie, grand]) {
    d.querySelector("[data-clore]").onclick = () => d.close();
    d.onclick = (e) => {
      if (e.target !== d) return;
      const rect = d.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientY < rect.top ||
        e.clientX > rect.right ||
        e.clientY > rect.bottom
      )
        d.close();
    };
  }
  parId("voir-galerie").onclick = () => {
    filtrer();
    galerie.showModal();
    galerie.scrollTop = 0;
    galerie.querySelector("[data-clore]").focus({ preventScroll: true });
  };
  parId("galerie-reset").onclick = () => {
    champ.value = famille.value = niveau.value = "";
    filtrer();
    champ.focus();
  };
  champ.oninput = filtrer;
  champ.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      miniature.find((b) => !b.hidden)?.click();
    }
  };
  famille.onchange = niveau.onchange = filtrer;
  miniature.forEach(
    (b, i) =>
      (b.onclick = () => {
        galerie.close();
        afficher(i);
        parId("direct-titre").focus({ preventScroll: true });
        parId("comprendre").scrollIntoView({
          behavior: "instant",
          block: "start",
        });
      }),
  );
  for (const b of document.querySelectorAll("[data-essai]"))
    b.onclick = () =>
      afficher(fiches.findIndex((c) => c.nom === b.dataset.essai));
  parId("direct-avant").onclick = () => afficher(actif - 1);
  parId("direct-apres").onclick = () => afficher(actif + 1);
  return (c) => {
    actif = fiches.indexOf(c);
    miniature.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === actif)),
    );
    parId("direct-numero").textContent =
      String(actif + 1).padStart(2, "0") + " / " + fiches.length;
    parId("direct-niveau").textContent =
      niveau.options[c.niveau].textContent + " · " + c.onglet;
    parId("direct-lien").href = "/?programme=" + c.nom + "#comprendre";
    parId("direct-variante").textContent = c.essai;
  };
}

let minuteur, derniere, donnees;
function arreter() {
  clearTimeout(minuteur);
  minuteur = undefined;
  lire.setAttribute("aria-label", "Lire les étapes");
  lire.title = "Lire les étapes";
  lire.classList.remove("en-cours");
}
export function effacerDessin() {
  arreter();
  derniere = null;
  donnees = null;
  actions.hidden = animation.hidden = true;
  graphe.replaceChildren();
}
function mettreAJour(d) {
  derniere = d;
  graphe.replaceChildren(d.svg);
  actions.hidden = false;
  animation.hidden = !d.max;
  if (d.max) {
    defiler.max = d.max;
    defiler.value = d.pos;
    const position = d.pos + " / " + d.max;
    defiler.setAttribute("aria-valuetext", d.unite + " · " + position);
    pas.textContent = position;
    lire.hidden = pause();
  }
  // Éviter de solliciter la synthèse vocale à chaque trame.
  if (!minuteur || d.pos === d.max) {
    bilan.textContent = d.titre;
    etat.textContent =
      d.precision ||
      (donnees.initial
        ? "Aperçu calculé avec SiAlors"
        : "Exécuté sur cet appareil");
  }
}
export function tracer(fiche, texte, initial) {
  const visuel = illustrer(fiche.nom, texte);
  if (!visuel) return false;
  donnees = { fiche, texte, initial };
  mettreAJour(visuel);
  return true;
}
function aller(n) {
  if (!donnees) return;
  const { fiche, texte } = donnees;
  const d = illustrer(fiche.nom, texte, n);
  if (d) mettreAJour(d);
}
defiler.oninput = () => {
  arreter();
  aller(Number(defiler.value));
};
lire.onclick = () => {
  if (!derniere?.max || pause()) return;
  if (minuteur) {
    arreter();
    mettreAJour(derniere);
    return;
  }
  lire.setAttribute("aria-label", "Mettre les étapes en pause");
  lire.title = "Mettre les étapes en pause";
  lire.classList.add("en-cours");
  const saut = Math.ceil(derniere.max / 75);
  function avancer() {
    if (!derniere) return;
    aller(derniere.pos >= derniere.max ? 1 : derniere.pos + saut);
    if (derniere.pos >= derniere.max) arreter();
    else
      minuteur = setTimeout(
        avancer,
        Math.max(48, (2600 * saut) / derniere.max),
      );
  }
  avancer();
};
matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
  "change",
  () => {
    arreter();
    lire.hidden = pause();
    if (derniere) mettreAJour(derniere);
  },
);
function interrompre() {
  if (minuteur) {
    arreter();
    if (derniere) mettreAJour(derniere);
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) interrompre();
});
galerie.addEventListener("beforetoggle", interrompre);
parId("direct-grand").onclick = () => {
  if (!derniere) return;
  interrompre();
  parId("agrandi-titre").textContent = donnees.fiche.titre;
  parId("agrandi-image").replaceChildren(derniere.svg.cloneNode(true));
  parId("agrandi-bilan").textContent = [derniere.titre, derniere.precision]
    .filter(Boolean)
    .join(" · ");
  grand.showModal();
};
parId("direct-svg").onclick = () => {
  if (!derniere) return;
  interrompre();
  const svg = derniere.svg.cloneNode(true);
  const fond = document.createElementNS(svg.namespaceURI, "rect");
  fond.setAttribute("width", "100%");
  fond.setAttribute("height", "100%");
  fond.setAttribute("fill", "#0a392f");
  svg.prepend(fond);
  svg.removeAttribute("aria-hidden");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", derniere.titre);
  svg.setAttribute("width", "880");
  svg.setAttribute("height", "700");
  telecharger(
    donnees.fiche.nom + ".svg",
    new XMLSerializer().serializeToString(svg),
    "image/svg+xml;charset=utf-8",
  );
};
