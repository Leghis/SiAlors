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

const vitesse = parId("direct-vitesse"),
  reperes = parId("direct-reperes");
const explication = parId("direct-explication"),
  regle = parId("direct-regle");
const grandLecteur = parId("grand-lecteur"),
  image = parId("agrandi-image");
const mesures = parId("direct-mesures");
const uniteTrajet = (n) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
function instruments(etats) {
  const largeur = 360,
    hauteur = 60;
  const x = (i) => 4 + (i * (largeur - 8)) / (etats.length - 1);
  const sommet = Math.max(1, ...etats.map((e) => e.vitesse));
  const demiLargeur = Math.max(175, ...etats.map((e) => Math.abs(e.x)));
  function serie(id, y, couleur, milieu) {
    const svg = parId(id);
    svg.replaceChildren();
    const forme = (nom, props) => {
      const n = document.createElementNS(svg.namespaceURI, nom);
      for (const [k, v] of Object.entries(props)) n.setAttribute(k, String(v));
      svg.append(n);
      return n;
    };
    for (const val of [4, 30, 56])
      forme("path", {
        d: "M4 " + val + "H356",
        stroke: "#508679",
        "stroke-width": 0.8,
        "stroke-dasharray": val === milieu ? "none" : "2 5",
      });
    const chemin = etats
      .map((e, i) => x(i).toFixed(2) + " " + y(e).toFixed(2))
      .join("L");
    forme("path", {
      d: "M" + chemin + "L356 " + milieu + "H4Z",
      fill: couleur,
      opacity: 0.12,
    });
    forme("path", {
      d: "M" + chemin,
      stroke: couleur,
      "stroke-width": 2.25,
      "stroke-linejoin": "round",
      fill: "none",
    });
    const axe = forme("path", {
      d: "M0 0V60",
      stroke: "#fff9e8",
      "stroke-width": 1.4,
    });
    const point = forme("circle", {
      r: 3.9,
      fill: "#fff9e8",
      stroke: "#0b382e",
      "stroke-width": 1.5,
    });
    svg.onclick = (ev) => {
      const box = svg.getBoundingClientRect();
      const t =
        (((ev.clientX - box.left) * largeur) / box.width - 4) / (largeur - 8);
      premiereLecture = false;
      arreter();
      aller(1 + Math.round(Math.max(0, Math.min(1, t)) * (etats.length - 1)));
    };
    return (i) => {
      axe.setAttribute("transform", "translate(" + x(i) + " 0)");
      point.setAttribute("cx", x(i));
      point.setAttribute("cy", y(etats[i]));
    };
  }
  const kmh = serie(
    "trace-vitesse",
    (e) => 56 - (52 * e.vitesse) / sommet,
    "#ffbd8b",
    56,
  );
  const voie = serie(
    "trace-voie",
    (e) => 30 + (26 * e.x) / demiLargeur,
    "#94ebc0",
    30,
  );
  return (pos) => {
    kmh(pos - 1);
    voie(pos - 1);
    const e = etats[pos - 1];
    parId("mesure-vitesse").textContent =
      uniteTrajet(e.vitesse * 0.18) + " km/h";
    parId("mesure-voie").textContent =
      e.x === 0
        ? "Au centre"
        : uniteTrajet(Math.abs(e.x) / 100) +
          " m à " +
          (e.x < 0 ? "gauche" : "droite");
    parId("mesure-distance").textContent =
      uniteTrajet(e.z / 100) + " m parcourus";
    parId("mesure-instant").textContent =
      secondes(pos / 5) + " / " + secondes(etats.length / 5);
  };
}
mesures.ontoggle = () => {
  if (mesures.open && derniere?.conduite) donnees.suivre(derniere.pos);
};
let minuteur,
  derniere,
  donnees,
  imageSuivante,
  multiplicateur = 2,
  premiereLecture = false;
const secondes = (n) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " s";
const declencher = () =>
  derniere?.conduite ? "Lire le trajet" : "Lire les étapes";
function arreter() {
  clearTimeout(minuteur);
  cancelAnimationFrame(imageSuivante);
  minuteur = undefined;
  bilan.parentElement.setAttribute("aria-live", "polite");
  lire.setAttribute("aria-label", declencher());
  lire.title = declencher();
  lire.classList.remove("en-cours");
}
export function effacerDessin() {
  arreter();
  derniere = null;
  donnees = null;
  actions.hidden =
    animation.hidden =
    reperes.hidden =
    vitesse.hidden =
    explication.hidden =
      true;
  mesures.hidden = true;
  for (const id of ["trace-vitesse", "trace-voie"]) {
    const el = parId(id);
    el.onclick = null;
    el.replaceChildren();
  }
  graphe.replaceChildren();
}
function mettreAJour(d) {
  derniere = d;
  if (grand.open) image.replaceChildren(d.svg);
  else graphe.replaceChildren(d.svg);
  actions.hidden = false;
  animation.hidden = !d.max;
  if (d.max) {
    defiler.max = d.max;
    defiler.value = d.pos;
    const position = d.conduite ? secondes(d.pos / 5) : d.pos + " / " + d.max;
    defiler.setAttribute("aria-valuetext", d.unite + " · " + position);
    pas.textContent = position;
    lire.hidden = pause();
    vitesse.hidden = !d.conduite || pause();
    defiler.setAttribute(
      "aria-label",
      d.conduite ? "Temps simulé" : "Étape du dessin",
    );
  }
  if (d.conduite) {
    const trajet = d.conduite;
    mesures.hidden = false;
    donnees.suivre ??= instruments(trajet.etats);
    if (mesures.open || !minuteur || d.pos === d.max) donnees.suivre(d.pos);
    reperes.hidden = false;
    const actif = trajet.reperes.findLastIndex((n) => d.pos >= n);
    for (const bouton of reperes.children) {
      const ici = Number(bouton.dataset.moment) === actif;
      if (bouton.getAttribute("aria-pressed") !== String(ici))
        bouton.setAttribute("aria-pressed", String(ici));
    }
    if (!minuteur || donnees.decision !== trajet.choix || d.pos === d.max) {
      donnees.decision = trajet.choix;
      const code = parId("direct-code").value.split("\n");
      const indice = code.findIndex(
        (x) =>
          x.trim() === 'choix devient "' + trajet.choix + '"' ||
          x.trim() === 'variable choix = "' + trajet.choix + '"',
      );
      regle.hidden = indice < 0;
      regle.dataset.ligne = indice + 1;
      regle.textContent = "Voir la ligne " + (indice + 1);
      parId("direct-duree").textContent =
        "Trajet de " +
        secondes(trajet.duree) +
        " · " +
        (trajet.attente
          ? secondes(trajet.attente) + " à l’arrêt au feu"
          : "sans arrêt au feu");
      explication.hidden = false;
    }
  }
  if (grand.open) {
    const valeur = [d.titre, d.precision].filter(Boolean).join(" · ");
    const etiquette = parId("agrandi-bilan");
    if (etiquette.textContent !== valeur) etiquette.textContent = valeur;
  }
  // Éviter de solliciter la synthèse vocale à chaque trame.
  if (
    !minuteur ||
    d.pos === d.max ||
    (d.conduite &&
      (bilan.textContent !== d.titre ||
        (d.pos % 5 === 0 && d.precision !== etat.textContent)))
  ) {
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
  premiereLecture = !!visuel.conduite;
  mettreAJour(visuel);
  arreter();
  return true;
}
function aller(n) {
  if (!donnees) return;
  const { fiche, texte } = donnees;
  const d = illustrer(fiche.nom, texte, n);
  if (d) mettreAJour(d);
}
function changerVitesse() {
  vitesse.textContent = "×" + multiplicateur;
  vitesse.setAttribute(
    "aria-label",
    "Lecture à vitesse " +
      multiplicateur +
      ". Passer à " +
      (multiplicateur === 1 ? 2 : 1) +
      " fois la vitesse.",
  );
}
changerVitesse();
vitesse.onclick = () => {
  multiplicateur = multiplicateur === 1 ? 2 : 1;
  changerVitesse();
};
for (const bouton of reperes.children)
  bouton.onclick = () => {
    premiereLecture = false;
    arreter();
    aller(derniere.conduite.reperes[Number(bouton.dataset.moment)]);
  };
regle.addEventListener("click", () => interrompre());
defiler.oninput = () => {
  premiereLecture = false;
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
  lire.setAttribute(
    "aria-label",
    derniere.conduite
      ? "Mettre le trajet en pause"
      : "Mettre les étapes en pause",
  );
  lire.title = lire.getAttribute("aria-label");
  lire.classList.add("en-cours");
  bilan.parentElement.setAttribute("aria-live", "off");
  if (derniere.conduite) {
    let position =
      premiereLecture || derniere.pos === derniere.max ? 1 : derniere.pos;
    premiereLecture = false;
    let dernier = performance.now();
    minuteur = -1;
    function animer(t) {
      if (!minuteur || !derniere?.conduite) return;
      if (t - dernier >= 32) {
        position = Math.min(
          derniere.max,
          position + (Math.min(t - dernier, 180) * multiplicateur) / 200,
        );
        dernier = t;
        aller(position);
      }
      if (position >= derniere.max) arreter();
      else imageSuivante = requestAnimationFrame(animer);
    }
    aller(position);
    imageSuivante = requestAnimationFrame(animer);
    return;
  }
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
  image.replaceChildren(
    derniere.conduite ? derniere.svg : derniere.svg.cloneNode(true),
  );
  parId("agrandi-bilan").textContent = [derniere.titre, derniere.precision]
    .filter(Boolean)
    .join(" · ");
  if (derniere.max) grandLecteur.append(animation, reperes);
  grand.showModal();
};
grand.addEventListener("close", () => {
  interrompre();
  if (grandLecteur.contains(animation)) {
    graphe.after(animation, reperes);
    if (derniere) mettreAJour(derniere);
  }
  image.replaceChildren();
});
new IntersectionObserver(([entree]) => {
  if (!entree.isIntersecting && !grand.open) interrompre();
}).observe(parId("comprendre"));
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
  const description = [donnees.fiche.titre, derniere.titre, derniere.precision]
    .filter(Boolean)
    .join(" · ");
  svg.setAttribute("aria-label", description);
  const titre = document.createElementNS(svg.namespaceURI, "title");
  titre.textContent = description;
  svg.prepend(titre);
  svg.setAttribute("width", derniere.conduite ? "1200" : "880");
  svg.setAttribute("height", derniere.conduite ? "960" : "700");
  telecharger(
    donnees.fiche.nom + ".svg",
    new XMLSerializer().serializeToString(svg),
    "image/svg+xml;charset=utf-8",
  );
};
