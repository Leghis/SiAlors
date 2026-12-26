const reduced = matchMedia("(prefers-reduced-motion: reduce)");
if (!reduced.matches && "IntersectionObserver" in window) {
  const observe = new IntersectionObserver(
    (entrees) => {
      for (const e of entrees)
        if (e.isIntersecting) {
          e.target.classList.add("montre");
          observe.unobserve(e.target);
        }
    },
    { threshold: 0.12 },
  );
  document
    .querySelectorAll(".aiguillage,.ligne-version,.bandes,.visualiser")
    .forEach((n) => observe.observe(n));
}
const banc = document.querySelector("#banc");
if (banc) {
  const maj = () => {
    for (const g of document.querySelectorAll("[data-graph]"))
      g.hidden = g.dataset.graph !== banc.value;
  };
  const cible = new URLSearchParams(location.search).get("cas");
  if ([...banc.options].some((o) => o.value === cible)) banc.value = cible;
  banc.addEventListener("change", maj);
  maj();
}
const filtre = document.querySelector("#edition");
if (filtre) {
  const appliquer = () => {
    for (const n of document.querySelectorAll("[data-edition]"))
      n.hidden = n.dataset.edition !== filtre.value;
  };
  const restaurer = () => {
    const v = document.getElementById(location.hash.slice(1))?.dataset.edition;
    filtre.value = v || filtre.options[0].value;
    appliquer();
  };
  filtre.onchange = () => {
    appliquer();
    history.replaceState(null, "", "#v" + filtre.value.replaceAll(".", "-"));
  };
  window.addEventListener("hashchange", restaurer);
  restaurer();
}
const exemple = document.querySelector(".bascule-droit");
if (exemple) {
  const options = [...exemple.querySelectorAll("[data-droit]")];
  for (const choix of options) {
    choix.disabled = false;
    choix.onclick = () => {
      options.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === choix)),
      );
      exemple.classList.toggle("oui", choix.dataset.droit === "oui");
      exemple.querySelector(".etat-droit").textContent = choix.dataset.resultat;
    };
  }
}

const passages = document.querySelector("#passages");
if (passages) {
  passages.onchange = () =>
    document.querySelectorAll("[data-passages]").forEach((n) => {
      n.hidden = n.dataset.passages !== passages.value;
    });
  passages.onchange();
}
