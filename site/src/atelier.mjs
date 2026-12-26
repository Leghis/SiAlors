import {
  tous as cas,
  source,
  variantes,
  salleMarge,
  demandesSalle,
} from "./programmes.mjs";
import { lots, avant } from "./lots.mjs";
const q = (s) => document.querySelector(s);
const prog = q("#programme"),
  table = q("#lot"),
  select = q("#scenario"),
  sortie = q("#sortie");
let c,
  task,
  timeout,
  reference,
  generation = 0;
const memoire = new Map();
const params = new URLSearchParams(location.search);
const seuil = ["1", "2", "3", "4"].includes(params.get("seuil"))
  ? params.get("seuil")
  : "";
const avecMarge = (c) => c.id === "reservation" && params.get("libre") === "1";
const donnees = (c) => (avecMarge(c) ? demandesSalle : lots[c.id]);
const initial = (c) =>
  avecMarge(c)
    ? salleMarge
    : c.id === "support" && seuil
      ? variantes[seuil]
      : source(c);
for (const f of cas) select.add(new Option(f.nom, f.id));
function element(nom, texte, classe = "") {
  const d = document.createElement(nom);
  d.textContent = texte;
  d.className = classe;
  return d;
}
function info(txt, etat = "") {
  q("#status").textContent = txt;
  q("#status").className = etat;
}
function arreter(detruire = false) {
  generation++;
  clearTimeout(timeout);
  if (detruire && task) {
    task.terminate();
    task = null;
  }
  q("#run").disabled = false;
  q("#compare").disabled = false;
}
const autorisation = q("#autorisation");
const historique = [];
function traceVue(t, actuelle) {
  const bloc = document.createElement("details");
  bloc.className = "decision-trace";
  bloc.open = actuelle;
  bloc.append(
    element(
      "summary",
      actuelle ? "Pourquoi cette décision ?" : t.regle + " · " + t.action,
    ),
  );
  const liste = document.createElement("ol");
  for (const etape of t.etapes) {
    const li = document.createElement("li");
    li.append(
      element("code", "L" + etape.ligne),
      element("span", etape.type + (etape.nom ? " · " + etape.nom : "")),
      element("b", etape.etat),
    );
    liste.append(li);
  }
  bloc.append(
    element("p", "Premier dossier · " + t.regle + " · v" + t.version),
    liste,
  );
  if (t.tronquee)
    bloc.append(element("p", "Trace limitée aux 256 premières étapes."));
  const id = element(
    "small",
    "Empreinte du programme · " + t.empreinte.slice(0, 12),
  );
  id.title = t.empreinte;
  bloc.append(id);
  return bloc;
}
function journal() {
  q("#nb-traces").textContent = "(" + historique.length + ")";
  q("#traces").replaceChildren(...historique.map((t) => traceVue(t, false)));
  q("#vider").disabled = historique.length === 0;
}
journal();
q("#vider").onclick = () => {
  historique.length = 0;
  journal();
  q("#explication").replaceChildren();
};
function retirerDroits() {
  autorisation.replaceChildren(new Option("Aucune capacité", ""));
  q("#droits").hidden = true;
}
function annuler() {
  q("#explication").replaceChildren();
  arreter();
  sortie.replaceChildren();
  info("Modifications à tester. Exécutez à nouveau la règle.", "modif");
}
function charger(id) {
  retirerDroits();
  if (c) memoire.set(c.id, [prog.value, table.value]);
  c = cas.find((f) => f.id === id) || cas[0];
  select.value = c.id;
  const valeurs = memoire.get(c.id) || [initial(c), donnees(c)];
  [prog.value, table.value] = valeurs;
  prog.scrollTop = table.scrollTop = 0;
  q("#nom").textContent = c.fichier + ".sialors";
  reference = c.id === "support" ? avant : source(c);
  q("#base code").textContent = reference;
  q("#base").open = false;
  q("#conseil").textContent = avecMarge(c)
    ? "La ligne 5 utilise maintenant >= pour laisser une place libre. Seul le groupe G12 change de salle. Cliquez sur Exécuter pour voir les trois réponses."
    : c.id === "support"
      ? seuil && seuil !== "2"
        ? "Le délai choisi est de " +
          seuil +
          " h. La référence reste fixée à 4 h. Modifiez la règle, puis comparez de nouveau."
        : "Comparez la règle au seuil initial de 4 h. Remplacez ensuite >= par > et relancez les tests pour comprendre le cas du ticket 43."
      : c.id === "recours"
        ? "Ligne 18, l’agent choisit son outil. Comparez les deux premiers dossiers, puis simulez la capacité escalade. Le message ambigu doit rester à relire."
        : c.id === "relais"
          ? "Le premier agent estime le délai. Le second le réduit en cas de panne totale. Retirez le mot « totale » pour provoquer un arrêt à la deuxième étape."
          : c.id === "tri"
            ? "Changez le seuil de 80 à 60. Cliquez sur Comparer pour repérer les messages qui ne passent plus en relecture."
            : c.contexte + " Comparez vos modifications à la règle de départ.";
  q("#contexte-cas").href = "/formation?exemple=" + c.id;
  history.replaceState(
    null,
    "",
    "/formation?projet=atelier&cas=" +
      c.id +
      (avecMarge(c)
        ? "&libre=1"
        : seuil && c.id === "support"
          ? "&seuil=" + seuil
          : ""),
  );
  lancer(avecMarge(c) || (!!seuil && c.id === "support"));
}
function libelle(d) {
  return (
    (d.action === "erreur"
      ? "Erreur " + d.proposition
      : d.proposition || d.action) +
    " · ligne " +
    d.ligne
  );
}
function montrer(r, compare) {
  const active = autorisation.value;
  retirerDroits();
  if (r.capacites?.length) {
    q("#droits").hidden = false;
    for (const nom of r.capacites) autorisation.add(new Option(nom, nom));
    if (r.capacites.includes(active)) autorisation.value = active;
  }
  if (r.trace) {
    historique.unshift(r.trace);
    historique.length = Math.min(8, historique.length);
    journal();
    q("#explication").replaceChildren(traceVue(r.trace, true));
  }

  sortie.replaceChildren();
  const tests = r.tests || [],
    total = tests.length,
    ok = tests.filter((t) => t.ok).length;
  if (r.erreur)
    info(
      (r.code && r.code !== "INVALIDE" ? r.code + " · " : "") + r.erreur,
      "erreur",
    );
  else if (!total) info("Règle valide. Aucun exemple intégré.", "modif");
  else
    info(
      ok +
        "/" +
        total +
        " tests réussis" +
        (ok < total ? " · Résultat à corriger" : ""),
      ok === total ? "ok" : "erreur",
    );
  if (total) {
    const details = document.createElement("details");
    details.open = ok < total;
    details.append(element("summary", "Tests du programme"));
    for (const t of tests)
      details.append(
        element(
          "p",
          (t.ok ? "✓ " : "Échec · ") +
            t.nom +
            " — " +
            (t.erreur || libelle(t.obtenu)) +
            (t.ok || t.erreur
              ? ""
              : " au lieu de " +
                (t.attendu.action === "erreur"
                  ? "erreur " + t.attendu.proposition
                  : t.attendu.proposition || t.attendu.action)),
          t.ok ? "" : "diff",
        ),
      );
    sortie.append(details);
  }
  if (r.bilan) {
    const b = r.bilan;
    sortie.append(
      element(
        "h2",
        compare
          ? b.changements +
              " changement" +
              (b.changements === 1 ? "" : "s") +
              " sur " +
              b.total
          : b.total + " dossier" + (b.total > 1 ? "s" : "") + " en simulation",
      ),
    );
    for (const row of b.details) {
      const p = element("div", "", "ligne");
      p.append(
        element("code", "#" + row.id),
        element(
          "span",
          (row.avant ? libelle(row.avant) + " → " : "") + libelle(row.apres),
        ),
      );
      sortie.append(p);
    }
    if (b.tronque)
      sortie.append(
        element(
          "p",
          "Le détail affiche les 200 premiers résultats. Le total couvre tous les dossiers.",
        ),
      );
    if (compare && !b.changements)
      sortie.append(
        element(
          "p",
          "La règle de référence donne les mêmes décisions sur ce lot.",
        ),
      );
  }
}
function lancer(compare) {
  q("#explication").replaceChildren();
  arreter();
  sortie.replaceChildren();
  if (!table.value.trim()) {
    info("Ajoutez une ligne d’en-tête et au moins un dossier CSV.", "erreur");
    return;
  }
  info("Évaluation locale…");
  const id = generation;
  function probleme() {
    if (id !== generation) return;
    arreter(true);
    info(
      "Calcul interrompu. Vérifiez le chargement du moteur et réessayez.",
      "erreur",
    );
  }
  function envoyer(essai) {
    try {
      if (!task) task = new Worker("/calcul.mjs");
      const worker = task;
      worker.onerror = () => {
        if (id !== generation || worker !== task) return;
        if (essai === 1) {
          probleme();
          return;
        }
        worker.terminate();
        task = null;
        setTimeout(() => {
          if (id === generation) envoyer(1);
        }, 300);
      };
      worker.onmessage = ({ data }) => {
        if (id !== generation || data.id !== id || worker !== task) return;
        arreter(!!data.resultat.fatal);
        montrer(data.resultat, compare);
      };
      worker.postMessage({
        id,
        source: prog.value,
        expliquer: true,
        droit: autorisation.value,
        csv: table.value,
        base: compare ? reference : "",
      });
    } catch {
      probleme();
    }
  }
  q("#run").disabled = true;
  q("#compare").disabled = true;
  timeout = setTimeout(probleme, 16000);
  envoyer(0);
}
table.addEventListener("input", () => {
  autorisation.value = "";
  annuler();
});
prog.addEventListener("input", () => {
  retirerDroits();
  annuler();
});
autorisation.addEventListener("change", () => lancer(false));
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    lancer(false);
  }
});
q("#run").onclick = () => lancer(false);
q("#compare").onclick = () => lancer(true);
select.onchange = () => charger(select.value);
q("#reset").onclick = () => {
  if (
    (prog.value !== initial(c) || table.value !== donnees(c)) &&
    !confirm(
      "Remplacer les modifications de cet exemple par la version initiale ?",
    )
  )
    return;
  retirerDroits();
  prog.value = initial(c);
  table.value = donnees(c);
  lancer(false);
};
q("#save").onclick = () => {
  const blob = new Blob([prog.value], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = c.fichier + ".sialors";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};
charger(new URLSearchParams(location.search).get("cas"));
