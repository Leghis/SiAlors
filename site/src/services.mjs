const q = (s) => document.querySelector(s);
const boutons = [...document.querySelectorAll("[data-reseau]")];
boutons.forEach(
  (b) =>
    (b.onclick = () => {
      boutons.forEach((x) => x.setAttribute("aria-pressed", String(b === x)));
      for (const v of document.querySelectorAll("[data-reseau-panel]"))
        v.hidden = v.dataset.reseauPanel !== b.dataset.reseau;
    }),
);
if (q("#simuler09")) {
  const lancer = q("#simuler09"),
    choix = q("#cas09"),
    ordre = q("#ordre09"),
    recu = q("#recu09");
  const modes = {
    course:
      "Un seul reçu est créé. Quand le second client arrive, il ne reste plus de lampe.",
    rejeu:
      "Le même identifiant retrouve la première commande. Aucun article supplémentaire n’est retiré.",
    pleine:
      "Les deux réservations sont annulées. La lampe reste disponible car aucune expédition n’a pu être enregistrée.",
  };
  let w,
    minuteur,
    id = 0;
  function fin() {
    clearTimeout(minuteur);
    lancer.disabled = false;
    lancer.textContent = "Lancer les demandes";
  }
  function fermer() {
    if (w) {
      w.onerror = null;
      w.onmessage = null;
      w.terminate();
    }
    w = null;
  }
  function initial() {
    id++;
    // Ne pas recharger le compilateur à chaque exemple. Les données de la
    // réservation sont, elles, recréées à chaque appel dans le Worker.
    if (lancer.disabled) fermer();
    fin();
    delete recu.dataset.actif;
    q("#a09").textContent = q("#b09").textContent = "En attente";
    q("#stock09").textContent = "1";
    q("#cmd09").textContent = q("#msg09").textContent = "0";
    q("#bilan09").textContent =
      "Lancez la simulation pour voir les deux réponses.";
  }
  function echec() {
    id++;
    fermer();
    fin();
    q("#bilan09").textContent =
      "Chargement interrompu. Relancez la simulation.";
  }
  choix.onchange = ordre.onchange = initial;
  lancer.onclick = () => {
    initial();
    const mode = q("[name=mode09]:checked").value;
    const essai = id;
    lancer.disabled = true;
    lancer.textContent = "Calcul en cours…";
    try {
      w ??= new Worker("/calcul.mjs");
      w.onerror = (ev) => {
        ev.preventDefault();
        if (essai === id) echec();
      };
      w.onmessage = ({ data }) => {
        if (essai !== id || data.id !== id) return;
        const r = data.resultat;
        if (!r || r.erreur) {
          echec();
          return;
        }
        fin();
        recu.dataset.actif = "oui";
        q("#a09").textContent = r.demandes[0];
        q("#b09").textContent = r.demandes[1];
        q("#stock09").textContent = r.stock;
        q("#cmd09").textContent = r.commandes;
        q("#msg09").textContent = r.messages;
        q("#bilan09").textContent = modes[mode];
        if (
          matchMedia("(max-width: 880px)").matches &&
          recu.getBoundingClientRect().bottom > innerHeight
        )
          recu.scrollIntoView({ block: "nearest" });
      };
      minuteur = setTimeout(echec, 15000);
      w.postMessage({ id, boutique: true, mode, ordre: ordre.value });
    } catch {
      echec();
    }
  };
  const exercices = [...document.querySelectorAll("[data-bonne]")],
    memo = "sialors.services.09";
  let acquis = new Set();
  try {
    const a = JSON.parse(localStorage.getItem(memo));
    if (Array.isArray(a))
      acquis = new Set(a.filter((i) => Number.isInteger(i) && exercices[i]));
  } catch {}
  function montrer() {
    q("#progres09").textContent = acquis.size + " / 4 exercices réussis";
    exercices.forEach((x, i) => x.classList.toggle("acquis09", acquis.has(i)));
    try {
      localStorage.setItem(memo, JSON.stringify([...acquis]));
    } catch {}
  }
  exercices.forEach((x, i) => {
    const btns = [...x.querySelectorAll("button")];
    btns.forEach(
      (b, j) =>
        (b.onclick = () => {
          btns.forEach((y) => y.setAttribute("aria-pressed", String(y === b)));
          const bon = j === Number(x.dataset.bonne);
          x.querySelector('[role="status"]').textContent = bon
            ? "Bonne réponse."
            : "Essayez l’autre réponse. Voici pourquoi.";
          x.querySelector(".reponse09 > div:last-child").hidden = false;
          if (bon) acquis.add(i);
          montrer();
        }),
    );
  });
  montrer();
}
