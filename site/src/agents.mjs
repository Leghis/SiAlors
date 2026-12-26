const get = (s) => document.querySelector(s);
const texte = (s, v) => {
  get(s).textContent = v;
};
const zone = get("#essai"),
  form = get("#entree-flux"),
  message = get("#texte-flux"),
  heures = get("#heure-flux");
const initial = [
  "Le montant du paiement est incorrect",
  "Mon colis est en retard",
  "colis facture",
];
const etapes = [...zone.querySelectorAll("#fil-flux li")];
const gestes = [...zone.querySelectorAll("[data-flux]")];
const modeles = [...zone.querySelectorAll("[data-modele]")];
let worker,
  revision = "A",
  autorise = true,
  tour = 0,
  chrono;
const titres = {
  pret: "À vous de lancer.",
  accord: "Accord nécessaire",
  valide: "Accord enregistré",
  termine: "Résultat enregistré",
  refuse: "Demande refusée",
  relecture: "Sujet à préciser",
  conserve: "Délai encore ouvert",
  modifie: "Version B à contrôler",
  retrait: "Droit retiré",
  revoque: "Accord révoqué",
  bloque: "Reprise bloquée",
  doublon: "Un seul résultat",
  erreur: "Calcul interrompu",
  calcul: "Calcul local…",
};
const actions = {
  accord: ["valider", "refuser", "reset"],
  valide: ["reprendre", "modifier", "retirer", "revoquer", "reset"],
  modifie: ["reprendre", "reset"],
  retrait: ["reprendre", "reset"],
  termine: ["rejouer", "reset"],
  revoque: ["reprendre", "reset"],
  refuse: ["reprendre", "reset"],
  relecture: ["reset"],
  conserve: ["reset"],
  doublon: ["reset"],
  bloque: ["reset"],
  erreur: ["reset"],
  pret: [],
  calcul: [],
};
function phase(n, info, focus = true) {
  zone.dataset.phase = n;
  texte("#etat-flux", titres[n]);
  texte("#retour-flux", info);
  get("#version-flux").textContent = "Version " + revision;
  for (const b of gestes) {
    b.hidden = !actions[n].includes(b.dataset.flux);
    b.disabled = b.hidden;
  }
  form.querySelector("fieldset").disabled = n !== "pret";
  get("#lancer-flux").hidden = n !== "pret";
  if (focus) get("#etat-flux").focus({ preventScroll: true });
  if (focus && matchMedia("(max-width:860px)").matches && n !== "calcul")
    get(".fiche-flux").scrollIntoView({ block: "start" });
}
function note(i, description, etat) {
  const n = etapes[i];
  n.dataset.etat = etat;
  n.querySelector("p").textContent = description;
}
function journal(r) {
  const liste = get("#trace-flux ol");
  liste.replaceChildren();
  for (const s of r.trace.etapes) {
    const li = document.createElement("li");
    li.textContent = ["L" + s.ligne, s.type, s.nom, s.etat]
      .filter(Boolean)
      .join(" · ");
    liste.append(li);
  }
  get("#trace-flux").hidden = false;
}
function afficher(r) {
  const agent = r.trace.etapes.find((x) => x.type === "agent"),
    outil = r.trace.etapes.find((x) => x.type === "outil");
  if (!agent) throw Error();
  journal(r);
  note(0, agent.etat, outil ? "fait" : "pause");
  if (!outil) {
    note(1, "Aucun outil sélectionné.", "arrete");
    note(2, "Ligne " + r.avis.ligne + " · Vérifier le sujet.", "pause");
    note(3, "Aucune demande d’accord.", "arrete");
    return phase(
      "relecture",
      "Le modèle manque d’indices. Une personne doit préciser le sujet. Aucun droit ne peut remplacer cette information.",
    );
  }
  const limite = outil.nom === "comptes" ? 24 : 48;
  const ecart = Number(heures.value) - limite;
  note(
    1,
    outil.nom +
      " · " +
      heures.value +
      " − " +
      limite +
      " = " +
      String(ecart).replace("-", "−") +
      " h",
    "fait",
  );
  note(
    2,
    "Ligne " +
      r.avis.ligne +
      " · " +
      (ecart >= 0 ? "Délai atteint." : "Le délai n’est pas atteint."),
    "fait",
  );
  if (r.etat === "en attente") {
    note(3, "Autorisation « escalade » à obtenir.", "pause");
    return phase(
      "accord",
      "Camille propose d’ouvrir un dossier. Léa peut autoriser cette proposition pour la version A ou la refuser.",
    );
  }
  if (r.etat === "validé") {
    note(3, "Léa a validé la version A.", "fait");
    return phase(
      "valide",
      "Reprenez maintenant. Pour tester la sécurité, vous pouvez aussi changer la version ou retirer le droit de Léa.",
    );
  }
  if (r.etat === "refusé" || r.etat === "révoqué") {
    const refus = r.etat === "refusé";
    note(3, refus ? "Léa a refusé." : "Léa a retiré son accord.", "pause");
    return phase(
      refus ? "refuse" : "revoque",
      "La demande est close. Vous pouvez tester qu’une tentative de reprise reste sans effet.",
    );
  }
  if (r.etat === "terminé" && !r.nouveau) {
    note(3, "Pas d’accord requis.", "arrete");
    return phase(
      "conserve",
      "Le dossier reste dans la file. Il reste " +
        -ecart +
        " h avant la limite. Recommencez avec une durée différente.",
    );
  }
  if (r.etat === "terminé" && r.nouveau) {
    note(3, "Accord et droit contrôlés.", "fait");
    return phase(
      "termine",
      "« " +
        r.avis.proposition +
        " » est enregistré une fois dans l’onglet. Aucun ticket réel n’a été créé.",
    );
  }
  throw Error();
}
function envoyer(op) {
  const id = ++tour,
    ancien = zone.dataset.phase;
  clearTimeout(chrono);
  phase("calcul", "Le programme vérifie le dossier.", false);
  function echec() {
    if (id !== tour) return;
    clearTimeout(chrono);
    tour++;
    worker?.terminate();
    worker = null;
    phase(
      "erreur",
      "Le moteur n’a pas pu répondre. Recommencez après avoir vérifié la connexion.",
    );
  }
  try {
    worker ??= new Worker("/calcul.mjs");
    worker.onerror = echec;
    chrono = setTimeout(echec, 18000);
    worker.onmessage = ({ data }) => {
      if (id !== tour || data.id !== id) return;
      clearTimeout(chrono);
      const r = data.resultat;
      if (r.fatal) return echec();
      if (r.erreur) {
        if (ancien === "termine")
          return phase(
            "doublon",
            "La seconde tentative a été refusée. Le premier résultat reste le seul enregistré.",
          );
        if (op === "lancer") return phase("erreur", r.erreur);
        note(3, "Aucun nouveau résultat.", "pause");
        return phase(
          "bloque",
          r.erreur + ". Recommencez avec une nouvelle demande.",
        );
      }
      try {
        afficher(r);
      } catch {
        echec();
      }
    };
    worker.postMessage({
      id,
      flux: {
        op,
        message: message.value.trim(),
        heures: heures.value,
        revision,
        autorise,
      },
    });
  } catch {
    echec();
  }
}
function preparer() {
  clearTimeout(chrono);
  tour++;
  worker?.terminate();
  worker = null;
  revision = "A";
  autorise = true;
  for (let i = 0; i < 4; i++) note(i, "En attente", "pret");
  get("#trace-flux").hidden = true;
  get("#trace-flux").open = false;
  phase(
    "pret",
    "Essayez la facture, puis la livraison avec la même durée.",
    false,
  );
  message.focus({ preventScroll: true });
  if (matchMedia("(max-width:860px)").matches)
    form.scrollIntoView({ block: "start" });
}
function selection() {
  modeles.forEach((b, i) =>
    b.setAttribute("aria-pressed", message.value === initial[i]),
  );
  message.setCustomValidity(
    message.value.trim() ? "" : "Écrivez un message fictif.",
  );
}
modeles.forEach(
  (b, i) =>
    (b.onclick = () => {
      message.value = initial[i];
      selection();
    }),
);
message.oninput = selection;
form.onsubmit = (ev) => {
  ev.preventDefault();
  if (zone.dataset.phase === "pret") envoyer("lancer");
};
for (const b of gestes)
  b.onclick = () => {
    const op = b.dataset.flux;
    if (op === "reset") return preparer();
    if (op === "modifier") {
      revision = "B";
      note(3, "Accord A · Dossier B", "pause");
      return phase(
        "modifie",
        "Le dossier a changé de version. Essayez de reprendre avec l’ancien accord.",
      );
    }
    if (op === "retirer") {
      autorise = false;
      note(3, "Léa n’a plus le droit « escalade ».", "pause");
      return phase(
        "retrait",
        "La révision est inchangée. Essayez de reprendre après le retrait de l’habilitation.",
      );
    }
    envoyer(op === "rejouer" ? "reprendre" : op);
  };
