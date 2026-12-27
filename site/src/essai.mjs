// Fichier intégré uniquement au kit hors ligne. Le lecteur ne reçoit
// que les réponses synthétiques ci-dessous. Aucun import d’un lot utilisateur.
import { editeurSiAlors } from "./edition-code.mjs";
const k = (id) => document.getElementById("k-" + id);
const saisie = document.getElementById("code-r2");
const { colorer } = editeurSiAlors(saisie, { regle: () => true });
const affichage = { sialors: "SiAlors", tableur: "Feuille simplifiée" };
const fichiers = [
  ["A", "aucune", 7140],
  ["B", "automatique", 7200],
  ["C", "humaine", 18000],
  ["D", "inconnue", 9600],
  ["E", "aucune", 7260],
  ["F", "automatique", 14400],
];
const sondes = [...fichiers];
for (const reponse of ["humaine", "aucune", "automatique", "inconnue"]) {
  for (const secondes of [
    0, 1, 3600, 7198, 7199, 7200, 7201, 7259, 14399, 14400, 86400,
  ])
    sondes.push(["S" + sondes.length, reponse, secondes]);
}
const csvEssai = [
  "id,réponse,attente",
  ...sondes.map((r) => r.join(",") + " s"),
  "",
].join("\n");
const valeurs = { conserver: "Conserver", vérifier: "À vérifier" };
const libelle = (d) =>
  d.action === "proposer" ? d.proposition : valeurs[d.action] || "Inattendu";
const formule = ([, reponse, s], h) =>
  reponse === "inconnue"
    ? "À vérifier"
    : reponse === "humaine" || s < h * 3600
      ? "Conserver"
      : "Prioritaire";
const duree = (ms) =>
  Math.floor(ms / 60000) +
  " min " +
  String(Math.floor(ms / 1000) % 60).padStart(2, "0") +
  " s";
const cacher = (...ids) => ids.forEach((id) => (k(id).hidden = true));
const montrer = (...ids) => ids.forEach((id) => (k(id).hidden = false));
const consigne = (s) => (k("etat").textContent = s);
const exportEssai = { format: "sialors-essai-1", version: versionEssai };
let travail = null,
  chrono,
  debutEssai,
  manche,
  ordre,
  essais = [],
  equipe,
  revue;
function calculerRang(source) {
  return new Promise((resolve, reject) => {
    const w = new Worker("/calcul.mjs");
    travail = w;
    const delai = setTimeout(() => stop(), 10000);
    function stop(res) {
      clearTimeout(delai);
      w.terminate();
      if (travail !== w) return;
      travail = null;
      if (!res || (!res.erreur && res.bilan?.details?.length !== sondes.length))
        reject(
          Error(
            "Le moteur hors ligne est indisponible. Reprenez avec un navigateur récent.",
          ),
        );
      else resolve(res);
    }
    w.onerror = () => stop();
    w.onmessage = ({ data }) => stop(data.resultat);
    w.postMessage({ source, csv: csvEssai, id: 1 });
  });
}
function tableauEssai(decisions, pilote = false) {
  const table = element("table", "kit-table");
  const c = table.createCaption();
  c.textContent = pilote
    ? "Six messages à relire ensemble"
    : "Extrait de la file fictive";
  const titre = table.createTHead().insertRow();
  const entetes = [
    "A · N°",
    "B · Réponse",
    "C · Minutes",
    ...(pilote ? ["Avant", "Après", "Votre lecture"] : ["D · Résultat"]),
  ];
  for (const v of entetes) {
    const h = element("th", "", v);
    h.scope = "col";
    titre.append(h);
  }
  const corps = table.createTBody();
  fichiers.forEach(([id, r, s], i) => {
    const ligne = corps.insertRow();
    const valeurs = [
      id,
      r,
      s / 60,
      ...(pilote
        ? [
            libelle(decisions[i].avant),
            libelle(decisions[i].apres) + " · l. " + decisions[i].apres.ligne,
          ]
        : [decisions[i]]),
    ];
    for (const [j, x] of valeurs.entries()) {
      const cell = ligne.insertCell();
      cell.dataset.titre = entetes[j];
      cell.textContent = x;
    }
    if (pilote) {
      const cell = ligne.insertCell();
      cell.dataset.titre = "Votre lecture";
      const avis = document.createElement("select");
      avis.setAttribute("aria-label", "Lecture du message " + id);
      for (const [v, t] of [
        ["", "Choisir"],
        ["attendu", "Conforme"],
        ["ecart", "Écart à étudier"],
        ["doute", "Information insuffisante"],
      ])
        avis.add(new Option(t, v));
      cell.append(avis);
    }
  });
  k("resultats").replaceChildren(table);
}
function preparerManche() {
  equipe = false;
  manche = {
    outil: ordre[essais.length],
    tentatives: 0,
    erreurs: 0,
    aide: false,
  };
  cacher("accueil", "suite", "exercice", "decision", "revue");
  montrer("session", "debut", "effacer");
  k("resultats").replaceChildren();
  consigne("");
  k("rang").textContent = "Manche " + (essais.length + 1) + " sur 2";
  k("titre").textContent = affichage[manche.outil];
  k("info").textContent =
    manche.outil === "sialors"
      ? "Modifiez la règle en français. L’éditeur propose des mots dès le premier caractère."
      : "Modifiez une cellule dans une feuille de calcul simplifiée, intégrée au kit.";
  k("titre").focus();
}
function finirManche(abandon) {
  clearInterval(chrono);
  if (travail) {
    travail.terminate();
    travail = null;
  }
  manche.dureeMs = Math.max(0, Math.round(performance.now() - debutEssai));
  manche.aide ||= k("assiste").checked;
  manche.abandon = abandon;
  essais.push(manche);
  cacher("exercice");
  const commentaire = abandon
    ? "Manche interrompue."
    : "Résultats corrects pour les " + sondes.length + " situations.";
  consigne(commentaire + " Temps écoulé, " + duree(manche.dureeMs) + ".");
  if (essais.length === 1) {
    montrer("suite");
    k("suite").focus();
  } else {
    const textes = essais.map((m) =>
      element(
        "p",
        "",
        affichage[m.outil] +
          " · " +
          duree(m.dureeMs) +
          " · " +
          m.erreurs +
          " erreur(s) · " +
          (m.abandon
            ? "abandon"
            : m.dureeMs > 600000
              ? "réussi au-delà de dix minutes"
              : "réussi en dix minutes ou moins") +
          (m.aide ? " avec aide" : " sans aide"),
      ),
    );
    k("bilan").replaceChildren(...textes);
    montrer("resume", "question");
    k("resume").querySelector("h2").focus();
  }
}
k("ouvrir").onclick = () => {
  ordre =
    k("ordre").value === "sialors"
      ? ["sialors", "tableur"]
      : ["tableur", "sialors"];
  preparerManche();
};
k("suite").onclick = preparerManche;
k("debut").onclick = () => {
  cacher("debut", "indice");
  montrer("exercice");
  const si = manche.outil === "sialors";
  k("programme").hidden = !si;
  k("feuille").hidden = si;
  k("assiste").checked = false;
  k("seuil").value = "4";
  saisie.value = supportEssai.avant;
  colorer();
  k("aide").disabled = k("valider").disabled = false;
  tableauEssai(fichiers.map((row) => formule(row, 4)));
  debutEssai = performance.now();
  k("duree").textContent = duree(0);
  chrono = setInterval(
    () => (k("duree").textContent = duree(performance.now() - debutEssai)),
    500,
  );
  (si ? saisie : k("seuil")).focus();
};
function invalider() {
  k("resultats").replaceChildren();
  consigne("À vérifier.");
}
saisie.oninput = () => {
  colorer();
  invalider();
};
k("seuil").oninput = invalider;
k("aide").onclick = () => {
  manche.aide = true;
  k("aide").disabled = true;
  k("indice").textContent =
    manche.outil === "sialors"
      ? "À la ligne 6, gardez le signe ≥ écrit >= et l’unité h. Remplacez uniquement le nombre."
      : "B1 contient des heures. La feuille convertit pour vous le seuil en minutes.";
  montrer("indice");
};
k("passer").onclick = () => finirManche(true);
k("valider").onclick = async () => {
  k("valider").disabled = true;
  const code = saisie.value;
  consigne("Vérification en cours…");
  let decisions,
    erreur = "";
  try {
    if (manche.outil === "sialors") {
      const r = await calculerRang(code);
      if (code !== saisie.value) {
        consigne("Le texte a changé. Relancez la vérification.");
        return;
      }
      if (r.erreur) erreur = r.erreur;
      else if (r.tests?.some((x) => !x.ok))
        erreur = "Un des exemples ajoutés échoue.";
      else {
        decisions = r.bilan.details.map((x) => libelle(x.apres));
        if (
          r.bilan.details.some(
            (x) =>
              x.apres.action === "proposer" &&
              x.apres.proposition !== "Prioritaire",
          )
        )
          erreur = "Seule la proposition « Prioritaire » est prévue.";
      }
    } else {
      const v = k("seuil").value.trim();
      if (!/^\d{1,4}(?:[.,]\d{1,4})?$/.test(v))
        erreur = "Un nombre d’heures est attendu dans B1.";
      else
        decisions = sondes.map((row) =>
          formule(row, Number(v.replace(",", "."))),
        );
    }
    if (
      manche.outil === "tableur" &&
      !erreur &&
      Number(k("seuil").value.replace(",", ".")) !== 2
    )
      erreur = "Le seuil en heures ne correspond pas à la consigne.";
    manche.tentatives++;
    if (decisions) {
      tableauEssai(decisions);
      const faux = decisions.findIndex((v, i) => v !== formule(sondes[i], 2));
      if (faux >= 0) {
        const [, reponse, s] = sondes[faux];
        erreur =
          "À revoir après " +
          s +
          " secondes d’attente avec une réponse « " +
          reponse +
          " ». Résultat attendu, " +
          formule(sondes[faux], 2) +
          ".";
      }
    }
    if (erreur) {
      manche.erreurs++;
      consigne(erreur);
    } else {
      finirManche(false);
    }
  } catch (e) {
    consigne(e.message);
  } finally {
    k("valider").disabled = false;
  }
};
k("pilote").onclick = async () => {
  equipe = true;
  cacher("accueil", "exercice", "debut", "decision", "suite");
  montrer("session", "effacer", "revue");
  k("rang").textContent = "Revue d’équipe · Lecture seule";
  k("titre").textContent = "Deux heures au lieu de quatre";
  k("info").textContent =
    "Une réponse automatique laisse le message en attente. Une personne qui a répondu met fin à cette attente. Une réponse inconnue appelle une vérification. Indiquez si chaque décision respecte ce principe.";
  k("titre").focus();
  k("avant").textContent = supportEssai.avant;
  k("apres").textContent = supportEssai.apres;
  consigne("Calcul local des deux versions…");
  try {
    // Comparer renvoie les seules différences. Simuler les deux versions
    // séparément pour afficher aussi les dossiers qui ne changent pas.
    const a = await calculerRang(supportEssai.avant);
    const b = await calculerRang(supportEssai.apres);
    if (a.erreur || b.erreur) throw Error(a.erreur || b.erreur);
    const d = b.bilan.details.map(({ id, apres }, i) => {
      if (id !== sondes[i][0] || id !== a.bilan.details[i].id)
        throw Error("Messages dans un ordre inattendu.");
      return { avant: a.bilan.details[i].apres, apres };
    });
    if (
      d.some(
        (x, i) =>
          libelle(x.avant) !== formule(sondes[i], 4) ||
          libelle(x.apres) !== formule(sondes[i], 2),
      )
    )
      throw Error("Les deux règles doivent être revues avant l’atelier.");
    const n = d
      .slice(0, fichiers.length)
      .filter((x) => libelle(x.avant) !== libelle(x.apres)).length;
    consigne(
      n +
        " décisions changent dans cet extrait. Relisez aussi les décisions identiques.",
    );
    tableauEssai(d, true);
    montrer("decision");
    debutEssai = performance.now();
  } catch (e) {
    consigne(e.message);
  }
};
k("fin").onclick = () => {
  const selections = [...k("resultats").querySelectorAll("select"), k("avis")];
  const vide = selections.find((x) => !x.value);
  if (vide) {
    consigne("Il manque une lecture ou la conclusion de l’équipe.");
    vide.focus();
    return;
  }
  revue = {
    lignes: selections.slice(0, -1).map((x) => x.value),
    decision: k("avis").value,
    dureeMs: Math.round(performance.now() - debutEssai),
  };
  selections.forEach((x) => (x.disabled = true));
  cacher("question", "fin");
  montrer("resume");
  const nb = revue.lignes.filter((x) => x !== "attendu").length;
  k("bilan").textContent =
    "Six messages relus. Points à revoir ou à préciser, " + nb + ".";
  k("resume").querySelector("h2").focus();
};
k("export").onclick = () => {
  const d = equipe
    ? { ...exportEssai, mode: "equipe", revue }
    : {
        ...exportEssai,
        mode: "solo",
        manches: essais,
        reessayer: k("reessayer").value,
      };
  const a = document.createElement("a");
  const lien = URL.createObjectURL(
    new Blob([JSON.stringify(d, null, 2) + "\n"], { type: "application/json" }),
  );
  a.download = "essai-" + d.mode + ".json";
  a.href = lien;
  a.click();
  setTimeout(() => URL.revokeObjectURL(lien), 3000);
};
k("effacer").onclick = () => {
  clearInterval(chrono);
  travail?.terminate();
  travail = null;
  essais = [];
  ordre = manche = revue = null;
  for (const c of document.querySelectorAll(".kit select")) {
    c.selectedIndex = 0;
    c.disabled = false;
  }
  saisie.value = "";
  colorer();
  k("assiste").checked = false;
  k("seuil").value = "4";
  for (const id of ["resultats", "etat", "bilan", "indice", "avant", "apres"])
    k(id).replaceChildren();
  k("revue").querySelector("details").open = false;
  cacher("session", "resume", "effacer", "exercice", "suite");
  montrer("accueil", "fin", "info");
  k("ouvrir").focus();
};
