import { identifiantCode, proposerCode } from "./suggestions.mjs";
import { lexiqueSiAlors } from "./lexique.mjs";

// Une seule préférence pour tous les champs. Aucune source n'est stockée.
const cleSuggestions = "sialors.suggestions";
let suggestionsAuto = true;
try {
  suggestionsAuto = localStorage.getItem(cleSuggestions) !== "manuel";
} catch {}
function reglerPropositions(oui) {
  suggestionsAuto = oui;
  try {
    if (oui) localStorage.removeItem(cleSuggestions);
    else localStorage.setItem(cleSuggestions, "manuel");
  } catch {}
  document.dispatchEvent(new Event("sialors-suggestions"));
}
// Mesurer la ligne à la position de saisie, même après repli ou défilement.
// La copie n'a pas de champ de formulaire et ne subsiste pas dans le document.
function positionSaisie(ed) {
  const valeur = ed.value.slice(0, ed.selectionStart);
  const style = getComputedStyle(ed),
    r = ed.getBoundingClientRect(),
    d = document.createElement("div"),
    repere = document.createElement("span");
  d.setAttribute("aria-hidden", "true");
  d.className = "sa-mesure-code";
  for (const prop of [
    "fontFamily",
    "fontSize",
    "fontWeight",
    "fontStyle",
    "lineHeight",
    "letterSpacing",
    "textIndent",
    "tabSize",
    "paddingLeft",
    "paddingRight",
    "paddingTop",
    "paddingBottom",
    "wordSpacing",
    "wordBreak",
    "overflowWrap",
    "direction",
    "fontVariantLigatures",
  ])
    d.style[prop] = style[prop];
  d.style.width = ed.clientWidth + "px";
  d.style.whiteSpace =
    ed.tagName === "INPUT" || ed.wrap === "off" ? "pre" : "pre-wrap";
  repere.textContent =
    ed.value.slice(ed.selectionStart).split("\n")[0] || "\u200b";
  d.append(document.createTextNode(valeur), repere);
  document.body.append(d);
  const marque = repere.getClientRects()[0] || repere.getBoundingClientRect(),
    zone = d.getBoundingClientRect();
  const h = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5;
  const x = r.left + ed.clientLeft + marque.left - zone.left - ed.scrollLeft;
  const y =
    r.top +
    ed.clientTop +
    marque.top -
    zone.top -
    ed.scrollTop -
    (h - marque.height) / 2;
  d.remove();
  return {
    x: Math.min(r.right, Math.max(r.left, x)),
    y: Math.min(r.bottom - h, Math.max(r.top, y)),
    h,
  };
}
function creerAideCode(tag, classe, texte) {
  const el = document.createElement(tag);
  el.className = classe;
  if (texte) el.textContent = texte;
  return el;
}
export function installerCompletion(
  ed,
  {
    autres = () => [],
    avant = () => "",
    regle = () => false,
    barre = null,
  } = {},
) {
  if (ed.dataset.completion === "oui") return;
  ed.dataset.completion = "oui";
  const court = ed.tagName === "INPUT";
  const racine = "completion-" + ed.id;
  const commande = creerAideCode("button", "sa-completer");
  commande.type = "button";
  commande.title = "Compléter le code · Ctrl + Espace";
  commande.setAttribute("aria-keyshortcuts", "Control+Space");
  commande.setAttribute("aria-haspopup", "listbox");
  commande.setAttribute("aria-expanded", "false");
  commande.setAttribute("aria-controls", racine);
  commande.append(
    creerAideCode("span", "sa-signe", "↳"),
    creerAideCode("span", "", "Compléter"),
    creerAideCode("kbd", "", "Ctrl Espace"),
  );
  commande.firstChild.setAttribute("aria-hidden", "true");
  if (barre) barre.prepend(commande);
  else {
    const bande = creerAideCode("div", "sa-bande-code");
    bande.append(commande);
    const info = creerAideCode(
      "span",
      "sa-conseil-code",
      "Suggestions locales",
    );
    bande.append(info);
    const ref = court ? document.getElementById("fin-code") : ed.parentElement;
    ref.after(bande);
  }
  const automatique = creerAideCode("button", "sa-auto-code", "Auto");
  automatique.type = "button";
  automatique.setAttribute("role", "switch");
  automatique.setAttribute("aria-label", "Suggestions automatiques");
  commande.after(automatique);
  function regler() {
    automatique.setAttribute("aria-checked", String(suggestionsAuto));
    automatique.title = suggestionsAuto
      ? "Désactiver les suggestions pendant la saisie"
      : "Réactiver les suggestions pendant la saisie";
    if (!suggestionsAuto) fermer();
  }
  automatique.addEventListener("click", () =>
    reglerPropositions(!suggestionsAuto),
  );
  document.addEventListener("sialors-suggestions", regler);
  const liste = creerAideCode("div", "sa-propositions"),
    panneau = creerAideCode("div", "sa-completion");
  panneau.hidden = true;
  panneau.setAttribute("role", "region");
  panneau.setAttribute("aria-label", "Aide à la saisie");
  liste.tabIndex = 0;
  liste.id = racine;
  liste.setAttribute("role", "listbox");
  liste.setAttribute("aria-label", "Suggestions SiAlors");
  const precision = creerAideCode("div", "sa-precision"),
    signature = creerAideCode("code", "sa-signature"),
    description = creerAideCode("p", "sa-description");
  precision.append(signature, description);
  const argument = creerAideCode("span", "sa-argument-code");
  precision.prepend(argument);
  const statut = creerAideCode("span", "sa-statut-code");
  statut.setAttribute("role", "status");
  statut.setAttribute("aria-atomic", "true");
  const bas = creerAideCode("div", "sa-raccourcis");
  bas.append(
    creerAideCode("span", "sa-navigation-code", "↑ ↓  Choisir"),
    creerAideCode("span", "", "Entrée  Insérer"),
    creerAideCode("span", "", "Échap  Fermer"),
  );
  panneau.append(liste, precision, bas);
  document.body.append(panneau);
  (ed.closest("main") || document.body).append(statut);
  ed.setAttribute("aria-autocomplete", "list");
  ed.setAttribute("aria-controls", racine);
  ed.setAttribute("aria-keyshortcuts", "Control+Space");
  const cache = {};
  let offre,
    actif = 0,
    source,
    position,
    saisie = false,
    insertion = false,
    raf = 0,
    etapes = null,
    derniere = null,
    defaire = false;
  function fermer() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (panneau.hidden) return;
    panneau.hidden = true;
    ed.removeAttribute("aria-activedescendant");
    liste.removeAttribute("aria-activedescendant");
    commande.setAttribute("aria-expanded", "false");
    statut.textContent = "";
    offre = null;
    liste.replaceChildren();
  }
  function estValide() {
    return !ed.readOnly && !ed.disabled && ed.isConnected && !ed.hidden;
  }
  function placer() {
    raf = 0;
    if (
      panneau.hidden ||
      !estValide() ||
      !ed.getClientRects().length ||
      (document.activeElement !== ed && document.activeElement !== liste) ||
      ed.value !== source
    ) {
      fermer();
      return;
    }
    const v = window.visualViewport,
      largeur = v?.width || innerWidth,
      hauteur = v?.height || innerHeight,
      gauche = v?.offsetLeft || 0,
      haut = v?.offsetTop || 0;
    const { x, y, h } = positionSaisie(ed);
    if (y + h < haut || y > haut + hauteur) {
      fermer();
      return;
    }
    const marge = 8;
    panneau.style.width =
      Math.min(408, Math.max(1, largeur - 2 * marge)) + "px";
    const dessous = haut + hauteur - (y + h) - marge - 5,
      dessus = y - haut - marge - 5;
    const versHaut =
      dessous < Math.min(235, panneau.scrollHeight) && dessus > dessous;
    const place = Math.max(54, versHaut ? dessus : dessous);
    panneau.classList.toggle("sa-peu-haut", place < 212);
    panneau.classList.toggle("sa-tres-bas", place < 116);
    panneau.style.maxHeight = Math.floor(place) + "px";
    const w = panneau.offsetWidth,
      dim = panneau.offsetHeight;
    panneau.style.left =
      Math.round(
        Math.max(
          gauche + marge,
          Math.min(gauche + largeur - w - marge, x - 18),
        ),
      ) + "px";
    panneau.style.top =
      Math.round(
        Math.max(
          haut + marge,
          Math.min(
            haut + hauteur - dim - marge,
            versHaut ? y - dim - 5 : y + h + 5,
          ),
        ),
      ) + "px";
    assurerVisible();
  }
  function ajuster() {
    if (!panneau.hidden && !raf) raf = requestAnimationFrame(placer);
  }
  function assurerVisible() {
    const noeud = liste.children[actif];
    if (!noeud) return;
    if (noeud.offsetTop < liste.scrollTop) liste.scrollTop = noeud.offsetTop;
    else if (
      noeud.offsetTop + noeud.offsetHeight >
      liste.scrollTop + liste.clientHeight
    )
      liste.scrollTop =
        noeud.offsetTop + noeud.offsetHeight - liste.clientHeight;
  }
  function choisir(indice, vue = true) {
    if (!offre?.liste.length) return;
    actif = (indice + offre.liste.length) % offre.liste.length;
    const item = offre.liste[actif];
    for (const [i, el] of Array.from(liste.children).entries())
      el.setAttribute("aria-selected", String(i === actif));
    ed.setAttribute("aria-activedescendant", liste.children[actif].id);
    liste.setAttribute("aria-activedescendant", liste.children[actif].id);
    signature.textContent =
      item.signature || offre.signature || item.texte.split("\n").join(" · ");
    description.textContent = item.aide || "";
    description.hidden = !item.aide;
    statut.textContent = [
      item.nom,
      item.genre,
      argument.textContent,
      signature.textContent,
      item.aide,
      actif + 1 + " sur " + offre.liste.length,
    ]
      .filter(Boolean)
      .join(". ");
    if (vue) assurerVisible();
  }
  function ouvrir(explicite = false) {
    if (
      saisie ||
      insertion ||
      !estValide() ||
      (!explicite && !suggestionsAuto) ||
      document.activeElement !== ed ||
      ed.selectionStart !== ed.selectionEnd
    ) {
      fermer();
      return;
    }
    source = ed.value;
    position = ed.selectionStart;
    offre = proposerCode({
      source,
      position,
      autres: autres(),
      avant: avant(),
      regle: regle(),
      manuel: explicite,
      court,
      catalogue: lexiqueSiAlors,
      cache,
    });
    if (
      !explicite &&
      !offre.seulementSignature &&
      (!offre.liste.length || offre.liste[0].nom === offre.partiel)
    ) {
      fermer();
      return;
    }
    argument.textContent = offre.indication || "";
    argument.hidden = !offre.indication;
    panneau.classList.toggle("sa-appel-code", !!offre.seulementSignature);
    const items = document.createDocumentFragment();
    for (const [i, x] of offre.liste.entries()) {
      const item = creerAideCode("div", "sa-candidat");
      item.id = racine + "-" + i;
      item.dataset.choix = i;
      item.setAttribute("role", "option");
      const mot = creerAideCode("code", "sa-libelle-code");
      const k = offre.partiel?.length || 0;
      if (k > 0 && x.nom.toLowerCase().startsWith(offre.partiel.toLowerCase()))
        mot.append(
          creerAideCode("strong", "", x.nom.slice(0, k)),
          document.createTextNode(x.nom.slice(k)),
        );
      else mot.textContent = x.nom;
      item.append(mot, creerAideCode("span", "sa-categorie", x.genre));
      items.append(item);
    }
    liste.replaceChildren(items);
    liste.scrollTop = 0;
    panneau.hidden = false;
    panneau.classList.toggle("sa-vide", offre.liste.length === 0);
    commande.setAttribute("aria-expanded", String(offre.liste.length > 0));
    if (offre.liste.length) choisir(0, false);
    else {
      ed.removeAttribute("aria-activedescendant");
      liste.removeAttribute("aria-activedescendant");
      signature.textContent = description.textContent = "";
      description.hidden = true;
      signature.textContent = offre.seulementSignature
        ? offre.signature
        : offre.raison || "Aucune suggestion à cet endroit.";
      statut.textContent = [offre.indication, signature.textContent]
        .filter(Boolean)
        .join(". ");
    }
    placer();
  }
  function prochain(j) {
    const r = etapes?.reperes[j];
    if (!r) {
      etapes = null;
      return;
    }
    etapes.indice = j;
    ed.setSelectionRange(r[0], r[1]);
    statut.textContent =
      "À compléter · " +
      ed.value.slice(...r) +
      ". Champ " +
      (j + 1) +
      " sur " +
      etapes.reperes.length;
  }
  function inserer(i) {
    const s = offre?.liste[i];
    if (
      !s ||
      !estValide() ||
      ed.value !== source ||
      ed.selectionStart !== position ||
      ed.selectionEnd !== position
    ) {
      fermer();
      return;
    }
    const { debut, fin } = offre;
    fermer();
    if (
      ed.maxLength > 0 &&
      source.length - fin + debut + s.texte.length > ed.maxLength
    ) {
      statut.textContent = "Insertion trop longue pour ce champ.";
      return;
    }
    etapes = null;
    insertion = true;
    try {
      ed.focus({ preventScroll: true });
      ed.setSelectionRange(debut, fin);
      // Utiliser le mécanisme d'édition natif pour garder l'historique d'annulation.
      const attendu = source.slice(0, debut) + s.texte + source.slice(fin);
      let entree = false;
      const releve = () => {
        entree = true;
      };
      ed.addEventListener("input", releve);
      try {
        try {
          document.execCommand("insertText", false, s.texte);
        } catch {}
        if (ed.value !== attendu) {
          if (ed.value !== source) return;
          ed.setRangeText(s.texte, debut, fin, "end");
        }
        if (!entree) ed.dispatchEvent(new Event("input", { bubbles: true }));
        derniere = {
          avant: source,
          apres: attendu,
          position,
          fin: debut + s.texte.length,
        };
      } finally {
        ed.removeEventListener("input", releve);
      }
      if (s.reperes.length) {
        etapes = {
          reperes: s.reperes.map(([a, b]) => [a + debut, b + debut]),
          liens: s.liens.map(({ champ, plage: [a, b] }) => ({
            champ,
            plage: [a + debut, b + debut],
          })),
          indice: 0,
          ancien: ed.value,
        };
        prochain(0);
      } else {
        ed.setSelectionRange(debut + s.texte.length, debut + s.texte.length);
        statut.textContent = s.nom + " inséré.";
      }
    } finally {
      insertion = false;
    }
    if (s.texte.endsWith(".")) ouvrir();
  }
  function suivreReperes() {
    if (!etapes) return;
    const { ancien, reperes, indice } = etapes,
      actuel = ed.value;
    const delta = actuel.length - ancien.length;
    const [a, b] = reperes[indice];
    if (
      !actuel.startsWith(ancien.slice(0, a)) ||
      !actuel.endsWith(ancien.slice(b)) ||
      b + delta < a
    ) {
      etapes = null;
      return;
    }
    reperes[indice][1] += delta;
    for (let j = indice + 1; j < reperes.length; j++) {
      reperes[j][0] += delta;
      reperes[j][1] += delta;
    }
    for (const { plage } of etapes.liens)
      if (plage[0] >= b) {
        plage[0] += delta;
        plage[1] += delta;
      }
    etapes.ancien = actuel;
  }
  // À Tab seulement, reporter le nom modifié aux occurrences liées du bloc.
  // Les événements de saisie et l’annulation restent ceux de l’éditeur.
  function lierChamp() {
    const bloc = etapes;
    if (!bloc?.liens.length || bloc.ancien !== ed.value) return;
    const nom = ed.value.slice(...bloc.reperes[bloc.indice]);
    if (!identifiantCode.test(nom) || nom.length > 80) return;
    for (const { champ, plage } of bloc.liens) {
      if (champ !== bloc.indice) continue;
      const [a, b] = plage,
        avant = ed.value,
        delta = nom.length - (b - a);
      if (
        avant.slice(a, b) === nom ||
        (ed.maxLength > 0 && avant.length + delta > ed.maxLength)
      )
        continue;
      const apres = avant.slice(0, a) + nom + avant.slice(b);
      insertion = true;
      try {
        ed.setSelectionRange(a, b);
        try {
          document.execCommand("insertText", false, nom);
        } catch {}
        if (ed.value === avant) {
          ed.setRangeText(nom, a, b, "end");
          ed.dispatchEvent(new Event("input", { bubbles: true }));
        }
      } finally {
        insertion = false;
      }
      if (ed.value !== apres) {
        etapes = null;
        return;
      }
      for (const r of [...bloc.reperes, ...bloc.liens.map((l) => l.plage)]) {
        if (r[0] >= b) {
          r[0] += delta;
          r[1] += delta;
        }
      }
      plage[1] += delta;
      bloc.ancien = apres;
    }
  }
  ed.addEventListener(
    "keydown",
    (e) => {
      if (saisie || e.isComposing || e.keyCode === 229) return;
      const arreter = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.code === "Space" || e.key === " ") &&
        !e.altKey
      ) {
        arreter();
        ouvrir(true);
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        derniere &&
        estValide() &&
        ["z", "y"].includes(e.key.toLowerCase())
      ) {
        const retablir = e.shiftKey || e.key.toLowerCase() === "y";
        if (
          retablir === !!derniere.annulee &&
          ed.value === (retablir ? derniere.avant : derniere.apres)
        ) {
          arreter();
          fermer();
          etapes = null;
          const memo = derniere,
            attendu = retablir ? memo.apres : memo.avant,
            curseur = retablir ? memo.fin : memo.position;
          insertion = true;
          try {
            try {
              document.execCommand(retablir ? "redo" : "undo");
            } catch {}
            if (ed.value !== attendu) {
              ed.setRangeText(attendu, 0, ed.value.length, "end");
              ed.dispatchEvent(new Event("input", { bubbles: true }));
            }
            ed.setSelectionRange(curseur, curseur);
            memo.annulee = !retablir;
          } finally {
            insertion = false;
            defaire = false;
          }
          return;
        }
      }
      if (e.ctrlKey || e.metaKey || e.altKey) {
        fermer();
        etapes = null;
        return;
      }
      if (e.key === "Escape" && (!panneau.hidden || etapes)) {
        arreter();
        fermer();
        etapes = null;
        return;
      }
      if (!panneau.hidden && offre?.liste.length && !e.shiftKey) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          arreter();
          choisir(actif + (e.key === "ArrowDown" ? 1 : -1));
          return;
        }
        if (e.key === "Enter" || (e.key === "Tab" && !etapes)) {
          arreter();
          inserer(actif);
          return;
        }
      }
      if (e.key === "Tab" && etapes && ed.value === etapes.ancien) {
        lierChamp();
        if (!etapes) return;
        const j = etapes.indice + (e.shiftKey ? -1 : 1);
        fermer();
        if (etapes.reperes[j]) {
          arreter();
          prochain(j);
          return;
        }
        etapes = null;
      }
      if (
        [
          "Enter",
          "Tab",
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Home",
          "End",
          "PageDown",
          "PageUp",
        ].includes(e.key)
      ) {
        fermer();
        etapes = null;
      }
    },
    true,
  );
  // WebKit peut regrouper la saisie précédente et l’insertion en une
  // seule étape. Rétablir le préfixe exact avant les handlers du cahier.
  ed.addEventListener("beforeinput", (e) => {
    defaire =
      e.inputType === "historyUndo" && derniere && ed.value === derniere.apres;
  });
  ed.addEventListener(
    "input",
    (e) => {
      if (insertion) return;
      if (
        defaire &&
        derniere &&
        e.inputType === "historyUndo" &&
        ed.value !== derniere.avant
      ) {
        ed.setRangeText(derniere.avant, 0, ed.value.length, "end");
        ed.setSelectionRange(derniere.position, derniere.position);
      }
      defaire = false;
      derniere = null;
    },
    true,
  );
  ed.addEventListener("input", (e) => {
    if (insertion) return;
    suivreReperes();
    if (
      saisie ||
      e.isComposing ||
      !(
        (e.inputType === "insertText" && e.data?.length <= 2) ||
        (e.inputType === "deleteContentBackward" && !panneau.hidden)
      )
    ) {
      fermer();
      return;
    }
    ouvrir();
  });
  ed.addEventListener("compositionstart", () => {
    saisie = true;
    fermer();
  });
  ed.addEventListener("compositionend", () => {
    saisie = false;
    ouvrir();
  });
  ed.addEventListener("blur", (e) => {
    if (e.relatedTarget === liste) return;
    fermer();
    etapes = null;
    derniere = null;
  });
  ed.addEventListener("pointerdown", () => {
    fermer();
    etapes = null;
  });
  ed.addEventListener("select", () => {
    if (!panneau.hidden && ed.selectionStart !== ed.selectionEnd) fermer();
  });
  document.addEventListener("selectionchange", () => {
    if (
      !panneau.hidden &&
      (ed.selectionStart !== position || ed.selectionEnd !== position)
    )
      fermer();
  });
  commande.addEventListener("mousedown", (e) => e.preventDefault());
  commande.addEventListener("click", () => {
    if (!panneau.hidden && !offre?.seulementSignature) {
      fermer();
      return;
    }
    if (ed.disabled || ed.readOnly) return;
    ed.focus({ preventScroll: true });
    ouvrir(true);
  });
  liste.addEventListener("blur", (e) => {
    if (e.relatedTarget !== ed) fermer();
  });
  liste.addEventListener("keydown", (e) => {
    if (!offre?.liste.length) return;
    const nombre = offre.liste.length;
    const mouvements = {
      ArrowDown: actif + 1,
      ArrowUp: actif - 1,
      Home: 0,
      End: nombre - 1,
      PageDown: Math.min(nombre - 1, actif + 5),
      PageUp: Math.max(0, actif - 5),
    };
    if (Object.hasOwn(mouvements, e.key)) {
      e.preventDefault();
      choisir(mouvements[e.key]);
    } else if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      ed.focus({ preventScroll: true });
      if (e.key === "Escape") fermer();
      else inserer(actif);
    }
  });
  liste.addEventListener("mousedown", (e) => e.preventDefault());
  liste.addEventListener("pointermove", (e) => {
    const opt = e.target.closest("[data-choix]");
    if (e.pointerType === "mouse" && opt && Number(opt.dataset.choix) !== actif)
      choisir(Number(opt.dataset.choix), false);
  });
  liste.addEventListener("click", (e) => {
    const opt = e.target.closest("[data-choix]");
    if (opt) {
      e.preventDefault();
      inserer(Number(opt.dataset.choix));
    }
  });
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (
        e.target !== ed &&
        !panneau.contains(e.target) &&
        !commande.contains(e.target)
      )
        fermer();
    },
    true,
  );
  window.addEventListener("resize", ajuster);
  window.addEventListener(
    "scroll",
    (e) => {
      if (e.target !== liste) ajuster();
    },
    { passive: true, capture: true },
  );
  window.visualViewport?.addEventListener("resize", ajuster);
  window.visualViewport?.addEventListener("scroll", ajuster);
  function etat() {
    commande.disabled = automatique.disabled = ed.disabled || ed.readOnly;
    if (commande.disabled) fermer();
  }
  new MutationObserver(etat).observe(ed, {
    attributes: true,
    attributeFilter: ["readonly", "disabled"],
  });
  etat();
  regler();
}
