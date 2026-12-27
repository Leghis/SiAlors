import { parcoursRegles } from "./bases.mjs";
import { aides } from "./pedagogie.mjs";
import { expliquerLignes, exemplesRegles } from "./lecture-cours.mjs";
import { lecons, programme } from "./lecons.mjs";
const q = (s) => document.querySelector(s),
  cle = "sialors.appris.04",
  liens = [...document.querySelectorAll("[data-lecon]")];
let faits = new Set(),
  index,
  worker,
  chrono,
  tour = 0;
const reponses = new Map();
try {
  const lus = JSON.parse(localStorage.getItem(cle) || "[]");
  if (Array.isArray(lus))
    faits = new Set(lus.filter((n) => Number.isInteger(n) && lecons[n]));
} catch {}
export const acquisRegles = () => new Set(faits);
export function effacerRegles() {
  faits.clear();
  reponses.clear();
  try {
    localStorage.removeItem(cle);
  } catch {}
}
export function progression() {
  q("#avance").textContent = faits.size + " / " + lecons.length;
  liens.forEach((l, i) => {
    l.classList.toggle("acquis", faits.has(i));
    l.lastElementChild.textContent = faits.has(i) ? "✓" : "";
    l.setAttribute(
      "aria-label",
      i + 1 + " · " + lecons[i].titre + (faits.has(i) ? " · réussi" : ""),
    );
  });
  q("#certitude").hidden = faits.size !== lecons.length;
  q("#suivant").disabled = !faits.has(index);
  q("#suivant").title = faits.has(index)
    ? ""
    : "Validez les deux situations pour continuer";
  q("#suivant").firstChild.textContent =
    index === lecons.length - 1 ? "Écrire un test " : "Leçon suivante ";
  document.dispatchEvent(new Event("progression-cours"));
}
const lireRegle = q("#lecture-regle");
function montrerRegle() {
  if (!lireRegle.open) return;
  const x = lecons[index];
  expliquerLignes(q("#pas-regle"), x.debut + q("#reponse").value + x.fin);
}
lireRegle.ontoggle = montrerRegle;
function statut(texte, etat = "") {
  montrerRegle();
  q("#acquis-explication").hidden = etat !== "ok";
  q("#retour").textContent = texte;
  q("#retour").dataset.etat = etat;
  if (etat) document.dispatchEvent(new Event("sortie-cours"));
}
export function annuler() {
  tour++;
  clearTimeout(chrono);
  if (worker) {
    worker.terminate();
    worker = null;
  }
  q("#corriger").disabled = false;
}
function situations(resultats = []) {
  const panel = q("#situations");
  panel.replaceChildren();
  lecons[index].tests.forEach((t, i) => {
    const ligne = document.createElement("div"),
      lib = document.createElement("code"),
      v = document.createElement("span");
    lib.textContent = t.faits;
    const test = resultats[i];
    const resultat =
      test?.obtenu?.action === "erreur"
        ? "erreur " + test.obtenu.proposition
        : test?.obtenu?.proposition || test?.obtenu?.action;
    v.textContent = test
      ? test.ok
        ? "Réussi · " + t.attendu
        : test.erreur ||
          "Obtenu « " + resultat + " », attendu « " + t.attendu + " »"
      : "Attendu · " + t.attendu;
    if (test) ligne.className = test.ok ? "bon" : "mauvais";
    ligne.append(lib, v);
    panel.append(ligne);
  });
}
let aide = false;
export function charger(n) {
  annuler();
  index = n;
  aide = false;
  q("#solution").textContent = "Voir une solution";
  q("#reponse").readOnly = false;
  q("#avant-regle").href = n ? "#lecon-" + n : "#depart";
  const l = lecons[index];
  lireRegle.open = false;
  q("#pas-regle").replaceChildren();
  q("#sens-regle").textContent = exemplesRegles[n];
  const [, chapitre, niveau] = parcoursRegles.find(([fin]) => index < fin);
  q("#rang").textContent =
    niveau +
    " · " +
    chapitre +
    " · Leçon " +
    (index + 1) +
    " / " +
    lecons.length;
  q("#objectif").textContent = l.titre;
  q("#notion").textContent = aides[index][1];
  q(".exercice .indice").open = false;
  q("#indice").textContent = aides[index][2];
  q("#acquis-explication").textContent = aides[index][3];
  q("#consigne").textContent = l.objectif;
  q("#debut-code").textContent = l.debut;
  q("#fin-code").textContent = l.fin.replace(/^\n/, "");
  q("#reponse").value = reponses.get(index) ?? l.saisie;
  q("#approfondir").href = "/formation?exemple=" + l.cas;
  statut("Les deux situations ci-dessous servent de tests.");
  situations();
  progression();
}
function aller(i) {
  location.hash = "lecon-" + (i + 1);
}
function modifier() {
  annuler();
  reponses.set(index, q("#reponse").value);
  statut("Ligne modifiée. Relancez les tests.");
  situations();
}
q("#reponse").oninput = modifier;
q("#reponse").onkeydown = (e) => {
  if (e.key === "Enter") q("#corriger").click();
};
q("#solution").onclick = () => {
  annuler();
  aide = !aide;
  q("#reponse").value = aide
    ? lecons[index].solution
    : (reponses.get(index) ?? lecons[index].saisie);
  q("#reponse").readOnly = aide;
  q("#solution").textContent = aide
    ? "Revenir à mon essai"
    : "Voir une solution";
  q("#reponse").focus();
  situations();
  statut(
    aide
      ? "Solution affichée. Exécutez-la puis revenez à votre essai pour valider."
      : "Votre réponse a été rétablie.",
  );
};
q("#retablir").onclick = () => {
  reponses.delete(index);
  charger(index);
  q("#reponse").focus();
};
q("#suivant").onclick = () => {
  if (index === lecons.length - 1) location.hash = "exemple-libre";
  else aller(index + 1);
};
q("#corriger").onclick = () => {
  annuler();
  const id = tour,
    l = lecons[index];
  q("#corriger").disabled = true;
  statut("Vérification locale…");
  const echec = () => {
    if (id !== tour) return;
    annuler();
    statut("Calcul interrompu. Vérifiez la connexion et relancez.", "erreur");
  };
  try {
    worker = new Worker("/calcul.mjs");
    worker.onerror = echec;
    worker.onmessage = ({ data }) => {
      if (data.id !== tour || id !== tour) return;
      const r = data.resultat;
      annuler();
      if (r.erreur) {
        const message =
          index === 0 &&
          (/booléen/.test(r.erreur) || /plus grand/.test(q("#reponse").value))
            ? "Il manque une comparaison. Essayez trajet > 1 h pour demander si le trajet dépasse une heure."
            : r.erreur;
        statut(message, "erreur");
        situations();
        return;
      }
      const ok =
        (!l.capacite || r.capacites?.includes(l.capacite)) &&
        r.tests?.length === 2 &&
        r.tests.every((t, j) => t.ok && t.nom === l.tests[j].nom);
      situations(r.tests);
      if (ok && aide) {
        statut(
          "La solution réussit les deux tests. Revenez à votre essai pour valider la leçon.",
          "solution",
        );
      } else if (ok) {
        faits.add(index);
        try {
          localStorage.setItem(cle, JSON.stringify([...faits]));
          localStorage.setItem("sialors.section", "regles");
        } catch {}
        progression();
        statut("2/2 situations réussies. Leçon validée.", "ok");
      } else
        statut(
          l.capacite && !r.capacites?.includes(l.capacite)
            ? "La décision doit exiger la capacité " + l.capacite + "."
            : "Comparez le résultat obtenu à celui attendu, puis corrigez la ligne.",
          "erreur",
        );
    };
    chrono = setTimeout(echec, 16000);
    worker.postMessage({
      id,
      source: programme(l, q("#reponse").value),
      csv: "",
      base: "",
    });
  } catch {
    echec();
  }
};

const choixTrajet = [...document.querySelectorAll("[data-reponse]")];
for (const b of choixTrajet)
  b.onclick = () => {
    for (const autre of choixTrajet)
      autre.setAttribute("aria-pressed", String(b === autre));
    q("#raison-trajet").textContent =
      (b.dataset.reponse === "non"
        ? "Exact. "
        : "Le mot « plus » change la réponse. ") +
      "Le trajet dure exactement une heure. On ne le signale pas. À 10 h 01, il durerait 61 minutes et il faudrait le signaler.";
  };
export function afficherParcours() {
  for (const el of document.querySelectorAll("[data-progres]")) {
    try {
      const etat = JSON.parse(
        localStorage.getItem("sialors." + el.dataset.progres) || "[]",
      );
      const min = el.dataset.progres === "programmes.08" ? 1 : 0;
      const n = new Set(
        etat.filter((x) => Number.isInteger(x) && x >= min && x < min + 4),
      ).size;
      el.textContent = n + " / 4";
    } catch {}
  }
}
window.addEventListener("pageshow", afficherParcours);
afficherParcours();

// Vérifier le test lui-même. La règle d'origine doit passer et le changement
// d'une seule borne doit être détecté. Le moteur interprète les deux dossiers.
const libre = q("#bloc-libre"),
  boutonLibre = q("#tester-libre");
let essaiLibre, finLibre;
function finirLibre(msg) {
  clearTimeout(finLibre);
  essaiLibre?.terminate();
  essaiLibre = null;
  boutonLibre.disabled = false;
  q("#avis-libre").textContent = msg;
}
libre.oninput = () =>
  finirLibre("Votre exemple a changé. Vérifiez-le à nouveau.");
q("#reset-libre").onclick = () => {
  libre.value = "";
  libre.oninput();
  libre.focus();
};
boutonLibre.onclick = () => {
  const bloc = libre.value.trim();
  if (!bloc.startsWith("exemple "))
    return finirLibre("Commencez par exemple et donnez un titre à votre test.");
  const source = (op) => `règle trajet_long
  entrée trajet : durée
  si trajet ${op} 1 h alors vérifier
  sinon conserver
fin
${bloc}
`;
  const interrompu = () =>
    finirLibre("Calcul interrompu. Relisez le bloc puis réessayez.");
  try {
    const w = (essaiLibre = new Worker("/calcul.mjs"));
    finLibre = setTimeout(interrompu, 14000);
    boutonLibre.disabled = true;
    q("#avis-libre").textContent = "Calcul en cours…";
    w.onerror = interrompu;
    w.onmessage = ({ data }) => {
      if (essaiLibre !== w) return;
      const r = data.resultat,
        t = r?.tests?.[0];
      if (r?.erreur) return finirLibre(r.erreur);
      if (!t || r.tests.length !== 1)
        return finirLibre("Un seul exemple est attendu.");
      if (data.id === 1) {
        if (!t.ok || t.obtenu?.action !== "conserver")
          return finirLibre(
            "Avec la règle initiale, on attend conserver à exactement une heure.",
          );
        w.postMessage({ id: 2, source: source(">="), csv: "", base: "" });
        return;
      }
      finirLibre(
        !t.ok && t.obtenu?.action === "vérifier"
          ? "Réussi. Votre exemple détecte le changement à exactement une heure."
          : "Les deux règles donnent la même réponse. Essayez exactement 60 minutes.",
      );
    };
    w.postMessage({ id: 1, source: source(">"), csv: "", base: "" });
  } catch {
    interrompu();
  }
};
