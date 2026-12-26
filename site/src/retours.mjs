import { editeurSiAlors } from "./edition-code.mjs";
import { essai, garantie } from "./sources-retours.mjs";

const sel = (s) => document.querySelector(s);
const ed = sel("#code-r2");
const { colorer: style, vue, miroir } = editeurSiAlors(ed,{autres:()=>fichiers.filter((_,i)=>i!==fichier),regle:()=>fichier===1});
const lancer = sel("#run-r2"),
  choix = [...document.querySelectorAll("[data-essai]")],
  onglets = [...document.querySelectorAll("[data-fichier]")];
const titre = sel("#titre-r2"),
  nature = sel("#nature-r2"),
  corps = sel("#etat-r2"),
  origine = sel("#origine-r2"),
  brut = sel("#brut-r2");
const depart = [essai, garantie],
  fichiers = depart.slice(),
  positions = [0, 0],
  noms = ["essai.sialors", "garantie.sialors"];
const valeurs = ["100.00, jours: 30", "100.01, jours: 30", "100.00, jours: 31"];
let fichier = 1,
  actif = 0,
  ligne = 0,
  cibleLigne = 1,
  colonne = 1,
  worker,
  minuterie,
  sequence = 0;
function colorer() {
  style(fichier === cibleLigne ? ligne : 0);
}
function charger(k) {
  positions[fichier] = ed.scrollTop;
  fichier = k;
  onglets.forEach((el) =>
    el.setAttribute("aria-pressed", String(Number(el.dataset.fichier) === k)),
  );
  ed.setAttribute("aria-label", "Contenu de " + noms[k]);
  ed.value = fichiers[k];
  ed.scrollTop = positions[k];
  ed.scrollLeft = 0;
  colorer();
}
function pointer() {
  const cible = miroir.children[ligne - 1];
  ed.scrollTop = 0;
  if (cible && cible.offsetTop + cible.offsetHeight > ed.clientHeight - 8) {
    ed.scrollTop = Math.max(0, cible.offsetTop - ed.clientHeight * 0.35);
  }
  ed.scrollLeft = 0;
  vue();
}
function etat(n, t, c) {
  nature.textContent = n;
  titre.textContent = t;
  corps.textContent = c;
  sel("#version-r2").textContent = "";
  sel("#tests-r2").textContent = "Aucun paiement";
  origine.hidden = true;
  ligne = 0;
  brut.textContent = "";
}
function stopper() {
  sequence++;
  clearTimeout(minuterie);
  worker?.terminate();
  worker = null;
  lancer.disabled = false;
  lancer.textContent = "Exécuter";
}
function erreur(message) {
  stopper();
  etat("À corriger", "Vérifiez le code.", message);
  colorer();
}
function montrer(r) {
  clearTimeout(minuterie);
  lancer.disabled = false;
  lancer.textContent = "Exécuter";
  if (r.erreur || r.limite) {
    const message = (r.erreur || r.limite).replace(
      /^programme\.sialors/,
      noms[0],
    );
    erreur(message);
    if (r.ligne && r.fichier) {
      cibleLigne = r.fichier === noms[1] ? 1 : 0;
      if (r.ligne <= fichiers[cibleLigne].split("\n").length) {
        ligne = r.ligne;
        colonne = r.colonne || 1;
        charger(cibleLigne);
        origine.hidden = false;
        origine.textContent = "Voir la ligne " + ligne + " ↗";
        pointer();
      }
    }
    return;
  }
  const sortie = r.sortie.trim();
  let d;
  try {
    d = JSON.parse(sortie);
  } catch {}
  if (
    !d ||
    !["proposer", "vérifier", "conserver"].includes(d.action) ||
    !Number.isInteger(d.ligne) ||
    d.ligne < 1 ||
    d.ligne > fichiers[1].split("\n").length ||
    typeof d.proposition !== "string" ||
    !/^[0-9a-f]{64}$/.test(d.empreinte)
  ) {
    etat(
      "Programme exécuté",
      "Sortie libre",
      sortie || "Aucune ligne affichée.",
    );
  } else {
    const regularite = fichiers[1] === garantie;
    const texte = regularite
      ? {
          4: "Le délai de 30 jours est dépassé. Cette condition est examinée en premier.",
          5: "Le montant dépasse 100 €. Une personne doit examiner la demande.",
          6: "Les deux limites sont respectées. La ligne « sinon » choisit la revue simplifiée.",
        }[d.ligne]
      : undefined;
    etat(
      "Décision · " + d.action,
      d.proposition ||
        (d.action === "vérifier" ? "Contrôle humain" : "Conserver"),
      texte || "Retrouvez la condition dans le fichier de règle.",
    );
    cibleLigne = 1;
    colonne = 1;
    ligne = d.ligne;
    origine.hidden = false;
    origine.textContent = "Voir la ligne " + ligne + " ↗";
    sel("#version-r2").textContent =
      "Empreinte " + d.empreinte.slice(0, 10) + "…";
    sel("#tests-r2").textContent =
      (r.tests || 0) + (r.tests === 1 ? " test réussi" : " tests réussis");
  }
  brut.textContent = sortie;
  colorer();
  if (ligne && fichier === 1) pointer();
}
function executer() {
  clearTimeout(minuterie);
  if (lancer.disabled) return;
  if (fichiers.some((s) => s.length > 32768 || s.split("\n").length > 1024)) {
    erreur("Limite de l’atelier atteinte. Raccourcissez le fichier.");
    return;
  }
  const id = ++sequence;
  etat(
    "Exécution locale",
    "Lecture du dossier…",
    "Contrôle des types et des exemples.",
  );
  colorer();
  lancer.disabled = true;
  lancer.textContent = "En cours…";
  try {
    worker ??= new Worker("/calcul.mjs");
    worker.onmessage = ({ data }) => {
      if (data.id === id && id === sequence) montrer(data.resultat);
    };
    worker.onerror = () => {
      if (id === sequence)
        erreur("Impossible de démarrer le moteur. Réessayez.");
    };
    minuterie = setTimeout(() => {
      if (id === sequence) erreur("Calcul interrompu après douze secondes.");
    }, 12000);
    worker.postMessage({ id, programme: fichiers[0], regle: fichiers[1] });
  } catch {
    erreur("Le navigateur a bloqué le moteur local.");
  }
}
function selection() {
  choix.forEach((b, i) => b.setAttribute("aria-pressed", String(i === actif)));
}
choix.forEach((b, i) =>
  b.addEventListener("click", () => {
    const correspondance = /Faits\(montant:\s*\d+(?:\.\d+)?,\s*jours:\s*\d+\)/;
    if (!correspondance.test(fichiers[0])) {
      erreur("Rétablissez essai.sialors pour reprendre les trois demandes.");
      charger(0);
      return;
    }
    if (lancer.disabled) stopper();
    fichiers[0] = fichiers[0].replace(
      correspondance,
      "Faits(montant: " + valeurs[i] + ")",
    );
    actif = i;
    selection();
    charger(1);
    executer();
  }),
);
onglets.forEach((el) =>
  el.addEventListener("click", () => charger(Number(el.dataset.fichier))),
);
origine.onclick = () => {
  charger(cibleLigne);
  const lignes = fichiers[cibleLigne].split("\n");
  const debut = lignes
    .slice(0, ligne - 1)
    .reduce((n, t) => n + t.length + 1, 0);
  ed.focus();
  const pos =
    debut +
    Array.from(lignes[ligne - 1])
      .slice(0, colonne - 1)
      .join("").length;
  ed.setSelectionRange(pos, pos);
  pointer();
};

ed.addEventListener("input", () => {
  stopper();
  fichiers[fichier] = ed.value;
  if (fichier === 0) {
    actif = -1;
    selection();
  }
  etat(
    "Fichier modifié",
    "À exécuter",
    "Lancez le programme pour vérifier votre modification.",
  );
  colorer();
});
ed.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
    ev.preventDefault();
    executer();
  }
});
sel("#reset-r2").onclick = () => {
  stopper();
  fichiers[fichier] = depart[fichier];
  if (fichier === 0) {
    actif = 0;
    selection();
  }
  charger(fichier);
  ed.scrollTop = 0;
  executer();
};
sel("#export-r2").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([fichiers[fichier]], { type: "text/plain;charset=utf-8" }),
  );
  a.download = noms[fichier];
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
lancer.onclick = executer;
window.addEventListener("pagehide", stopper);

charger(1);
selection();
executer();
