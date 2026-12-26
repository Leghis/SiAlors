import "./choix.mjs";
import { installerCompletion } from "./completion.mjs";
import "./ateliers.mjs";

import { couleur, element } from "./coloration.mjs";
export { couleur };

function afficher(cible, texte, numeros) {
  const f = document.createDocumentFragment();
  for (const [i, s] of texte.split("\n").entries()) {
    if (i) f.append("\n");
    if (!numeros) {
      f.append(couleur(s));
      continue;
    }
    const ligne = element("span", "source-ligne");
    ligne.dataset.ligne = i + 1;
    ligne.append(couleur(s));
    f.append(ligne);
  }
  cible.replaceChildren(f);
}
function boutonCopie(lire) {
  const b = element("button", "copie-sa", "Copier");
  b.type = "button";
  b.onclick = async () => {
    try {
      await navigator.clipboard.writeText(lire());
      b.textContent = "Copié ✓";
    } catch {
      b.textContent = "Copie indisponible";
    }
    setTimeout(() => (b.textContent = "Copier"), 1800);
  };
  return b;
}
for (const pre of document.querySelectorAll("pre,.reponse09 code")) {
  if (
    pre.querySelector("[data-branche]") ||
    pre.id === "regle-priorite" ||
    pre.id === "code"
  )
    continue;
  const cible = pre.querySelector(":scope > code") || pre;
  pre.classList.add("lecture-sa");
  const editeur = pre.closest(".editeur");
  const quiz = pre.closest(".reponse09");
  const numerote = !editeur && !quiz;
  if (numerote) {
    const cadre = element("div", "bloc-sa");
    const entete =
      pre.closest(".snippet") &&
      pre.previousElementSibling?.tagName === "DIV" &&
      !pre.previousElementSibling.classList.contains("bloc-sa")
        ? pre.previousElementSibling
        : null;
    const titre =
      pre.dataset.titre ||
      entete?.textContent ||
      (/^(?:\.?\/?(?:bin\/)?sia(?:lors|c) |mkdir|curl|export|cd )/.test(
        cible.textContent.trim(),
      )
        ? "Terminal"
        : cible.textContent.trim().startsWith("{")
          ? "JSON"
          : pre.previousElementSibling?.textContent.startsWith("Go ·")
            ? "Go"
            : pre.closest("#instructions10")
              ? "Instructions"
              : "SiAlors");
    const barre = element("div", "barre-sa");
    barre.append(
      element("span", "type-sa", titre),
      boutonCopie(() => cible.textContent),
    );
    if (entete && !entete.id && !entete.children.length) entete.remove();
    pre.before(cadre);
    cadre.append(barre, pre);
  }
  let dernier;
  function colorer() {
    const s = cible.textContent;
    if (s === dernier && (!s || cible.firstElementChild || !numerote)) return;
    dernier = s;
    afficher(cible, s, numerote);
  }
  colorer();
  new MutationObserver(colorer).observe(cible, {
    childList: true,
    characterData: true,
    subtree: true,
  });
}
for (const champ of document.querySelectorAll("textarea:not(#lot):not(#code-r2),#reponse")) {
  const simple = champ.tagName === "INPUT";
  const zone = element("div", "saisie-sa" + (simple ? " courte-sa" : ""));
  const miroir = element("div", "miroir-sa");
  miroir.setAttribute("aria-hidden", "true");
  const repere = element("div", "marge-sa");
  repere.setAttribute("aria-hidden", "true");
  champ.before(zone);
  zone.append(miroir, repere, champ);
  const suivre = () => {
    miroir.scrollTop = champ.scrollTop;
    miroir.scrollLeft = champ.scrollLeft;
    repere.scrollTop = champ.scrollTop;
  };
  let lignes = [];
  function peindre() {
    const valeur = champ.value;
    const brut = valeur.length > 24000;
    zone.classList.toggle("brut-sa", brut);
    if (brut) {
      miroir.replaceChildren();
      repere.replaceChildren();
      lignes = [];
      return;
    }
    const texte = valeur.split("\n");
    const f = document.createDocumentFragment(),
      g = document.createDocumentFragment();
    texte.forEach((s, i) => {
      const ligne = element("span", "texte-sa");
      ligne.append(couleur(s));
      if (!s) ligne.append("\u200b");
      f.append(ligne);
      g.append(element("span", "", i + 1));
    });
    miroir.replaceChildren(f);
    repere.replaceChildren(g);
    lignes = texte;
    aligner();
  }
  function aligner() {
    miroir.style.width = champ.clientWidth + "px";
    miroir.style.height = champ.clientHeight + "px";
    if (!simple && lignes.length < 1200) {
      const hauteurs = Array.from(
        miroir.children,
        (n) => n.getBoundingClientRect().height,
      );
      hauteurs.forEach((h, i) => (repere.children[i].style.height = h + "px"));
    }
    repere.hidden = simple || lignes.length >= 1200;
    suivre();
  }
  new ResizeObserver(aligner).observe(champ);
  const descriptor = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(champ),
    "value",
  );
  Object.defineProperty(champ, "value", {
    configurable: true,
    get: descriptor.get,
    set(v) {
      descriptor.set.call(this, v);
      peindre();
    },
  });
  champ.addEventListener("scroll", suivre);
  champ.addEventListener("input", peindre);
  peindre();
  if (simple) {
    installerCompletion(champ,{regle:()=>true,avant:()=>document.getElementById("debut-code").textContent+"\n"});
    continue;
  }
  const barre = element("div", "outils-sa");
  if (["source08","programme","essai-base","bloc-libre","essai10","source-projet"].includes(champ.id)){
    installerCompletion(champ,{barre:champ.id==="essai-base"?null:barre,
     regle:()=>["programme","bloc-libre"].includes(champ.id)||champ.id==="source-projet"&&document.getElementById("nom-source")?.textContent==="commande.sialors",
     autres:()=>champ.fichiersSiAlors?.()||[]});
  }
  if (["source08", "essai10"].includes(champ.id)) {
    const formater = element("button", "formater-sa", "Formater");
    formater.type = "button";
    formater.onclick = () => {
      const texte = champ.value;
      formater.disabled = true;
      formater.textContent = "Formatage…";
      const w = new Worker("/calcul.mjs");
      const fin = (message) => {
        clearTimeout(timer);
        w.terminate();
        formater.textContent = message;
        setTimeout(() => {
          formater.disabled = false;
          formater.textContent = "Formater";
        }, 1400);
      };
      const timer = setTimeout(() => fin("Réessayer"), 10000);
      w.onerror = () => fin("Réessayer");
      w.onmessage = ({ data: { resultat: r } }) => {
        if (
          texte !== champ.value ||
          r.erreur ||
          r.texte.length > champ.maxLength
        )
          return fin("Source à vérifier");
        if (texte !== r.texte) {
          champ.value = r.texte;
          champ.dispatchEvent(new Event("input", { bubbles: true }));
        }
        fin("Formaté ✓");
      };
      w.postMessage({ local: "formater", texte });
    };
    barre.append(formater);
  }
  barre.append(boutonCopie(() => champ.value));
  zone.after(barre);
}
const morceaux = document.querySelectorAll("[data-mot]");
morceaux.forEach(
  (b) =>
    (b.onclick = () => {
      morceaux.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      document.querySelector("#sens").textContent = b.dataset.mot;
    }),
);
