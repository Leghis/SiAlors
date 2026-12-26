const q = (s) => document.querySelector(s);
const tous = (s) => document.querySelectorAll(s);
const salle = q("#comprendre");
function afficher(n) {
  for (const b of tous("[data-invites]"))
    b.setAttribute("aria-pressed", String(b.dataset.invites === n));
  let ligne;
  for (const lecture of tous("[data-lecture]")) {
    lecture.hidden = lecture.dataset.lecture !== n;
    if (!lecture.hidden) ligne = lecture.dataset.ligne;
  }
  for (const part of tous("[data-branche]"))
    part.classList.toggle("retenue", part.dataset.branche === ligne);
  salle.dataset.nombre = n;
}
for (const b of tous("[data-invites]")) {
  b.disabled = false;
  b.onclick = () => afficher(b.dataset.invites);
}
afficher("12");
for (const b of tous("[data-lire]")) {
  b.onclick = () => {
    for (const autre of tous("[data-lire]"))
      autre.setAttribute("aria-pressed", String(b === autre));
    for (const version of tous("[data-langue]"))
      version.hidden = version.dataset.langue !== b.dataset.lire;
  };
}
for (const b of tous("[data-cas]")) {
  b.onclick = () => {
    for (const autre of tous("[data-cas]"))
      autre.setAttribute("aria-pressed", String(b === autre));
    for (const chapitre of tous("[data-usage]"))
      chapitre.hidden = chapitre.dataset.usage !== b.dataset.cas;
    try {
      history.replaceState(null, "", "/?cas=" + b.dataset.cas + "#exemples");
    } catch {}
  };
}
const choix = new URLSearchParams(location.search).get("cas");
if (choix) {
  const b = [...tous("[data-cas]")].find((x) => x.dataset.cas === choix);
  if (b) b.click();
  else if (/^[a-z0-9-]+$/.test(choix))
    location.replace("/formation?exemple=" + choix);
}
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
