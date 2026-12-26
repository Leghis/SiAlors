// Chaque essai vit dans un Worker éphémère. Recommencer le ferme et
// supprime l'accord. Le seul fichier chargé est le programme fictif.
const panneau = document.querySelector("#accord");
const choix = [...panneau.querySelectorAll("[data-geste]")];
const info = panneau.querySelector("#avis-accord");
const titre = panneau.querySelector("#titre-accord");
let moteur,
  minuteur,
  revision = "A",
  etat = "debut";
const etats = {
  debut: ["À approuver", "approuver"],
  accord: ["Version approuvée", "modifier", "utiliser", "revoquer", "reset"],
  modifie: ["Fichier modifié", "utiliser", "reset"],
  revoque: ["Accord révoqué", "utiliser", "reset"],
  utilise: ["Accord utilisé", "utiliser", "reset"],
  refus: ["Nouvel accord requis", "reset"],
  erreur: ["Calcul interrompu", "reset"],
  attente: ["Calcul en cours…", "reset"],
};
function afficher(nouveau, texte) {
  etat = nouveau;
  panneau.dataset.statut = etat;
  const [label, ...actions] = etats[etat];
  titre.textContent = label;
  info.textContent = texte;
  panneau.querySelector("#revision").textContent = revision;
  panneau.querySelector("#lignes").textContent =
    revision === "A" ? "120" : "121";
  for (const b of choix) {
    b.hidden = !actions.includes(b.dataset.geste);
    b.disabled = b.hidden;
    if (b.dataset.geste === "utiliser")
      b.textContent =
        etat === "utilise" ? "Tenter une deuxième fois" : "Utiliser l’accord";
    if (b.dataset.geste === "reset")
      b.classList.toggle("seul", actions.length === 1);
  }
  if (
    !["debut", "attente"].includes(nouveau) &&
    document.activeElement === document.body
  )
    titre.focus({ preventScroll: true });
}
function vider() {
  clearTimeout(minuteur);
  moteur?.terminate();
  moteur = null;
}
function reprendre() {
  vider();
  revision = "A";
  afficher(
    "debut",
    "Approuvez cet extrait fictif de 120 lignes. Vous pourrez ensuite le modifier.",
  );
}
function echec() {
  vider();
  afficher(
    "erreur",
    "Le moteur local ne répond pas. Vérifiez la connexion puis recommencez.",
  );
}
for (const b of choix)
  b.onclick = () => {
    const geste = b.dataset.geste;
    if (geste === "reset") {
      reprendre();
      choix[0].focus({ preventScroll: true });
      return;
    }
    if (geste === "modifier") {
      revision = "B";
      afficher(
        "modifie",
        "Une ligne a été ajoutée. L’accord porte encore sur la version A. Essayez de l’utiliser.",
      );
      return;
    }
    afficher("attente", "Vérification dans le navigateur…");
    try {
      if (!moteur) {
        const courant = new Worker("/calcul.mjs");
        moteur = courant;
        courant.onerror = () => {
          if (courant === moteur) echec();
        };
        courant.onmessage = ({ data }) => {
          if (courant !== moteur) return;
          clearTimeout(minuteur);
          if (!data.etat || !etats[data.etat]) {
            echec();
            return;
          }
          afficher(data.etat, data.detail);
          if (["refus", "erreur"].includes(data.etat)) vider();
        };
      }
      minuteur = setTimeout(echec, 16000);
      moteur.postMessage({ accord: geste, revision });
    } catch {
      echec();
    }
  };
window.addEventListener("pagehide", reprendre);
reprendre();
