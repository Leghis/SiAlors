// Charger la préférence avant le premier rendu, même sans module interactif.
(() => {
  const key = "sialors.theme";
  const doc = document.documentElement;
  const adresse = new URL(location.href);
  // Les trois anciens favoris paramétrables reçoivent directement le
  // document principal. Garder le choix du visiteur et l'ancre d'origine.
  const favori = adresse.pathname.match(
    /^\/(atelier|programmes|performances)(?:\.html)?$/,
  )?.[1];
  if (favori) {
    const mesures = favori === "performances";
    const vue = new URLSearchParams({
      [mesures ? "mesures" : "projet"]: favori,
    });
    const cles = {
      atelier: ["cas", "seuil", "libre"],
      programmes: ["modele", "langage", "choix"],
      performances: ["cas"],
    };
    for (const cle of cles[favori])
      if (adresse.searchParams.has(cle))
        vue.set(cle, adresse.searchParams.get(cle));
    adresse.pathname = mesures ? "/comparer" : "/formation";
    adresse.search = vue.toString();
    history.replaceState(null, "", adresse);
  }
  if (
    (/^\/formation(\.html)?$/.test(adresse.pathname) &&
      ["projet", "exemple", "aide"].some((k) => adresse.searchParams.has(k))) ||
    (/^\/comparer(\.html)?$/.test(adresse.pathname) &&
      adresse.searchParams.has("mesures"))
  )
    doc.dataset.chargement = "oui";
  const appliquer = (val) => {
    const nuit = val === "sombre";
    doc.dataset.theme = nuit ? "sombre" : "clair";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", nuit ? "#061913" : "#faf9f3");
    document
      .querySelectorAll("[data-palette]")
      .forEach((el) =>
        el.setAttribute(
          "aria-pressed",
          String(el.dataset.palette === doc.dataset.theme),
        ),
      );
  };
  try {
    appliquer(localStorage.getItem(key));
  } catch {
    appliquer("clair");
  }
  document.addEventListener("DOMContentLoaded", () => {
    appliquer(doc.dataset.theme);
    let transition;
    for (const el of document.querySelectorAll("[data-palette]")) {
      el.addEventListener("click", () => {
        const cible = el.dataset.palette;
        if (cible === doc.dataset.theme && !transition) return;
        transition?.skipTransition();
        const changer = () => {
          appliquer(cible);
          try {
            localStorage.setItem(key, cible);
          } catch {}
        };
        if (
          !document.startViewTransition ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          changer();
          return;
        }
        const rect = el.getBoundingClientRect(),
          x = rect.left + rect.width / 2,
          y = rect.top + rect.height / 2;
        const rayon = Math.hypot(
          Math.max(x, innerWidth - x),
          Math.max(y, innerHeight - y),
        );
        const t = document.startViewTransition(changer);
        transition = t;
        t.ready
          .then(() => {
            if (transition !== t) return;
            doc.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${rayon}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 490,
                easing: "cubic-bezier(.22,.72,.19,1)",
                pseudoElement: "::view-transition-new(root)",
              },
            );
          })
          .catch(() => {});
        t.finished.then(() => {
          if (transition === t) transition = null;
        });
      });
    }
  });
  window.addEventListener("storage", (event) => {
    if (event.key === key) appliquer(event.newValue);
  });
  window.addEventListener("pageshow", () => {
    try {
      appliquer(localStorage.getItem(key));
    } catch {}
  });
})();
