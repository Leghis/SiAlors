const q = (s) => document.querySelector(s);
function execution() {
  let w, t;
  return (requete, afficher) => {
    clearTimeout(t);
    w?.terminate();
    if (!requete) return;
    const terminer = (r) => {
      clearTimeout(t);
      w?.terminate();
      afficher(r);
    };
    const erreur = () =>
      terminer({
        erreur: "Calcul interrompu. Vérifiez votre programme et réessayez.",
      });
    try {
      w = new Worker("/calcul.mjs");
      t = setTimeout(erreur, 15000);
      w.onmessage = ({ data }) => terminer(data.resultat);
      w.onerror = erreur;
      w.postMessage(requete);
    } catch {
      erreur();
    }
  };
}
if (q("#achat10")) {
  const lancer = execution();
  const calcul = () => {
    const stock = +q("#stock10").value,
      reserve = +q("#reserve10").value,
      jours = +q("#jours10").value;
    q("#verdict10").textContent = "Calcul en cours…";
    for (const id of ["besoin", "offre", "prix"])
      q("#" + id + "10").textContent = "";
    lancer({ local: "achats", stock, reserve, jours }, (r) => {
      if (r.erreur) {
        q("#verdict10").textContent = r.erreur;
        return;
      }
      const n = Math.max(0, r.prevision + reserve - stock);
      q("#verdict10").textContent = r.validation;
      q("#besoin10").textContent =
        `${r.prevision} prévues + ${reserve} en réserve − ${stock} en stock. ${n ? "Il manque " + n + " lampes." : "Le stock suffit."}`;
      q("#offre10").textContent = !n
        ? "Aucune commande à préparer."
        : jours > 7
          ? "Chêne livre trop tard aussi. Il faut chercher un autre fournisseur."
          : n * 200 > 3000
            ? "L’offre de Chêne dépasse les 3 000 € de budget."
            : "Chêne livre en " +
              jours +
              " jours. Son prix de 200 € par lampe respecte le budget.";
      q("#prix10").textContent =
        r.validation !== "Suspendu"
          ? `${r.quantite} × 200 € = ${(r.montant / 100).toLocaleString("fr-FR")} €`
          : "Aucun engagement";
    });
  };
  document
    .querySelectorAll(".champs10 select")
    .forEach((n) => n.addEventListener("change", calcul));
  calcul();
}
if (q("#essai10")) {
  const code = q("#essai10"),
    lancer = execution(),
    sortie = q("#sortie10"),
    info = q("#diagnostic10"),
    details = q("#instructions10"),
    b = q("#compiler10");
  const exemples = [
    code.value,
    "programme calcul\n  afficher (7 + 4) * 3\nfin",
    'utiliser fichiers\nprogramme lecture_test\n  afficher fichiers.lire("stock.csv")\nfin',
    'utiliser ia\nprogramme ventes\n  soit jours = [8,9,7,8,9,8,12,6,8,7,90,9]\n  soit serie = ia.Serie("jour-1", jours)\n  afficher ia.prevoirStable(serie, 1).valeur\nfin',
  ];
  function reset() {
    lancer(null);
    b.disabled = false;
    sortie.textContent = "Prêt à compiler";
    info.textContent = "Lancez le compilateur pour vérifier ce texte.";
    details.hidden = true;
    details.open = false;
  }
  document.querySelectorAll("[data-code10]").forEach(
    (n) =>
      (n.onclick = () => {
        document
          .querySelectorAll("[data-code10]")
          .forEach((x) => x.setAttribute("aria-pressed", String(x === n)));
        code.value = exemples[n.dataset.code10];
        code.dispatchEvent(new Event("input", { bubbles: true }));
        if (n.dataset.code10 === "3")
          info.textContent =
            "Une vente exceptionnelle de 90 articles s’est glissée parmi les journées habituelles. Prévoyez la valeur du milieu, puis remplacez 90 par 900.";
      }),
  );
  code.addEventListener("input", reset);
  b.onclick = () => {
    reset();
    b.disabled = true;
    sortie.textContent = "Compilation…";
    info.textContent = "";
    lancer({ local: "compiler", texte: code.value }, (r) => {
      b.disabled = false;
      if(r.limite){
        sortie.textContent="Code valide";
        info.textContent=r.limite;
        return;
      }
      if (r.erreur) {
        sortie.textContent = "À corriger";
        info.textContent = r.erreur;
        return;
      }
      sortie.textContent = r.sortie.trim() || "Aucun affichage";
      info.textContent =
        "Traduction réussie. La machine a exécuté les instructions ci-dessous.";
      details.hidden = false;
      details.querySelector("code").textContent = r.instructions.trim();
    });
  };
}
const cours = q("[data-cours]");
if (cours) {
  const cle = "sialors.10." + cours.dataset.cours,
    quiz = [...cours.querySelectorAll("[data-question]")];
  const faits = new Set();
  try {
    for (const i of JSON.parse(localStorage.getItem(cle) || "[]"))
      if (Number.isInteger(i) && quiz[i]) faits.add(i);
  } catch {}
  const maj = () => {
    cours.querySelector("[data-total]").textContent =
      faits.size + " / " + quiz.length + " exercices réussis";
    quiz.forEach((n, i) => n.classList.toggle("acquis09", faits.has(i)));
    try {
      localStorage.setItem(cle, JSON.stringify([...faits]));
    } catch {}
  };
  quiz.forEach((a, i) => {
    const boutons = a.querySelectorAll("button");
    boutons.forEach(
      (b, j) =>
        (b.onclick = () => {
          const bon = +a.dataset.question === j;
          boutons.forEach((x) =>
            x.setAttribute("aria-pressed", String(b === x)),
          );
          const p = a.querySelector('[role="status"]');
          p.textContent = bon
            ? "Bonne réponse."
            : "Relisez cette explication et réessayez.";
          p.nextElementSibling.hidden = false;
          if (bon) faits.add(i);
          maj();
        }),
    );
  });
  maj();
}

if (q("[data-grilles]")) {
  const resultats = JSON.parse(q("[data-grilles]").dataset.grilles);
  const rendre = () => {
    const mode = q("#mode10").value,
      seuil = q("#seuil10").value;
    for (const ligne of document.querySelectorAll("[data-langue10]")) {
      const lignes = resultats[ligne.dataset.langue10][mode][seuil];
      ligne
        .querySelectorAll("td")
        .forEach((c, i) => (c.textContent = lignes[i].toLocaleString("fr-FR")));
    }
    const [j, e, r] = resultats["fr-FR"][mode][seuil];
    const n = j + e;
    q("#resume10").textContent =
      `En français, ${e} erreurs sur ${n.toLocaleString("fr-FR")} demandes orientées. Les ${r.toLocaleString("fr-FR")} autres demandes restent à relire.`;
  };
  q("#mode10").addEventListener("change", rendre);
  q("#seuil10").addEventListener("change", rendre);
  rendre();
}
for (const t of document.querySelectorAll(".mesure08 table")) {
  const enTetes = Array.from(
    t.querySelectorAll("thead th"),
    (x) => x.textContent,
  );
  for (const c of t.querySelectorAll("tbody td"))
    c.dataset.colonne = enTetes[c.cellIndex];
  t.classList.add("mesure-adaptee");
}
for (const ligne of document.querySelectorAll("[data-branche]")) {
  // Le champ garde son rôle dans la démonstration animée.
  ligne.classList.add("branche-active");
}

for (const selecteur of ["[data-phase10]", "[data-sms10]", "[data-flux10]", "[data-rang10]","[data-source10]","[data-commande10]","[data-vague7]"]) {
  const boutons = [...document.querySelectorAll(selecteur)];
  for (const b of boutons) {
    b.addEventListener("click", () => {
      for (const item of boutons) {
        item.setAttribute("aria-pressed", String(b === item));
        document.getElementById(item.getAttribute("aria-controls")).hidden =
          b !== item;
      }
    });
  }
}

for (const bloc of document.querySelectorAll("[data-series10]")) {
  const series = JSON.parse(bloc.dataset.series10);
  const texte = (s, valeur) => {
    bloc.querySelector(s).textContent = valeur;
  };
  function actualiser() {
    const id = Number(
      bloc.querySelector('[data-cas10][aria-pressed="true"]').dataset.cas10,
    );
    const n = Number(
      bloc.querySelector('[data-lots10][aria-pressed="true"]').dataset.lots10,
    );
    const valeurs = series[id].map(
      ([premier, suite]) => premier + (n - 1) * suite,
    );
    const maxi = Math.max(...valeurs);
    const nom = id ? "Médianes" : "Colis";
    texte(
      "[data-sujet10]",
      nom +
        " · " +
        (n === 1
          ? "Premier lot · Durée médiane"
          : n + " lots · Durée totale estimée"),
    );
    for (const [j, ligne] of [...bloc.querySelectorAll(".trait10")].entries()) {
      ligne
        .querySelector("rect:last-child")
        .setAttribute("width", String((valeurs[j] * 100) / maxi));
      ligne.querySelector("strong").textContent =
        (valeurs[j] / 1e6).toLocaleString("fr-FR", {
          maximumFractionDigits: 3,
        }) + " ms";
    }
    const diff = valeurs[1] - valeurs[0];
    const bilan =
      diff > 0
        ? "SiAlors passe devant Go direct."
        : "Go direct reste plus rapide que SiAlors.";
    const seuil =
      Math.floor(
        (series[id][0][0] - series[id][0][1]) /
          (series[id][1][1] - series[id][0][1]),
      ) + 1;
    texte(
      "[data-lecture10]",
      bilan +
        (series[id][0][0] < series[id][1][0]
          ? " La médiane du premier lot est déjà plus basse pour SiAlors."
          : seuil > 0 && Number.isFinite(seuil)
            ? " SiAlors amortit la préparation face à Go direct vers le lot " +
              seuil +
              "."
            : " Aucun rattrapage estimé."),
    );
  }
  for (const groupe of bloc.querySelectorAll('[role="group"]')) {
    const boutons = groupe.querySelectorAll("button");
    for (const bouton of boutons)
      bouton.addEventListener("click", () => {
        for (const b of boutons)
          b.setAttribute("aria-pressed", String(b === bouton));
        actualiser();
      });
  }
  actualiser();
}
