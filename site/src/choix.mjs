// Une seule liste ouverte. Le select garde la valeur du formulaire et sert
// de repli sans JavaScript. Seule la commande visible reçoit le focus.
let ouvert;
for (const type of ["pointerdown", "focusin"])
  document.addEventListener(type, (e) => {
    if (
      ouvert &&
      !ouvert.b.contains(e.target) &&
      !ouvert.liste.contains(e.target)
    )
      ouvert.fermer();
  });
window.addEventListener("resize", () => ouvert?.placer());
document.addEventListener(
  "scroll",
  (e) => {
    if (ouvert && e.target !== ouvert.liste) ouvert.placer();
  },
  true,
);
document.querySelectorAll("select").forEach((champ, k) => {
  const id = "options-sa-" + k;
  const b = document.createElement("button"),
    valeur = document.createElement("span"),
    liste = document.createElement("div");
  const label = champ.labels?.[0],
    copie = label?.cloneNode(true);
  copie?.querySelectorAll("select,button,input").forEach((n) => n.remove());
  const titre =
    champ.getAttribute("aria-label") || copie?.textContent.trim() || champ.id;
  b.type = "button";
  b.className = "select-sa";
  b.setAttribute("role", "combobox");
  b.setAttribute("aria-controls", id);
  b.setAttribute("aria-expanded", "false");
  b.setAttribute("aria-haspopup", "listbox");
  for (const attr of ["aria-describedby", "aria-labelledby"])
    if (champ.hasAttribute(attr))
      b.setAttribute(attr, champ.getAttribute(attr));
  b.append(valeur);
  liste.id = id;
  liste.className = "options-sa";
  liste.setAttribute("role", "listbox");
  liste.setAttribute("aria-label", titre);
  liste.hidden = true;
  // Une liste dans une fenêtre modale doit demeurer dans son arbre de focus.
  const dialogue=champ.closest("dialog");
  (dialogue ?? document.body).append(liste);
  dialogue?.addEventListener("close",fermer);
  champ.classList.add("etat-sa");
  champ.tabIndex = -1;
  champ.setAttribute("aria-hidden", "true");
  champ.after(b);
  if (champ.id) b.id = champ.id + "-choix";
  if (label && champ.id) label.htmlFor = b.id;
  let actif = -1,
    recherche = "",
    temps = 0;
  function sync() {
    const option = champ.selectedOptions[0];
    const texte = option?.label || "Choisir";
    const resume = option?.dataset.resume;
    b.disabled = champ.disabled || !champ.options.length;
    valeur.textContent = resume || texte;
    b.setAttribute("aria-label", [titre, resume, texte].filter(Boolean).join(" · "));
  }
  function lister() {
    liste.replaceChildren(
      ...Array.from(champ.options, (o, i) => {
        const el = document.createElement("div");
        el.id = id + "-" + i;
        el.setAttribute("role", "option");
        el.dataset.index = i;
        el.textContent = o.label;
        el.setAttribute("aria-selected", String(o.selected));
        if (o.disabled) el.setAttribute("aria-disabled", "true");
        return el;
      }),
    );
    sync();
  }
  function placer() {
    const r = b.getBoundingClientRect(),
      place = innerHeight - r.bottom,
      haut = place < 235 && r.top > place;
    if (r.bottom <= 0 || r.top >= innerHeight) {
      fermer();
      return;
    }
    const w = Math.min(innerWidth - 24, Math.max(245, r.width));
    Object.assign(liste.style, {
      width: w + "px",
      left: Math.max(12, Math.min(innerWidth - w - 12, r.left)) + "px",
      maxHeight:
        Math.max(80, Math.min(350, (haut ? r.top : place) - 18)) + "px",
      bottom: haut ? innerHeight - r.top + 6 + "px" : "auto",
      top: haut ? "auto" : r.bottom + 6 + "px",
    });
  }
  function viser(i) {
    if (!liste.children[i] || champ.options[i].disabled) return;
    liste.children[actif]?.classList.remove("vise");
    actif = i;
    const el = liste.children[i];
    el.classList.add("vise");
    b.setAttribute("aria-activedescendant", el.id);
    if (el.offsetTop < liste.scrollTop) liste.scrollTop = el.offsetTop;
    if (el.offsetTop + el.offsetHeight > liste.scrollTop + liste.clientHeight)
      liste.scrollTop = el.offsetTop + el.offsetHeight - liste.clientHeight;
  }
  function ouvrir() {
    ouvert?.fermer();
    lister();
    ouvert = { b, liste, fermer, placer };
    liste.hidden = false;
    b.setAttribute("aria-expanded", "true");
    placer();
    viser(champ.selectedIndex);
  }
  function fermer() {
    liste.hidden = true;
    b.setAttribute("aria-expanded", "false");
    b.removeAttribute("aria-activedescendant");
    if (ouvert?.b === b) ouvert = null;
    recherche = "";
  }
  function valider(i) {
    if (!champ.options[i] || champ.options[i].disabled) return;
    const change = i !== champ.selectedIndex;
    fermer();
    champ.selectedIndex = i;
    if (change)
      for (const type of ["input", "change"])
        champ.dispatchEvent(new Event(type, { bubbles: true }));
    sync();
  }
  b.onclick = () => (liste.hidden ? ouvrir() : fermer());
  liste.onpointerdown = (e) => {
    if (e.pointerType === "mouse") e.preventDefault();
  };
  liste.onclick = (e) => {
    const op = e.target.closest("[role=option]");
    if (op) valider(+op.dataset.index);
  };
  b.onkeydown = (e) => {
    const key = e.key;
    if (key === "Tab") {
      if (!liste.hidden) valider(actif);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.isComposing) return;
    if (key === "Escape") {
      if (!liste.hidden) {
        e.preventDefault();
        e.stopPropagation();
        fermer();
      }
      return;
    }
    if (key === " " || key === "Enter") {
      e.preventDefault();
      liste.hidden ? ouvrir() : valider(actif);
      return;
    }
    if (
      !["ArrowUp", "ArrowDown", "Home", "End"].includes(key) &&
      key.length !== 1
    )
      return;
    e.preventDefault();
    if (liste.hidden) ouvrir();
    const indices = Array.from(champ.options, (_, i) => i).filter(
      (i) => !champ.options[i].disabled,
    );
    if (key === "Home") viser(indices[0]);
    else if (key === "End") viser(indices.at(-1));
    else if (key.startsWith("Arrow"))
      viser(indices[indices.indexOf(actif) + (key === "ArrowUp" ? -1 : 1)]);
    else {
      const normal = (s) =>
        s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
      recherche =
        (performance.now() - temps < 750 ? recherche : "") + normal(key);
      temps = performance.now();
      viser(
        indices.find((i) =>
          normal(champ.options[i].label).startsWith(recherche),
        ),
      );
    }
  };
  champ.addEventListener("change", sync);
  champ.addEventListener("focus", () => b.focus());
  new MutationObserver(() => {
    if (!liste.hidden) fermer();
    sync();
  }).observe(champ, { childList: true, subtree: true, attributes: true });
  for (const prop of ["value", "selectedIndex"]) {
    const d = Object.getOwnPropertyDescriptor(
      HTMLSelectElement.prototype,
      prop,
    );
    Object.defineProperty(champ, prop, {
      configurable: true,
      get: d.get,
      set(v) {
        d.set.call(this, v);
        sync();
      },
    });
  }
  sync();
});
