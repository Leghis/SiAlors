import { couleur, element } from "./coloration.mjs";
import { installerCompletion } from "./completion.mjs";
export function editeurSiAlors(ed, options) {
  installerCompletion(ed,options);
  const miroir = ed.parentElement.querySelector(".r2-miroir");
  const numeros = ed.parentElement.querySelector(".r2-lignes");
  function vue() {
    miroir.scrollTop = numeros.scrollTop = ed.scrollTop;
    miroir.scrollLeft = ed.scrollLeft;
  }
  function aligner() {
    // Une ligne de 80 colonnes en Plex Mono occupe 48 em. Garder le texte
    // et sa couche colorée sur les mêmes lignes, même après un zoom du texte.
    const style = getComputedStyle(ed);
    const largeur =
      ed.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    const etroit = largeur < Math.max(550, 48 * parseFloat(style.fontSize));
    const mode = etroit ? "soft" : "off";
    if (ed.wrap !== mode) ed.wrap = mode;
    miroir.parentElement.classList.toggle("r2-etroit", etroit);
    const hauteurs = [...miroir.children].map(
      (l) => l.getBoundingClientRect().height,
    );
    Array.from(numeros.children).forEach(
      (el, i) => (el.style.height = hauteurs[i] + "px"),
    );
    vue();
  }
  function colorer(ligne = 0) {
    const t = document.createDocumentFragment(),
      g = document.createDocumentFragment();
    const s = ed.value;
    if (s.length > 32768 || s.split("\n").length > 1024) {
      t.append(s + "\n");
    } else {
      s.split("\n").forEach((l, i) => {
        const classe = i + 1 === ligne ? "r2-active" : "";
        const n = element("span", classe);
        n.append(couleur(l || " "));
        t.append(n);
        g.append(element("span", classe, i + 1));
      });
    }
    miroir.replaceChildren(t);
    numeros.replaceChildren(g);
    aligner();
  }
  ed.addEventListener("scroll", vue);
  new ResizeObserver(aligner).observe(ed);
  document.fonts.ready.then(aligner);
  return { colorer, vue, miroir };
}
