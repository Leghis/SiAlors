import { editeurSiAlors } from "./edition-code.mjs";
import { situationsAvis } from "./sources-avis.mjs";

// Le moteur en mémoire détient les pièces. Le tableau et l’export ne reçoivent
// que les rapports du même appel, jamais le texte d’une preuve privée.
const el = (nom) => document.getElementById("av-" + nom);
const metiers = document.querySelectorAll("[data-metier-avis]");
const dossier = el("dossier"),
  variante = el("variante"),
  masquer = el("masquer");
const editeur = document.getElementById("code-r2");
const { colorer } = editeurSiAlors(editeur,{regle:()=>true});
const libre = () => variante.value === "libre";
let brouillon = false;
let recus,
  metier,
  situation,
  propositions,
  rapports,
  travailleur,
  attente,
  suite = 0;
let debut,
  erreurs = 0,
  exerciceSimule = false;
const debutMaj = (s) => s[0].toLocaleUpperCase("fr") + s.slice(1);
const nom = (d) => d.motif || debutMaj(d.action);
const ligne = (d) => `${nom(d)} · l. ${d.ligne}`;
const differents = {
  action: "Action",
  motif: "Motif",
  branche: "Branche",
  ligne: "Ligne",
  identique: "Identique",
};
const euros = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 6,
});
function faits({ faits: f }) {
  if (metier === "support") return `${debutMaj(f.réponse)} · ${f.attente}`;
  if (metier === "achats") return euros.format(Number(f.montant) / 100);
  return `${euros.format(Number(f.montant))} · J${f.jours}`;
}
function noeud(tag, texte) {
  const x = document.createElement(tag);
  x.textContent = texte;
  return x;
}
function afficher(titre, detail) {
  el("titre").textContent = titre;
  el("consequence").textContent = detail;
}
function code(s) {
  return s.split("\nfin")[0].split("\n").concat("fin");
}
function source() {
  el("source").hidden = libre();
  el("edition").hidden = !libre();
  editeur.removeAttribute("aria-invalid");
  if (libre()) {
    colorer();
    return;
  }
  const avant = code(situation.source);
  el("source").replaceChildren(
    ...code(propositions[variante.value]).map((s, i) => {
      const li = noeud("li", s || " ");
      if (
        variante.value === "branche"
          ? s.trim() === situation.branche
          : s !== avant[i] && variante.value !== "ligne"
      )
        li.classList.add("av-changement");
      return li;
    }),
  );
}
function remiseAZero(titre, message) {
  // Une modification ne peut pas laisser télécharger une simulation périmée.
  rapports = recus;
  afficherDossier();
  tableau();
  el("export").disabled = true;
  afficher(titre, message);
}
function etat(occupe) {
  editeur.readOnly = occupe;
  el("sortie").setAttribute("aria-busy", String(occupe));
  for (const id of [
    "relire",
    "recalculer",
    "simuler",
    "variante",
    "masquer",
    "depart",
    "reprendre",
  ]) {
    const b = el(id);
    // Désactiver le bouton qui vient d’être utilisé ferait perdre le focus.
    const conserve =
      document.activeElement === b ||
      document.activeElement === el(id + "-choix");
    b.disabled = occupe && !conserve;
    if (occupe && conserve) b.setAttribute("aria-disabled", "true");
    else b.removeAttribute("aria-disabled");
  }
  el("export").disabled = occupe || !rapports || brouillon;
}
function echec() {
  clearTimeout(attente);
  suite++;
  travailleur?.terminate();
  travailleur = recus = rapports = undefined;
  etat(false);
  for (const id of ["recalculer", "simuler", "masquer", "depart"])
    el(id).disabled = true;
  el("relire").textContent = "Réessayer";
  el("avant").textContent = "Reçu indisponible";
  for (const id of ["position", "instruction", "identite", "lignes", "lecture"])
    el(id).replaceChildren();
  el("bilan").textContent = "Rapport indisponible";
  afficher(
    "Lecture interrompue",
    "Vérifiez le chargement du moteur et choisissez « Réessayer » pour rouvrir les dossiers.",
  );
}
function envoyer(operation) {
  brouillon = false;
  const id = ++suite;
  clearTimeout(attente);
  etat(true);
  afficher("Calcul en cours…", "");
  try {
    if (!travailleur) {
      travailleur = new Worker("/calcul.mjs");
      travailleur.onerror = echec;
      travailleur.onmessageerror = echec;
      travailleur.onmessage = ({ data }) => {
        if (data.id !== suite) return;
        clearTimeout(attente);
        if (libre() && data.resultat?.erreur && recus) {
          etat(false);
          remiseAZero("Règle à corriger", String(data.resultat.erreur));
          editeur.setAttribute("aria-invalid", "true");
          colorer(data.resultat.ligne ?? 0);
          return;
        }
        const r = data.resultat?.avis;
        if (
          !Array.isArray(r) ||
          r.length !== situation.dossiers.length ||
          r.some((x, i) => x.recu?.reference !== situation.dossiers[i].id)
        )
          return echec();
        if (r[0].operation === "relire") recus = r;
        rapports = r;
        editeur.removeAttribute("aria-invalid");
        etat(false);
        afficherDossier();
        tableau();
        exerciceSimule ||=
          debut !== undefined &&
          metier === "retours" &&
          dossier.value === "R1" &&
          variante.value === "seuil" &&
          r[0].etat === "simulé";
      };
    }
    attente = setTimeout(echec, 20000);
    const avis = { operation, sansFaits: masquer.checked };
    if (operation === "ouvrir") {
      avis.source = { regle: situation.source };
      avis.dossiers = situation.dossiers;
    } else if (operation === "simuler")
      avis.source = {
        regle: libre() ? editeur.value : propositions[variante.value],
      };
    travailleur.postMessage({ id, avis });
  } catch {
    echec();
  }
}
function ouvrir(m) {
  metier = m;
  situation = situationsAvis[m];
  recus = rapports = undefined;
  masquer.checked = false;
  const s = situation;
  for (const b of metiers)
    b.setAttribute("aria-pressed", String(b.dataset.metierAvis === m));
  el("contexte").textContent = s.contexte;
  el("limite").textContent = s.limite;
  el("exemple").textContent = s.exemple;
  el("relire").textContent = "Relire le reçu";
  dossier.replaceChildren(
    ...s.dossiers.map((d) => new Option(`${d.id} · ${faits(d)}`, d.id)),
  );
  dossier.value = s.repere;
  editeur.value = code(s.candidate).join("\n");
  propositions = {
    branche: s.source.replace("\n  sinon", `\n  ${s.branche}\n  sinon`),
    seuil: s.candidate,
    motif: s.source.replaceAll(...s.libelles),
    ligne: "\n" + s.source,
    identique: s.source,
  };
  variante.replaceChildren(
    new Option(s.changement, "seuil"),
    new Option("Changer seulement le motif", "motif"),
    new Option("Ajouter un cas avant le dernier choix", "branche"),
    new Option("Insérer une ligne vide", "ligne"),
    new Option("Garder la règle d’origine", "identique"),
    new Option("Écrire ma règle", "libre"),
  );
  source();
  el("avant").textContent = "Lecture en cours…";
  el("bilan").textContent = "Tous les dossiers";
  for (const id of [
    "identite",
    "instruction",
    "position",
    "reference",
    "lignes",
    "lecture",
  ])
    el(id).replaceChildren();
  envoyer("ouvrir");
}
function afficherDossier() {
  if (!rapports) return;
  const r = rapports.find((t) => t.recu.reference === dossier.value);
  const {
    reference,
    moteur,
    decision: d,
    politique: p,
    enregistre,
    expiration,
  } = r.recu;
  el("reference").textContent = reference;
  el("avant").textContent = nom(d);
  el("position").textContent = `Ligne ${d.ligne} · Branche ${d.branche}`;
  el("instruction").textContent = situation.source
    .split("\n")
    [d.ligne - 1]?.trim();
  const date = (iso) =>
    new Date(iso).toLocaleDateString("fr-FR", { timeZone: "UTC" });
  const detail = {
    Moteur: moteur,
    Action: d.action,
    Motif: d.motif || "Aucun",
    Règle: p.nom,
    Entrées: p.schema.map((c) => `${c.nom} (${c.type})`).join(", "),
    Modules: Object.keys(p.modules).join(", ") || "Aucun",
    Empreinte: p.empreinte,
    Conservation: `Du ${date(enregistre)} au ${date(expiration)} exclu`,
  };
  el("identite").replaceChildren(
    ...Object.entries(detail).flatMap(([a, b]) => [
      noeud("dt", a),
      noeud("dd", b),
    ]),
  );
  const sim = r.simulation;
  if (libre()) colorer(sim?.apres.ligne);
  Array.from(el("source").children).forEach((li, i) =>
    li.classList.toggle("av-execute", i + 1 === sim?.apres.ligne),
  );
  if (r.etat === "incomplet") {
    if (r.manques?.includes("schéma de la candidate")) {
      editeur.setAttribute("aria-invalid", "true");
      afficher(
        "Entrées incompatibles",
        "Gardez le nom et le type de chaque entrée d’origine pour simuler la règle.",
      );
      return;
    }
    if (!r.manques?.includes("faits")) {
      afficher(
        "Comparaison impossible",
        "Vérifiez la règle proposée. La décision d’origine est conservée.",
      );
      return;
    }
    afficher(
      "Preuve incomplète",
      "Les faits d’origine manquent. Le reçu reste lisible. Impossible de recalculer ou de simuler.",
    );
  } else if (r.etat === "divergent") {
    afficher(
      "Recalcul différent",
      "La décision ne correspond plus au reçu. La simulation est bloquée.",
    );
  } else if (sim) {
    const libelles = {
      action: "l’action",
      motif: "le motif",
      branche: "la branche",
      ligne: "la ligne",
    };
    const ecarts = Object.keys(sim.ecarts)
      .filter((k) => sim.ecarts[k])
      .map((k) => libelles[k]);
    const impact = new Intl.ListFormat("fr").format(ecarts);
    afficher(
      `${reference} · ${ligne(sim.apres)}`,
      impact
        ? `La différence porte sur ${impact}. Le reçu reste intact.`
        : "Même action, même motif, même branche et même ligne.",
    );
  } else if (r.recalcul) {
    afficher(
      "Recalcul conforme",
      `${ligne(r.recalcul)}. La règle enregistrée retrouve la décision d’origine.`,
    );
  } else
    afficher(
      `Reçu ${reference} relu`,
      "Seule la décision enregistrée est affichée. Simulez pour comparer les deux règles.",
    );
}
function tableau() {
  if (!rapports) return;
  const n = rapports.length,
    simules = rapports.filter((x) => x.simulation);
  const ecarts = simules.filter(
    (x) => x.simulation.nature !== "identique",
  ).length;
  const erreurs = rapports.filter((x) =>
    ["incomplet", "divergent"].includes(x.etat),
  ).length;
  el("bilan").textContent = erreurs
    ? `${erreurs} dossiers sans comparaison`
    : simules.length
      ? `${ecarts} écart${ecarts === 1 ? "" : "s"} sur ${n} dossiers`
      : `${n} reçus d’origine`;
  el("lecture").textContent = erreurs
    ? "L’absence de données ne vaut jamais confirmation."
    : simules.length
      ? `${2 * n} avis comparés, y compris les décisions inchangées.`
      : rapports[0].recalcul
        ? "Tous les recalculs sont conformes aux reçus."
        : "Lancez une simulation pour voir ce qui changerait.";
  el("lignes").replaceChildren(
    ...rapports.map((r, i) => {
      const tr = document.createElement("tr"),
        id = r.recu.reference;
      const diff = r.simulation?.nature;
      if (id === dossier.value) tr.setAttribute("aria-current", "true");
      const th = noeud("th", id);
      th.scope = "row";
      tr.append(th);
      for (const [label, texte] of [
        [
          "Faits",
          r.manques?.includes("faits")
            ? "Indisponibles"
            : faits(situation.dossiers[i]),
        ],
        ["Origine", ligne(r.recu.decision)],
        ["Simulation", r.simulation ? ligne(r.simulation.apres) : "—"],
        [
          "Écart",
          diff
            ? differents[diff]
            : r.manques
              ? "Incomplet"
              : r.etat === "divergent"
                ? "Divergent"
                : "—",
        ],
      ]) {
        const td = noeud("td", texte);
        td.dataset.libelle = label;
        tr.append(td);
      }
      if (diff && diff !== "identique") tr.lastChild.classList.add("av-ecart");
      return tr;
    }),
  );
}
for (const b of metiers) b.onclick = () => ouvrir(b.dataset.metierAvis);
dossier.onchange = () => {
  afficherDossier();
  tableau();
};
variante.onchange = () => {
  source();
  if (travailleur) envoyer("relire");
};
editeur.oninput = () => {
  editeur.removeAttribute("aria-invalid");
  if (!recus) return;
  if (!brouillon) {
    brouillon = true;
    remiseAZero(
      "Modification en cours",
      "Simulez pour voir les effets de votre règle.",
    );
  } else colorer();
};
el("reprendre").onclick = () => {
  editeur.value = code(situation.candidate).join("\n");
  editeur.oninput();
  editeur.focus();
};
masquer.onchange = () => envoyer("relire");
for (const op of ["relire", "recalculer", "simuler"])
  el(op).onclick = () => {
    if (el("sortie").getAttribute("aria-busy") === "true") return;
    if (travailleur) envoyer(op);
    else ouvrir(metier);
  };
el("export").onclick = () => {
  if (!rapports || el("export").disabled) return;
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ version: 1, metier, avis: rapports }, null, 2) + "\n"],
      { type: "application/json" },
    ),
  );
  lien.download = `avis-${metier}-${rapports[0].operation}.json`;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 30000);
};
const questions = [1, 2, 3].map((i) => el("reponse" + i));
el("depart").onclick = () => {
  debut = performance.now();
  erreurs = 0;
  exerciceSimule = false;
  for (const q of questions) q.value = "";
  el("questions").hidden = false;
  el("depart").hidden = true;
  el("duree").textContent =
    "Exercice en cours. Reprenez les trois phrases après la simulation.";
  ouvrir("retours");
  (el("dossier-choix") ?? dossier).focus();
};
function terminer(texte) {
  debut = undefined;
  el("questions").hidden = true;
  el("depart").hidden = false;
  el("duree").textContent = texte;
  el("depart").focus();
}
el("annuler").onclick = () =>
  terminer("Exercice arrêté. Aucune durée enregistrée.");
el("verifier").onclick = () => {
  if (debut === undefined) return;
  if (!exerciceSimule) {
    el("duree").textContent =
      "Simulez d’abord le nouveau seuil pour le dossier R1 avec ses faits.";
    return;
  }
  if (questions.some((q) => !q.value)) {
    el("duree").textContent =
      "Terminez les trois phrases pour vérifier votre explication.";
    return;
  }
  if (questions.map((q) => q.value).join("") !== "bac") {
    erreurs++;
    el("duree").textContent =
      "Relisez le reçu, la ligne exécutée et la limite de la simulation. Puis réessayez.";
    return;
  }
  const t = ((performance.now() - debut) / 1000).toLocaleString("fr-FR", {
    maximumFractionDigits: 1,
  });
  terminer(
    `Explication correcte en ${t} s · ${erreurs === 0 ? "aucune erreur" : erreurs + " essai" + (erreurs === 1 ? "" : "s") + " à revoir"}. À 100 €, la vérification en ligne 5 remplacerait la revue de la ligne 6. Le reçu reste intact.`,
  );
};
const demande = new URLSearchParams(location.search).get("metier");
ouvrir(Object.hasOwn(situationsAvis, demande) ? demande : "retours");
